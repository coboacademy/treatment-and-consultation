<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreSupplierRequest;
use App\Http\Requests\UpdateSupplierRequest;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SupplierController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('suppliers/index', [
            'suppliers' => Supplier::query()
                ->latest()
                ->latest('id')
                ->when($search, fn ($query) => $query->whereAny(['name', 'phone_number'], 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString(),
            'search' => $search,
        ]);
    }

    public function store(StoreSupplierRequest $request): RedirectResponse
    {
        Supplier::create($request->validated());

        return redirect()->route('settings.suppliers.index')
            ->with('success', 'Supplier created successfully');
    }

    public function update(UpdateSupplierRequest $request, Supplier $supplier): RedirectResponse
    {
        $supplier->update($request->validated());

        return redirect()->route('settings.suppliers.index')
            ->with('success', 'Supplier updated successfully');
    }

    public function destroy(Supplier $supplier): RedirectResponse
    {
        if (! $supplier->deleteIfUnused()) {
            return redirect()->route('settings.suppliers.index')
                ->with('error', 'This supplier has purchases and cannot be deleted.');
        }

        return redirect()->route('settings.suppliers.index')
            ->with('success', 'Supplier deleted successfully');
    }
}
