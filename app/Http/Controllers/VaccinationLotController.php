<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccineLotRequest;
use App\Http\Requests\UpdateVaccineLotRequest;
use App\Models\Vaccine;
use App\Models\VaccineLot;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class VaccinationLotController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('vaccination/inventory', [
            'lots' => VaccineLot::query()
                ->with('vaccine')
                ->when($search, fn ($query) => $query
                    ->where('lot_number', 'like', "%{$search}%")
                    ->orWhereHas('vaccine', fn ($vaccineQuery) => $vaccineQuery->where('name', 'like', "%{$search}%")))
                ->orderBy('expiry_date')
                ->latest('id')
                ->paginate(20)
                ->withQueryString()
                ->through(fn (VaccineLot $lot) => [
                    'id' => $lot->id,
                    'vaccine' => $lot->vaccine ? ['id' => $lot->vaccine->id, 'name' => $lot->vaccine->name] : null,
                    'lot_number' => $lot->lot_number,
                    'expiry_date' => $lot->expiry_date?->toDateString(),
                    'received_quantity' => $lot->received_quantity,
                    'used_quantity' => $lot->used_quantity,
                    'remaining_quantity' => $lot->remaining_quantity,
                    'unit_cost' => $lot->unit_cost !== null ? (float) $lot->unit_cost : null,
                    'received_at' => $lot->received_at?->toDateString(),
                    'is_active' => $lot->is_active,
                    'notes' => $lot->notes,
                ]),
            'search' => $search,
            'vaccines' => Vaccine::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreVaccineLotRequest $request): RedirectResponse
    {
        VaccineLot::create([
            ...$request->validated(),
            'used_quantity' => 0,
            'created_by' => auth()->id(),
        ]);

        return redirect()->route('vaccination.inventory.index')
            ->with('success', 'Vaccine lot created successfully');
    }

    public function update(UpdateVaccineLotRequest $request, VaccineLot $lot): RedirectResponse
    {
        $lot->update($request->validated());

        return redirect()->route('vaccination.inventory.index')
            ->with('success', 'Vaccine lot updated successfully');
    }

    public function destroy(VaccineLot $lot): RedirectResponse
    {
        if ($lot->used_quantity > 0) {
            return back()->with('error', 'This lot has already been used and cannot be deleted.');
        }

        $lot->delete();

        return redirect()->route('vaccination.inventory.index')
            ->with('success', 'Vaccine lot deleted successfully');
    }
}
