<?php

namespace App\Services;

use App\Enums\StockMovementType;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\MedicineDispensing;
use App\Models\StockMovement;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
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

    private function move(MedicineBatch $batch, StockMovementType $type, float $quantity, User $user, ?Model $source = null): void
    {
        $newQuantity = sprintf('round(remaining_quantity + %.2F, 2)', $quantity);

        $isMoved = MedicineBatch::query()
            ->whereKey($batch->getKey())
            ->whereRaw("$newQuantity >= 0")
            ->update(['remaining_quantity' => DB::raw($newQuantity)]) > 0;

        if (! $isMoved) {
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
}
