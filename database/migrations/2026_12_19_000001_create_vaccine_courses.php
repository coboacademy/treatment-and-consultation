<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vaccine_courses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained();
            $table->string('name');
            $table->string('route', 50)->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->timestamp('closed_at')->nullable();
            $table->foreignId('closed_by')->nullable()->constrained('users');
            $table->timestamps();
            $table->index(['patient_id', 'id']);
        });

        Schema::create('vaccine_course_doses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('course_id')->constrained('vaccine_courses');
            $table->unsignedSmallInteger('number');
            $table->date('scheduled');
            $table->date('administered')->nullable();
            $table->timestamp('waived_at')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users');
            $table->text('note')->nullable();
            $table->timestamps();
            $table->unique(['course_id', 'number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vaccine_course_doses');
        Schema::dropIfExists('vaccine_courses');
    }
};
