<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vaccine_lots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vaccine_id')->constrained()->cascadeOnDelete();
            $table->string('lot_number');
            $table->date('expiry_date');
            $table->unsignedInteger('received_quantity');
            $table->unsignedInteger('used_quantity')->default(0);
            $table->decimal('unit_cost', 10, 2)->nullable();
            $table->date('received_at')->nullable();
            $table->boolean('is_active')->default(true);
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->unique(['vaccine_id', 'lot_number']);
            $table->index(['vaccine_id', 'expiry_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vaccine_lots');
    }
};
