<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        foreach (['invoices', 'payments'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->foreignId('voided_by')->nullable()->constrained('users')->restrictOnDelete();
                $table->timestamp('voided_at')->nullable();
                $table->string('void_reason')->nullable();
            });
        }

        Schema::table('charges', function (Blueprint $table) {
            $table->foreignId('waived_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('waived_at')->nullable();
            $table->string('waive_reason')->nullable();
        });
    }

    public function down(): void
    {
        foreach (['invoices', 'payments'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropConstrainedForeignId('voided_by');
                $table->dropColumn(['voided_at', 'void_reason']);
            });
        }

        Schema::table('charges', function (Blueprint $table) {
            $table->dropConstrainedForeignId('waived_by');
            $table->dropColumn(['waived_at', 'waive_reason']);
        });
    }
};
