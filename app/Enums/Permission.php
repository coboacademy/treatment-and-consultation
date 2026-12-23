<?php

namespace App\Enums;

use Illuminate\Support\Str;

/**
 * Every permission in the app. Admins combine these into roles but cannot add new ones.
 * Mirrored for the frontend in resources/js/types/permission.ts.
 */
enum Permission: string
{
    // Reserved for the Admin role: granting these would let a user raise their own access.
    case ManageRole = 'manage_role';
    case ManageUser = 'manage_user';
    case ViewComponent = 'view_component';

    case ViewDashboard = 'view_dashboard';

    case ViewPatient = 'view_patient';
    case CreatePatient = 'create_patient';
    case UpdatePatient = 'update_patient';
    case DeletePatient = 'delete_patient';

    case ViewMedicalHistory = 'view_medical_history';
    case CreateMedicalHistory = 'create_medical_history';
    case UpdateMedicalHistory = 'update_medical_history';

    case ViewVisit = 'view_visit';
    case CreateVisit = 'create_visit';
    case UpdateVisit = 'update_visit';

    case ViewConsultation = 'view_consultation';
    case CreateConsultation = 'create_consultation';
    case UpdateConsultation = 'update_consultation';
    case DeleteConsultation = 'delete_consultation';

    case ViewPrescription = 'view_prescription';
    case CreatePrescription = 'create_prescription';
    case UpdatePrescription = 'update_prescription';

    case ViewDispensing = 'view_dispensing';
    case CreateDispensing = 'create_dispensing';
    case DeleteDispensing = 'delete_dispensing';

    case ViewParaClinicRequest = 'view_para_clinic_request';
    case CreateParaClinicRequest = 'create_para_clinic_request';
    case UpdateParaClinicRequest = 'update_para_clinic_request';
    case DeleteParaClinicRequest = 'delete_para_clinic_request';

    case ViewAttachment = 'view_attachment';
    case CreateAttachment = 'create_attachment';
    case DeleteAttachment = 'delete_attachment';

    case ViewBilling = 'view_billing';
    case UpdateBilling = 'update_billing';

    case ViewMedicationOrder = 'view_medication_order';
    case CreateMedicationOrder = 'create_medication_order';
    case UpdateMedicationOrder = 'update_medication_order';
    case AdministerMedication = 'administer_medication';

    case ViewSurveillance = 'view_surveillance';
    case CreateSurveillance = 'create_surveillance';
    case UpdateSurveillance = 'update_surveillance';
    case DeleteSurveillance = 'delete_surveillance';

    case ViewVaccination = 'view_vaccination';
    case CreateVaccination = 'create_vaccination';
    case UpdateVaccination = 'update_vaccination';
    case DeleteVaccination = 'delete_vaccination';

    case ViewAppointment = 'view_appointment';
    case CreateAppointment = 'create_appointment';
    case UpdateAppointment = 'update_appointment';
    case DeleteAppointment = 'delete_appointment';

    case ViewMedicine = 'view_medicine';
    case CreateMedicine = 'create_medicine';
    case UpdateMedicine = 'update_medicine';
    case DeleteMedicine = 'delete_medicine';

    case ViewVaccine = 'view_vaccine';
    case CreateVaccine = 'create_vaccine';
    case UpdateVaccine = 'update_vaccine';
    case DeleteVaccine = 'delete_vaccine';

    case ViewVaccineLot = 'view_vaccine_lot';
    case CreateVaccineLot = 'create_vaccine_lot';
    case UpdateVaccineLot = 'update_vaccine_lot';
    case DeleteVaccineLot = 'delete_vaccine_lot';

    case ViewVaccinePackage = 'view_vaccine_package';
    case CreateVaccinePackage = 'create_vaccine_package';
    case UpdateVaccinePackage = 'update_vaccine_package';
    case DeleteVaccinePackage = 'delete_vaccine_package';

    case ViewCategory = 'view_category';
    case CreateCategory = 'create_category';
    case UpdateCategory = 'update_category';
    case DeleteCategory = 'delete_category';

    case ViewUnit = 'view_unit';
    case CreateUnit = 'create_unit';
    case UpdateUnit = 'update_unit';
    case DeleteUnit = 'delete_unit';

