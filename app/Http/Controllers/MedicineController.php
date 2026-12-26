<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Enums\StockWarning;
use App\Http\Requests\StoreMedicineRequest;
use App\Http\Requests\UpdateMedicineRequest;
use App\Models\DosageForm;
use App\Models\Medicine;
use App\Models\MedicineBatch;
use App\Models\MedicineDispensing;
use App\Models\StockMovement;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MedicineController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');
        $canViewStock = $request->user()->can(Permission::ViewStock);
        $warning = $canViewStock ? $request->enum('warning', StockWarning::class) : null;

        return Inertia::render('medicines/index', [
            'medicines' => Medicine::with('unit')
                ->withExists('batches as has_stock_history')
                ->when($canViewStock, fn ($query) => $query->withStockWarnings())
                ->when($warning, fn ($query) => $query->whereStockWarning($warning))
                ->latest()
                ->latest('id')
                ->when($search, fn ($query) => $query->where('name', 'like', "%{$search}%"))
                ->paginate(20)
                ->withQueryString()
                ->through(fn (Medicine $medicine) => $medicine->append($canViewStock ? ['label', 'stock_warnings'] : 'label')),
            'units' => Unit::orderBy('name')->get(['id', 'name']),
            'dosageForms' => DosageForm::orderBy('name')->get(['id', 'name']),
            'search' => $search,
            'warning' => $warning,
        ]);
    }

    public function show(Request $request, Medicine $medicine): Response
    {
        $isHistory = $request->query('tab') === 'history';
        $medicine = Medicine::with('unit')->withStock()->findOrFail($medicine->id);

        return Inertia::render('medicines/show', [
            'medicine' => $medicine->append('label'),
            ...($isHistory
                ? ['movements' => $this->getMovements($medicine, $request->user())]
                : ['batches' => $this->getBatches($medicine)]),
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
        DB::transaction(function () use ($request, $medicine) {
            $previousUnitId = $medicine->unit_id;
            $medicine->update($request->validated());

            if ($previousUnitId !== null && $medicine->wasChanged('unit_id') && $medicine->batches()->exists()) {
                throw ValidationException::withMessages([
                    'unit_id' => 'The unit cannot be changed because this medicine has stock history.',
                ]);
            }
        });

        return redirect()->route('medicines.index')
            ->with('success', 'Medicine updated successfully');
    }

    public function destroy(Medicine $medicine): RedirectResponse
    {
        if (! $medicine->deleteIfUnused()) {
            return redirect()->route('medicines.index')
                ->with('error', $medicine->batches()->exists()
                    ? 'This medicine has stock history and cannot be deleted.'
                    : 'This medicine is already used in patient records and cannot be deleted.');
        }

        return redirect()->route('medicines.index')
            ->with('success', 'Medicine deleted successfully');
    }

    /** @return LengthAwarePaginator<int, array<string, mixed>> */
    private function getBatches(Medicine $medicine): LengthAwarePaginator
    {
        return $medicine->batches()
            ->orderByRaw('remaining_quantity <= 0')
            ->firstToExpire()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (MedicineBatch $batch) => [
                'id' => $batch->id,
                'batch_number' => $batch->batch_number,
                'expiry_date' => $batch->expiry_date?->toDateString(),
                'unit_cost' => $batch->unit_cost,
                'remaining_quantity' => $batch->remaining_quantity,
                'is_expired' => $batch->isExpired(),
            ]);
    }

    /** @return LengthAwarePaginator<int, array<string, mixed>> */
    private function getMovements(Medicine $medicine, User $user): LengthAwarePaginator
    {
        $canViewPatient = $user->can(Permission::ViewPatient) && $user->can(Permission::ViewDispensing);

        return $medicine->stockMovements()
            ->with([
                'batch',
                'user:id,name',
                'source' => fn (MorphTo $source) => $source->morphWith([MedicineDispensing::class => ['patient']]),
            ])
            ->latest('stock_movements.id')
            ->paginate(20)
            ->withQueryString()
            ->through(fn (StockMovement $movement) => [
                'id' => $movement->id,
                'type' => $movement->type,
                'quantity' => $movement->quantity,
                'batch_number' => $movement->batch->batch_number,
                'expiry_date' => $movement->batch->expiry_date?->toDateString(),
                'is_expired' => $movement->batch->isExpired(),
                'reason' => $movement->reason,
                'note' => $movement->note,
                'user' => $movement->user?->name,
                'created_at' => $movement->created_at,
                'source' => $this->getMovementSource($movement, $canViewPatient),
            ]);
    }

    /** @return array{id: int, patient: ?array{id: int, name: string, visit_id: ?int}}|null */
    private function getMovementSource(StockMovement $movement, bool $canViewPatient): ?array
    {
        if ($movement->source_id === null) {
            return null;
        }

        $patient = $canViewPatient && $movement->source instanceof MedicineDispensing
            ? $movement->source->patient
            : null;

        return [
            'id' => $movement->source_id,
            'patient' => $patient ? [
                'id' => $patient->id,
                'name' => $patient->autocompleteLabel(),
                'visit_id' => $movement->source->visit_id,
            ] : null,
        ];
    }
}
