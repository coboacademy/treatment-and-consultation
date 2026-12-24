<?php

namespace Tests\Feature;

use App\Models\Charge;
use App\Models\Patient;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\VaccineCourse;
use App\Models\VaccineCourseDose;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use RuntimeException;
use Tests\TestCase;

class VaccineDoseChargeTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $nurse;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $this->admin = User::factory()->admin()->create();
        $this->nurse = User::factory()->create()->assignRole('Nurse');
        $this->patient = Patient::factory()->create(['date_of_birth' => '2020-01-01']);
        $this->actingAs($this->nurse);
    }

    public function test_each_administered_dose_is_charged_at_the_price_of_that_day(): void
    {
        $vaccine = $this->createVaccine('Penta', 12.5);
        $course = $this->createCourse($vaccine);
        $this->assertSame(0, Charge::count());

        $this->recordDose($course, '2026-12-20');

        $charge = Charge::sole();
        $this->assertTrue($charge->source->is($course->doses()->first()));
        $this->assertSame($this->patient->id, $charge->patient_id);
        $this->assertNull($charge->visit_id);
        $this->assertSame('Penta, dose 1', $charge->description);
        $this->assertSame('12.50', $charge->amount);
        $this->assertSame('2026-12-20', $charge->date->toDateString());

        $this->setPrice($vaccine, 20);
        $this->recordDose($course, '2026-12-24');

        $this->assertSame(['12.50', '20.00'], Charge::orderBy('id')->pluck('amount')->all());
    }

    public function test_waived_doses_closed_schedules_and_free_vaccines_are_not_charged(): void
    {
        $course = $this->createCourse($this->createVaccine('Penta', 12.5));
        $this->updateCourse($course, ['action' => 'waive']);
        $this->updateCourse($course, ['action' => 'close']);
        $this->recordDose($this->createCourse($this->createVaccine('BCG', 0)), '2026-12-24');

        $this->assertSame(0, Charge::count());
    }

    public function test_recording_the_same_dose_twice_creates_one_charge(): void
    {
        $course = $this->createCourse($this->createVaccine('Penta', 12.5));
        $data = ['action' => 'record', 'dose' => $course->nextDose()->id, 'administered' => '2026-12-24'];
        $url = route('patients.vaccine-courses.update', [$this->patient, $course->id]);

        $this->patch($url, $data)->assertSessionHasNoErrors();
        $this->patch($url, $data)->assertSessionHasErrors('dose');

        $this->assertSame(1, Charge::count());
    }

    public function test_setting_a_price_fills_only_the_missing_prices_of_that_vaccine(): void
    {
        $vaccine = $this->createVaccine('Penta', null);
        $other = $this->createVaccine('BCG', null);
        $this->recordDose($this->createCourse($vaccine), '2026-12-24');
        $this->recordDose($this->createCourse($other), '2026-12-24');
        $this->assertSame([null, null], Charge::pluck('amount')->all());

        $this->setPrice($vaccine, 15);
        $this->assertSame(['15.00', null], Charge::orderBy('id')->pluck('amount')->all());

        $this->setPrice($vaccine, 30);
        $this->assertSame(['15.00', null], Charge::orderBy('id')->pluck('amount')->all());

        $this->setPrice($vaccine, 0);
        $this->setPrice($other, 0);
        $this->assertSame(['15.00'], Charge::pluck('amount')->all());
    }

    public function test_correcting_a_dose_moves_its_charge_but_keeps_the_amount(): void
    {
        $vaccine = $this->createVaccine('Penta', 12.5);
        $course = $this->createCourse($vaccine);
        $this->recordDose($course, '2026-12-24');
        $this->setPrice($vaccine, 20);

        $this->correctDose($course->doses()->first(), '2026-12-22');

        $this->assertSame('12.50', Charge::sole()->amount);
        $this->assertSame('2026-12-22', Charge::sole()->date->toDateString());
    }

    public function test_doses_recorded_before_charges_existed_stay_uncharged(): void
    {
        $vaccine = $this->createVaccine('Penta', null);
        $dose = $this->createCourse($vaccine)->doses()->first();
        $dose->forceFill(['administered' => '2026-11-01'])->save();

        $this->correctDose($dose, '2026-11-02');
        $this->setPrice($vaccine, 20);

        $this->assertSame(0, Charge::count());
    }

    public function test_dose_is_not_saved_without_its_charge(): void
    {
        $course = $this->createCourse($this->createVaccine('Penta', 12.5));
        Charge::creating(fn () => throw new RuntimeException('Charge failed'));

        $this->patch(route('patients.vaccine-courses.update', [$this->patient, $course->id]), [
            'action' => 'record', 'dose' => $course->nextDose()->id, 'administered' => '2026-12-24',
        ])->assertServerError();

        $this->assertNull($course->doses()->first()->administered);
    }

    public function test_billing_section_shows_a_missing_price(): void
    {
        $this->recordDose($this->createCourse($this->createVaccine('Penta', 12.5)), '2026-12-23');
        $this->recordDose($this->createCourse($this->createVaccine('BCG', null)), '2026-12-24');

        $this->actingAs(User::factory()->create()->assignRole('Receptionist'))
            ->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page
                ->loadDeferredProps('billing', fn (Assert $page) => $page
                    ->where('patientBilling.not_invoiced_total', 12.5)
                    ->where('patientBilling.charges.0.source', 'vaccine_course_dose')
                    ->where('patientBilling.charges.0.visit_id', null)
                    ->where('patientBilling.charges.0.amount', null)
                    ->where('patientBilling.charges.1.amount', 12.5)));
    }

    public function test_nurse_receives_no_price_in_the_vaccination_tab(): void
    {
        $this->recordDose($this->createCourse($this->createVaccine('Penta', 98.76)), '2026-12-24');

        $this->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page
                ->missing('patientBilling')
                ->loadDeferredProps(fn (Assert $page) => $page
                    ->missing('patientBilling')
                    ->missing('billing')
                    ->has('vaccineCourses', 1)
                    ->has('vaccineOptions', 1)
                    ->where('vaccineCourses', fn ($courses) => ! str_contains($courses->toJson(), '98.76'))
                    ->where('vaccineOptions', fn ($options) => ! str_contains($options->toJson(), '98.76'))));
    }

    private function createVaccine(string $name, ?float $price): Vaccine
    {
        return Vaccine::create(['name' => $name, 'price' => $price]);
    }

    private function createCourse(Vaccine $vaccine): VaccineCourse
    {
        $this->post(route('patients.vaccine-courses.store', $this->patient), [
            'vaccine_id' => $vaccine->id, 'schedule_type' => 'custom', 'dates' => ['2026-12-01', '2026-12-24'],
        ])->assertSessionHasNoErrors();

        return VaccineCourse::latest('id')->first();
    }

    private function updateCourse(VaccineCourse $course, array $data): void
    {
        $this->patch(route('patients.vaccine-courses.update', [$this->patient, $course->id]), [
            'dose' => $course->fresh()->nextDose()->id, ...$data,
        ])->assertSessionHasNoErrors();
    }

    private function recordDose(VaccineCourse $course, string $date): void
    {
        $this->updateCourse($course, ['action' => 'record', 'administered' => $date]);
    }

    private function correctDose(VaccineCourseDose $dose, string $date): void
    {
        $this->actingAs($this->admin)
            ->patch(route('patients.vaccine-courses.doses.update', [$this->patient, $dose->course_id, $dose->id]), [
                'administered' => $date,
            ])->assertSessionHasNoErrors();
        $this->actingAs($this->nurse);
    }

    private function setPrice(Vaccine $vaccine, float $price): void
    {
        $unit = Unit::firstOrCreate(['name' => 'ml']);

        $this->actingAs($this->admin)->put(route('vaccines.update', $vaccine), [
            'name' => $vaccine->name,
            'price' => $price,
            'age_rules' => [[
                'min_age' => 0, 'min_age_unit' => 'day',
                'dose_rules' => [['amount' => 1, 'amount_unit_id' => $unit->id]],
            ]],
        ])->assertSessionHasNoErrors();
        $this->actingAs($this->nurse);
    }
}
