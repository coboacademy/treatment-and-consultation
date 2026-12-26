<?php

namespace App\Enums;

use Illuminate\Support\Str;

enum Permission: string
{
    case ManageRole = 'manage_role';
    case ManageUser = 'manage_user';
    case ViewComponent = 'view_component';

    case ViewDashboard = 'view_dashboard';
    case ViewFinancialSummary = 'view_financial_summary';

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
    case VoidBilling = 'void_billing';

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
    case CorrectVaccination = 'correct_vaccination';

    case ViewAppointment = 'view_appointment';
    case CreateAppointment = 'create_appointment';
    case UpdateAppointment = 'update_appointment';
    case DeleteAppointment = 'delete_appointment';

    case ViewMedicine = 'view_medicine';
    case CreateMedicine = 'create_medicine';
    case UpdateMedicine = 'update_medicine';
    case DeleteMedicine = 'delete_medicine';

    case ViewStock = 'view_stock';
    case AdjustStock = 'adjust_stock';

    case ReceivePurchase = 'receive_purchase';
    case VoidPurchase = 'void_purchase';

    case ViewSupplier = 'view_supplier';
    case CreateSupplier = 'create_supplier';
    case UpdateSupplier = 'update_supplier';
    case DeleteSupplier = 'delete_supplier';

    case ViewVaccine = 'view_vaccine';
    case CreateVaccine = 'create_vaccine';
    case UpdateVaccine = 'update_vaccine';
    case DeleteVaccine = 'delete_vaccine';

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

    case ViewDosageForm = 'view_dosage_form';
    case CreateDosageForm = 'create_dosage_form';
    case UpdateDosageForm = 'update_dosage_form';
    case DeleteDosageForm = 'delete_dosage_form';

    case ViewDiagnosticTest = 'view_diagnostic_test';
    case CreateDiagnosticTest = 'create_diagnostic_test';
    case UpdateDiagnosticTest = 'update_diagnostic_test';
    case DeleteDiagnosticTest = 'delete_diagnostic_test';

    /**
     * @return array<string, list<self>>
     */
    public static function groups(): array
    {
        return [
            'Dashboard' => [self::ViewDashboard],
            'Financial summary' => [self::ViewFinancialSummary],
            'Patients' => [self::ViewPatient, self::CreatePatient, self::UpdatePatient, self::DeletePatient],
            'Medical history' => [self::ViewMedicalHistory, self::CreateMedicalHistory, self::UpdateMedicalHistory],
            'Visits' => [self::ViewVisit, self::CreateVisit, self::UpdateVisit],
            'Consultations' => [self::ViewConsultation, self::CreateConsultation, self::UpdateConsultation, self::DeleteConsultation],
            'Prescriptions' => [self::ViewPrescription, self::CreatePrescription, self::UpdatePrescription],
            'Dispensing' => [self::ViewDispensing, self::CreateDispensing, self::DeleteDispensing],
            'Para clinic requests' => [self::ViewParaClinicRequest, self::CreateParaClinicRequest, self::UpdateParaClinicRequest, self::DeleteParaClinicRequest],
            'Attachments' => [self::ViewAttachment, self::CreateAttachment, self::DeleteAttachment],
            'Billing' => [self::ViewBilling, self::UpdateBilling, self::VoidBilling],
            'Medication orders' => [self::ViewMedicationOrder, self::CreateMedicationOrder, self::UpdateMedicationOrder, self::AdministerMedication],
            'Surveillance' => [self::ViewSurveillance, self::CreateSurveillance, self::UpdateSurveillance, self::DeleteSurveillance],
            'Vaccinations' => [self::ViewVaccination, self::CreateVaccination, self::UpdateVaccination, self::CorrectVaccination],
            'Appointments' => [self::ViewAppointment, self::CreateAppointment, self::UpdateAppointment, self::DeleteAppointment],
            'Medicines' => [self::ViewMedicine, self::CreateMedicine, self::UpdateMedicine, self::DeleteMedicine],
            'Stock' => [self::ViewStock, self::AdjustStock],
            'Purchases' => [self::ReceivePurchase, self::VoidPurchase],
            'Suppliers' => [self::ViewSupplier, self::CreateSupplier, self::UpdateSupplier, self::DeleteSupplier],
            'Vaccines' => [self::ViewVaccine, self::CreateVaccine, self::UpdateVaccine, self::DeleteVaccine],
            'Units' => [self::ViewUnit, self::CreateUnit, self::UpdateUnit, self::DeleteUnit],
            'Medication routes' => [self::ViewMedicationRoute, self::CreateMedicationRoute, self::UpdateMedicationRoute, self::DeleteMedicationRoute],
            'Medicine instructions' => [self::ViewMedicineInstruction, self::CreateMedicineInstruction, self::UpdateMedicineInstruction, self::DeleteMedicineInstruction],
            'Dosage forms' => [self::ViewDosageForm, self::CreateDosageForm, self::UpdateDosageForm, self::DeleteDosageForm],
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

    public function actionLabel(): string
    {
        return Str::ucfirst(Str::before($this->value, '_'));
    }
}
