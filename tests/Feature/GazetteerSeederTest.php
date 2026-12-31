<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use RuntimeException;
use Tests\TestCase;

class GazetteerSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $disk = Storage::fake('gazetteer');
        $this->app->useStoragePath($disk->path(''));
        File::cleanDirectory(storage_path('app/gazetteer'));
        $disk->makeDirectory('app/gazetteer');
        User::factory()->admin()->create();
    }

    public function test_import_preserves_names_and_skips_existing_codes(): void
    {
        $writer = new Writer;
        $writer->openToFile(storage_path('app/gazetteer/addresses.xlsx'));
        $writer->addRow(Row::fromValues(['Province', '01', 'បន្ទាយមានជ័យ', 'Banteay Meanchey']));
        $writer->addNewSheetAndMakeItCurrent();
        $writer->addRow(Row::fromValues(['Province', 2, 'បាត់ដំបង', 'Battambang']));
        $writer->close();

        $this->artisan('db:seed')->assertSuccessful();
        $this->artisan('db:seed')->assertSuccessful();

        $this->assertDatabaseCount('gazetteers', 2);
        $this->assertDatabaseHas('gazetteers', [
            'type' => 'Province',
            'code' => 1,
            'name_in_khmer' => 'បន្ទាយមានជ័យ',
            'name_in_latin' => 'Banteay Meanchey',
        ]);
        $this->assertDatabaseHas('gazetteers', ['code' => 2, 'name_in_latin' => 'Battambang']);
    }

    public function test_invalid_row_rolls_back_the_workbook_and_reports_failure(): void
    {
        $writer = new Writer;
        $writer->openToFile(storage_path('app/gazetteer/invalid.xlsx'));
        $writer->addRow(Row::fromValues(['Province', 2, 'បាត់ដំបង', 'Battambang']));
        $writer->addRow(Row::fromValues(['Province', 3]));
        $writer->close();

        $this->assertThrows(
            fn () => $this->seed(),
            RuntimeException::class,
            'Unable to import gazetteer workbook invalid.xlsx. Invalid gazetteer data on row 2.',
        );

        $this->assertDatabaseCount('gazetteers', 0);
    }

    public function test_seeder_warns_when_no_workbooks_are_available(): void
    {
        $this->artisan('db:seed')
            ->expectsOutputToContain('No gazetteer spreadsheets found')
            ->assertSuccessful();

        $this->assertDatabaseCount('gazetteers', 0);
    }
}
