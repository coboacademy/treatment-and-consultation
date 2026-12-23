<?php

namespace Database\Seeders;

use App\Enums\Permission;
use App\Models\Role;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission as PermissionModel;
use Spatie\Permission\PermissionRegistrar;

/**
 * Safe to run again: it adds permissions that are new in the code, and creates the
 * starting roles only on the first run, so it never undoes an admin's changes.
 */
class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $registrar = app(PermissionRegistrar::class);
        $registrar->forgetCachedPermissions();

        $isFirstRun = Role::query()->doesntExist();

        foreach (Permission::assignable() as $permission) {
            PermissionModel::firstOrCreate(['name' => $permission->value, 'guard_name' => 'web']);
        }

        // Has no stored permissions: AppServiceProvider lets this role through every check.
        Role::firstOrCreate(['name' => Role::ADMIN, 'guard_name' => 'web']);

        if ($isFirstRun) {
            foreach ($this->startingRoles() as $name => $permissions) {
                Role::create(['name' => $name, 'guard_name' => 'web'])->syncPermissions($permissions);
            }
        }

        $registrar->forgetCachedPermissions();
    }

    /**
     * Prescriptions, dispensing and billing are tabs inside a visit, so the roles
     * that work there also need to view visits.
     *
     * @return array<string, list<Permission>>
     */
    private function startingRoles(): array
    {
        return [
            'Doctor' => [
                Permission::ViewDashboard,
                Permission::ViewPatient, Permission::CreatePatient, Permission::UpdatePatient,
                Permission::ViewMedicalHistory, Permission::CreateMedicalHistory, Permission::UpdateMedicalHistory,
                Permission::ViewVisit, Permission::CreateVisit, Permission::UpdateVisit,
                Permission::ViewConsultation, Permission::CreateConsultation, Permission::UpdateConsultation,
                Permission::ViewPrescription, Permission::CreatePrescription, Permission::UpdatePrescription,
                Permission::ViewMedicationOrder, Permission::CreateMedicationOrder, Permission::UpdateMedicationOrder,
                Permission::ViewParaClinicRequest, Permission::CreateParaClinicRequest, Permission::UpdateParaClinicRequest,
                Permission::ViewAttachment, Permission::CreateAttachment,
                Permission::ViewSurveillance,
                Permission::ViewVaccination,
            ],
            'Nurse' => [
                Permission::ViewDashboard,
                Permission::ViewPatient,
                Permission::ViewVisit,
                Permission::ViewMedicationOrder, Permission::AdministerMedication,
                Permission::ViewVaccination, Permission::CreateVaccination, Permission::UpdateVaccination, Permission::DeleteVaccination,
                Permission::ViewSurveillance, Permission::CreateSurveillance, Permission::UpdateSurveillance, Permission::DeleteSurveillance,
            ],
            'Receptionist' => [
                Permission::ViewDashboard,
                Permission::ViewPatient, Permission::CreatePatient, Permission::UpdatePatient,
                Permission::ViewVisit, Permission::CreateVisit,
                Permission::ViewAppointment, Permission::CreateAppointment, Permission::UpdateAppointment, Permission::DeleteAppointment,
                Permission::ViewBilling, Permission::UpdateBilling,
            ],
            'Pharmacist' => [
                Permission::ViewDashboard,
                Permission::ViewPatient,
                Permission::ViewVisit,
                Permission::ViewPrescription,
                Permission::ViewDispensing, Permission::CreateDispensing, Permission::DeleteDispensing,
                Permission::ViewMedicine, Permission::CreateMedicine, Permission::UpdateMedicine, Permission::DeleteMedicine,
                Permission::ViewVaccineLot, Permission::CreateVaccineLot, Permission::UpdateVaccineLot, Permission::DeleteVaccineLot,
            ],
        ];
    }
}
