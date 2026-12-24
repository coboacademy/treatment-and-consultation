<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    private const PERMISSIONS = [
        'delete_vaccination',
        'view_vaccine_lot',
        'create_vaccine_lot',
        'update_vaccine_lot',
        'delete_vaccine_lot',
        'view_vaccine_package',
        'create_vaccine_package',
        'update_vaccine_package',
        'delete_vaccine_package',
    ];

    public function up(): void
    {
        Permission::query()->whereIn('name', self::PERMISSIONS)->delete();

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }

    public function down(): void
    {
        foreach (self::PERMISSIONS as $name) {
            Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
};
