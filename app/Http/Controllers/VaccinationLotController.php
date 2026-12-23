<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreVaccineLotRequest;
use App\Http\Requests\UpdateVaccineLotRequest;
use App\Models\Vaccine;
use App\Models\VaccineLot;
use Illuminate\Http\Request;
use Inertia\Inertia;

class VaccinationLotController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->query('search'));

        return Inertia::render('vaccination/inventory', [
            'search' => $search,
            'lots' => VaccineLot::query()
                ->with('vaccine')
                ->when($search, fn ($query) => $query
                    ->where('lot_number', 'like', "%{$search}%")
                    ->orWhereHas('vaccine', fn ($vaccineQuery) => $vaccineQuery->where('name', 'like', "%{$search}%")))
                ->orderBy('expiry_date')
                ->latest('id')
                ->get()
                ->map(fn ($lot) => [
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
            'vaccines' => Vaccine::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function store(StoreVaccineLotRequest $request)
    {
        VaccineLot::create(array_merge($request->validated(), [
            'used_quantity' => 0,
            'created_by' => auth()->id(),
        ]));

        return back()->with('success', 'Vaccine lot created.');
    }

    public function update(UpdateVaccineLotRequest $request, VaccineLot $lot)
    {
        if ((int) $request->received_quantity < $lot->used_quantity) {
            return back()->withErrors([
                'received_quantity' => 'Received quantity cannot be less than the quantity already used.',
            ]);
        }

        $lot->update($request->validated());

        return back()->with('success', 'Vaccine lot updated.');
    }

    public function destroy(VaccineLot $lot)
    {
        if ($lot->used_quantity > 0) {
            return back()->with('error', 'This lot has already been used and cannot be deleted.');
        }

        $lot->delete();

        return back()->with('success', 'Vaccine lot deleted.');
    }
}
