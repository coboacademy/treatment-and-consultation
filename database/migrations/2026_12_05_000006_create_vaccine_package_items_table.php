<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vaccine_package_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vaccine_package_id')->constrained()->cascadeOnDelete();
            $table->foreignId('vaccine_id')->constrained()->cascadeOnDelete();
            $table->unsignedInteger('doses')->default(1);
            $table->timestamps();

            $table->unique(['vaccine_package_id', 'vaccine_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vaccine_package_items');
    }
};
