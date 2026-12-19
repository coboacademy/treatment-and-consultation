<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vaccination_screenings', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('visit_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('vaccine_id')->constrained()->cascadeOnDelete();
            $table->json('responses')->nullable();
            $table->boolean('consent_given')->default(false);
            $table->boolean('eligible')->default(false);
            $table->string('outcome')->default('eligible');
            $table->text('reason')->nullable();
            $table->foreignId('screened_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['patient_id', 'vaccine_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vaccination_screenings');
    }
};
