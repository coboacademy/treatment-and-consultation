<?php

use App\Http\Controllers\AppointmentController;
use App\Http\Controllers\AutocompleteController;
use App\Http\Controllers\ChargeWaiverController;
use App\Http\Controllers\ConsultationController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DiagnosticTestController;
use App\Http\Controllers\DosageFormController;
use App\Http\Controllers\GazetteerController;
use App\Http\Controllers\HelpController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\InvoiceVoidController;
use App\Http\Controllers\MedicalHistoryController;
use App\Http\Controllers\MedicationAdministrationController;
use App\Http\Controllers\MedicationOrderController;
use App\Http\Controllers\MedicationRouteController;
use App\Http\Controllers\MedicineController;
use App\Http\Controllers\MedicineDispensingController;
use App\Http\Controllers\MedicineInstructionController;
use App\Http\Controllers\MedicineOpeningStockController;
use App\Http\Controllers\ParaClinicRequestController;
use App\Http\Controllers\PatientController;
use App\Http\Controllers\PatientSurveillanceController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PaymentVoidController;
use App\Http\Controllers\PrescriptionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\PurchaseController;
use App\Http\Controllers\PurchaseVoidController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\StockAdjustmentController;
use App\Http\Controllers\SupplierController;
use App\Http\Controllers\UnitController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\UserStatusController;
use App\Http\Controllers\VaccineController;
use App\Http\Controllers\VaccineCourseController;
use App\Http\Controllers\VaccineCourseDoseController;
use App\Http\Controllers\VisitController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect('/login');
});

