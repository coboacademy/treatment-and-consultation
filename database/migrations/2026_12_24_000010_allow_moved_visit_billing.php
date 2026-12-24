<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('charges', function (Blueprint $table) {
            $table->boolean('is_moved')->default(false);
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->unsignedBigInteger('created_by')->nullable()->change();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('method')->nullable()->change();
            $table->unsignedBigInteger('received_by')->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('method')->nullable(false)->change();
            $table->unsignedBigInteger('received_by')->nullable(false)->change();
        });

        Schema::table('invoices', function (Blueprint $table) {
            $table->unsignedBigInteger('created_by')->nullable(false)->change();
        });

        Schema::table('charges', function (Blueprint $table) {
            $table->dropColumn('is_moved');
        });
    }
};
