<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('dosage_form_unit', function (Blueprint $table) {
            $table->foreignId('dosage_form_id')->constrained()->cascadeOnDelete();
            $table->foreignId('unit_id')->constrained()->cascadeOnDelete();
            $table->primary(['dosage_form_id', 'unit_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('dosage_form_unit');
    }
};
