<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patient_vaccine_package_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_vaccine_package_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vaccine_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('doses_total');
            $table->unsignedInteger('doses_used')->default(0);
            $table->timestamps();

            $table->unique(['patient_vaccine_package_id', 'vaccine_id'], 'patient_package_vaccine_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patient_vaccine_package_items');
    }
};
