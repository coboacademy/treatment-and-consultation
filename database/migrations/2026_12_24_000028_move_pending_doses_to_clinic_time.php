<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const CLINIC_TIMEZONE = 'Asia/Phnom_Penh';

    public function up(): void
    {
        $this->movePendingDoses(self::CLINIC_TIMEZONE, 'UTC');
    }

    public function down(): void
    {
        $this->movePendingDoses('UTC', self::CLINIC_TIMEZONE);
    }

    private function movePendingDoses(string $from, string $to): void
    {
        DB::transaction(fn () => DB::table('medication_administrations')
            ->where('status', 'pending')
            ->select('id', 'scheduled_at')
            ->chunkById(500, function ($doses) use ($from, $to) {
                foreach ($doses as $dose) {
                    DB::table('medication_administrations')->where('id', $dose->id)->update([
                        'scheduled_at' => Carbon::parse($dose->scheduled_at, $from)->setTimezone($to)->toDateTimeString(),
                    ]);
                }
            }));
    }
};
