<?php

namespace App\Console\Commands;

use App\Models\PatientVaccination;
use App\Models\VaccinationSeries;
use Illuminate\Console\Command;

class BackfillVaccinationSeries extends Command
{
    protected $signature = 'vaccination:backfill-series';

    protected $description = 'Assign existing vaccination records to a vaccination series';

    public function handle(): int
    {
        $groups = PatientVaccination::query()
            ->select(['patient_id', 'vaccine_id'])
            ->whereNull('series_id')
            ->groupBy(['patient_id', 'vaccine_id'])
            ->get();

        $created = 0;
        $updated = 0;

        foreach ($groups as $group) {
            $series = VaccinationSeries::firstOrCreate(
                [
                    'patient_id' => $group->patient_id,
                    'vaccine_id' => $group->vaccine_id,
                    'status' => 'active',
                ],
                [
                    'started_at' => now(),
                    'created_by' => null,
                ],
            );

            if ($series->wasRecentlyCreated) {
                $created++;
            }

            $updated += PatientVaccination::query()
                ->where('patient_id', $group->patient_id)
                ->where('vaccine_id', $group->vaccine_id)
                ->whereNull('series_id')
                ->update(['series_id' => $series->id]);
        }

        $this->info("Vaccination series created: {$created}; records updated: {$updated}.");

        return self::SUCCESS;
    }
}
