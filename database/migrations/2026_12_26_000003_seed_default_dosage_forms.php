<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private const FORMS = ['tablet', 'capsule', 'syrup', 'injection', 'ointment', 'cream', 'drops', 'powder', 'spray', 'solution', 'suspension', 'other'];

    public function up(): void
    {
        foreach (self::FORMS as $name) {
            DB::table('dosage_forms')->insertOrIgnore(['name' => $name, 'created_at' => now(), 'updated_at' => now()]);
        }
    }

    public function down(): void
    {
        DB::table('dosage_forms')->whereIn('name', self::FORMS)->delete();
    }
};
