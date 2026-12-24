<?php

namespace App\Imports;

use App\Models\Gazetteer;
use Illuminate\Support\Facades\DB;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Reader\XLSX\Reader;
use UnexpectedValueException;

class GazetteerImport
{
    public function import(string $path): void
    {
        $reader = new Reader;
        $reader->open($path);

        try {
            DB::transaction(function () use ($reader): void {
                foreach ($reader->getSheetIterator() as $sheet) {
                    foreach ($sheet->getRowIterator() as $number => $row) {
                        $this->importRow($row, $number);
                    }
                }
            });
        } finally {
            $reader->close();
        }
    }

    private function importRow(Row $row, int $number): void
    {
        $values = $row->toArray();

        if (blank($values[0] ?? null) || ! ctype_digit((string) ($values[1] ?? ''))
            || blank($values[2] ?? null) || blank($values[3] ?? null)) {
            throw new UnexpectedValueException("Invalid gazetteer data on row {$number}.");
        }

        Gazetteer::firstOrCreate(
            ['code' => $values[1]],
            [
                'type' => $values[0],
                'name_in_khmer' => $values[2],
                'name_in_latin' => $values[3],
            ],
        );
    }
}
