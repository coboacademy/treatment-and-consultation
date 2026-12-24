<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const AMOUNT_KEYS = ['amount', 'amount_unit_id'];

    public function up(): void
    {
        Schema::table('vaccine_age_rules', function (Blueprint $table) {
            $table->decimal('amount', 8, 3)->nullable();
            $table->foreignId('amount_unit_id')->nullable()->constrained('units')->nullOnDelete();
        });

        $unitIds = DB::table('units')->pluck('id');

        foreach (DB::table('vaccine_age_rules')->get(['id', 'dose_rules']) as $rule) {
            $doses = collect(json_decode($rule->dose_rules, true));
            $amounts = $doses->map(fn (array $dose) => [
                'amount' => $dose['amount'] ?? null,
                'amount_unit_id' => $dose['amount_unit_id'] ?? null,
            ])->unique(fn (array $amount) => json_encode($amount));

            if ($amounts->count() !== 1) {
                continue;
            }

            $amount = $amounts->first();

            DB::table('vaccine_age_rules')->where('id', $rule->id)->update([
                'amount' => $amount['amount'],
                'amount_unit_id' => $unitIds->contains($amount['amount_unit_id']) ? $amount['amount_unit_id'] : null,
                'dose_rules' => $doses->map(fn (array $dose) => (object) Arr::except($dose, self::AMOUNT_KEYS))->toJson(),
            ]);
        }
    }

    public function down(): void
    {
        foreach (DB::table('vaccine_age_rules')->whereNotNull('amount')->get() as $rule) {
            $doses = collect(json_decode($rule->dose_rules, true))->map(fn (array $dose) => [
                'amount' => (float) $rule->amount,
                'amount_unit_id' => $rule->amount_unit_id,
                ...$dose,
            ]);

            DB::table('vaccine_age_rules')->where('id', $rule->id)->update(['dose_rules' => $doses->toJson()]);
        }

        Schema::table('vaccine_age_rules', function (Blueprint $table) {
            $table->dropConstrainedForeignId('amount_unit_id');
            $table->dropColumn('amount');
        });
    }
};
