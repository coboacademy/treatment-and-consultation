<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicineRequest;
use App\Http\Requests\UpdateMedicineRequest;
use App\Models\Medicine;
use App\Models\Unit;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MedicineController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('medicines/index', [
            'medicines' => Medicine::with('unit')
                ->latest()
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Medicine $medicine) => $medicine->append('label')),
            'units' => Unit::orderBy('name')->get(['id', 'name']),
            'search' => $search,
        ]);
    }

    public function store(StoreMedicineRequest $request): RedirectResponse
    {
        Medicine::create($request->validated());

        return redirect()->route('medicines.index')
            ->with('success', 'Medicine created successfully');
    }

    public function update(UpdateMedicineRequest $request, Medicine $medicine): RedirectResponse
    {
        $medicine->update($request->validated());

        return redirect()->route('medicines.index')
            ->with('success', 'Medicine updated successfully');
    }

    public function destroy(Medicine $medicine): RedirectResponse
    {
        if (! $medicine->deleteIfUnused()) {
            return redirect()->route('medicines.index')
                ->with('error', 'This medicine is already used in patient records and cannot be deleted.');
        }

        return redirect()->route('medicines.index')
            ->with('success', 'Medicine deleted successfully');
    }
}
