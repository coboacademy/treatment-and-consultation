<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Writer\XLSX\Writer;
use Tests\TestCase;

class ImportGazetteerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $disk = Storage::fake('gazetteer');
        $disk->makeDirectory('app/gazetteer');
        $this->app->useStoragePath($disk->path(''));
    }

    public function test_import_preserves_names_and_skips_existing_codes(): void
    {
        $writer = new Writer;
        $writer->openToFile(storage_path('app/gazetteer/addresses.xlsx'));
        $writer->addRow(Row::fromValues(['Province', '01', 'បន្ទាយមានជ័យ', 'Banteay Meanchey']));
        $writer->addNewSheetAndMakeItCurrent();
        $writer->addRow(Row::fromValues(['Province', 2, 'បាត់ដំបង', 'Battambang']));
        $writer->close();

        $this->artisan('app:import-gazetteer')->assertSuccessful();
        $this->artisan('app:import-gazetteer')->assertSuccessful();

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

        $this->artisan('app:import-gazetteer')
            ->expectsOutput('Failed: invalid.xlsx')
            ->assertFailed();

        $this->assertDatabaseCount('gazetteers', 0);
    }
}
