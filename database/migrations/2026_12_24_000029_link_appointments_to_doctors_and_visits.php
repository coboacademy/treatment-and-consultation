<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('appointments', function (Blueprint $table) {
            $table->foreignId('doctor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('visit_id')->nullable()->constrained()->nullOnDelete();
            $table->string('cancel_reason')->nullable();
            $table->dropColumn('vaccine_alerts');
        });

        DB::table('appointments')->where('status', 'completed')->update(['status' => 'arrived']);
    }

    public function down(): void
    {
        DB::table('appointments')->where('status', 'arrived')->update(['status' => 'completed']);

        Schema::table('appointments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('doctor_id');
            $table->dropConstrainedForeignId('visit_id');
            $table->dropColumn('cancel_reason');
            $table->json('vaccine_alerts')->nullable();
        });
    }
};
