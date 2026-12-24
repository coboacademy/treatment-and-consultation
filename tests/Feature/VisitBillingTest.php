<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\User;
use App\Models\Vaccine;
use App\Models\Visit;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class VisitBillingTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, array{int, string}> */
    public static function payments(): array
    {
        return ['nothing' => [0, 'Unpaid'], 'part' => [40, 'Partial'], 'all' => [100, 'Paid']];
    }

    #[DataProvider('payments')]
    public function test_status_follows_the_paid_amount(int $paidAmount, string $status): void
    {
        $visit = $this->createPaidVisit(fee: 100);

        $this->patch(route('visits.billing.update', $visit), ['paid_amount' => $paidAmount])
            ->assertSessionHasNoErrors();

        $visit->refresh();
        $this->assertSame($status, $visit->payment_status);
        $this->assertEquals($paidAmount, $visit->paid_amount);
        $this->assertSame($paidAmount > 0, $visit->payment_date !== null);
    }

    public function test_unpaid_visit_cannot_be_marked_paid_without_an_amount(): void
    {
        $visit = $this->createPaidVisit(fee: 100);

        $this->patch(route('visits.billing.update', $visit), ['paid_amount' => 0, 'payment_status' => 'Paid']);

        $this->assertSame('Unpaid', $visit->fresh()->payment_status);
    }

    public function test_free_visit_can_be_marked_paid_and_stays_paid(): void
    {
        $visit = $this->createPaidVisit(fee: 0, status: 'Unpaid');

        $this->patch(route('visits.billing.update', $visit), ['paid_amount' => 0, 'payment_status' => 'Paid']);
        $this->assertSame('Paid', $visit->fresh()->payment_status);

        $this->patch(route('visits.billing.update', $visit), ['paid_amount' => 0]);
        $this->assertSame('Paid', $visit->fresh()->payment_status);
    }

    public function test_total_still_includes_old_vaccination_and_package_fees(): void
    {
        $visit = $this->createPaidVisit(fee: 100);
        $packageId = DB::table('vaccine_packages')->insertGetId(['name' => 'Child package', 'price' => 50]);

        $visit->vaccinations()->create([
            'patient_id' => $visit->patient_id, 'vaccine_id' => Vaccine::create(['name' => 'Penta'])->id,
            'dose_number' => 1, 'administered_date' => '2026-11-01', 'fee' => 5,
        ]);
        $visit->vaccinationPackagePurchases()->create([
            'patient_id' => $visit->patient_id, 'vaccine_package_id' => $packageId,
            'amount_paid' => 50, 'purchased_at' => now(),
        ]);
        $visit->vaccinationOutcome()->create([
            'patient_id' => $visit->patient_id, 'outcome' => 'deferred', 'fee' => 2,
        ]);

        $this->patch(route('visits.billing.update', $visit), ['paid_amount' => 157])
            ->assertSessionHasNoErrors();

        $summary = $visit->fresh()->billingSummary();
        $this->assertEquals(5, $summary['vaccination_fees']);
        $this->assertEquals(50, $summary['vaccine_package_fees']);
        $this->assertEquals(2, $summary['vaccination_outcome_fees']);
        $this->assertEquals(157, $summary['fee']);
        $this->assertSame('Paid', $summary['payment_status']);
    }

    private function createPaidVisit(int $fee, string $status = 'Paid'): Visit
    {
        $this->actingAs(User::factory()->admin()->create());

        $patient = Patient::factory()->create();
        $visit = $patient->visits()->create([
            'type' => 'OPD', 'status' => 'active', 'fee' => $fee, 'paid_amount' => $fee,
            'payment_status' => $status, 'payment_date' => now(),
        ]);
        $visit->consultations()->create([
            'patient_id' => $patient->id, 'chief_complaint' => 'Fever', 'diagnosis' => 'Flu', 'fee' => $fee,
        ]);

        return $visit;
    }
}
