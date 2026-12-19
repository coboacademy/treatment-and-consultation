<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('vaccine_courses', function (Blueprint $table) {
            $table->foreignId('vaccine_id')->nullable()->constrained()->nullOnDelete();
            $table->string('schedule_type', 10)->default('custom');
        });
    }

    public function down(): void
    {
        Schema::table('vaccine_courses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('vaccine_id');
            $table->dropColumn('schedule_type');
        });
    }
};
