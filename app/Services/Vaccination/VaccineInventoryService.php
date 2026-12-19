<?php

namespace App\Services\Vaccination;

use App\Models\Vaccine;
use App\Models\VaccineLot;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

class VaccineInventoryService
{
    public function usableLots(Vaccine $vaccine): Collection
    {
        return VaccineLot::query()
            ->where('vaccine_id', $vaccine->id)
            ->usable()
            ->orderBy('expiry_date')
            ->orderBy('id')
            ->get();
    }

    public function receive(array $data): VaccineLot
    {
        return VaccineLot::create([
            'vaccine_id' => $data['vaccine_id'],
            'lot_number' => $data['lot_number'],
            'expiry_date' => $data['expiry_date'],
            'received_quantity' => $data['received_quantity'],
            'used_quantity' => 0,
            'unit_cost' => $data['unit_cost'] ?? null,
            'received_at' => $data['received_at'] ?? now()->toDateString(),
            'is_active' => $data['is_active'] ?? true,
            'notes' => $data['notes'] ?? null,
            'created_by' => auth()->id(),
        ]);
    }

    public function deduct(VaccineLot $lot, int $quantity = 1): VaccineLot
    {
        $locked = VaccineLot::query()->lockForUpdate()->findOrFail($lot->id);

        if (! $locked->is_active) {
            throw ValidationException::withMessages([
                'vaccine_lot_id' => 'This vaccine lot is inactive.',
            ]);
        }

        if ($locked->expiry_date->lt(now()->startOfDay())) {
            throw ValidationException::withMessages([
                'vaccine_lot_id' => 'This vaccine lot has expired.',
            ]);
        }

        if ($locked->remaining_quantity < $quantity) {
            throw ValidationException::withMessages([
                'vaccine_lot_id' => 'This vaccine lot does not have enough remaining stock.',
            ]);
        }

        $locked->increment('used_quantity', $quantity);

        return $locked->refresh();
    }
}
