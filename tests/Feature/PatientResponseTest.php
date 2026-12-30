<?php

namespace Tests\Feature;

use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class PatientResponseTest extends TestCase
{
    use RefreshDatabase;

    public function test_patient_search_keeps_totals_and_stable_order_across_pages(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $this->travelTo(now()->startOfSecond());
        $matching = Patient::factory()->count(21)->create(['first_name' => 'Testneedle']);
        Patient::factory()->create(['first_name' => 'Testneedle'])->delete();
        Patient::factory()->create(['first_name' => 'Unrelated']);

        $this->get(route('patients.index', ['search' => 'needle']))
            ->assertInertia(fn (Assert $page) => $page
                ->component('patients/index')
                ->where('search', 'needle')
                ->where('patients.total', 21)
                ->where('patients.current_page', 1)
                ->has('patients.data', 20)
                ->where('patients.data.0.id', $matching->last()->id)
                ->where('patients.data.19.id', $matching[1]->id));

        $this->get(route('patients.index', ['search' => 'needle', 'page' => 2]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('patients.total', 21)
                ->where('patients.current_page', 2)
                ->has('patients.data', 1)
                ->where('patients.data.0.id', $matching->first()->id));
    }

    public function test_prescription_items_require_an_explicit_dose_on_create_and_update(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);
        $patient = Patient::factory()->create();
        $visit = $patient->visits()->create(['type' => 'OPD', 'status' => 'active', 'created_by' => $user->id]);
        $item = [
            'medicine_id' => Medicine::factory()->create(['strength' => '500 mg'])->id,
            'route_id' => MedicationRoute::create(['name' => 'Oral'])->id,
            'quantity' => 2,
            'morning' => null,
        ];
        $payload = ['visit_id' => $visit->id, 'items' => [$item]];
        $store = route('patients.prescriptions.store', $patient);

        $this->post($store, $payload)->assertSessionHasErrors('items.0.morning');
        $this->assertDatabaseCount('prescriptions', 0);

        $payload['items'][0]['night'] = 1;
        $this->post($store, $payload)->assertSessionHasNoErrors();
        $prescription = $visit->prescriptions()->sole();
        $payload['items'][0]['night'] = 0;
        $this->put(route('patients.prescriptions.update', [$patient, $prescription]), $payload)
            ->assertSessionHasErrors('items.0.morning');
        $this->assertDatabaseHas('prescription_items', ['prescription_id' => $prescription->id, 'morning' => null, 'night' => 1]);
    }

    public function test_medication_search_filters_selected_visit_before_pagination(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);
        $patient = Patient::factory()->create();
        $visitData = ['type' => 'IPD', 'created_by' => $user->id];
        $previous = $patient->visits()->create($visitData + ['status' => 'closed']);
        $active = $patient->visits()->create($visitData + ['status' => 'active']);
        $medicine = Medicine::factory()->create(['name' => 'Paracetamol']);
        $other = Medicine::factory()->create(['name' => 'Ibuprofen']);
        $order = ['dosage' => 1, 'unit' => 'tablet', 'interval' => '8h'];
        $active->medicationOrders()->create($order + ['medicine_id' => $medicine->id]);

        for ($index = 0; $index < 11; $index++) {
            $previous->medicationOrders()->create($order + ['medicine_id' => $medicine->id]);
        }

        $previous->medicationOrders()->create($order + ['medicine_id' => $other->id]);

        $this->get(route('patients.show', [
            $patient, 'visit' => $previous->id, 'tab' => 'medication-orders', 'search' => 'para', 'page' => 2,
        ]))->assertInertia(fn (Assert $page) => $page
            ->where('selectedVisit.id', $previous->id)
            ->loadDeferredProps(fn (Assert $page) => $page
                ->where('medicationOrders.total', 11)
                ->where('medicationOrders.current_page', 2)
                ->has('medicationOrders.data', 1)
                ->where('medicationOrders.data.0.medicine.id', $medicine->id)
                ->where('consultations.current_page', 1)));
    }

    public function test_dispensings_are_limited_to_the_selected_visit(): void
    {
        $user = User::factory()->admin()->create();
        $this->actingAs($user);
        $patient = Patient::factory()->create();
        $visitData = ['type' => 'OPD', 'created_by' => $user->id];
        $previous = $patient->visits()->create($visitData + ['status' => 'closed']);
        $active = $patient->visits()->create($visitData + ['status' => 'active']);
        $dispensing = ['medicine_id' => Medicine::factory()->create()->id, 'quantity' => 1, 'dispensed_at' => now()];
        $previousDispensing = $patient->medicineDispensings()->create($dispensing + ['visit_id' => $previous->id]);
        $activeDispensing = $patient->medicineDispensings()->create($dispensing + ['visit_id' => $active->id]);

        foreach ([[$previous, $previousDispensing], [$active, $activeDispensing]] as [$visit, $expected]) {
            $this->get(route('patients.show', [$patient, 'visit' => $visit->id, 'tab' => 'dispensing']))
                ->assertInertia(fn (Assert $page) => $page
                    ->loadDeferredProps(fn (Assert $page) => $page
                        ->where('dispensings.total', 1)
                        ->where('dispensings.data.0.id', $expected->id)));
        }
    }

    public function test_dispensing_requires_a_visit(): void
    {
        $this->actingAs(User::factory()->admin()->create());
        $patient = Patient::factory()->create();

        $this->post(route('patients.dispensings.store', $patient), [
            'items' => [['medicine_id' => Medicine::factory()->create()->id, 'quantity' => 1]],
        ])->assertSessionHasErrors('visit_id');
        $this->assertDatabaseCount('medicine_dispensings', 0);
    }

    public function test_patient_phone_number_must_be_unique(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $patient = Patient::factory()->create(['phone_number' => '010000101']);
        $otherPatient = Patient::factory()->create(['phone_number' => '010000102']);
        $data = [
            'khmer_first_name' => 'សុខ',
            'khmer_last_name' => 'សាន',
            'date_of_birth' => '2000-01-01',
            'phone_number' => $patient->phone_number,
            'gender' => 'female',
        ];

        $this->post(route('patients.store'), $data)
            ->assertSessionHasErrors('phone_number');

        $this->put(route('patients.update', $otherPatient), $data)
            ->assertSessionHasErrors('phone_number');

        $this->assertDatabaseCount('patients', 2);
        $this->assertSame('010000102', $otherPatient->refresh()->phone_number);

        $this->put(route('patients.update', $patient), $data)
            ->assertRedirectToRoute('patients.index')
            ->assertSessionHasNoErrors();
    }

    public function test_patient_changes_redirect_to_the_list_with_success_messages(): void
    {
        $this->actingAs(User::factory()->admin()->create());

        $data = [
            'khmer_first_name' => 'សុខ',
            'khmer_last_name' => 'សាន',
            'date_of_birth' => '2000-01-01',
            'phone_number' => '012345678',
            'gender' => 'male',
        ];

        $this->post(route('patients.store'), $data)
            ->assertRedirectToRoute('patients.index')
            ->assertSessionHas('success', 'Patient created successfully');

        $patient = Patient::sole();
        $data['first_name'] = 'Sok';

        $this->put(route('patients.update', $patient), $data)
            ->assertRedirectToRoute('patients.index')
            ->assertSessionHas('success', 'Patient updated successfully');

        $this->assertSame('Sok', $patient->refresh()->first_name);

        $this->delete(route('patients.destroy', $patient))
            ->assertRedirectToRoute('patients.index')
            ->assertSessionHas('success', 'Patient deleted successfully');

        $this->assertSoftDeleted($patient);
    }
}
