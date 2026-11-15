<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('para_clinic_requests')
            ->where('status', 'draft')
            ->update(['status' => 'pending']);

        DB::table('para_clinic_requests')
            ->where('status', 'waiting_result')
            ->update(['status' => 'requested']);

        DB::table('para_clinic_requests')
            ->whereIn('status', ['result_received', 'reviewed'])
            ->update(['status' => 'completed']);

        Schema::table('para_clinic_requests', function (Blueprint $table) {
            $table->string('status')->default('pending')->change();
        });
    }

    public function down(): void
    {
        Schema::table('para_clinic_requests', function (Blueprint $table) {
            $table->string('status')->default('requested')->change();
        });
    }
};
