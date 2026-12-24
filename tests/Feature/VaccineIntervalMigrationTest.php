<?php

namespace Tests\Feature;

use App\Models\Vaccine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VaccineIntervalMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_old_intervals_count_from_the_previous_dose(): void
    {
        $old = [
            ['interval_from_previous_dose' => null, 'interval_from_previous_dose_unit' => null],
            ['interval_from_previous_dose' => 1, 'interval_from_previous_dose_unit' => 'month'],
        ];
        $rule = Vaccine::create(['name' => 'BCG'])->ageRules()->create(['dose_rules' => $old]);
        $migration = $this->migration();

        $migration->up();

        $this->assertSame([
            ['interval' => null, 'interval_unit' => null, 'interval_from' => 'previous'],
            ['interval' => 1, 'interval_unit' => 'month', 'interval_from' => 'previous'],
        ], $rule->refresh()->dose_rules);

        $migration->down();

        $this->assertSame($old, $rule->refresh()->dose_rules);
    }

    public function test_rollback_keeps_the_dates_of_intervals_from_the_first_dose(): void
    {
        $rule = Vaccine::create(['name' => 'BCG'])->ageRules()->create(['dose_rules' => [
            ['interval' => null, 'interval_unit' => null, 'interval_from' => 'previous'],
            ['interval' => 1, 'interval_unit' => 'month', 'interval_from' => 'first'],
            ['interval' => 6, 'interval_unit' => 'month', 'interval_from' => 'first'],
        ]]);

        $this->migration()->down();

        $this->assertSame([null, 30, 150], array_column($rule->refresh()->dose_rules, 'interval_from_previous_dose'));
        $this->assertSame([null, 'day', 'day'], array_column($rule->dose_rules, 'interval_from_previous_dose_unit'));
    }

    private function migration(): object
    {
        return require database_path('migrations/2026_12_24_000013_add_interval_start_to_vaccine_doses.php');
    }
}
