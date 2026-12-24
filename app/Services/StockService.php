<?php

namespace App\Services;

use App\Enums\StockAdjustmentReason;
use App\Enums\StockMovementType;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\MedicineDispensing;
use App\Models\Purchase;
use App\Models\PurchaseLine;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class StockService
{
    /** @param  array{quantity: float|string, expiry_date: string, batch_number?: ?string, unit_cost?: float|string|null}  $details */
    public function addOpeningStock(Medicine $medicine, array $details, User $user): void
    {
        DB::transaction(function () use ($medicine, $details, $user) {
            $batch = $medicine->batches()->create($details);

            $this->move($batch, StockMovementType::Opening, (float) $details['quantity'], $user);
        });
    }

    /** @param  array{supplier_id: int, received_date: string, invoice_number?: ?string, notes?: ?string, lines: list<array{medicine_id: int, packs: int, units_per_pack: float|string, cost_per_pack: float|string, expiry_date: string, batch_number?: ?string}>}  $details */
    public function receivePurchase(array $details, User $user): Purchase
    {
        return DB::transaction(function () use ($details, $user) {
            $lines = collect($details['lines'])->map(fn (array $line) => [
                'batch' => Arr::only($line, ['medicine_id', 'expiry_date', 'batch_number']),
                'purchase_line' => new PurchaseLine(Arr::only($line, ['packs', 'units_per_pack', 'cost_per_pack'])),
            ]);

            $purchase = new Purchase(Arr::except($details, 'lines'));
            $purchase->total = round($lines->sum(fn (array $line) => $line['purchase_line']->total()), 2);
            $purchase->createdBy()->associate($user);
            $purchase->save();

            $medicines = Medicine::findOrFail($lines->pluck('batch.medicine_id')->unique()->all())->keyBy('id');

            foreach ($lines as ['batch' => $batchDetails, 'purchase_line' => $line]) {
                $batch = $medicines[$batchDetails['medicine_id']]->batches()->create([
                    ...Arr::except($batchDetails, 'medicine_id'),
                    'unit_cost' => $line->unitCost(),
                ]);

                $line->batch()->associate($batch);
                $purchase->lines()->save($line);

                $this->move($batch, StockMovementType::Purchase, $line->quantity(), $user, $purchase);
            }

            return $purchase;
        });
    }

    public function voidPurchase(Purchase $purchase, User $user, string $reason): void
    {
        DB::transaction(function () use ($purchase, $user, $reason) {
            $isVoided = Purchase::query()
                ->whereKey($purchase->getKey())
                ->whereNull('voided_at')
                ->update(['voided_by' => $user->getKey(), 'voided_at' => now(), 'void_reason' => $reason]);

            if (! $isVoided) {
                throw ValidationException::withMessages(['reason' => 'This purchase is already void.']);
            }

            $batches = MedicineBatch::query()
                ->whereIn('id', $purchase->lines()->select('medicine_batch_id'))
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($this->isStockUsed($batches)) {
                throw ValidationException::withMessages([
                    'reason' => 'Some stock from this purchase has been dispensed or adjusted, so it cannot be voided. Use a stock adjustment instead.',
                ]);
            }

            foreach ($batches as $batch) {
                $this->move($batch, StockMovementType::PurchaseVoid, -$batch->remaining_quantity, $user, $purchase);
            }
        });
    }

    public function dispense(MedicineDispensing $dispensing, User $user): bool
    {
        $needed = (float) $dispensing->quantity;
        $batches = MedicineBatch::query()
            ->where('medicine_id', $dispensing->medicine_id)
            ->where('remaining_quantity', '>', 0)
            ->usable()
            ->firstToExpire()
            ->lockForUpdate()
            ->get();

        foreach ($batches as $batch) {
            $taken = min($needed, $batch->remaining_quantity);

            $this->move($batch, StockMovementType::Dispensing, -$taken, $user, $dispensing);

            $needed = round($needed - $taken, 2);

            if ($needed <= 0) {
                return true;
            }
        }

        return false;
    }

    public function returnDispensed(MedicineDispensing $dispensing, User $user): void
    {
        $movements = StockMovement::query()
            ->with('batch')
            ->where('source_type', $dispensing->getMorphClass())
            ->where('source_id', $dispensing->getKey())
            ->where('type', StockMovementType::Dispensing)
            ->orderBy('id')
            ->get();

        foreach ($movements as $movement) {
            $this->move($movement->batch, StockMovementType::DispensingReturn, -$movement->quantity, $user, $dispensing);
        }
    }

    public function adjust(MedicineBatch $batch, float $quantity, StockAdjustmentReason $reason, ?string $note, User $user): bool
    {
        return DB::transaction(function () use ($batch, $quantity, $reason, $note, $user) {
            if (! $this->changeRemaining($batch, $quantity)) {
                return false;
            }

            $batch->movements()->create([
                'type' => StockMovementType::Adjustment,
                'quantity' => $quantity,
                'reason' => $reason,
                'note' => $note,
                'user_id' => $user->getKey(),
            ]);

            return true;
        });
    }

    /** @param  Collection<int, MedicineBatch>  $batches */
    private function isStockUsed(Collection $batches): bool
    {
        return StockMovement::query()
            ->whereIn('medicine_batch_id', $batches->modelKeys())
            ->where('type', '!=', StockMovementType::Purchase)
            ->groupBy('medicine_batch_id')
            ->groupByRaw('type = ?', [StockMovementType::Adjustment->value])
            ->havingRaw('round(sum(quantity), 2) < 0')
            ->exists();
    }

    private function move(MedicineBatch $batch, StockMovementType $type, float $quantity, User $user, ?Model $source = null): void
    {
        if (! $this->changeRemaining($batch, $quantity)) {
            throw new RuntimeException("Batch {$batch->getKey()} cannot go below 0.");
        }

        $batch->movements()->create([
            'type' => $type,
            'quantity' => $quantity,
            'source_type' => $source?->getMorphClass(),
            'source_id' => $source?->getKey(),
            'user_id' => $user->getKey(),
        ]);
    }

    private function changeRemaining(MedicineBatch $batch, float $quantity): bool
    {
        $newQuantity = sprintf('round(remaining_quantity + %.2F, 2)', $quantity);

        return MedicineBatch::query()
            ->whereKey($batch->getKey())
            ->whereRaw("$newQuantity >= 0")
            ->update(['remaining_quantity' => DB::raw($newQuantity)]) > 0;
    }
}
