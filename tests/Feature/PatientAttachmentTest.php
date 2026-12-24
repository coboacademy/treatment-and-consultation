<?php

namespace Tests\Feature;

use App\Models\Patient;
use App\Models\PatientAttachment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class PatientAttachmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake();
        $this->actingAs(User::factory()->admin()->create());
    }

    /** @return array<string, array{string, string, string}> */
    public static function fileTypes(): array
    {
        return [
            'png' => ['scan.png', 'image/png', 'inline'],
            'pdf' => ['report.pdf', 'application/pdf', 'inline'],
            'svg' => ['drawing.svg', 'image/svg+xml', 'attachment'],
            'html content' => ['notes.txt', 'text/html', 'attachment'],
            'xml' => ['data.xml', 'text/xml', 'attachment'],
        ];
    }

    #[DataProvider('fileTypes')]
    public function test_only_safe_types_open_in_the_browser(string $name, string $type, string $disposition): void
    {
        $response = $this->get(route('patients.attachments.view', $this->createAttachment($name, $type)))->assertOk();

        $this->assertStringStartsWith("{$disposition};", $response->headers->get('Content-Disposition'));
        $this->assertStringStartsWith($type, $response->headers->get('Content-Type'));
        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $this->assertSame('content', $response->streamedContent());
    }

    public function test_file_name_cannot_break_the_header(): void
    {
        $attachment = $this->createAttachment('a"; x="ចាន់.png', 'image/png');

        $disposition = $this->get(route('patients.attachments.view', $attachment))
            ->assertOk()
            ->headers->get('Content-Disposition');

        $this->assertStringContainsString('filename="a\"; x=\"', $disposition);
    }

    public function test_svg_can_still_be_uploaded(): void
    {
        $patient = Patient::factory()->create();
        $svg = UploadedFile::fake()->createWithContent('drawing.svg', '<svg xmlns="http://www.w3.org/2000/svg"/>');

        $this->post(route('patients.attachments.upload', $patient), ['file' => $svg])->assertSessionHasNoErrors();

        $this->assertSame('drawing.svg', PatientAttachment::sole()->file_name);
    }

    private function createAttachment(string $name, string $type): PatientAttachment
    {
        Storage::put('patient-attachments/stored', 'content');

        return Patient::factory()->create()->attachments()->create([
            'file_name' => $name, 'file_path' => 'patient-attachments/stored', 'file_type' => $type, 'file_size' => 7,
        ]);
    }
}
