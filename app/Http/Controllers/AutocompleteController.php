<?php

namespace App\Http\Controllers;

use App\Enums\Permission;
use App\Models\DiagnosticTest;
use App\Models\Patient;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AutocompleteController extends Controller
{
    /**
     * The searchable models, and the permissions that each allow searching them.
     * Diagnostic tests are also a lookup list for the para clinic request form.
     */
    private const PERMISSIONS = [
        Patient::class => [Permission::ViewPatient],
        DiagnosticTest::class => [
            Permission::ViewDiagnosticTest,
            Permission::CreateParaClinicRequest,
            Permission::UpdateParaClinicRequest,
        ],
    ];

    public function __invoke(Request $request, string $model): JsonResponse
    {
        $class = 'App\\Models\\' . Str::studly(Str::singular($model));

        abort_unless(array_key_exists($class, self::PERMISSIONS), 404);
        abort_unless($request->user()->canAny(self::PERMISSIONS[$class]), 403);

        $q = trim((string) $request->query('search', ''));
        $columns = $class::autocompleteSearchable();

        $ids = array_slice(
            array_filter(
                array_map('trim', explode(',', (string) $request->query('ids', ''))),
                fn ($id) => $id !== ''
            ),
            0,
            25
        );

        $query = $class::query();

        // Resolving known keys (edit form pre-fill) ignores the search term.
        if (!empty($ids)) {
            $query->whereKey($ids);
        } elseif ($q !== '' && !empty($columns)) {
            $query->where(function ($query) use ($columns, $q) {
                foreach ($columns as $column) {
                    $query->orWhere($column, 'like', "%{$q}%");
                }
            });
        }

        $extraColumns = $class::autocompleteExtra();

        $fetchAll = $request->boolean('all');

        $results = $query->limit($fetchAll ? 1000 : (empty($ids) ? 25 : count($ids)))->get()->map(function ($record) use ($extraColumns) {
            $result = [
                'value' => $record->id,
                'label' => $record->autocompleteLabel(),
            ];
            foreach ($extraColumns as $column) {
                $result[$column] = $record->{$column};
            }
            return $result;
        });

        return response()->json($results);
    }
}
