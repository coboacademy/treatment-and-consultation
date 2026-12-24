<?php

namespace App\Services;

use App\Models\Charge;
use App\Models\Consultation;
use App\Models\Invoice;
use App\Models\InvoiceLine;
use App\Models\MedicineDispensing;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\Payment;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Models\VaccineCourseDose;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BillingService
{
    public function syncCharge(Consultation|MedicineDispensing|ParaClinicRequest $source, float $previousFee = 0): void
    {
        $charge = $this->chargeFor($source)->first();
        $wasRecordedBeforeCharges = ! $charge && $previousFee > 0;

        if ($wasRecordedBeforeCharges || $charge?->invoice_id) {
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
        $this->chargeFor($source)->whereNull('invoice_id')->delete();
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

    /** @param  list<int|string>  $chargeIds */
    public function createInvoice(Patient $patient, User $creator, array $chargeIds, float $discount, ?string $discountReason): Invoice
    {
        return DB::transaction(function () use ($patient, $creator, $chargeIds, $discount, $discountReason) {
            $date = $this->clinicDate(now());
            $number = $this->nextInvoiceNumber((int) substr($date, 0, 4));
            $charges = $patient->charges()
                ->whereKey($chargeIds)
                ->whereNull('invoice_id')
                ->orderBy('date')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($charges->isEmpty() || $charges->count() !== count($chargeIds)) {
                throw ValidationException::withMessages([
                    'charge_ids' => 'Some of these charges can no longer be invoiced. Close this form and try again.',
                ]);
            }

            if ($charges->contains(fn (Charge $charge) => $charge->amount === null)) {
                throw ValidationException::withMessages([
                    'charge_ids' => 'A charge with a missing price cannot be invoiced.',
                ]);
            }

            $subtotal = round((float) $charges->sum('amount'), 2);

            if ($discount > $subtotal) {
                throw ValidationException::withMessages([
                    'discount' => 'The discount cannot exceed the subtotal.',
                ]);
            }

            $invoice = $patient->invoices()->create([
                'number' => $number,
                'date' => $date,
                'discount' => $discount,
                'discount_reason' => $discount > 0 ? $discountReason : null,
                'total' => round($subtotal - $discount, 2),
                'created_by' => $creator->id,
            ]);

            $invoice->lines()->createMany($charges->map(fn (Charge $charge) => [
                'charge_id' => $charge->id,
                'description' => $charge->description,
                'amount' => $charge->amount,
                'date' => $charge->date,
            ]));

            Charge::whereKey($charges->modelKeys())->update(['invoice_id' => $invoice->id]);

            return $invoice;
        });
    }

    /** @param  array{amount: int|float|string, method: string, date: string}  $details */
    public function recordPayment(Invoice $invoice, User $receiver, array $details): Payment
    {
        return DB::transaction(function () use ($invoice, $receiver, $details) {
            $this->lockInvoice($invoice);
            $balance = $this->balance($invoice->load('payments'));

            if ((float) $details['amount'] > $balance) {
                throw ValidationException::withMessages([
                    'amount' => sprintf('The amount cannot exceed the balance of $%.2f.', $balance),
                ]);
            }

            return $invoice->payments()->create([...$details, 'received_by' => $receiver->id]);
        });
    }

    /**
     * @return array{
     *     today: string,
     *     not_invoiced_total: float,
     *     unpaid_balance: float,
     *     charges: list<array<string, mixed>>,
     *     invoices: list<array<string, mixed>>
     * }
     */
    public function patientSummary(Patient $patient): array
    {
        $charges = $patient->charges()->whereNull('invoice_id')->latest('date')->latest('id')->get();
        $invoices = $patient->invoices()
            ->with(['createdBy', 'lines', 'payments.receivedBy'])
            ->latest('id')
            ->get();

        return [
            'today' => $this->clinicDate(now()),
            'unpaid_balance' => round($invoices->sum(fn (Invoice $invoice) => $this->balance($invoice)), 2),
            'invoices' => $invoices->map(fn (Invoice $invoice) => $this->invoiceDetails($invoice))->all(),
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

    private function nextInvoiceNumber(int $year): string
    {
        $sequence = DB::table('invoice_sequences')->where('year', $year);

        DB::table('invoice_sequences')->insertOrIgnore(['year' => $year, 'last_number' => 0]);
        $sequence->increment('last_number');

        return sprintf('INV-%d-%05d', $year, $sequence->value('last_number'));
    }

    private function lockInvoice(Invoice $invoice): void
    {
        Invoice::whereKey($invoice->id)->update(['updated_at' => now()]);
    }

    private function balance(Invoice $invoice): float
    {
        return round((float) $invoice->total - (float) $invoice->payments->sum('amount'), 2);
    }

    private function status(Invoice $invoice): string
    {
        return match (true) {
            $this->balance($invoice) <= 0 => 'Paid',
            $invoice->payments->isNotEmpty() => 'Partial',
            default => 'Unpaid',
        };
    }

    /** @return array<string, mixed> */
    private function invoiceDetails(Invoice $invoice): array
    {
        return [
            'id' => $invoice->id,
            'number' => $invoice->number,
            'date' => $invoice->date->toDateString(),
            'status' => $this->status($invoice),
            'subtotal' => round((float) $invoice->lines->sum('amount'), 2),
            'discount' => (float) $invoice->discount,
            'discount_reason' => $invoice->discount_reason,
            'total' => (float) $invoice->total,
            'balance' => $this->balance($invoice),
            'created_by' => $invoice->createdBy->name,
            'lines' => $invoice->lines->map(fn (InvoiceLine $line) => [
                'id' => $line->id,
                'description' => $line->description,
                'amount' => (float) $line->amount,
                'date' => $line->date->toDateString(),
            ])->all(),
            'payments' => $invoice->payments->map(fn (Payment $payment) => [
                'id' => $payment->id,
                'amount' => (float) $payment->amount,
                'method' => $payment->method->value,
                'date' => $payment->date->toDateString(),
                'received_by' => $payment->receivedBy->name,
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
