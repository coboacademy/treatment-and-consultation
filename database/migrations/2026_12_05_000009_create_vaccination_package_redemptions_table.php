<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vaccination_package_redemptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_vaccine_package_item_id')->constrained('patient_vaccine_package_items', 'id', 'fk_vpr_pvp_item')->cascadeOnDelete();
            $table->foreignId('patient_vaccination_id')->constrained()->cascadeOnDelete();
            $table->timestamp('redeemed_at')->nullable();
            $table->foreignId('redeemed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vaccination_package_redemptions');
    }
};
