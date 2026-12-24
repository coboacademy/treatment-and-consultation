<?php

namespace App\Services;

use App\Models\Charge;
use App\Models\Consultation;
use App\Models\MedicineDispensing;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Models\VaccineCourseDose;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;

class BillingService
{
    public function syncCharge(Consultation|MedicineDispensing|ParaClinicRequest $source, float $previousFee = 0): void
    {
        $charge = $this->chargeFor($source)->first();
        $wasRecordedBeforeCharges = ! $charge && $previousFee > 0;

        if ($wasRecordedBeforeCharges) {
            return;
        }

        $details = $this->chargeDetails($source);

        if ($details['amount'] <= 0) {
            $charge?->delete();

            return;
        }

        $charge ??= new Charge([
            'source_type' => $source->getMorphClass(),
            'source_id' => $source->getKey(),
        ]);

        $charge->fill([
            'patient_id' => $source->patient_id,
            'visit_id' => $source->visit_id,
            ...$details,
        ])->save();
    }

    public function removeCharge(Consultation|MedicineDispensing|ParaClinicRequest $source): void
    {
        $this->chargeFor($source)->delete();
    }

    public function chargeDose(VaccineCourse $course, VaccineCourseDose $dose): void
    {
        $price = $course->vaccine()->lockForUpdate()->first()?->price;
        $amount = $price === null ? null : round($price, 2);
        $isFree = $amount !== null && $amount <= 0;

        if ($isFree) {
            return;
        }

        Charge::create([
            'patient_id' => $course->patient_id,
            'source_type' => $dose->getMorphClass(),
            'source_id' => $dose->getKey(),
            'description' => "{$course->name}, dose {$dose->number}",
            'amount' => $amount,
            'date' => $dose->administered,
        ]);
    }

    public function moveDoseCharge(VaccineCourseDose $dose): void
    {
        $this->chargeFor($dose)->update(['date' => $dose->administered]);
    }

    public function fillMissingPrices(Vaccine $vaccine): void
    {
        if ($vaccine->price === null) {
            return;
        }

        $courseIds = VaccineCourse::query()->select('id')->where('vaccine_id', $vaccine->id);
        $doseIds = VaccineCourseDose::query()->select('id')->whereIn('course_id', $courseIds);
        $charges = Charge::query()
            ->whereNull('amount')
            ->where('source_type', (new VaccineCourseDose)->getMorphClass())
            ->whereIn('source_id', $doseIds);
        $amount = round($vaccine->price, 2);

        if ($amount <= 0) {
            $charges->delete();

            return;
        }

        $charges->update(['amount' => $amount]);
    }

    /** @return array{not_invoiced_total: float, charges: list<array<string, mixed>>} */
    public function patientSummary(Patient $patient): array
    {
        $charges = $patient->charges()->latest('date')->latest('id')->get();

        return [
            'not_invoiced_total' => round((float) $charges->sum('amount'), 2),
            'charges' => $charges->map(fn (Charge $charge) => [
                'id' => $charge->id,
                'visit_id' => $charge->visit_id,
                'source' => $charge->source_type,
                'description' => $charge->description,
                'amount' => $charge->amount === null ? null : (float) $charge->amount,
                'date' => $charge->date->toDateString(),
            ])->all(),
        ];
    }

    /** @return Builder<Charge> */
    private function chargeFor(Consultation|MedicineDispensing|ParaClinicRequest|VaccineCourseDose $source): Builder
    {
        return Charge::query()
            ->where('source_type', $source->getMorphClass())
            ->where('source_id', $source->getKey());
    }

    /** @return array{description: string, amount: float, date: string} */
    private function chargeDetails(Consultation|MedicineDispensing|ParaClinicRequest $source): array
    {
        return match (true) {
            $source instanceof Consultation => [
                'description' => 'Consultation fee',
                'amount' => (float) $source->fee,
                'date' => $this->clinicDate($source->created_at),
            ],
            $source instanceof MedicineDispensing => $this->dispensingDetails($source),
            $source instanceof ParaClinicRequest => [
                'description' => $source->tests()->orderBy('id')->pluck('test_name')->implode(', '),
                'amount' => round((float) $source->fee, 2),
                'date' => substr($source->request_date, 0, 10),
            ],
        };
    }

    /** @return array{description: string, amount: float, date: string} */
    private function dispensingDetails(MedicineDispensing $dispensing): array
    {
        $medicine = $dispensing->medicine()->withTrashed()->firstOrFail();
        $quantity = (float) $dispensing->quantity;

        return [
            'description' => trim("{$medicine->name} {$medicine->strength}")." × {$quantity}",
            'amount' => round($quantity * (float) $medicine->unit_price, 2),
            'date' => $this->clinicDate($dispensing->dispensed_at),
        ];
    }

    private function clinicDate(CarbonInterface $date): string
    {
        return $date->copy()->setTimezone(config('app.clinic_timezone'))->toDateString();
    }
}
