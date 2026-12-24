<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (DB::table('vaccine_age_rules')->get(['id', 'dose_rules']) as $rule) {
            $doses = array_map(
                fn (array $dose) => (object) Arr::except($dose, ['amount', 'amount_unit_id']),
                json_decode($rule->dose_rules, true),
            );

            DB::table('vaccine_age_rules')->where('id', $rule->id)->update(['dose_rules' => json_encode($doses)]);
        }

        Schema::table('vaccine_age_rules', function (Blueprint $table) {
            $table->dropConstrainedForeignId('amount_unit_id');
            $table->dropColumn('amount');
        });
    }

    public function down(): void
    {
        Schema::table('vaccine_age_rules', function (Blueprint $table) {
            $table->decimal('amount', 8, 3)->nullable();
            $table->foreignId('amount_unit_id')->nullable()->constrained('units')->nullOnDelete();
        });
    }
};
