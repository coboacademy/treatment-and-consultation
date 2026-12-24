<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vaccine_course_doses', function (Blueprint $table) {
            $table->foreignId('corrected_by')->nullable()->constrained('users');
            $table->timestamp('corrected_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('vaccine_course_doses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('corrected_by');
            $table->dropColumn('corrected_at');
        });
    }
};
