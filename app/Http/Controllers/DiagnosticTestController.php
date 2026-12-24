<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDiagnosticTestRequest;
use App\Http\Requests\UpdateDiagnosticTestRequest;
use App\Models\DiagnosticTest;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DiagnosticTestController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('diagnostic-tests/index', [
            'diagnosticTests' => DiagnosticTest::latest()
                ->when($search, fn ($query) => $query
                    ->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreDiagnosticTestRequest $request): RedirectResponse
    {
        DiagnosticTest::create($request->validated());

        return redirect()->route('diagnostic-tests.index')
            ->with('success', 'Diagnostic test created successfully');
    }

    public function update(UpdateDiagnosticTestRequest $request, DiagnosticTest $diagnosticTest): RedirectResponse
    {
        $diagnosticTest->update($request->validated());

        return redirect()->route('diagnostic-tests.index')
            ->with('success', 'Diagnostic test updated successfully');
    }

    public function destroy(DiagnosticTest $diagnosticTest): RedirectResponse
    {
        $diagnosticTest->delete();

        return redirect()->route('diagnostic-tests.index')
            ->with('success', 'Diagnostic test deleted successfully');
    }
}
