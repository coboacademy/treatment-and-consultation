<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDosageFormRequest;
use App\Http\Requests\UpdateDosageFormRequest;
use App\Models\DosageForm;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DosageFormController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('dosage-forms/index', [
            'dosageForms' => DosageForm::latest()
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreDosageFormRequest $request): RedirectResponse
    {
        DosageForm::create($request->validated());

        return to_route('dosage-forms.index')->with('success', 'Dosage form created successfully');
    }

    public function update(UpdateDosageFormRequest $request, DosageForm $dosageForm): RedirectResponse
    {
        $dosageForm->update($request->validated());

        return to_route('dosage-forms.index')->with('success', 'Dosage form updated successfully');
    }

    public function destroy(DosageForm $dosageForm): RedirectResponse
    {
        $dosageForm->delete();

        return to_route('dosage-forms.index')->with('success', 'Dosage form deleted successfully');
    }
}
