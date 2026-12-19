<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('patient_vaccinations', function (Blueprint $table) {
            $table->foreignId('series_id')->nullable()->after('id')->constrained('vaccination_series')->nullOnDelete();
            $table->foreignId('visit_id')->nullable()->after('series_id')->constrained()->nullOnDelete();
            $table->foreignId('vaccine_lot_id')->nullable()->after('visit_id')->constrained('vaccine_lots')->nullOnDelete();
            $table->foreignId('screening_id')->nullable()->after('vaccine_lot_id')->constrained('vaccination_screenings')->nullOnDelete();
            $table->string('source')->default('clinic')->after('dose_number');
            $table->string('source_facility')->nullable()->after('source');
            $table->decimal('fee', 10, 2)->default(0)->after('source_facility');
            $table->boolean('covered_by_package')->default(false)->after('fee');

            $table->index(['patient_id', 'vaccine_id', 'series_id']);
            $table->index('visit_id');
        });
    }

    public function down(): void
    {
        Schema::table('patient_vaccinations', function (Blueprint $table) {
            $table->dropForeign(['series_id']);
            $table->dropForeign(['visit_id']);
            $table->dropForeign(['vaccine_lot_id']);
            $table->dropForeign(['screening_id']);
            $table->dropIndex(['patient_id', 'vaccine_id', 'series_id']);
            $table->dropIndex(['visit_id']);
            $table->dropColumn([
                'series_id',
                'visit_id',
                'vaccine_lot_id',
                'screening_id',
                'source',
                'source_facility',
                'fee',
                'covered_by_package',
            ]);
        });
    }
};
