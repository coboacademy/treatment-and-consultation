<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Vaccine;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class VaccineValidationTest extends TestCase
{
    use RefreshDatabase;

    private function validPayload(array $overrides = []): array
    {
        return array_replace_recursive([
            'name' => 'BCG',
            'description' => 'Bacillus Calmette-Guerin',
            'price' => 10,
            'age_rules' => [
                [
                    'min_age' => 0,
                    'min_age_unit' => 'day',
                    'max_age' => null,
                    'max_age_unit' => 'day',
                    'dose_rules' => [
                        ['interval' => null, 'interval_unit' => null, 'interval_from' => 'previous'],
                    ],
                ],
            ],
        ], $overrides);
    }

    public function test_store_requires_at_least_one_age_rule(): void
    {
        $payload = $this->validPayload();
        $payload['age_rules'] = [];

        $response = $this->actingAs(User::factory()->admin()->create())
            ->post('/vaccines', $payload);

        $response->assertSessionHasErrors(['age_rules']);
    }

    public static function invalidPrices(): array
    {
        return ['missing' => [null], 'negative' => [-1], 'not a number' => ['free'], 'too large' => [100000000], 'three decimals' => [1.239]];
    }

    #[DataProvider('invalidPrices')]
    public function test_price_is_validated(mixed $price): void
    {
        $vaccine = Vaccine::create(['name' => 'Mine', 'price' => 5]);
        $payload = [...$this->validPayload(), 'price' => $price];
        $this->actingAs(User::factory()->admin()->create());

        $this->post(route('vaccines.store'), $payload)->assertSessionHasErrors('price');
        $this->put(route('vaccines.update', $vaccine), $payload)->assertSessionHasErrors('price');

        $this->assertSame([5.0], Vaccine::pluck('price')->all());
    }

    public function test_store_rejects_duplicate_name(): void
    {
        Vaccine::create(['name' => 'BCG', 'created_by' => null]);

        $response = $this->actingAs(User::factory()->admin()->create())
            ->post('/vaccines', $this->validPayload());

        $response->assertSessionHasErrors(['name']);
    }

    public static function takenNames(): array
    {
        return ['same case' => ['BCG'], 'other case' => ['bcg']];
    }

    #[DataProvider('takenNames')]
    public function test_name_of_another_vaccine_is_rejected_in_any_case(string $name): void
    {
        Vaccine::create(['name' => 'BCG']);
        $vaccine = Vaccine::create(['name' => 'Mine']);
        $payload = $this->validPayload(['name' => $name]);
        $this->actingAs(User::factory()->admin()->create());

        $this->post(route('vaccines.store'), $payload)->assertSessionHasErrors('name');
        $this->put(route('vaccines.update', $vaccine), $payload)->assertSessionHasErrors('name');

        $this->assertSame(['BCG', 'Mine'], Vaccine::orderBy('id')->pluck('name')->all());
    }

    public function test_update_can_change_the_case_of_its_own_name(): void
    {
        $vaccine = Vaccine::create(['name' => 'bcg']);

        $this->actingAs(User::factory()->admin()->create())
            ->put(route('vaccines.update', $vaccine), $this->validPayload())
            ->assertSessionHasNoErrors();

        $this->assertSame('BCG', $vaccine->refresh()->name);
    }

    public function test_name_must_be_a_string(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->post(route('vaccines.store'), [...$this->validPayload(), 'name' => ['BCG']])
            ->assertSessionHasErrors('name');
    }

    public function test_follow_up_dose_interval_must_be_at_least_one(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->post(route('vaccines.store'), $this->validPayload([
                'age_rules' => [['dose_rules' => [
                    [],
                    ['interval' => 0, 'interval_unit' => 'day', 'interval_from' => 'previous'],
                ]]],
            ]))
            ->assertSessionHasErrors('age_rules.0.dose_rules.1.interval');

        $this->assertDatabaseCount('vaccines', 0);
    }

    public static function ageRanges(): array
    {
        return [
            'identical' => [[1, 'year', 5, 'year'], [1, 'year', 5, 'year'], false],
            'partly shared' => [[1, 'year', 5, 'year'], [4, 'year', 9, 'year'], false],
            'one inside the other' => [[1, 'year', null, 'year'], [2, 'year', 3, 'year'], false],
            'both without max age' => [[1, 'year', null, 'year'], [2, 'year', null, 'year'], false],
            'across units' => [[0, 'day', 3, 'month'], [60, 'day', null, 'day'], false],
            'listed in reverse' => [[4, 'year', null, 'year'], [1, 'year', 5, 'year'], false],
            'shared boundary' => [[0, 'day', 20, 'year'], [20, 'year', null, 'year'], true],
            'shared boundary in reverse' => [[20, 'year', null, 'year'], [0, 'day', 20, 'year'], true],
            'gap between' => [[1, 'year', 2, 'year'], [5, 'year', 6, 'year'], true],
        ];
    }

    /**
     * @param  array{int, string, int|null, string}  $first
     * @param  array{int, string, int|null, string}  $second
     */
    #[DataProvider('ageRanges')]
    public function test_age_rules_must_not_overlap(array $first, array $second, bool $isValid): void
    {
        $payload = $this->validPayload();
        $payload['age_rules'] = array_map(fn (array $range) => [
            ...$payload['age_rules'][0],
            ...array_combine(['min_age', 'min_age_unit', 'max_age', 'max_age_unit'], $range),
        ], [$first, $second]);

        $response = $this->actingAs(User::factory()->admin()->create())
            ->post(route('vaccines.store'), $payload);

        if ($isValid) {
            $response->assertSessionHasNoErrors();
            $this->assertDatabaseCount('vaccine_age_rules', 2);

            return;
        }

        $response->assertSessionHasErrors('age_rules.1.min_age');
        $this->assertDatabaseCount('vaccines', 0);
    }

    public function test_store_requires_interval_on_follow_up_doses(): void
    {
        $response = $this->actingAs(User::factory()->admin()->create())
            ->post('/vaccines', $this->validPayload([
                'age_rules' => [
                    ['dose_rules' => [
                        ['interval' => null],
                        ['interval' => null],
                    ]],
                ],
            ]));

        $response->assertSessionHasErrors([
            'age_rules.0.dose_rules.1.interval',
            'age_rules.0.dose_rules.1.interval_unit',
        ]);
    }

    public static function thirdDoses(): array
    {
        return [
            'first dose, later than dose 2' => [6, 'first', true],
            'first dose, same day as dose 2' => [2, 'first', true],
            'first dose, before dose 2' => [1, 'first', false],
            'previous dose' => [1, 'previous', true],
        ];
    }

    #[DataProvider('thirdDoses')]
    public function test_doses_must_stay_in_order(int $interval, string $from, bool $isValid): void
    {
        $response = $this->actingAs(User::factory()->admin()->create())
            ->post(route('vaccines.store'), $this->validPayload([
                'age_rules' => [['dose_rules' => [
                    [],
                    ['interval' => 2, 'interval_unit' => 'month', 'interval_from' => 'previous'],
                    ['interval' => $interval, 'interval_unit' => 'month', 'interval_from' => $from],
                ]]],
            ]));

        if ($isValid) {
            $response->assertSessionHasNoErrors();
            $this->assertSame($from, Vaccine::sole()->ageRules()->sole()->dose_rules[2]['interval_from']);

            return;
        }

        $response->assertSessionHasErrors('age_rules.0.dose_rules.2.interval');
        $this->assertDatabaseCount('vaccines', 0);
    }

    public function test_unknown_interval_start_is_rejected(): void
    {
        $this->actingAs(User::factory()->admin()->create())
            ->post(route('vaccines.store'), $this->validPayload([
                'age_rules' => [['dose_rules' => [['interval_from' => 'birth']]]],
            ]))
            ->assertSessionHasErrors('age_rules.0.dose_rules.0.interval_from');
    }

    public function test_store_rejects_max_age_below_min_age_across_units(): void
    {
        $response = $this->actingAs(User::factory()->admin()->create())
            ->post('/vaccines', $this->validPayload([
                'age_rules' => [
                    [
                        'min_age' => 1,
                        'min_age_unit' => 'month',
                        'max_age' => 20,
                        'max_age_unit' => 'day',
                    ],
                ],
            ]));

        $response->assertSessionHasErrors(['age_rules.0.max_age']);
    }

    public function test_store_requires_max_age_unit_when_max_age_set(): void
    {
        $response = $this->actingAs(User::factory()->admin()->create())
            ->post('/vaccines', $this->validPayload([
                'age_rules' => [
                    ['max_age' => 10, 'max_age_unit' => null],
                ],
            ]));

        $response->assertSessionHasErrors(['age_rules.0.max_age_unit']);
    }

    public function test_store_accepts_valid_payload(): void
    {
        $user = User::factory()->admin()->create();

        $response = $this->actingAs($user)->post('/vaccines', $this->validPayload());

        $response->assertSessionHasNoErrors();
        $this->assertDatabaseHas('vaccines', ['name' => 'BCG']);
        $this->assertDatabaseCount('vaccine_age_rules', 1);
    }

    public function test_update_rejects_age_rule_owned_by_another_vaccine(): void
    {
        $user = User::factory()->admin()->create();
        $own = Vaccine::create(['name' => 'Own', 'created_by' => $user->id]);
        $other = Vaccine::create(['name' => 'Other', 'created_by' => $user->id]);
        $otherRule = $other->ageRules()->create([
            'min_age' => 0,
            'min_age_unit' => 'day',
            'max_age' => null,
            'max_age_unit' => 'day',
            'dose_rules' => [['interval' => null]],
        ]);

        $payload = $this->validPayload([
            'age_rules' => [
                ['id' => $otherRule->id],
            ],
        ]);

        $response = $this->actingAs($user)
            ->put("/vaccines/{$own->id}", $payload);

        $response->assertSessionHasErrors(['age_rules.0.id']);
    }

    public function test_update_keeps_own_name_and_own_age_rule(): void
    {
        $user = User::factory()->admin()->create();
        $vaccine = Vaccine::create(['name' => 'BCG', 'created_by' => $user->id]);
        $rule = $vaccine->ageRules()->create([
            'min_age' => 0,
            'min_age_unit' => 'day',
            'max_age' => null,
            'max_age_unit' => 'day',
            'dose_rules' => [['interval' => null]],
        ]);

        $payload = $this->validPayload([
            'age_rules' => [
                ['id' => $rule->id, 'min_age' => 1],
            ],
        ]);

        $response = $this->actingAs($user)->put("/vaccines/{$vaccine->id}", $payload);

        $response->assertSessionHasNoErrors();
        $this->assertSame(1, $vaccine->ageRules()->count());
    }

    public function test_update_rejects_name_of_another_vaccine(): void
    {
        $user = User::factory()->admin()->create();
        $vaccine = Vaccine::create(['name' => 'Mine', 'created_by' => $user->id]);
        Vaccine::create(['name' => 'Taken', 'created_by' => $user->id]);

        $response = $this->actingAs($user)
            ->put("/vaccines/{$vaccine->id}", $this->validPayload(['name' => 'Taken']));

        $response->assertSessionHasErrors(['name']);
    }
}
