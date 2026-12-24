<?php

namespace App\Services\Vaccination;

use App\Models\Patient;
use App\Models\PatientVaccination;
use App\Models\PatientVaccinePackage;
use App\Models\PatientVaccinePackageItem;
use App\Models\Vaccine;
use App\Models\VaccinePackage;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class VaccinePackageService
{
    public function activeCoverage(Patient $patient, Vaccine $vaccine): ?array
    {
        $subscription = PatientVaccinePackage::query()
            ->where('patient_id', $patient->id)
            ->where('status', 'active')
            ->where(function ($query) {
                $query->whereNull('expires_at')
                    ->orWhereDate('expires_at', '>=', now()->toDateString());
            })
            ->whereHas('items', function ($query) use ($vaccine) {
                $query->where('vaccine_id', $vaccine->id)
                    ->whereColumn('doses_used', '<', 'doses_total');
            })
            ->with([
                'package',
                'items' => fn ($query) => $query->where('vaccine_id', $vaccine->id),
            ])
            ->latest('id')
            ->first();

        if (! $subscription) {
            return null;
        }

        $item = $subscription->items->first();

        if (! $item) {
            return null;
        }

        return [
            'subscription' => $subscription,
            'item' => $item,
            'remaining_doses' => $item->remaining_doses,
            'package_name' => $subscription->package?->name,
        ];
    }

    public function purchase(
        Patient $patient,
        VaccinePackage $package,
        ?int $visitId = null,
        ?float $amountPaid = null,
    ): PatientVaccinePackage {
        return DB::transaction(function () use ($patient, $package, $visitId, $amountPaid) {
            $subscription = PatientVaccinePackage::create([
                'patient_id' => $patient->id,
                'vaccine_package_id' => $package->id,
                'purchase_visit_id' => $visitId,
                'amount_paid' => $amountPaid ?? $package->price,
                'purchased_at' => now(),
                'expires_at' => $package->validity_days
                    ? now()->addDays($package->validity_days)->toDateString()
                    : null,
                'status' => 'active',
            ]);

            foreach ($package->items()->get() as $packageItem) {
                $subscription->items()->create([
                    'vaccine_id' => $packageItem->vaccine_id,
                    'doses_total' => $packageItem->doses,
                    'doses_used' => 0,
                ]);
            }

            return $subscription->load('items', 'package');
        });
    }

    public function redeem(PatientVaccinePackageItem $item, PatientVaccination $vaccination, ?int $userId = null): PatientVaccinePackageItem
    {
        $lockedItem = PatientVaccinePackageItem::query()->lockForUpdate()->findOrFail($item->id);

        if ($lockedItem->remaining_doses < 1) {
            throw ValidationException::withMessages([
                'package' => 'This package has no remaining doses for the selected vaccine.',
            ]);
        }

        $lockedItem->increment('doses_used');

        $lockedItem->redemptions()->create([
            'patient_vaccination_id' => $vaccination->id,
            'redeemed_at' => now(),
            'redeemed_by' => $userId,
        ]);

        $subscription = $lockedItem->patientPackage()->with('items')->first();

        if ($subscription && $subscription->items->every(fn ($packageItem) => $packageItem->remaining_doses <= 0)) {
            $subscription->update(['status' => 'exhausted']);
        }

        return $lockedItem->refresh();
    }
}
