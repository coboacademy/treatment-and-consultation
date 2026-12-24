<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('purchases', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_id')->constrained()->restrictOnDelete();
            $table->date('received_date')->index();
            $table->string('invoice_number', 100)->nullable();
            $table->text('notes')->nullable();
            $table->decimal('total', 14, 2);
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestamps();
            $table->unique(['supplier_id', 'invoice_number']);
        });

        Schema::create('purchase_lines', function (Blueprint $table) {
            $table->id();
            $table->foreignId('purchase_id')->constrained()->restrictOnDelete();
            $table->foreignId('medicine_batch_id')->unique()->constrained()->restrictOnDelete();
            $table->unsignedInteger('packs');
            $table->decimal('units_per_pack', 12, 2);
            $table->decimal('cost_per_pack', 12, 2);
            $table->timestamps();
            $table->index('purchase_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('purchase_lines');
        Schema::dropIfExists('purchases');
    }
};
