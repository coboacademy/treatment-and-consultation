<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicationRouteRequest;
use App\Http\Requests\UpdateMedicationRouteRequest;
use App\Models\MedicationRoute;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MedicationRouteController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('routes/index', [
            'medicationRoutes' => MedicationRoute::latest()
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreMedicationRouteRequest $request): RedirectResponse
    {
        MedicationRoute::create($request->validated());

        return redirect()->route('routes.index')
            ->with('success', 'Route created successfully');
    }

    public function update(UpdateMedicationRouteRequest $request, MedicationRoute $medicationRoute): RedirectResponse
    {
        $medicationRoute->update($request->validated());

        return redirect()->route('routes.index')
            ->with('success', 'Route updated successfully');
    }

    public function destroy(MedicationRoute $medicationRoute): RedirectResponse
    {
        $medicationRoute->delete();

        return redirect()->route('routes.index')
            ->with('success', 'Route deleted successfully');
    }
}
