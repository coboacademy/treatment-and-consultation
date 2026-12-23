<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PatientResponseTest extends TestCase
{
    use RefreshDatabase;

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