    case ViewMedicationRoute = 'view_medication_route';
    case CreateMedicationRoute = 'create_medication_route';
    case UpdateMedicationRoute = 'update_medication_route';
    case DeleteMedicationRoute = 'delete_medication_route';

    case ViewMedicineInstruction = 'view_medicine_instruction';
    case CreateMedicineInstruction = 'create_medicine_instruction';
    case UpdateMedicineInstruction = 'update_medicine_instruction';
    case DeleteMedicineInstruction = 'delete_medicine_instruction';

    case ViewDiagnosticTest = 'view_diagnostic_test';
    case CreateDiagnosticTest = 'create_diagnostic_test';
    case UpdateDiagnosticTest = 'update_diagnostic_test';
    case DeleteDiagnosticTest = 'delete_diagnostic_test';

    /**
     * The permissions a role can hold, grouped by module for the role form.
     *
     * @return array<string, list<self>>
     */
    public static function groups(): array
    {
        return [
            'Dashboard' => [self::ViewDashboard],
            'Patients' => [self::ViewPatient, self::CreatePatient, self::UpdatePatient, self::DeletePatient],
            'Medical history' => [self::ViewMedicalHistory, self::CreateMedicalHistory, self::UpdateMedicalHistory],
            'Visits' => [self::ViewVisit, self::CreateVisit, self::UpdateVisit],
            'Consultations' => [self::ViewConsultation, self::CreateConsultation, self::UpdateConsultation, self::DeleteConsultation],
            'Prescriptions' => [self::ViewPrescription, self::CreatePrescription, self::UpdatePrescription],
            'Dispensing' => [self::ViewDispensing, self::CreateDispensing, self::DeleteDispensing],
            'Para clinic requests' => [self::ViewParaClinicRequest, self::CreateParaClinicRequest, self::UpdateParaClinicRequest, self::DeleteParaClinicRequest],
            'Attachments' => [self::ViewAttachment, self::CreateAttachment, self::DeleteAttachment],
            'Billing' => [self::ViewBilling, self::UpdateBilling],
            'Medication orders' => [self::ViewMedicationOrder, self::CreateMedicationOrder, self::UpdateMedicationOrder, self::AdministerMedication],
            'Surveillance' => [self::ViewSurveillance, self::CreateSurveillance, self::UpdateSurveillance, self::DeleteSurveillance],
            'Vaccinations' => [self::ViewVaccination, self::CreateVaccination, self::UpdateVaccination, self::DeleteVaccination],
            'Appointments' => [self::ViewAppointment, self::CreateAppointment, self::UpdateAppointment, self::DeleteAppointment],
            'Medicines' => [self::ViewMedicine, self::CreateMedicine, self::UpdateMedicine, self::DeleteMedicine],
            'Vaccines' => [self::ViewVaccine, self::CreateVaccine, self::UpdateVaccine, self::DeleteVaccine],
            'Vaccine inventory' => [self::ViewVaccineLot, self::CreateVaccineLot, self::UpdateVaccineLot, self::DeleteVaccineLot],
            'Vaccine packages' => [self::ViewVaccinePackage, self::CreateVaccinePackage, self::UpdateVaccinePackage, self::DeleteVaccinePackage],
            'Categories' => [self::ViewCategory, self::CreateCategory, self::UpdateCategory, self::DeleteCategory],
            'Units' => [self::ViewUnit, self::CreateUnit, self::UpdateUnit, self::DeleteUnit],
            'Medication routes' => [self::ViewMedicationRoute, self::CreateMedicationRoute, self::UpdateMedicationRoute, self::DeleteMedicationRoute],
            'Medicine instructions' => [self::ViewMedicineInstruction, self::CreateMedicineInstruction, self::UpdateMedicineInstruction, self::DeleteMedicineInstruction],
            'Diagnostic tests' => [self::ViewDiagnosticTest, self::CreateDiagnosticTest, self::UpdateDiagnosticTest, self::DeleteDiagnosticTest],
        ];
    }

    /**
     * @return list<self>
     */
    public static function assignable(): array
    {
        return array_merge(...array_values(self::groups()));
    }

    /**
     * The action part of the name, shown next to its checkbox: "View", "Create".
     */
    public function actionLabel(): string
    {
        return Str::ucfirst(Str::before($this->value, '_'));
    }
}
