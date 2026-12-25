<?php

namespace Database\Seeders;

use App\Imports\GazetteerImport;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use RuntimeException;
use Symfony\Component\Finder\SplFileInfo;
use Throwable;

class GazetteerSeeder extends Seeder
{
    public function run(GazetteerImport $import): void
    {
        $path = storage_path('app/gazetteer');
        $files = File::isDirectory($path) ? File::files($path) : [];
        $workbooks = array_filter(
            $files,
            fn (SplFileInfo $file): bool => strtolower($file->getExtension()) === 'xlsx',
        );

        if ($workbooks === []) {
            $this->command?->warn('No gazetteer spreadsheets found in storage/app/gazetteer.');

            return;
        }

        foreach ($workbooks as $workbook) {
            try {
                $import->import($workbook->getPathname());
            } catch (Throwable $exception) {
                throw new RuntimeException(
                    "Unable to import gazetteer workbook {$workbook->getFilename()}. {$exception->getMessage()}",
                    previous: $exception,
                );
            }
        }
    }
}
