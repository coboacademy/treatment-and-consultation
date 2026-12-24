<?php

namespace Tests\Feature;

use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class VaccineAlertTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Patient $patient;

    private Vaccine $vaccine;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->admin = User::factory()->admin()->create();
        $this->actingAs($this->admin);
        $this->patient = Patient::factory()->create(['date_of_birth' => '2020-01-01']);
        $this->vaccine = $this->createVaccine('Penta');
    }

    public function test_open_course_alerts_on_the_scheduled_date_of_its_next_dose(): void
    {
        $this->createCourse(['2026-11-01', '2026-12-20', '2027-01-20'], administered: ['2026-11-03']);

        $alert = $this->assertBothPagesAlert(1)[0];

        $this->assertSame('Penta', $alert['vaccine_name']);
        $this->assertSame(2, $alert['dose_number']);
        $this->assertSame(1, $alert['doses_completed']);
        $this->assertSame(3, $alert['total_doses']);
        $this->assertSame('2026-12-20', $alert['due_date']);
        $this->assertTrue($alert['is_overdue']);
    }

    public function test_recording_a_dose_moves_the_alert_to_the_following_dose(): void
    {
        $course = $this->createCourse(['2026-12-20', '2026-12-28']);

        $this->updateDose($course, ['action' => 'record', 'administered' => '2026-12-24']);

        $alert = $this->assertBothPagesAlert(1)[0];
        $this->assertSame(2, $alert['dose_number']);
        $this->assertSame('2026-12-28', $alert['due_date']);
        $this->assertFalse($alert['is_overdue']);
    }

    public function test_waiving_the_last_dose_removes_the_alert(): void
    {
        $course = $this->createCourse(['2026-12-01', '2026-12-20'], administered: ['2026-12-01']);
        $this->assertBothPagesAlert(1);

        $this->updateDose($course, ['action' => 'waive']);

        $this->assertBothPagesAlert(0);
    }

    public function test_completed_course_raises_no_alert(): void
    {
        $this->createCourse(['2026-12-20'], administered: ['2026-12-20']);

        $this->assertBothPagesAlert(0);
    }

    public function test_closed_course_raises_no_alert(): void
    {
        $this->createCourse(['2026-12-01', '2026-12-20'], administered: ['2026-12-01'])
            ->forceFill(['closed_at' => now()])->save();

        $this->assertBothPagesAlert(0);
    }

    public function test_dose_due_after_seven_days_raises_no_alert(): void
    {
        $this->createCourse(['2026-12-01', '2027-01-01'], administered: ['2026-12-01']);

        $this->assertBothPagesAlert(0);
    }

    public function test_vaccine_without_a_course_keeps_the_age_based_alert(): void
    {
        $other = $this->createVaccine('Hepatitis B');
        $this->createCourse(['2026-12-20'], administered: ['2026-12-20']);

        $alert = $this->assertBothPagesAlert(1)[0];
        $this->assertSame($other->name, $alert['vaccine_name']);
        $this->assertSame(1, $alert['dose_number']);
        $this->assertSame('2026-12-24', $alert['due_date']);
    }

    public function test_old_doses_still_count_without_a_course(): void
    {
        $this->patient->vaccinations()->create([
            'vaccine_id' => $this->vaccine->id, 'dose_number' => 1, 'administered_date' => '2026-11-20',
        ]);

        $alert = $this->assertBothPagesAlert(1)[0];
        $this->assertSame(2, $alert['dose_number']);
        $this->assertSame('2026-12-20', $alert['due_date']);
        $this->assertTrue($alert['is_overdue']);
    }

    public function test_alerts_use_the_clinic_date_before_the_utc_day_changes(): void
    {
        $this->travelTo('2026-12-23 23:00:00');
        $this->createVaccine('Hepatitis B');
        $this->createCourse(['2026-12-23']);

        $alerts = array_column($this->getDashboardAlerts(), 'is_overdue', 'due_date');

        $this->assertSame(['2026-12-23' => true, '2026-12-24' => false], $alerts);
    }

    public function test_dashboard_query_count_does_not_grow_with_patients(): void
    {
        $this->createCourse(['2026-12-20']);
        $this->getDashboardAlerts();
        $before = $this->countDashboardQueries();

        foreach (Patient::factory()->count(3)->create(['date_of_birth' => '2020-01-01']) as $patient) {
            $this->createCourse(['2026-12-20'], patient: $patient);
        }

        $this->createVaccine('Hepatitis B');

        $this->assertSame($before, $this->countDashboardQueries());
    }

    /** @return list<array<string, mixed>> */
    private function assertBothPagesAlert(int $count): array
    {
        $dashboard = $this->getDashboardAlerts();

        $this->post(route('appointments.store'), [
            'patient_id' => $this->patient->id,
            'appointment_date' => '2026-12-26',
            'appointment_time' => '09:00',
            'type' => 'vaccination',
        ])->assertSessionHasNoErrors();

        $appointment = Appointment::latest('id')->first()->vaccine_alerts ?? [];
        $shared = array_map(
            fn (array $alert) => array_diff_key($alert, ['patient' => null, 'is_overdue' => null]),
            $dashboard,
        );

        $this->assertCount($count, $dashboard);
        $this->assertEquals($shared, $appointment);

        return $dashboard;
    }

    /** @return list<array<string, mixed>> */
    private function getDashboardAlerts(): array
    {
        return $this->get(route('dashboard'))->assertOk()->inertiaProps('vaccinationDueAlerts');
    }

    private function countDashboardQueries(): int
    {
        DB::flushQueryLog();
        DB::enableQueryLog();
        $this->getDashboardAlerts();
        DB::disableQueryLog();

        return count(DB::getQueryLog());
    }

    private function updateDose(VaccineCourse $course, array $data): void
    {
        $this->patch(route('patients.vaccine-courses.update', [$this->patient, $course->id]), [
            'dose' => $course->fresh()->nextDose()->id,
            ...$data,
        ])->assertSessionHasNoErrors();
    }

    private function createVaccine(string $name): Vaccine
    {
        $vaccine = Vaccine::create(['name' => $name, 'created_by' => $this->admin->id]);
        $vaccine->ageRules()->create([
            'min_age' => 0,
            'min_age_unit' => 'day',
            'dose_rules' => [
                ['interval' => null],
                ['interval' => 1, 'interval_unit' => 'month'],
            ],
        ]);

        return $vaccine;
    }

    /**
     * @param  list<string>  $scheduled
     * @param  list<string>  $administered
     */
    private function createCourse(array $scheduled, array $administered = [], ?Patient $patient = null): VaccineCourse
    {
        $course = VaccineCourse::create([
            'patient_id' => ($patient ?? $this->patient)->id,
            'vaccine_id' => $this->vaccine->id,
            'name' => $this->vaccine->name,
            'schedule_type' => 'custom',
            'created_by' => $this->admin->id,
        ]);

        foreach ($scheduled as $index => $date) {
            $course->doses()->make(['number' => $index + 1, 'scheduled' => $date])
                ->forceFill(['administered' => $administered[$index] ?? null])
                ->save();
        }

        return $course;
    }
}
