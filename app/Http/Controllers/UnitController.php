<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUnitRequest;
use App\Http\Requests\UpdateUnitRequest;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UnitController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('units/index', [
            'units' => Unit::latest()
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreUnitRequest $request): RedirectResponse
    {
        Unit::create($request->validated());

        return redirect()->route('settings.units.index')
            ->with('success', 'Unit created successfully');
    }

    public function update(UpdateUnitRequest $request, Unit $unit): RedirectResponse
    {
        $unit->update($request->validated());

        return redirect()->route('settings.units.index')
            ->with('success', 'Unit updated successfully');
    }

    public function destroy(Unit $unit): RedirectResponse
    {
        if (! $unit->deleteIfNotInStock()) {
            return redirect()->route('settings.units.index')
                ->with('error', 'This unit is used by a medicine with stock history and cannot be deleted.');
        }

        return redirect()->route('settings.units.index')
            ->with('success', 'Unit deleted successfully');
    }
}
