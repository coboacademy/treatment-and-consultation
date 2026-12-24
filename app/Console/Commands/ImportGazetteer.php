<?php

namespace App\Console\Commands;

use App\Imports\GazetteerImport;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\File;
use Throwable;

class ImportGazetteer extends Command
{
    protected $signature = 'app:import-gazetteer';

    protected $description = 'Import gazetteer spreadsheets from storage/app/gazetteer';

    public function handle(GazetteerImport $import): int
    {
        $path = storage_path('app/gazetteer');

        if (! File::exists($path)) {
            $this->error('Gazetteer directory not found: '.$path);

            return self::FAILURE;
        }

        $failed = false;

        foreach (File::files($path) as $file) {
            if (strtolower($file->getExtension()) !== 'xlsx') {
                continue;
            }

            try {
                $this->info('Importing: '.$file->getFilename());

                $import->import($file->getPathname());
            } catch (Throwable $throwable) {
                $failed = true;
                $this->error('Failed: '.$file->getFilename());
                $this->error($throwable->getMessage());
            }
        }

        if ($failed) {
            return self::FAILURE;
        }

        $this->info('All gazetteer files imported successfully.');

        return self::SUCCESS;
    }
}
