<?php

use App\Models\VaccineAgeRule;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $this->rewriteDoses(fn (array $doses) => array_map(fn (array $dose) => [
            ...Arr::except($dose, ['interval_from_previous_dose', 'interval_from_previous_dose_unit']),
            'interval' => $dose['interval_from_previous_dose'] ?? null,
            'interval_unit' => $dose['interval_from_previous_dose_unit'] ?? null,
            'interval_from' => 'previous',
        ], $doses));
    }

    public function down(): void
    {
        $this->rewriteDoses(function (array $doses) {
            $offsets = VaccineAgeRule::doseOffsets($doses);

            return array_map(function (array $dose, int $index) use ($offsets) {
                $countsFromFirst = $index > 0 && $offsets && $dose['interval_from'] === 'first';

                return [
                    ...Arr::except($dose, ['interval', 'interval_unit', 'interval_from']),
                    'interval_from_previous_dose' => $countsFromFirst ? $offsets[$index] - $offsets[$index - 1] : $dose['interval'],
                    'interval_from_previous_dose_unit' => $countsFromFirst ? 'day' : $dose['interval_unit'],
                ];
            }, $doses, array_keys($doses));
        });
    }

    private function rewriteDoses(Closure $rewrite): void
    {
        foreach (DB::table('vaccine_age_rules')->get(['id', 'dose_rules']) as $rule) {
            $doses = array_values(json_decode($rule->dose_rules, true));

            DB::table('vaccine_age_rules')->where('id', $rule->id)->update([
                'dose_rules' => json_encode($rewrite($doses)),
            ]);
        }
    }
};
