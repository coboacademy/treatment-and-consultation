<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('medicine_batches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('medicine_id')->constrained()->restrictOnDelete();
            $table->string('batch_number', 100)->nullable();
            $table->date('expiry_date')->nullable();
            $table->decimal('unit_cost', 12, 4)->nullable();
            $table->decimal('remaining_quantity', 12, 2)->default(0);
            $table->timestamps();
            $table->index(['medicine_id', 'expiry_date']);
        });

        Schema::create('stock_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('medicine_batch_id')->constrained()->restrictOnDelete();
            $table->string('type');
            $table->decimal('quantity', 12, 2);
            $table->text('reason')->nullable();
            $table->nullableMorphs('source');
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('created_at')->nullable();
        });

        $this->moveStockIntoBatches();

        Schema::table('medicines', function (Blueprint $table) {
            $table->dropColumn('stock_quantity');
        });
    }

    public function down(): void
    {
        Schema::table('medicines', function (Blueprint $table) {
            $table->decimal('stock_quantity', 10, 2)->default(0);
        });

        $quantities = DB::table('medicine_batches')
            ->groupBy('medicine_id')
            ->selectRaw('medicine_id, round(sum(remaining_quantity), 2) as quantity')
            ->pluck('quantity', 'medicine_id');

        foreach ($quantities as $medicineId => $quantity) {
            DB::table('medicines')->where('id', $medicineId)->update(['stock_quantity' => $quantity]);
        }

        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('medicine_batches');
    }

    private function moveStockIntoBatches(): void
    {
        $now = now();

        foreach (DB::table('medicines')->where('stock_quantity', '>', 0)->orderBy('id')->get() as $medicine) {
            $batchId = DB::table('medicine_batches')->insertGetId([
                'medicine_id' => $medicine->id,
                'remaining_quantity' => $medicine->stock_quantity,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table('stock_movements')->insert([
                'medicine_batch_id' => $batchId,
                'type' => 'opening',
                'quantity' => $medicine->stock_quantity,
                'created_at' => $now,
            ]);
        }
    }
};
