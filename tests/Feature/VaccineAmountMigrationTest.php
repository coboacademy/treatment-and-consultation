<?php

namespace Tests\Feature;

use App\Models\Unit;
use App\Models\Vaccine;
use App\Models\VaccineAgeRule;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Tests\TestCase;

class VaccineAmountMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_shared_amounts_move_to_the_age_rule_and_back(): void
    {
        $migration = require database_path('migrations/2026_12_24_000012_move_vaccine_amount_to_age_rules.php');
        $unit = Unit::create(['name' => 'ml']);
        $vaccine = Vaccine::create(['name' => 'BCG']);
        $removal = require database_path('migrations/2026_12_24_000014_drop_amount_from_vaccine_age_rules.php');
        $removal->down();
        $migration->down();

        $shared = [
            ['amount' => 0.5, 'amount_unit_id' => $unit->id, 'interval_from_previous_dose' => null],
            ['amount' => 0.5, 'amount_unit_id' => $unit->id, 'interval_from_previous_dose' => 28],
        ];
        $mixed = [
            ['amount' => 0.5, 'amount_unit_id' => $unit->id],
            ['amount' => 1, 'amount_unit_id' => $unit->id],
        ];
        $sharedId = $vaccine->ageRules()->create(['dose_rules' => $shared])->id;
        $mixedId = $vaccine->ageRules()->create(['dose_rules' => $mixed])->id;

        $migration->up();

        $rule = VaccineAgeRule::find($sharedId);
        $this->assertSame(0.5, $rule->amount);
        $this->assertSame($unit->id, $rule->amount_unit_id);
        $this->assertSame(
            [['interval_from_previous_dose' => null], ['interval_from_previous_dose' => 28]],
            $rule->dose_rules,
        );
        $this->assertNull(VaccineAgeRule::find($mixedId)->amount);
        $this->assertSame($mixed, VaccineAgeRule::find($mixedId)->dose_rules);

        $migration->down();

        $this->assertSame($shared, VaccineAgeRule::find($sharedId)->dose_rules);
        $this->assertSame($mixed, VaccineAgeRule::find($mixedId)->dose_rules);

        $migration->up();
        $removal->up();

        $this->assertFalse(Schema::hasColumn('vaccine_age_rules', 'amount'));
        $this->assertSame([[], []], VaccineAgeRule::find($mixedId)->dose_rules);
    }
}
