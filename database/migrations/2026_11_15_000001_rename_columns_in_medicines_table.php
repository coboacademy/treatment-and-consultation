<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('medicines', function (Blueprint $table) {
            $table->renameColumn('type', 'dosage_form');
            $table->renameColumn('dosage', 'strength');
        });
    }

    public function down(): void
    {
        Schema::table('medicines', function (Blueprint $table) {
            $table->renameColumn('dosage_form', 'type');
            $table->renameColumn('strength', 'dosage');
        });
    }
};
