<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreMedicineInstructionRequest;
use App\Http\Requests\UpdateMedicineInstructionRequest;
use App\Models\MedicineInstruction;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MedicineInstructionController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('medicine-instructions/index', [
            'medicineInstructions' => MedicineInstruction::latest()
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreMedicineInstructionRequest $request): RedirectResponse
    {
        MedicineInstruction::create($request->validated());

        return redirect()->route('medicine-instructions.index')
            ->with('success', 'Medicine instruction created successfully');
    }

    public function update(UpdateMedicineInstructionRequest $request, MedicineInstruction $medicineInstruction): RedirectResponse
    {
        $medicineInstruction->update($request->validated());

        return redirect()->route('medicine-instructions.index')
            ->with('success', 'Medicine instruction updated successfully');
    }

    public function destroy(MedicineInstruction $medicineInstruction): RedirectResponse
    {
        $medicineInstruction->delete();

        return redirect()->route('medicine-instructions.index')
            ->with('success', 'Medicine instruction deleted successfully');
    }
}
