<?php

namespace App\Http\Controllers;

use App\Http\Requests\StorePurchaseRequest;
use App\Models\Medicine;
use App\Models\Purchase;
use App\Models\PurchaseLine;
use App\Models\Supplier;
use App\Services\StockService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');

        return Inertia::render('purchases/index', [
            'purchases' => Purchase::query()
                ->with(['supplier:id,name', 'createdBy:id,name', 'voidedBy:id,name'])
                ->withCount('lines')
                ->when($search, fn ($query) => $query->where(fn ($query) => $query
                    ->where('invoice_number', 'like', "%{$search}%")
                    ->orWhereRelation('supplier', 'name', 'like', "%{$search}%")))
                ->latest('received_date')
                ->latest('id')
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Purchase $purchase) => [
                    ...$this->getSummary($purchase),
                    'lines_count' => $purchase->lines_count,
                ]),
            'search' => $search,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('purchases/create', [
            'suppliers' => Supplier::orderBy('name')->get(['id', 'name']),
            'medicines' => Medicine::with('unit:id,name')
                ->orderBy('name')
                ->orderBy('id')
                ->get()
                ->map(fn (Medicine $medicine) => [
                    'id' => $medicine->id,
                    'label' => $medicine->label,
                    'unit' => $medicine->unit,
                    'unit_price' => $medicine->unit_price,
                ]),
            'today' => now(config('app.clinic_timezone'))->toDateString(),
        ]);
    }

    public function store(StorePurchaseRequest $request, StockService $stock): RedirectResponse
    {
        $purchase = $stock->receivePurchase($request->validated(), $request->user());

        return redirect()->route('purchases.show', $purchase)
            ->with('success', 'Purchase received successfully');
    }

    public function show(Purchase $purchase): Response
    {
        $purchase->load(['supplier:id,name', 'createdBy:id,name', 'voidedBy:id,name', 'lines.batch.medicine.unit']);

        return Inertia::render('purchases/show', [
            'purchase' => [
                ...$this->getSummary($purchase),
                'notes' => $purchase->notes,
                'created_at' => $purchase->created_at,
                'lines' => $purchase->lines->sortBy('id')->values()->map(fn (PurchaseLine $line) => [
                    'id' => $line->id,
                    'medicine' => [
                        'id' => $line->batch->medicine->id,
                        'label' => $line->batch->medicine->label,
                        'unit' => $line->batch->medicine->unit,
                    ],
                    'packs' => $line->packs,
                    'units_per_pack' => $line->units_per_pack,
                    'cost_per_pack' => $line->cost_per_pack,
                    'quantity' => $line->quantity(),
                    'unit_cost' => $line->batch->unit_cost,
                    'total' => $line->total(),
                    'expiry_date' => $line->batch->expiry_date?->toDateString(),
                    'is_expired' => $line->batch->isExpired(),
                    'batch_number' => $line->batch->batch_number,
                ]),
            ],
        ]);
    }

    /** @return array{id: int, supplier: string, received_date: string, invoice_number: ?string, total: string, created_by: string, voided: ?array{by: string, at: Carbon, reason: string}} */
    private function getSummary(Purchase $purchase): array
    {
        return [
            'id' => $purchase->id,
            'supplier' => $purchase->supplier->name,
            'received_date' => $purchase->received_date->toDateString(),
            'invoice_number' => $purchase->invoice_number,
            'total' => $purchase->total,
            'created_by' => $purchase->createdBy->name,
            'voided' => $purchase->voided_at ? [
                'by' => $purchase->voidedBy->name,
                'at' => $purchase->voided_at,
                'reason' => $purchase->void_reason,
            ] : null,
        ];
    }
}
