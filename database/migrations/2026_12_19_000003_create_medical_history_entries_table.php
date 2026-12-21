<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('medical_history_entries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained();
            $table->string('section', 32);
            $table->string('name');
            $table->date('date')->nullable();
            $table->string('status', 24);
            $table->string('severity', 24)->nullable();
            $table->string('clinician')->nullable();
            $table->string('source', 32);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->foreignId('updated_by')->constrained('users');
            $table->timestamps();
            $table->index(['patient_id', 'section']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('medical_history_entries');
    }
};
