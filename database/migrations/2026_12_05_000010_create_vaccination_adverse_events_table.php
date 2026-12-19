<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vaccination_adverse_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->cascadeOnDelete();
            $table->foreignId('visit_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('patient_vaccination_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('vaccine_id')->nullable()->constrained()->nullOnDelete();
            $table->text('reaction');
            $table->string('severity')->default('mild');
            $table->text('action_taken')->nullable();
            $table->boolean('reported')->default(false);
            $table->timestamp('reported_at')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['patient_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vaccination_adverse_events');
    }
};
