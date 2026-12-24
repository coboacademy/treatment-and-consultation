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
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class BillingService
{
    private const PAYMENT_WEEKS = 8;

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

    public function removeCharge(Consultation|MedicineDispensing|ParaClinicRequest $source, User $user): void
    {
        $this->ensureNotInvoiced($source, $user, 'invoice');
        $this->chargeFor($source)->delete();
    }

    public function ensureNotInvoiced(Consultation|MedicineDispensing|ParaClinicRequest $source, User $user, string $field): void
    {
        $this->chargeFor($source)->update(['updated_at' => now()]);
        $lock = $source->load('charge.invoice')->invoiceLock($user);

        if ($lock) {
            throw ValidationException::withMessages([$field => $lock]);
        }
    }

    public function isInvoiced(Consultation|MedicineDispensing|ParaClinicRequest $source): bool
    {
        return $this->chargeFor($source)->whereNotNull('invoice_id')->exists();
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
                ->whereNull('waived_at')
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

            if ($invoice->voided_at) {
                throw ValidationException::withMessages([
                    'amount' => 'This invoice is void and takes no payments.',
                ]);
            }

            $balance = $this->balance($invoice);

            if ((float) $details['amount'] > $balance) {
                throw ValidationException::withMessages([
                    'amount' => sprintf('The amount cannot exceed the balance of $%.2f.', $balance),
                ]);
            }

            return $invoice->payments()->create([...$details, 'received_by' => $receiver->id]);
        });
    }

    public function voidInvoice(Invoice $invoice, User $user, string $reason): void
    {
        DB::transaction(function () use ($invoice, $user, $reason) {
            $this->lockInvoice($invoice);

            if ($invoice->voided_at) {
                throw ValidationException::withMessages(['reason' => 'This invoice is already void.']);
            }

            if ($this->activePayments($invoice)->isNotEmpty()) {
                throw ValidationException::withMessages([
                    'reason' => 'Void the payments of this invoice first.',
                ]);
            }

            $invoice->forceFill($this->voidDetails($user, $reason))->save();
            Charge::where('invoice_id', $invoice->id)->update(['invoice_id' => null]);
        });
    }

    public function voidPayment(Invoice $invoice, Payment $payment, User $user, string $reason): void
    {
        DB::transaction(function () use ($invoice, $payment, $user, $reason) {
            $this->lockInvoice($invoice);

            $isVoided = $invoice->payments()
                ->whereKey($payment->id)
                ->whereNull('voided_at')
                ->update($this->voidDetails($user, $reason));

            if (! $isVoided) {
                throw ValidationException::withMessages(['reason' => 'This payment is already void.']);
            }
        });
    }

    public function waiveCharge(Charge $charge, User $user, string $reason): void
    {
        $isWaived = Charge::whereKey($charge->id)
            ->whereNull('invoice_id')
            ->whereNull('waived_at')
            ->update(['waived_by' => $user->id, 'waived_at' => now(), 'waive_reason' => $reason]);

        if (! $isWaived) {
            throw ValidationException::withMessages([
                'reason' => 'This charge is already invoiced or waived.',
            ]);
        }
    }

    public function restoreCharge(Charge $charge): void
    {
        Charge::whereKey($charge->id)
            ->update(['waived_by' => null, 'waived_at' => null, 'waive_reason' => null]);
    }

    /**
     * @return array{
     *     today: string,
     *     not_invoiced_total: float,
     *     unpaid_balance: float,
     *     charges: list<array<string, mixed>>,
     *     waived_charges: list<array<string, mixed>>,
     *     invoices: list<array<string, mixed>>
     * }
     */
    public function patientSummary(Patient $patient): array
    {
        [$waivedCharges, $charges] = $patient->charges()
            ->with('waivedBy')
            ->whereNull('invoice_id')
            ->latest('date')
            ->latest('id')
            ->get()
            ->partition(fn (Charge $charge) => $charge->waived_at !== null);
        $invoices = $patient->invoices()
            ->with(['createdBy', 'voidedBy', 'lines', 'payments.receivedBy', 'payments.voidedBy'])
            ->latest('id')
            ->get();

        return [
            'today' => $this->clinicDate(now()),
            'unpaid_balance' => round($invoices->sum(fn (Invoice $invoice) => $this->balance($invoice)), 2),
            'invoices' => $invoices->map(fn (Invoice $invoice) => $this->invoiceDetails($invoice))->all(),
            'not_invoiced_total' => round((float) $charges->sum('amount'), 2),
            'charges' => $charges->map(fn (Charge $charge) => $this->chargeSummary($charge))->values()->all(),
            'waived_charges' => $waivedCharges->map(fn (Charge $charge) => [
                ...$this->chargeSummary($charge),
                'waived' => $this->decision($charge->waivedBy, $charge->waived_at, $charge->waive_reason),
            ])->values()->all(),
        ];
    }

    /** @return array<string, mixed> */
    private function chargeSummary(Charge $charge): array
    {
        return [
            'id' => $charge->id,
            'visit_id' => $charge->visit_id,
            'source' => $charge->source_type,
            'description' => $charge->description,
            'amount' => $charge->amount === null ? null : (float) $charge->amount,
            'date' => $charge->date->toDateString(),
        ];
    }

    /** @return array{by: string, at: string, reason: string}|null */
    private function decision(?User $user, ?CarbonInterface $date, ?string $reason): ?array
    {
        return $date ? ['by' => $user->name, 'at' => $date->toISOString(), 'reason' => $reason] : null;
    }

    /** @return array{voided_by: int, voided_at: CarbonInterface, void_reason: string} */
    private function voidDetails(User $user, string $reason): array
    {
        return ['voided_by' => $user->id, 'voided_at' => now(), 'void_reason' => $reason];
    }

    private function nextInvoiceNumber(int $year): string
    {
        $sequence = DB::table('invoice_sequences')->where('year', $year);

        DB::table('invoice_sequences')->insertOrIgnore(['year' => $year, 'last_number' => 0]);
        $sequence->increment('last_number');

        return sprintf('INV-%d-%05d', $year, $sequence->value('last_number'));
    }

    /** @return list<array<string, mixed>> */
    public function unpaidInvoices(): array
    {
        return Invoice::query()
            ->with(['patient', 'payments'])
            ->whereHas('patient')
            ->whereNull('voided_at')
            ->where('total', '>', Payment::query()
                ->whereNull('voided_at')
                ->whereColumn('invoice_id', 'invoices.id')
                ->selectRaw('round(coalesce(sum(amount), 0), 2)'))
            ->orderBy('date')
            ->orderBy('id')
            ->get()
            ->map(fn (Invoice $invoice) => [
                'id' => $invoice->id,
                'number' => $invoice->number,
                'date' => $invoice->date->toDateString(),
                'status' => $this->status($invoice),
                'balance' => $this->balance($invoice),
                'patient' => $invoice->patient->only(Patient::NAME_FIELDS),
            ])
            ->all();
    }

    /** @return list<array{week_start: string, total: float}> */
    public function weeklyPayments(): array
    {
        $firstWeek = now(config('app.clinic_timezone'))->startOfWeek(CarbonInterface::MONDAY)->subWeeks(self::PAYMENT_WEEKS - 1);
        $payments = Payment::query()
            ->whereNull('voided_at')
            ->whereDate('date', '>=', $firstWeek->toDateString())
            ->get(['amount', 'date'])
            ->groupBy(fn (Payment $payment) => $payment->date->startOfWeek(CarbonInterface::MONDAY)->toDateString());

        return array_map(function (int $week) use ($firstWeek, $payments) {
            $weekStart = $firstWeek->copy()->addWeeks($week)->toDateString();

            return ['week_start' => $weekStart, 'total' => round((float) $payments->get($weekStart)?->sum('amount'), 2)];
        }, range(0, self::PAYMENT_WEEKS - 1));
    }

    private function lockInvoice(Invoice $invoice): void
    {
        Invoice::whereKey($invoice->id)->update(['updated_at' => now()]);
        $invoice->refresh();
    }

    /** @return Collection<int, Payment> */
    private function activePayments(Invoice $invoice): Collection
    {
        return $invoice->payments->whereNull('voided_at');
    }

    private function balance(Invoice $invoice): float
    {
        if ($invoice->voided_at) {
            return 0;
        }

        return round((float) $invoice->total - (float) $this->activePayments($invoice)->sum('amount'), 2);
    }

    private function status(Invoice $invoice): string
    {
        return match (true) {
            $invoice->voided_at !== null => 'Void',
            $this->balance($invoice) <= 0 => 'Paid',
            $this->activePayments($invoice)->isNotEmpty() => 'Partial',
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
            'created_by' => $invoice->createdBy?->name,
            'voided' => $this->decision($invoice->voidedBy, $invoice->voided_at, $invoice->void_reason),
            'lines' => $invoice->lines->map(fn (InvoiceLine $line) => [
                'id' => $line->id,
                'description' => $line->description,
                'amount' => (float) $line->amount,
                'date' => $line->date->toDateString(),
            ])->all(),
            'payments' => $invoice->payments->map(fn (Payment $payment) => [
                'id' => $payment->id,
                'amount' => (float) $payment->amount,
                'method' => $payment->method?->value,
                'date' => $payment->date->toDateString(),
                'received_by' => $payment->receivedBy?->name,
                'voided' => $this->decision($payment->voidedBy, $payment->voided_at, $payment->void_reason),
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
            'description' => "{$medicine->label} × {$quantity}",
            'amount' => round($quantity * (float) $medicine->unit_price, 2),
            'date' => $this->clinicDate($dispensing->dispensed_at),
        ];
    }

    private function clinicDate(CarbonInterface $date): string
    {
        return $date->copy()->setTimezone(config('app.clinic_timezone'))->toDateString();
    }
}
