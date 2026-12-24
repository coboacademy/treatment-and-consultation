<?php

namespace Tests\Feature;

use App\Enums\AppointmentStatus;
use App\Models\Appointment;
use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AppointmentTest extends TestCase
{
    use RefreshDatabase;

    private const TODAY = '2026-12-24';

    private User $receptionist;

    private User $doctor;

    private Patient $patient;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-23 23:00:00');
        $this->receptionist = User::factory()->create()->assignRole('Receptionist');
        $this->doctor = User::factory()->create(['name' => 'Dr. Dara'])->assignRole('Doctor');
        $this->patient = Patient::factory()->create();
        $this->actingAs($this->receptionist);
    }

    public function test_guest_is_redirected_to_login(): void
    {
        auth()->logout();

        $this->get(route('appointments.index'))->assertRedirect(route('login'));
        $this->patch(route('appointments.arrive', $this->createAppointment()))->assertRedirect(route('login'));
    }

    public function test_nurse_can_view_but_not_change_appointments(): void
    {
        $appointment = $this->createAppointment();
        $this->actingAs(User::factory()->create()->assignRole('Nurse'));

        $this->get(route('appointments.index'))->assertOk();

        foreach (['arrive', 'cancel', 'no-show', 'reschedule'] as $action) {
            $this->patch(route("appointments.$action", $appointment))->assertForbidden();
        }

        $this->put(route('appointments.update', $appointment), $this->payload())->assertForbidden();
        $this->delete(route('appointments.destroy', $appointment))->assertForbidden();
        $this->assertSame(AppointmentStatus::Scheduled, $appointment->fresh()->status);
    }

    public function test_list_opens_on_the_clinic_day_in_time_order(): void
    {
        $late = $this->createAppointment(['appointment_time' => '14:00']);
        $early = $this->createAppointment(['appointment_time' => '08:30']);
        $tomorrow = $this->createAppointment(['appointment_date' => '2026-12-25']);
        $deleted = Patient::factory()->create();
        $this->createAppointment(['patient_id' => $deleted->id]);
        $deleted->delete();

        $this->assertSame([$early->id, $late->id], $this->listIds());
        $this->assertSame([$tomorrow->id], $this->listIds(['date' => '2026-12-25']));
        $this->assertSame([$tomorrow->id, $early->id, $late->id], $this->listIds(['date' => 'all']));
        $this->assertSame([$early->id, $late->id], $this->listIds(['date' => 'nonsense']));

        $this->get(route('appointments.index'))->assertInertia(fn (Assert $page) => $page
            ->where('date', self::TODAY)
            ->where('today', self::TODAY)
            ->where('appointments.data.0.patient.phone_number', $this->patient->phone_number));
    }

    public function test_list_is_filtered_by_search_doctor_and_status(): void
    {
        $other = Patient::factory()->create(['phone_number' => '099887766']);
        $withDoctor = $this->createAppointment(['doctor_id' => $this->doctor->id]);
        $cancelled = $this->createAppointment(['patient_id' => $other->id, 'status' => 'cancelled']);
        $old = $this->createAppointment(['appointment_date' => '2026-12-20']);

        $this->assertSame([$cancelled->id], $this->listIds(['search' => '0998877']));
        $this->assertSame([$withDoctor->id], $this->listIds(['doctor' => $this->doctor->id]));
        $this->assertSame([$cancelled->id], $this->listIds(['status' => 'cancelled']));
        $this->assertSame([$old->id], $this->listIds(['date' => 'all', 'status' => 'not_updated']));
    }

    public function test_doctor_list_has_active_users_who_can_write_consultations(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Admin']);
        User::factory()->create()->assignRole('Nurse');
        User::factory()->create()->assignRole('Doctor')->forceFill(['deactivated_at' => now()])->save();

        $this->get(route('appointments.index'))->assertInertia(fn (Assert $page) => $page
            ->where('doctors', [
                ['id' => $admin->id, 'name' => 'Admin'],
                ['id' => $this->doctor->id, 'name' => 'Dr. Dara'],
            ]));
    }

    public function test_receptionist_and_doctor_can_book(): void
    {
        $this->from(route('appointments.index', ['date' => 'all']))
            ->post(route('appointments.store'), $this->payload(['doctor_id' => $this->doctor->id]))
            ->assertRedirect(route('appointments.index', ['date' => 'all']))
            ->assertSessionHas('success', 'Appointment created successfully');

        $this->actingAs($this->doctor)
            ->post(route('appointments.store'), $this->payload(['appointment_time' => '10:00']))
            ->assertSessionHasNoErrors();

        $this->assertDatabaseCount('appointments', 2);
        $this->assertDatabaseHas('appointments', [
            'patient_id' => $this->patient->id, 'doctor_id' => $this->doctor->id, 'appointment_time' => '09:00',
            'status' => 'scheduled', 'created_by' => $this->receptionist->id,
        ]);
    }

    /** @return array<string, array{string, mixed}> */
    public static function invalidValues(): array
    {
        return [
            'missing patient' => ['patient_id', null],
            'unknown patient' => ['patient_id', 999],
            'past date' => ['appointment_date', '2026-12-23'],
            'date in another format' => ['appointment_date', '24-12-2026'],
            'missing time' => ['appointment_time', null],
            'time that is not a time' => ['appointment_time', 'morning'],
            'impossible time' => ['appointment_time', '25:00'],
            'unknown type' => ['type', 'surgery'],
            'unknown doctor' => ['doctor_id', 999],
            'long notes' => ['notes', str_repeat('a', 1001)],
        ];
    }

    #[DataProvider('invalidValues')]
    public function test_booking_is_validated(string $field, mixed $value): void
    {
        $this->post(route('appointments.store'), $this->payload([$field => $value]))
            ->assertSessionHasErrors($field);

        $this->assertDatabaseEmpty('appointments');
    }

    public function test_users_who_are_not_doctors_and_deleted_patients_are_refused(): void
    {
        $this->post(route('appointments.store'), $this->payload(['doctor_id' => $this->receptionist->id]))
            ->assertSessionHasErrors('doctor_id');

        $this->patient->delete();

        $this->post(route('appointments.store'), $this->payload())->assertSessionHasErrors('patient_id');
        $this->assertDatabaseEmpty('appointments');
    }

    public function test_doctor_and_patient_cannot_be_booked_twice_at_the_same_time(): void
    {
        $other = Patient::factory()->create();
        $this->createAppointment(['doctor_id' => $this->doctor->id]);

        $this->post(route('appointments.store'), $this->payload())
            ->assertSessionHasErrors(['appointment_time' => 'This patient already has an appointment at this time.']);
        $this->post(route('appointments.store'), $this->payload(['patient_id' => $other->id, 'doctor_id' => $this->doctor->id]))
            ->assertSessionHasErrors(['appointment_time' => 'This doctor already has an appointment at this time.']);
        $this->assertDatabaseCount('appointments', 1);

        $this->post(route('appointments.store'), $this->payload(['patient_id' => $other->id]))
            ->assertSessionHasNoErrors();
        $this->assertDatabaseCount('appointments', 2);
    }

    public function test_cancelled_appointments_and_deleted_patients_free_the_time(): void
    {
        $deleted = Patient::factory()->create();
        $this->createAppointment(['status' => 'cancelled', 'doctor_id' => $this->doctor->id]);
        $this->createAppointment(['patient_id' => $deleted->id, 'doctor_id' => $this->doctor->id]);
        $deleted->delete();

        $this->post(route('appointments.store'), $this->payload(['doctor_id' => $this->doctor->id]))
            ->assertSessionHasNoErrors();
    }

    public function test_moving_an_appointment_checks_the_date_and_the_time(): void
    {
        $this->createAppointment(['appointment_time' => '10:00']);
        $appointment = $this->createAppointment();

        $this->put(route('appointments.update', $appointment), $this->payload(['appointment_time' => '10:00']))
            ->assertSessionHasErrors('appointment_time');
        $this->put(route('appointments.update', $appointment), $this->payload(['appointment_date' => '2026-12-23']))
            ->assertSessionHasErrors('appointment_date');
        $this->assertSame('09:00', $appointment->fresh()->appointment_time);

        $this->put(route('appointments.update', $appointment), $this->payload(['appointment_date' => '2026-12-26']))
            ->assertSessionHasNoErrors();
        $this->assertSame('2026-12-26', $appointment->fresh()->appointment_date->toDateString());
    }

    public function test_old_appointment_keeps_its_date_and_inactive_doctor_when_notes_change(): void
    {
        $appointment = $this->createAppointment(['appointment_date' => '2026-12-20', 'doctor_id' => $this->doctor->id]);
        $this->doctor->forceFill(['deactivated_at' => now()])->save();

        $this->put(route('appointments.update', $appointment), $this->payload([
            'appointment_date' => '2026-12-20', 'doctor_id' => $this->doctor->id, 'notes' => 'Called twice',
        ]))->assertSessionHasNoErrors();

        $this->assertSame('Called twice', $appointment->fresh()->notes);
    }

    public function test_only_notes_change_once_an_appointment_is_not_scheduled(): void
    {
        $appointment = $this->createAppointment(['status' => 'arrived']);

        $this->put(route('appointments.update', $appointment), $this->payload([
            'appointment_date' => '2026-12-30', 'status' => 'scheduled', 'notes' => 'Came with a parent',
        ]))->assertSessionHasNoErrors();

        $appointment->refresh();
        $this->assertSame('Came with a parent', $appointment->notes);
        $this->assertSame(self::TODAY, $appointment->appointment_date->toDateString());
        $this->assertSame(AppointmentStatus::Arrived, $appointment->status);
    }

    public function test_arrival_starts_a_visit_and_links_it(): void
    {
        $appointment = $this->createAppointment();

        $response = $this->patch(route('appointments.arrive', $appointment));

        $visit = Visit::sole();
        $response->assertRedirect(route('patients.show', [
            'patient' => $this->patient, 'visit' => $visit->id, 'section' => 'visit-history',
        ]));
        $this->assertSame([$this->patient->id, 'OPD', 'active', $this->receptionist->id],
            [$visit->patient_id, $visit->type, $visit->status, $visit->created_by]);
        $this->assertSame(AppointmentStatus::Arrived, $appointment->fresh()->status);
        $this->assertSame($visit->id, $appointment->fresh()->visit_id);

        $this->patch(route('appointments.arrive', $appointment))->assertSessionHas('error');
        $this->assertDatabaseCount('visits', 1);
    }

    public function test_arrival_links_the_active_visit(): void
    {
        $visit = $this->patient->startVisit($this->receptionist);
        $appointment = $this->createAppointment();

        $this->patch(route('appointments.arrive', $appointment))->assertSessionHas('success');

        $this->assertSame($visit->id, $appointment->fresh()->visit_id);
        $this->assertDatabaseCount('visits', 1);
    }

    public function test_vaccination_arrival_starts_no_visit(): void
    {
        $appointment = $this->createAppointment(['type' => 'vaccination']);
        $second = $this->createAppointment(['type' => 'vaccination', 'appointment_time' => '10:00']);

        $this->from(route('appointments.index'))
            ->patch(route('appointments.arrive', $appointment))
            ->assertRedirect(route('appointments.index'));
        $this->actingAs($this->doctor)
            ->patch(route('appointments.arrive', $second))
            ->assertRedirect(route('patients.show', ['patient' => $this->patient, 'section' => 'vaccination']));

        $this->assertSame(AppointmentStatus::Arrived, $appointment->fresh()->status);
        $this->assertDatabaseEmpty('visits');
    }

    public function test_arrival_needs_the_visit_permission_and_the_right_day(): void
    {
        $tomorrow = $this->createAppointment(['appointment_date' => '2026-12-25']);
        $yesterday = $this->createAppointment(['appointment_date' => '2026-12-23']);

        $this->patch(route('appointments.arrive', $tomorrow))->assertSessionHas('error');
        $this->patch(route('appointments.arrive', $yesterday))->assertSessionHas('error');

        $this->actingAs(User::factory()->create()->givePermissionTo('update_appointment'))
            ->patch(route('appointments.arrive', $this->createAppointment()))
            ->assertForbidden();

        $this->assertDatabaseEmpty('visits');
        $this->assertSame(3, Appointment::where('status', 'scheduled')->count());
    }

    public function test_scheduled_appointment_is_cancelled_with_an_optional_reason(): void
    {
        $withReason = $this->createAppointment();
        $withoutReason = $this->createAppointment(['appointment_time' => '10:00']);

        $this->patch(route('appointments.cancel', $withReason), ['reason' => 'Patient travelled'])->assertSessionHas('success');
        $this->patch(route('appointments.cancel', $withoutReason))->assertSessionHas('success');
        $this->patch(route('appointments.cancel', $withReason), ['reason' => 'Again'])->assertSessionHas('error');

        $this->assertSame('Patient travelled', $withReason->fresh()->cancel_reason);
        $this->assertSame(AppointmentStatus::Cancelled, $withoutReason->fresh()->status);
    }

    public function test_no_show_is_refused_before_the_appointment_day(): void
    {
        $today = $this->createAppointment();
        $tomorrow = $this->createAppointment(['appointment_date' => '2026-12-25']);

        $this->patch(route('appointments.no-show', $today))->assertSessionHas('success');
        $this->patch(route('appointments.no-show', $tomorrow))->assertSessionHas('error');

        $this->assertSame(AppointmentStatus::NoShow, $today->fresh()->status);
        $this->assertSame(AppointmentStatus::Scheduled, $tomorrow->fresh()->status);
    }

    public function test_cancelled_and_no_show_appointments_can_be_rescheduled(): void
    {
        $cancelled = $this->createAppointment(['status' => 'cancelled', 'cancel_reason' => 'Mistake']);
        $noShow = $this->createAppointment(['status' => 'no_show', 'appointment_date' => '2026-12-20']);
        $arrived = $this->createAppointment(['status' => 'arrived']);

        $this->patch(route('appointments.reschedule', $cancelled), $this->payload())->assertSessionHas('success');
        $this->patch(route('appointments.reschedule', $noShow), $this->payload(['appointment_date' => '2026-12-20']))
            ->assertSessionHasErrors('appointment_date');
        $this->patch(route('appointments.reschedule', $noShow), $this->payload())
            ->assertSessionHasErrors('appointment_time');
        $this->patch(route('appointments.reschedule', $arrived), $this->payload(['appointment_time' => '11:00']))
            ->assertSessionHas('error');

        $this->assertSame(AppointmentStatus::Scheduled, $cancelled->fresh()->status);
        $this->assertNull($cancelled->fresh()->cancel_reason);
        $this->assertSame(AppointmentStatus::NoShow, $noShow->fresh()->status);
        $this->assertSame(AppointmentStatus::Arrived, $arrived->fresh()->status);
    }

    public function test_only_scheduled_appointments_are_deleted(): void
    {
        $scheduled = $this->createAppointment();
        $arrived = $this->createAppointment(['status' => 'arrived']);

        $this->delete(route('appointments.destroy', $scheduled))->assertSessionHas('success');
        $this->delete(route('appointments.destroy', $arrived))->assertSessionHas('error');

        $this->assertModelMissing($scheduled);
        $this->assertModelExists($arrived);
    }

    public function test_vaccine_names_need_the_vaccination_permission(): void
    {
        $vaccine = Vaccine::create(['name' => 'Penta', 'created_by' => $this->receptionist->id]);
        $vaccine->ageRules()->create(['min_age' => 0, 'min_age_unit' => 'day', 'dose_rules' => [['interval' => null]]]);
        $this->createAppointment();

        $getFirst = fn () => $this->get(route('appointments.index'))->inertiaProps('appointments.data.0');

        $this->assertSame([true, []], [$getFirst()['has_vaccines_due'], $getFirst()['vaccines_due']]);

        $this->actingAs($this->doctor);

        $this->assertSame(['Penta'], $getFirst()['vaccines_due']);
    }

    public function test_patient_page_lists_only_that_patients_appointments(): void
    {
        $appointment = $this->createAppointment();
        $this->createAppointment(['patient_id' => Patient::factory()->create()->id]);

        $this->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page->loadDeferredProps('appointments', fn (Assert $page) => $page
                ->has('patientAppointments.appointments', 1)
                ->where('patientAppointments.appointments.0.id', $appointment->id)
                ->where('patientAppointments.today', self::TODAY)
                ->has('patientAppointments.doctors', 1)));
    }

    /** @return list<int> */
    private function listIds(array $query = []): array
    {
        return array_column($this->get(route('appointments.index', $query))->assertOk()->inertiaProps('appointments.data'), 'id');
    }

    /** @return array<string, mixed> */
    private function payload(array $changes = []): array
    {
        return [
            'patient_id' => $this->patient->id,
            'doctor_id' => null,
            'appointment_date' => self::TODAY,
            'appointment_time' => '09:00',
            'type' => 'consultation',
            'notes' => null,
            ...$changes,
        ];
    }

    private function createAppointment(array $changes = []): Appointment
    {
        return Appointment::create($this->payload(['status' => 'scheduled', ...$changes]));
    }
}
