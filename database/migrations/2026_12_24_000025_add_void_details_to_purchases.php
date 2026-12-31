<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const INVOICE_INDEX = 'purchases_supplier_id_invoice_number_unique';
    private const ACTIVE_INVOICE_INDEX = 'purchases_supplier_active_invoice_unique';
    private const ACTIVE_INVOICE_COLUMN = 'active_invoice_number';

    public function up(): void
    {
        Schema::table('purchases', function (Blueprint $table) {
            $table->foreignId('voided_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestamp('voided_at')->nullable();
            $table->string('void_reason')->nullable();
        });

        $driver = Schema::getConnection()->getDriverName();

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            $activeColumn = self::ACTIVE_INVOICE_COLUMN;
            DB::statement("ALTER TABLE purchases ADD {$activeColumn} VARCHAR(100) GENERATED ALWAYS AS (IF(voided_at IS NULL, invoice_number, NULL)) VIRTUAL");
            Schema::table('purchases', function (Blueprint $table) {
                $table->unique(['supplier_id', self::ACTIVE_INVOICE_COLUMN], self::ACTIVE_INVOICE_INDEX);
            });
            Schema::table('purchases', fn (Blueprint $table) => $table->dropUnique(self::INVOICE_INDEX));
        } else {
            Schema::table('purchases', fn (Blueprint $table) => $table->dropUnique(self::INVOICE_INDEX));
            DB::statement('create unique index '.self::INVOICE_INDEX.' on purchases (supplier_id, invoice_number) where voided_at is null');
        }
    }

    public function down(): void
    {
        if (DB::table('purchases')->whereNotNull('voided_at')->exists()) {
            throw new RuntimeException('Some purchases are void. Restore a database backup instead of rolling back.');
        }

        $driver = Schema::getConnection()->getDriverName();

        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            Schema::table('purchases', fn (Blueprint $table) => $table->unique(['supplier_id', 'invoice_number'], self::INVOICE_INDEX));

            Schema::table('purchases', function (Blueprint $table) {
                $table->dropUnique(self::ACTIVE_INVOICE_INDEX);
                $table->dropColumn(self::ACTIVE_INVOICE_COLUMN);
            });
        } else {
            Schema::table('purchases', fn (Blueprint $table) => $table->dropUnique(self::INVOICE_INDEX));

            Schema::table('purchases', fn (Blueprint $table) => $table->unique(['supplier_id', 'invoice_number'], self::INVOICE_INDEX));
        }

        Schema::table('purchases', function (Blueprint $table) {
            $table->dropConstrainedForeignId('voided_by');
            $table->dropColumn(['voided_at', 'void_reason']);
        });
    }
};
