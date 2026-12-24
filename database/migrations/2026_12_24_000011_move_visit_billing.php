<?php

use Carbon\Carbon;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Query\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            foreach (DB::table('visits')->orderBy('id')->get() as $visit) {
                $this->moveVisit($visit);
            }
        });
    }

    public function down(): void
    {
        DB::transaction(function () {
            $this->ensureNothingChangedSinceTheMove();

            $invoiceIds = $this->movedInvoices()->pluck('id');

            foreach ($invoiceIds->chunk(500) as $ids) {
                DB::table('charges')->whereIn('invoice_id', $ids)->update(['invoice_id' => null]);
                DB::table('invoice_lines')->whereIn('invoice_id', $ids)->delete();
                DB::table('payments')->whereIn('invoice_id', $ids)->delete();
                DB::table('invoices')->whereIn('id', $ids)->delete();
            }

            DB::table('charges')->where('is_moved', true)->delete();
        });
    }

    private function moveVisit(object $visit): void
    {
        $charges = $this->services($visit)
            ->filter(fn (array $service) => $service['amount'] > 0)
            ->map(fn (array $service) => $this->findOrCreateCharge($visit, $service))
            ->filter(fn (object $charge) => $charge->invoice_id === null && $charge->waived_at === null)
            ->sortBy([['date', 'asc'], ['id', 'asc']])
            ->values();
        $paidAmount = round((float) $visit->paid_amount, 2);

        if ($paidAmount <= 0) {
            return;
        }

        $date = $this->clinicDate($visit->payment_date ?? $visit->created_at);
        $chargesTotal = round((float) $charges->sum('amount'), 2);
        $adjustment = max(0, round($paidAmount - $chargesTotal, 2));
        $timestamps = ['created_at' => now(), 'updated_at' => now()];

        $invoiceId = DB::table('invoices')->insertGetId([
            'patient_id' => $visit->patient_id,
            'number' => $this->nextInvoiceNumber((int) substr($date, 0, 4)),
            'date' => $date,
            'total' => round($chargesTotal + $adjustment, 2),
            'created_by' => null,
            ...$timestamps,
        ]);

        foreach ($charges as $charge) {
            DB::table('invoice_lines')->insert([
                'invoice_id' => $invoiceId,
                'charge_id' => $charge->id,
                'description' => $charge->description,
                'amount' => $charge->amount,
                'date' => substr($charge->date, 0, 10),
                ...$timestamps,
            ]);
            DB::table('charges')->where('id', $charge->id)->update(['invoice_id' => $invoiceId]);
        }

        if ($adjustment > 0) {
            DB::table('invoice_lines')->insert([
                'invoice_id' => $invoiceId,
                'charge_id' => null,
                'description' => 'Earlier billing adjustment',
                'amount' => $adjustment,
                'date' => $date,
                ...$timestamps,
            ]);
        }

        DB::table('payments')->insert([
            'invoice_id' => $invoiceId,
            'amount' => $paidAmount,
            'method' => null,
            'date' => $date,
            'received_by' => null,
            ...$timestamps,
        ]);
    }

    /** @param  array{source_type: string, source_id: int, description: string, amount: float, date: string}  $service */
    private function findOrCreateCharge(object $visit, array $service): object
    {
        $charge = DB::table('charges')
            ->where('source_type', $service['source_type'])
            ->where('source_id', $service['source_id'])
            ->first();

        if ($charge) {
            return $charge;
        }

        $id = DB::table('charges')->insertGetId([
            'patient_id' => $visit->patient_id,
            'visit_id' => $visit->id,
            ...$service,
            'is_moved' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return DB::table('charges')->find($id);
    }

    /** @return Collection<int, array{source_type: string, source_id: int, description: string, amount: float, date: string}> */
    private function services(object $visit): Collection
    {
        return collect()
            ->concat($this->consultations($visit))
            ->concat($this->dispensings($visit))
            ->concat($this->paraClinicRequests($visit))
            ->concat($this->vaccinations($visit))
            ->concat($this->packages($visit))
            ->concat($this->outcomes($visit));
    }

    private function consultations(object $visit): Collection
    {
        return DB::table('consultations')->where('visit_id', $visit->id)->get()
            ->map(fn (object $row) => $this->service(
                'consultation', $row->id, 'Consultation fee', $row->fee,
                $this->clinicDate($row->created_at ?? $visit->created_at),
            ));
    }

    private function dispensings(object $visit): Collection
    {
        return DB::table('medicine_dispensings')
            ->join('medicines', 'medicines.id', '=', 'medicine_dispensings.medicine_id')
            ->where('visit_id', $visit->id)
            ->get(['medicine_dispensings.*', 'medicines.name', 'medicines.strength', 'medicines.unit_price'])
            ->map(fn (object $row) => $this->service(
                'medicine_dispensing', $row->id,
                trim("{$row->name} {$row->strength}").' × '.(float) $row->quantity,
                (float) $row->quantity * (float) $row->unit_price,
                $this->clinicDate($row->dispensed_at),
            ));
    }

    private function paraClinicRequests(object $visit): Collection
    {
        return DB::table('para_clinic_requests')->where('visit_id', $visit->id)->whereNull('deleted_at')->get()
            ->map(fn (object $row) => $this->service(
                'para_clinic_request', $row->id,
                DB::table('para_clinic_request_tests')->where('para_clinic_request_id', $row->id)
                    ->orderBy('id')->pluck('test_name')->implode(', ') ?: "Para clinic request {$row->request_number}",
                $row->fee, substr($row->request_date, 0, 10),
            ));
    }

    private function vaccinations(object $visit): Collection
    {
        return DB::table('patient_vaccinations')
            ->join('vaccines', 'vaccines.id', '=', 'patient_vaccinations.vaccine_id')
            ->where('visit_id', $visit->id)
            ->get(['patient_vaccinations.*', 'vaccines.name'])
            ->map(fn (object $row) => $this->service(
                'patient_vaccination', $row->id, "{$row->name}, dose {$row->dose_number}", $row->fee,
                substr($row->administered_date, 0, 10),
            ));
    }

    private function packages(object $visit): Collection
    {
        return DB::table('patient_vaccine_packages')
            ->join('vaccine_packages', 'vaccine_packages.id', '=', 'patient_vaccine_packages.vaccine_package_id')
            ->where('purchase_visit_id', $visit->id)
            ->get(['patient_vaccine_packages.*', 'vaccine_packages.name'])
            ->map(fn (object $row) => $this->service(
                'patient_vaccine_package', $row->id, "Vaccine package: {$row->name}", $row->amount_paid,
                $this->clinicDate($row->purchased_at ?? $visit->created_at),
            ));
    }

    private function outcomes(object $visit): Collection
    {
        return DB::table('vaccination_visit_outcomes')->where('visit_id', $visit->id)->get()
            ->map(fn (object $row) => $this->service(
                'vaccination_visit_outcome', $row->id, 'Vaccination visit fee', $row->fee,
                $this->clinicDate($row->created_at ?? $visit->created_at),
            ));
    }

    /** @return array{source_type: string, source_id: int, description: string, amount: float, date: string} */
    private function service(string $type, int $id, string $description, int|float|string|null $amount, string $date): array
    {
        return [
            'source_type' => $type,
            'source_id' => $id,
            'description' => $description,
            'amount' => round((float) $amount, 2),
            'date' => $date,
        ];
    }

    private function nextInvoiceNumber(int $year): string
    {
        $sequence = DB::table('invoice_sequences')->where('year', $year);

        DB::table('invoice_sequences')->insertOrIgnore(['year' => $year, 'last_number' => 0]);
        $sequence->increment('last_number');

        return sprintf('INV-%d-%05d', $year, $sequence->value('last_number'));
    }

    private function clinicDate(string $date): string
    {
        return Carbon::parse($date, 'UTC')->setTimezone(config('app.clinic_timezone'))->toDateString();
    }

    private function movedInvoices(): Builder
    {
        return DB::table('invoices')->whereNull('created_by');
    }

    private function ensureNothingChangedSinceTheMove(): void
    {
        $movedPayments = DB::table('payments')->whereIn('invoice_id', $this->movedInvoices()->select('id'));
        $movedCharges = DB::table('charges')->where('is_moved', true);
        $isChanged = $this->movedInvoices()->whereNotNull('voided_at')->exists()
            || (clone $movedPayments)->whereNotNull('received_by')->exists()
            || (clone $movedPayments)->whereNotNull('voided_at')->exists()
            || (clone $movedCharges)->whereNotNull('waived_at')->exists()
            || (clone $movedCharges)->whereIn(
                'invoice_id',
                DB::table('invoices')->select('id')->whereNotNull('created_by'),
            )->exists();

        if ($isChanged) {
            throw new RuntimeException('Moved visit billing has been paid, voided, waived or invoiced since the move. Restore a database backup instead of rolling back.');
        }
    }
};
