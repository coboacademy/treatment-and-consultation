<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccinePackageRequest;
use App\Http\Requests\UpdateVaccinePackageRequest;
use App\Models\Vaccine;
use App\Models\VaccinePackage;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VaccinePackageController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('settings/vaccine-packages/index', [
            'packages' => VaccinePackage::latest()
                ->latest('id')
                ->with('items.vaccine')
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
            'vaccines' => Vaccine::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreVaccinePackageRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            $package = VaccinePackage::create([
                ...$request->safe()->except('items'),
                'is_active' => $request->safe()->boolean('is_active', true),
                'created_by' => auth()->id(),
            ]);
            $package->syncItems($request->validated('items'));
        });

        return redirect()->route('settings.vaccine-packages.index')
            ->with('success', 'Vaccine package created successfully');
    }

    public function update(UpdateVaccinePackageRequest $request, VaccinePackage $package): RedirectResponse
    {
        DB::transaction(function () use ($request, $package) {
            $package->update([
                ...$request->safe()->except('items'),
                'is_active' => $request->safe()->boolean('is_active', true),
            ]);
            $package->syncItems($request->validated('items'));
        });

        return redirect()->route('settings.vaccine-packages.index')
            ->with('success', 'Vaccine package updated successfully');
    }

    public function destroy(VaccinePackage $package): RedirectResponse
    {
        if ($package->patientPackages()->exists()) {
            return back()->with('error', 'This package has patient subscriptions and cannot be deleted.');
        }

        $package->delete();

        return redirect()->route('settings.vaccine-packages.index')
            ->with('success', 'Vaccine package deleted successfully');
    }
}
