<?php

namespace Tests\Feature;

use App\Models\MedicationRoute;
use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Models\VaccineCourseDose;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class VaccineCourseDoseTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $nurse;

    private VaccineCourse $course;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->admin = User::factory()->admin()->create();
        $this->nurse = User::factory()->create()->assignRole('Nurse');
        $this->course = VaccineCourse::create([
            'patient_id' => Patient::factory()->create(['date_of_birth' => '2020-01-01'])->id,
            'name' => 'Penta',
            'schedule_type' => 'custom',
            'created_by' => $this->nurse->id,
        ]);

        foreach (['2026-10-01', '2026-11-01', '2026-12-01', null] as $index => $administered) {
            $this->course->doses()->make(['number' => $index + 1, 'scheduled' => '2026-10-01'])
                ->forceFill([
                    'administered' => $administered,
                    'recorded_by' => $administered ? $this->nurse->id : null,
                ])->save();
        }
    }

    private function dose(int $number): VaccineCourseDose
    {
        return $this->course->doses()->where('number', $number)->sole();
    }

    private function edit(int $number, array $data, ?int $patientId = null): TestResponse
    {
        return $this->patch(route('patients.vaccine-courses.doses.update', [
            $patientId ?? $this->course->patient_id,
            $this->course->id,
            $this->dose($number)->id,
        ]), $data);
    }

    public function test_admin_edits_a_dose_and_the_nurse_stays_as_recorder(): void
    {
        $this->actingAs($this->admin);

        $this->edit(2, ['administered' => '2026-11-05', 'note' => 'Wrong date'])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', 'Vaccine dose updated.');

        $dose = $this->course->fresh()->summary()['doses'][1];

        $this->assertSame('2026-11-05', $dose['administered']);
        $this->assertSame('Wrong date', $dose['note']);
        $this->assertSame('administered', $dose['status']);
        $this->assertSame($this->nurse->name, $dose['staff']);
        $this->assertSame($this->admin->name, $dose['corrected_by']);
        $this->assertSame('2026-12-24 12:00', $dose['corrected_at']);
    }

    public function test_nurse_records_a_dose_with_its_route(): void
    {
        $route = MedicationRoute::create(['name' => 'IM']);
        $payload = ['action' => 'record', 'dose' => $this->dose(4)->id, 'administered' => '2026-12-24'];
        $url = route('patients.vaccine-courses.update', [$this->course->patient_id, $this->course->id]);
        $this->actingAs($this->nurse);

        $this->patch($url, [...$payload, 'route_id' => 999])->assertSessionHasErrors('route_id');
        $this->assertNull($this->dose(4)->administered);

        $this->patch($url, [...$payload, 'route_id' => $route->id])->assertSessionHasNoErrors();
        $this->assertSame('IM', $this->course->fresh()->summary()['doses'][3]['route']);
    }

    public function test_route_is_optional_and_ignored_for_a_waived_dose(): void
    {
        $route = MedicationRoute::create(['name' => 'IM']);

        $this->actingAs($this->nurse)
            ->patch(route('patients.vaccine-courses.update', [$this->course->patient_id, $this->course->id]), [
                'action' => 'waive', 'dose' => $this->dose(4)->id, 'route_id' => $route->id,
            ])
            ->assertSessionHasNoErrors();

        $this->assertNotNull($this->dose(4)->waived_at);
        $this->assertNull($this->dose(4)->route_id);
    }

    public function test_admin_edits_and_clears_the_route(): void
    {
        $route = MedicationRoute::create(['name' => 'SC']);
        $this->actingAs($this->admin);

        $this->edit(2, ['administered' => '2026-11-01', 'route_id' => 999])->assertSessionHasErrors('route_id');
        $this->edit(2, ['administered' => '2026-11-01', 'route_id' => $route->id])->assertSessionHasNoErrors();
        $this->assertSame($route->id, $this->dose(2)->route_id);
        $this->assertSame($this->admin->id, $this->dose(2)->corrected_by);

        $this->edit(2, ['administered' => '2026-11-01', 'route_id' => ''])->assertSessionHasNoErrors();
        $this->assertNull($this->dose(2)->route_id);
    }

    public function test_admin_can_edit_a_dose_in_a_closed_schedule(): void
    {
        $this->course->forceFill(['closed_at' => now()])->save();

        $this->actingAs($this->admin);
        $this->edit(3, ['administered' => '2026-12-02'])->assertSessionHasNoErrors();

        $this->assertSame('2026-12-02', $this->dose(3)->administered);
    }

    public function test_saving_without_changes_does_not_log_an_edit(): void
    {
        $this->actingAs($this->admin);
        $this->edit(2, ['administered' => '2026-11-01', 'note' => ''])->assertSessionHasNoErrors();

        $this->assertNull($this->dose(2)->corrected_by);
    }

    public static function invalidDates(): array
    {
        return [
            'missing' => [null],
            'future' => ['2026-12-25'],
            'before birth' => ['2019-12-31'],
            'before previous dose' => ['2026-09-30'],
            'after next dose' => ['2026-12-02'],
        ];
    }

    #[DataProvider('invalidDates')]
    public function test_date_is_validated(?string $date): void
    {
        $this->actingAs($this->admin);
        $this->edit(2, ['administered' => $date])->assertSessionHasErrors('administered');

        $this->assertSame('2026-11-01', $this->dose(2)->administered);
    }

    public function test_admin_edits_only_the_note_of_a_waived_dose(): void
    {
        $route = MedicationRoute::create(['name' => 'IM']);
        $this->dose(4)->forceFill(['waived_at' => now(), 'recorded_by' => $this->nurse->id])->save();
        $this->actingAs($this->admin);

        $this->edit(4, ['administered' => '2026-12-10', 'route_id' => $route->id, 'note' => 'Parent refused'])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', 'Vaccine dose updated.');

        $dose = $this->course->fresh()->summary()['doses'][3];

        $this->assertSame('waived', $dose['status']);
        $this->assertSame('Parent refused', $dose['note']);
        $this->assertNull($dose['administered']);
        $this->assertNull($dose['route_id']);
        $this->assertSame($this->nurse->name, $dose['staff']);
        $this->assertSame($this->admin->name, $dose['corrected_by']);
    }

    public function test_nurse_cannot_edit_a_waived_dose(): void
    {
        $this->dose(4)->forceFill(['waived_at' => now()])->save();

        $this->actingAs($this->nurse);
        $this->edit(4, ['note' => 'Changed'])->assertForbidden();

        $this->assertNull($this->dose(4)->note);
    }

    public function test_a_dose_that_is_not_administered_or_waived_cannot_be_edited(): void
    {
        $this->actingAs($this->admin);
        $this->edit(4, ['administered' => '2026-12-10'])->assertSessionHasErrors('dose');

        $this->assertNull($this->dose(4)->administered);
    }

    public function test_dose_must_belong_to_the_patient(): void
    {
        $this->actingAs($this->admin);
        $other = Patient::factory()->create(['date_of_birth' => '2020-01-01']);

        $this->edit(2, ['administered' => '2026-11-05'], $other->id)->assertNotFound();
    }

    public function test_nurse_and_guest_cannot_edit_a_recorded_dose(): void
    {
        $this->edit(2, ['administered' => '2026-11-05'])->assertRedirect(route('login'));

        $this->actingAs($this->nurse);
        $this->edit(2, ['administered' => '2026-11-05'])->assertForbidden();

        $this->assertSame('2026-11-01', $this->dose(2)->administered);
    }

    public function test_administered_date_limit_follows_the_clinic_day(): void
    {
        $this->travelTo(Carbon::parse('2026-12-23 03:00', 'Asia/Phnom_Penh'));
        $this->actingAs($this->nurse);
        $url = route('patients.vaccine-courses.update', [$this->course->patient_id, $this->course->id]);
        $data = ['action' => 'record', 'dose' => $this->dose(4)->id];

        $this->patch($url, [...$data, 'administered' => '2026-12-24'])->assertSessionHasErrors('administered');
        $this->assertNull($this->dose(4)->administered);

        $this->patch($url, [...$data, 'administered' => '2026-12-23'])->assertSessionHasNoErrors();
        $this->assertSame('2026-12-23', $this->dose(4)->administered);
    }

    public function test_standard_schedule_is_added_from_the_vaccine_rules(): void
    {
        $patient = Patient::factory()->create(['date_of_birth' => '2020-01-01']);
        $vaccine = Vaccine::create(['name' => 'Hepatitis B']);
        $vaccine->ageRules()->create([
            'min_age' => 0,
            'min_age_unit' => 'day',
            'dose_rules' => [
                ['amount' => 0.5],
                ['amount' => 0.5, 'interval_from_previous_dose' => 1, 'interval_from_previous_dose_unit' => 'month'],
            ],
        ]);
        $url = route('patients.vaccine-courses.store', $patient);
        $data = ['vaccine_id' => $vaccine->id, 'schedule_type' => 'standard'];
        $this->actingAs($this->nurse);

        $this->post($url, [...$data, 'dates' => ['2026-12-24', '2027-01-01']])->assertSessionHasErrors('dates');
        $this->assertSame(0, $patient->vaccineCourses()->count());

        $this->post($url, [...$data, 'dates' => ['2026-12-24', '2027-01-23']])
            ->assertSessionHasNoErrors()
            ->assertSessionHas('success', 'Vaccination schedule added.');
        $this->assertSame(
            ['2026-12-24', '2027-01-23'],
            $patient->vaccineCourses()->sole()->doses()->orderBy('number')->pluck('scheduled')->all(),
        );
    }
}
