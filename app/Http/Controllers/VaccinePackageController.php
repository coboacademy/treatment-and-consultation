<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccinePackageRequest;
use App\Http\Requests\UpdateVaccinePackageRequest;
use App\Models\Vaccine;
use App\Models\VaccinePackage;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class VaccinePackageController extends Controller
{
    public function index()
    {
        return Inertia::render('settings/vaccine-packages/index', [
            'packages' => VaccinePackage::query()
                ->with(['items.vaccine'])
                ->latest()
                ->get(),
            'vaccines' => Vaccine::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreVaccinePackageRequest $request)
    {
        DB::transaction(function () use ($request) {
            $package = VaccinePackage::create([
                'name' => $request->name,
                'description' => $request->description,
                'price' => $request->price,
                'validity_days' => $request->validity_days,
                'is_active' => $request->boolean('is_active', true),
                'created_by' => auth()->id(),
            ]);

            foreach ($request->items as $item) {
                $package->items()->create([
                    'vaccine_id' => $item['vaccine_id'],
                    'doses' => $item['doses'],
                ]);
            }
        });

        return back()->with('success', 'Vaccine package created.');
    }

    public function update(UpdateVaccinePackageRequest $request, VaccinePackage $package)
    {
        DB::transaction(function () use ($request, $package) {
            $package->update([
                'name' => $request->name,
                'description' => $request->description,
                'price' => $request->price,
                'validity_days' => $request->validity_days,
                'is_active' => $request->boolean('is_active', true),
            ]);

            $package->items()->delete();

            foreach ($request->items as $item) {
                $package->items()->create([
                    'vaccine_id' => $item['vaccine_id'],
                    'doses' => $item['doses'],
                ]);
            }
        });

        return back()->with('success', 'Vaccine package updated.');
    }

    public function destroy(VaccinePackage $package)
    {
        if ($package->patientPackages()->exists()) {
            return back()->with('error', 'This package has patient subscriptions and cannot be deleted.');
        }

        $package->delete();

        return back()->with('success', 'Vaccine package deleted.');
    }
}
