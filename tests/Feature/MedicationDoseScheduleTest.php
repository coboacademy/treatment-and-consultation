<?php

namespace Tests\Feature;

use App\Models\MedicationAdministration;
use App\Models\MedicationOrder;
use App\Models\MedicationRoute;
use App\Models\Medicine;
use App\Models\Patient;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MedicationDoseScheduleTest extends TestCase
{
    use RefreshDatabase;

    private Visit $visit;

    protected function setUp(): void
    {
        parent::setUp();

        $this->travelTo('2026-12-24 05:00:00');
        $admin = User::factory()->admin()->create();
        $this->actingAs($admin);
        $this->visit = Patient::factory()->create()->visits()->create([
            'type' => 'IPD', 'status' => 'active', 'created_by' => $admin->id,
        ]);
    }

    public function test_first_dose_is_scheduled_at_the_next_clinic_time(): void
    {
        $order = $this->createOrder('TID');

        $this->assertSame('2026-12-24 07:00:00', $this->pendingTime($order));
    }

    public function test_first_dose_uses_the_clinic_day_before_the_utc_day_changes(): void
    {
        $this->travelTo('2026-12-23 23:30:00');

        $order = $this->createOrder('QD');

        $this->assertSame('2026-12-24 01:00:00', $this->pendingTime($order));
    }

    public function test_giving_a_dose_schedules_the_next_one_in_clinic_time(): void
    {
        $order = $this->createOrder('TID');
        $dose = $order->administrations()->sole();
        $this->travelTo('2026-12-24 07:05:00');

        $this->post(route('visits.doses.administer', [$this->visit, $dose]))->assertSessionHasNoErrors();

        $this->assertSame('2026-12-24 13:00:00', $this->pendingTime($order));
    }

    public function test_migration_moves_only_pending_doses_to_clinic_time_and_back(): void
    {
        $order = $this->createOrder('PRN');
        $pending = $this->createDose($order, 'pending');
        $handled = array_map(
            fn (string $status) => $this->createDose($order, $status),
            ['provided', 'missed', 'refused', 'cancelled'],
        );

        $this->migration()->up();

        $this->assertSame('2026-12-24 01:00:00', $pending->fresh()->scheduled_at->toDateTimeString());

        foreach ($handled as $dose) {
            $this->assertSame('2026-12-24 08:00:00', $dose->fresh()->scheduled_at->toDateTimeString());
        }

        $this->migration()->down();

        $this->assertSame('2026-12-24 08:00:00', $pending->fresh()->scheduled_at->toDateTimeString());
    }

    private function createOrder(string $interval): MedicationOrder
    {
        $this->post(route('patients.medications.store', $this->visit->patient_id), [
            'visit_id' => $this->visit->id,
            'medicine_id' => Medicine::factory()->create()->id,
            'route_id' => MedicationRoute::firstOrCreate(['name' => 'Oral'])->id,
            'dosage' => 1,
            'unit' => 'tablet',
            'interval' => $interval,
            'duration' => 6,
        ])->assertSessionHasNoErrors();

        return MedicationOrder::latest('id')->firstOrFail();
    }

    private function createDose(MedicationOrder $order, string $status): MedicationAdministration
    {
        return $order->administrations()->create([
            'cycle_no' => 1, 'scheduled_at' => '2026-12-24 08:00:00', 'status' => $status,
        ]);
    }

    private function pendingTime(MedicationOrder $order): string
    {
        return $order->administrations()->where('status', 'pending')->sole()->scheduled_at->toDateTimeString();
    }

    private function migration(): Migration
    {
        return require database_path('migrations/2026_12_24_000028_move_pending_doses_to_clinic_time.php');
    }
}
