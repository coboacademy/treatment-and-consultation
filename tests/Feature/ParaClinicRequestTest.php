<?php

namespace Tests\Feature;

use App\Models\DiagnosticTest;
use App\Models\ParaClinicRequest;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class ParaClinicRequestTest extends TestCase
{
    use RefreshDatabase;

    /** @return array<string, array{string, string, bool}> */
    public static function statusChanges(): array
    {
        return [
            'pending to requested' => ['pending', 'requested', true],
            'pending to completed' => ['pending', 'completed', false],
            'requested to completed' => ['requested', 'completed', true],
            'requested to pending' => ['requested', 'pending', false],
            'completed to requested' => ['completed', 'requested', false],
            'cancelled to pending' => ['cancelled', 'pending', false],
            'unchanged' => ['completed', 'completed', true],
        ];
    }

    #[DataProvider('statusChanges')]
    public function test_edit_follows_the_status_steps(string $from, string $to, bool $isAllowed): void
    {
        $request = $this->createRequest($from);

        $response = $this->put(
            route('para-clinic-requests.update', $request),
            [...$this->payload($request), 'status' => $to, 'notes' => 'Edited'],
        );

        if ($isAllowed) {
            $response->assertSessionHasNoErrors();
            $this->assertSame([$to, 'Edited'], [$request->fresh()->status, $request->fresh()->notes]);

            return;
        }

        $response->assertSessionHasErrors('status');
        $this->assertSame([$from, null], [$request->fresh()->status, $request->fresh()->notes]);
    }

    public function test_edit_without_status_keeps_it(): void
    {
        $request = $this->createRequest('requested');

        $this->put(route('para-clinic-requests.update', $request), $this->payload($request))
            ->assertSessionHasNoErrors();

        $this->assertSame('requested', $request->fresh()->status);
    }

    public function test_status_button_follows_the_same_steps(): void
    {
        $request = $this->createRequest('pending');

        $this->patch(route('para-clinic-requests.update-status', $request), ['status' => 'completed'])
            ->assertSessionHasErrors('status');
        $this->assertSame('pending', $request->fresh()->status);

        $this->patch(route('para-clinic-requests.update-status', $request), ['status' => 'requested'])
            ->assertSessionHasNoErrors();
        $this->assertSame('requested', $request->fresh()->status);
    }

    private function createRequest(string $status): ParaClinicRequest
    {
        $this->actingAs(User::factory()->admin()->create());

        return Patient::factory()->create()->paraClinicRequests()->create([
            'request_date' => '2026-01-01 08:00', 'status' => $status,
        ]);
    }

    /** @return array<string, mixed> */
    private function payload(ParaClinicRequest $request): array
    {
        return [
            'patient_id' => $request->patient_id,
            'request_date' => '01-01-2026 08:00',
            'tests' => [DiagnosticTest::create(['name' => 'Blood count', 'price' => 5])->id],
        ];
    }
}
