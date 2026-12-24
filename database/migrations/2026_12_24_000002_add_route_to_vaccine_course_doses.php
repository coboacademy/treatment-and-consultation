<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vaccine_course_doses', function (Blueprint $table) {
            $table->foreignId('route_id')->nullable()->constrained('medication_routes')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('vaccine_course_doses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('route_id');
        });
    }
};
