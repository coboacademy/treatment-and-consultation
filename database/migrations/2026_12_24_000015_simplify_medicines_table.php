<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('medicines', function (Blueprint $table) {
            $table->dropUnique(['name']);
            $table->dropConstrainedForeignId('category_id');
            $table->dropColumn('description');
            $table->decimal('stock_quantity', 10, 2)->default(0);
            $table->unique(['name', 'strength', 'dosage_form']);
        });

        $this->removeStrengthFromNames();
    }

    public function down(): void
    {
        $this->makeNamesUnique();

        Schema::table('medicines', function (Blueprint $table) {
            $table->dropUnique(['name', 'strength', 'dosage_form']);
            $table->dropColumn('stock_quantity');
            $table->string('description')->nullable();
            $table->foreignId('category_id')->nullable()->constrained()->nullOnDelete();
            $table->unique('name');
        });
    }

    private function makeNamesUnique(): void
    {
        foreach (['strength', 'dosage_form'] as $column) {
            $duplicateNames = DB::table('medicines')
                ->groupBy('name')
                ->havingRaw('count(*) > 1')
                ->pluck('name');

            $medicines = DB::table('medicines')
                ->whereIn('name', $duplicateNames)
                ->whereNotNull($column)
                ->get();

            foreach ($medicines as $medicine) {
                DB::table('medicines')
                    ->where('id', $medicine->id)
                    ->update(['name' => "{$medicine->name} {$medicine->$column}"]);
            }
        }
    }

    private function removeStrengthFromNames(): void
    {
        foreach (DB::table('medicines')->whereNotNull('strength')->orderBy('id')->get() as $medicine) {
            $suffix = " {$medicine->strength}";

            if (! str_ends_with($medicine->name, $suffix)) {
                continue;
            }

            $name = trim(substr($medicine->name, 0, -strlen($suffix)));
            $isTaken = DB::table('medicines')
                ->where('name', $name)
                ->where('strength', $medicine->strength)
                ->where('dosage_form', $medicine->dosage_form)
                ->exists();

            if ($name !== '' && ! $isTaken) {
                DB::table('medicines')->where('id', $medicine->id)->update(['name' => $name]);
            }
        }
    }
};
