<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccineRequest;
use App\Http\Requests\UpdateVaccineRequest;
use App\Models\Vaccine;
use App\Services\BillingService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class VaccineController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('vaccines/index', [
            'vaccines' => Vaccine::latest()
                ->with('ageRules')
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreVaccineRequest $request): RedirectResponse
    {
        DB::transaction(function () use ($request) {
            $vaccine = Vaccine::create($request->safe()->except('age_rules'));
            $vaccine->syncAgeRules($request->validated('age_rules'));
        });

        return redirect()->route('vaccines.index')
            ->with('success', 'Vaccine created successfully');
    }

    public function update(UpdateVaccineRequest $request, Vaccine $vaccine, BillingService $billing): RedirectResponse
    {
        DB::transaction(function () use ($request, $vaccine, $billing) {
            $vaccine->update($request->safe()->except('age_rules'));
            $vaccine->syncAgeRules($request->validated('age_rules'));
            $billing->fillMissingPrices($vaccine);
        });

        return redirect()->route('vaccines.index')
            ->with('success', 'Vaccine updated successfully');
    }

    public function destroy(Vaccine $vaccine): RedirectResponse
    {
        if (! $vaccine->deleteIfUnused()) {
            return redirect()->route('vaccines.index')
                ->with('error', 'This vaccine is already used in other records and cannot be deleted.');
        }

        return redirect()->route('vaccines.index')
            ->with('success', 'Vaccine deleted successfully');
    }
}
