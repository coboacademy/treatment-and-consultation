<?php

namespace Tests\Feature;

use App\Models\MedicalHistoryEntry;
use App\Models\Patient;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PageDataPermissionTest extends TestCase
{
    use RefreshDatabase;

    private Patient $patient;

    private Visit $visit;

    protected function setUp(): void
    {
        parent::setUp();

        $author = User::factory()->create();
        $this->patient = Patient::factory()->create(['allergy' => null]);
        $this->visit = $this->patient->visits()->create([
            'type' => 'IPD', 'status' => 'active', 'created_by' => $author->id, 'paid_amount' => 25,
        ]);
        $this->patient->consultations()->create([
            'visit_id' => $this->visit->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Malaria',
            'weight' => 60, 'created_by' => $author->id,
        ]);

        $allergy = new MedicalHistoryEntry([
            'section' => 'allergies', 'name' => 'Penicillin', 'status' => 'active', 'source' => 'reported',
        ]);
        $allergy->patient_id = $this->patient->id;
        $allergy->created_by = $author->id;
        $allergy->updated_by = $author->id;
        $allergy->save();
    }

    /** The module data each role may receive on the patient page. */
    public static function patientPageData(): array
    {
        $lookups = ['medicines', 'units', 'medicationRoutes', 'medicineInstructions'];
        $vaccination = ['vaccineCourses', 'vaccineOptions'];
        $doctor = [
            'medicalHistory', 'activeVisits', 'consultations', 'surveillance', 'paraClinicRequests',
            'medicationOrders', 'prescription', 'attachments', ...$lookups, ...$vaccination,
        ];

        return [
            'Admin' => ['Admin', [...$doctor, 'dispensings', 'billing']],
            'Doctor' => ['Doctor', $doctor],
            'Nurse' => ['Nurse', ['activeVisits', 'surveillance', 'medicationOrders', ...$lookups, ...$vaccination]],
            'Receptionist' => ['Receptionist', ['activeVisits', 'billing']],
            'Pharmacist' => ['Pharmacist', ['activeVisits', 'prescription', 'dispensings', ...$lookups]],
        ];
    }

    #[DataProvider('patientPageData')]
    public function test_patient_page_sends_only_viewable_data(string $role, array $expected): void
    {
        $user = User::factory()->create()->assignRole($role);
        $modules = self::patientPageData()['Admin'][1];

        // Allergies are a safety warning, so every role that opens the patient sees them.
        $response = $this->actingAs($user)->get(route('patients.show', $this->patient))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->where('activeAllergies', ['Penicillin']));

        $page = $response->viewData('page');
        $sent = [...array_keys($page['props']), ...array_merge(...array_values($page['deferredProps']))];

        $this->assertEqualsCanonicalizing($expected, array_values(array_intersect($modules, $sent)));
    }

    public function test_patient_page_hides_values_taken_from_other_modules(): void
    {
        $receptionist = User::factory()->create()->assignRole('Receptionist');
        $doctor = User::factory()->create()->assignRole('Doctor');

        $this->actingAs($receptionist)->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page
                ->where('latestWeight', null)
                ->where('selectedVisit.paid_amount', fn ($amount) => (float) $amount === 25.0)
                ->loadDeferredProps(fn (Assert $page) => $page->where('consultationDiagnoses', [])));

        $this->actingAs($doctor)->get(route('patients.show', $this->patient))
            ->assertInertia(fn (Assert $page) => $page
                ->where('latestWeight', fn ($weight) => (float) $weight === 60.0)
                ->missing('selectedVisit.paid_amount')
                ->missing('allVisits.0.paid_amount')
                ->loadDeferredProps(fn (Assert $page) => $page->where('consultationDiagnoses', ['Malaria'])));
    }

    public function test_medical_history_links_only_records_the_user_can_view(): void
    {
        $user = User::factory()->create()->givePermissionTo(['view_patient', 'view_medical_history']);
        $assertSources = function (array $expected) use ($user) {
            $this->actingAs($user->fresh())->get(route('patients.show', $this->patient))
                ->assertInertia(fn (Assert $page) => $page->loadDeferredProps('history', fn (Assert $page) => $page
                    ->where('medicalHistory', fn ($records) => $records->pluck('source')->sort()->values()->all() === $expected)));
        };

        $assertSources(['reported']);

        $user->givePermissionTo('view_consultation');
        $assertSources(['consultation', 'reported']);
    }

    public function test_visit_page_sends_only_viewable_records(): void
    {
        $this->visit->paraClinicRequests()->create([
            'patient_id' => $this->patient->id, 'request_number' => 'PC-1',
            'request_date' => now(), 'status' => 'pending',
        ]);

        $this->actingAs(User::factory()->create()->assignRole('Pharmacist'))
            ->get(route('visits.show', $this->visit))
            ->assertInertia(fn (Assert $page) => $page
                ->where('consultations', [])->where('paraclinicRequests', []));

        $this->actingAs(User::factory()->create()->assignRole('Doctor'))
            ->get(route('visits.show', $this->visit))
            ->assertInertia(fn (Assert $page) => $page
                ->has('consultations', 1)->has('paraclinicRequests', 1));
    }

    public function test_dashboard_sends_only_viewable_data(): void
    {
        $this->actingAs(User::factory()->create()->assignRole('Receptionist'))->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('patientCount', 1)->where('vaccinationDueAlerts', null));

        $this->actingAs(User::factory()->create()->givePermissionTo('view_dashboard', 'view_vaccination'))->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page
                ->where('patientCount', null)->where('vaccinationDueAlerts', null));

        $this->actingAs(User::factory()->create()->assignRole('Nurse'))->get(route('dashboard'))
            ->assertInertia(fn (Assert $page) => $page->where('vaccinationDueAlerts', []));
    }

    public function test_vaccination_pages_hide_visits_and_payments_without_permission(): void
    {
        $user = User::factory()->create()->givePermissionTo('view_patient', 'view_vaccination');

        $this->actingAs($user)->get(route('vaccination.index'))
            ->assertInertia(fn (Assert $page) => $page->where('activeVisits', []));
        $this->actingAs($user)->get(route('vaccination.workflow', $this->patient))
            ->assertInertia(fn (Assert $page) => $page->where('selectedVisit', null)->where('allVisits', []));

        $this->actingAs(User::factory()->create()->assignRole('Nurse'))
            ->get(route('vaccination.workflow', $this->patient))
            ->assertInertia(fn (Assert $page) => $page
                ->where('selectedVisit.id', $this->visit->id)
                ->missing('selectedVisit.paid_amount'));
    }
}