Route::middleware(['auth'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard')->can('view_dashboard');
    Route::get('/help', HelpController::class)->name('help');

    Route::resource('appointments', AppointmentController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_appointment')
        ->middlewareFor('store', 'can:create_appointment')
        ->middlewareFor('update', 'can:update_appointment')
        ->middlewareFor('destroy', 'can:delete_appointment');
    Route::patch('appointments/{appointment}/arrive', [AppointmentController::class, 'arrive'])->name('appointments.arrive')->can('update_appointment');
    Route::patch('appointments/{appointment}/cancel', [AppointmentController::class, 'cancel'])->name('appointments.cancel')->can('update_appointment');
    Route::patch('appointments/{appointment}/no-show', [AppointmentController::class, 'noShow'])->name('appointments.no-show')->can('update_appointment');
    Route::patch('appointments/{appointment}/reschedule', [AppointmentController::class, 'reschedule'])->name('appointments.reschedule')->can('update_appointment');

    Route::get('settings/units', [UnitController::class, 'index'])->name('settings.units.index')->can('view_unit');
    Route::post('settings/units', [UnitController::class, 'store'])->name('settings.units.store')->can('create_unit');
    Route::put('settings/units/{unit}', [UnitController::class, 'update'])->name('settings.units.update')->can('update_unit');
    Route::delete('settings/units/{unit}', [UnitController::class, 'destroy'])->name('settings.units.destroy')->can('delete_unit');

    Route::get('settings/suppliers', [SupplierController::class, 'index'])->name('settings.suppliers.index')->can('view_supplier');
    Route::post('settings/suppliers', [SupplierController::class, 'store'])->name('settings.suppliers.store')->can('create_supplier');
    Route::put('settings/suppliers/{supplier}', [SupplierController::class, 'update'])->name('settings.suppliers.update')->can('update_supplier');
    Route::delete('settings/suppliers/{supplier}', [SupplierController::class, 'destroy'])->name('settings.suppliers.destroy')->can('delete_supplier');

    Route::resource('settings/routes', MedicationRouteController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_medication_route')
        ->middlewareFor('store', 'can:create_medication_route')
        ->middlewareFor('update', 'can:update_medication_route')
        ->middlewareFor('destroy', 'can:delete_medication_route')
        ->parameters(['routes' => 'medicationRoute']);

    Route::resource('settings/medicine-instructions', MedicineInstructionController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_medicine_instruction')
        ->middlewareFor('store', 'can:create_medicine_instruction')
        ->middlewareFor('update', 'can:update_medicine_instruction')
        ->middlewareFor('destroy', 'can:delete_medicine_instruction')
        ->parameters(['medicine-instructions' => 'medicineInstruction']);

    Route::resource('settings/dosage-forms', DosageFormController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_dosage_form')
        ->middlewareFor('store', 'can:create_dosage_form')
        ->middlewareFor('update', 'can:update_dosage_form')
        ->middlewareFor('destroy', 'can:delete_dosage_form')
        ->parameters(['dosage-forms' => 'dosageForm']);

    Route::get('settings/roles', [RoleController::class, 'index'])->name('settings.roles.index')->can('manage_role');
    Route::post('settings/roles', [RoleController::class, 'store'])->name('settings.roles.store')->can('manage_role');
    Route::put('settings/roles/{role}', [RoleController::class, 'update'])->name('settings.roles.update')->can('manage_role');
    Route::delete('settings/roles/{role}', [RoleController::class, 'destroy'])->name('settings.roles.destroy')->can('manage_role');

    Route::get('settings/users', [UserController::class, 'index'])->name('settings.users.index')->can('manage_user');
    Route::post('settings/users', [UserController::class, 'store'])->name('settings.users.store')->can('manage_user');
    Route::put('settings/users/{user}', [UserController::class, 'update'])->name('settings.users.update')->can('manage_user');
    Route::patch('settings/users/{user}/status', UserStatusController::class)->name('settings.users.status')->can('manage_user');

    Route::prefix('settings')->group(function () {

        Route::get('diagnostic-tests', [DiagnosticTestController::class, 'index'])->name('diagnostic-tests.index')->can('view_diagnostic_test');
        Route::post('diagnostic-tests', [DiagnosticTestController::class, 'store'])->name('diagnostic-tests.store')->can('create_diagnostic_test');
        Route::put('diagnostic-tests/{diagnosticTest}', [DiagnosticTestController::class, 'update'])->name('diagnostic-tests.update')->can('update_diagnostic_test');
        Route::delete('diagnostic-tests/{diagnosticTest}', [DiagnosticTestController::class, 'destroy'])->name('diagnostic-tests.destroy')->can('delete_diagnostic_test');
    });

    Route::resource('medicines', MedicineController::class)
        ->only(['index', 'show', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_medicine')
        ->middlewareFor('show', 'can:view_stock')
        ->middlewareFor('store', 'can:create_medicine')
        ->middlewareFor('update', 'can:update_medicine')
        ->middlewareFor('destroy', 'can:delete_medicine');
    Route::post('medicines/{medicine}/opening-stock', MedicineOpeningStockController::class)->name('medicines.opening-stock.store')->can('adjust_stock');
    Route::post('medicines/{medicine}/batches/{batch}/adjustments', StockAdjustmentController::class)->name('medicines.batches.adjustments.store')->scopeBindings()->can('adjust_stock');

    Route::resource('purchases', PurchaseController::class)
        ->only(['index', 'create', 'store', 'show'])
        ->middleware('can:view_stock')
        ->middlewareFor(['create', 'store'], 'can:receive_purchase');
    Route::patch('purchases/{purchase}/void', PurchaseVoidController::class)->name('purchases.void')->can('void_purchase');

    Route::resource('vaccines', VaccineController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_vaccine')
        ->middlewareFor('store', 'can:create_vaccine')
        ->middlewareFor('update', 'can:update_vaccine')
        ->middlewareFor('destroy', 'can:delete_vaccine');

    Route::resource('patients', PatientController::class)
        ->only(['index', 'store', 'update', 'destroy'])
        ->middlewareFor('index', 'can:view_patient')
        ->middlewareFor('store', 'can:create_patient')
        ->middlewareFor('update', 'can:update_patient')
        ->middlewareFor('destroy', 'can:delete_patient');

    Route::prefix('gazetteers')->middleware('can:view_patient')->group(function () {
        Route::get('provinces', [GazetteerController::class, 'getProvinceAndCapitalCity'])->name('gazetteers.provinces');
        Route::get('districts/{province_code}', [GazetteerController::class, 'getDistrictByProvince'])->name('gazetteers.districts');
        Route::get('communes/{district_code}', [GazetteerController::class, 'getCommuneByDistrict'])->name('gazetteers.communes');
        Route::get('villages/{commune_code}', [GazetteerController::class, 'getVillageByCommune'])->name('gazetteers.villages');
    });

    Route::get('patients/{patient}', [PatientController::class, 'show'])->name('patients.show')->can('view_patient');
    Route::post('patients/{patient}/attachments', [PatientController::class, 'uploadAttachment'])->name('patients.attachments.upload')->can('create_attachment');
    Route::delete('patients/{patient}/attachments/{attachment}', [PatientController::class, 'deleteAttachment'])->name('patients.attachments.destroy')->can('delete_attachment');
    Route::get('patients/attachments/{attachment}/view', [PatientController::class, 'viewAttachment'])->name('patients.attachments.view')->can('view_attachment');

    Route::get('patients/{patient}/surveillance', [PatientSurveillanceController::class, 'index'])->name('patients.surveillance.index')->can('view_surveillance');
    Route::post('patients/{patient}/surveillance', [PatientSurveillanceController::class, 'store'])->name('patients.surveillance.store')->can('create_surveillance');
    Route::put('patients/{patient}/surveillance/{surveillance}', [PatientSurveillanceController::class, 'update'])->name('patients.surveillance.update')->can('update_surveillance');
    Route::delete('patients/{patient}/surveillance/{surveillance}', [PatientSurveillanceController::class, 'destroy'])->name('patients.surveillance.destroy')->can('delete_surveillance');

    Route::post('patients/{patient}/medical-history', [MedicalHistoryController::class, 'store'])->name('patients.medical-history.store')->can('create_medical_history');
    Route::put('patients/{patient}/medical-history/{entry}', [MedicalHistoryController::class, 'update'])->whereNumber('entry')->name('patients.medical-history.update')->can('update_medical_history');

    Route::post('patients/{patient}/vaccine-courses', [VaccineCourseController::class, 'store'])->name('patients.vaccine-courses.store')->can('create_vaccination');
    Route::patch('patients/{patient}/vaccine-courses/{course}', [VaccineCourseController::class, 'update'])->name('patients.vaccine-courses.update')->can('update_vaccination');
    Route::patch('patients/{patient}/vaccine-courses/{course}/doses/{dose}', [VaccineCourseDoseController::class, 'update'])->name('patients.vaccine-courses.doses.update')->can('correct_vaccination');

    Route::post('patients/{patient}/invoices', [InvoiceController::class, 'store'])->name('patients.invoices.store')->can('update_billing');
    Route::post('patients/{patient}/invoices/{invoice}/payments', [PaymentController::class, 'store'])->name('patients.invoices.payments.store')->can('update_billing');
    Route::patch('patients/{patient}/invoices/{invoice}/void', InvoiceVoidController::class)->name('patients.invoices.void')->can('void_billing');
    Route::patch('patients/{patient}/invoices/{invoice}/payments/{payment}/void', PaymentVoidController::class)->name('patients.invoices.payments.void')->can('void_billing');
    Route::post('patients/{patient}/charges/{charge}/waiver', [ChargeWaiverController::class, 'store'])->name('patients.charges.waiver.store')->can('void_billing');
    Route::delete('patients/{patient}/charges/{charge}/waiver', [ChargeWaiverController::class, 'destroy'])->name('patients.charges.waiver.destroy')->can('void_billing');

    Route::post('patients/{patient}/visits', [VisitController::class, 'store'])->name('patients.visits.store')->can('create_visit');

    Route::get('patients/{patient}/consultations', [ConsultationController::class, 'index'])->name('patients.consultations.index')->can('view_consultation');
    Route::get('patients/{patient}/consultations/create', [ConsultationController::class, 'create'])->name('patients.consultations.create')->can('view_patient')->can('create_consultation');
    Route::get('patients/{patient}/consultations/{consultation}', [ConsultationController::class, 'show'])->name('patients.consultations.show')->can('view_patient')->can('view_consultation');
    Route::get('patients/{patient}/consultations/{consultation}/edit', [ConsultationController::class, 'edit'])->name('patients.consultations.edit')->can('view_patient')->can('update_consultation');
    Route::post('patients/{patient}/consultations', [ConsultationController::class, 'store'])->name('patients.consultations.store')->can('create_consultation');
    Route::put('patients/{patient}/consultations/{consultation}', [ConsultationController::class, 'update'])->name('patients.consultations.update')->can('update_consultation');
    Route::delete('patients/{patient}/consultations/{consultation}', [ConsultationController::class, 'destroy'])->name('patients.consultations.destroy')->can('delete_consultation');

    Route::get('para-clinic-requests/{paraClinicRequest}', [ParaClinicRequestController::class, 'show'])->name('para-clinic-requests.show')->can('view_para_clinic_request');
    Route::post('para-clinic-requests', [ParaClinicRequestController::class, 'store'])->name('para-clinic-requests.store')->can('create_para_clinic_request');
    Route::put('para-clinic-requests/{paraClinicRequest}', [ParaClinicRequestController::class, 'update'])->name('para-clinic-requests.update')->can('update_para_clinic_request');
    Route::delete('para-clinic-requests/{paraClinicRequest}', [ParaClinicRequestController::class, 'destroy'])->name('para-clinic-requests.destroy')->can('delete_para_clinic_request');
    Route::patch('para-clinic-requests/{paraClinicRequest}/status', [ParaClinicRequestController::class, 'updateStatus'])->name('para-clinic-requests.update-status')->can('update_para_clinic_request');

    Route::post('patients/{patient}/medications', [MedicationOrderController::class, 'store'])->name('patients.medications.store')->can('create_medication_order');
    Route::put('patients/{patient}/medications/{medicationOrder}', [MedicationOrderController::class, 'update'])->name('patients.medications.update')->can('update_medication_order');

    Route::post('patients/{patient}/dispensings', [MedicineDispensingController::class, 'store'])->name('patients.dispensings.store')->can('create_dispensing');
    Route::delete('patients/{patient}/dispensings/{medicineDispensing}', [MedicineDispensingController::class, 'destroy'])->name('patients.dispensings.destroy')->can('delete_dispensing');

    Route::post('patients/{patient}/prescriptions', [PrescriptionController::class, 'store'])->name('patients.prescriptions.store')->can('create_prescription');
    Route::put('patients/{patient}/prescriptions/{prescription}', [PrescriptionController::class, 'update'])->name('patients.prescriptions.update')->can('update_prescription');

    Route::post('visits/{visit}/medications/{medicationOrder}/stop', [MedicationOrderController::class, 'stop'])->name('visits.medications.stop')->can('update_medication_order');
    Route::post('visits/{visit}/medications/{medicationOrder}/continue', [MedicationOrderController::class, 'continue'])->name('visits.medications.continue')->can('update_medication_order');
    Route::post('visits/{visit}/medications/{medicationOrder}/hold', [MedicationOrderController::class, 'hold'])->name('visits.medications.hold')->can('update_medication_order');
    Route::post('visits/{visit}/medications/{medicationOrder}/resume', [MedicationOrderController::class, 'resume'])->name('visits.medications.resume')->can('update_medication_order');
    Route::post('visits/{visit}/doses/{medicationAdministration}/administer', [MedicationAdministrationController::class, 'administer'])->name('visits.doses.administer')->can('administer_medication');
    Route::post('visits/{visit}/doses/{medicationAdministration}/missed', [MedicationAdministrationController::class, 'missed'])->name('visits.doses.missed')->can('administer_medication');
    Route::post('visits/{visit}/doses/{medicationAdministration}/refused', [MedicationAdministrationController::class, 'refused'])->name('visits.doses.refused')->can('administer_medication');

    Route::get('visits/{visit}', [VisitController::class, 'show'])->name('visits.show')->can('view_patient')->can('view_visit');
    Route::patch('visits/{visit}/admit', [VisitController::class, 'admit'])->name('visits.admit')->can('update_visit');
    Route::patch('visits/{visit}/close', [VisitController::class, 'close'])->name('visits.close')->can('update_visit');

    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('components', function () {
        return Inertia::render('components/index');
    })->can('view_component');

    Route::get('/autocomplete/{model}', AutocompleteController::class)->name('autocomplete');
});

require __DIR__.'/auth.php';
