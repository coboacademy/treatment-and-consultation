<?php

namespace App\Models;

use App\Enums\Permission;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\DB;

#[Fillable([
    'patient_id',
    'type',
    'status',
    'created_by',
    'fee',
    'paid_amount',
    'payment_status',
    'payment_date',
    'closed_at',
])]
class Visit extends Model
{
    protected function casts(): array
    {
        return [
            'visit_date' => 'datetime',
            'payment_date' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    /**
     * Hide the payment columns from users who cannot view billing.
     */
    public function hideBillingFrom(User $user): static
    {
        return $user->can(Permission::ViewBilling)
            ? $this
            : $this->makeHidden(['fee', 'paid_amount', 'payment_status', 'payment_date']);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class);
    }

    public function paraClinicRequests(): HasMany
    {
        return $this->hasMany(ParaClinicRequest::class);
    }

    public function surveillance(): HasMany
    {
        return $this->hasMany(PatientSurveillance::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(PatientAttachment::class);
    }

    public function medicationOrders(): HasMany
    {
        return $this->hasMany(MedicationOrder::class);
    }

    public function prescriptions(): HasMany
    {
        return $this->hasMany(Prescription::class);
    }

    public function medicineDispensings(): HasMany
    {
        return $this->hasMany(MedicineDispensing::class);
    }

    public function vaccinations(): HasMany
    {
        return $this->hasMany(PatientVaccination::class);
    }

    public function vaccinationOutcome(): HasOne
    {
        return $this->hasOne(VaccinationVisitOutcome::class);
    }

    public function vaccinationPackagePurchases(): HasMany
    {
        return $this->hasMany(PatientVaccinePackage::class, 'purchase_visit_id');
    }

    public function vaccinationAdverseEvents(): HasMany
    {
        return $this->hasMany(VaccinationAdverseEvent::class);
    }

    public function billingSummary(): array
    {
        $consultationsTotal = $this->consultations()->sum('fee');

        $dispensingTotal = MedicineDispensing::query()
            ->where('visit_id', $this->id)
            ->join('medicines', 'medicine_dispensings.medicine_id', '=', 'medicines.id')
            ->sum(DB::raw('medicine_dispensings.quantity * medicines.unit_price'));

        $paraclinicTotal = $this->paraclinicRequests()->sum('fee');

        $vaccinationTotal = $this->vaccinations()->sum('fee');
        $vaccinePackageTotal = $this->vaccinationPackagePurchases()->sum('amount_paid');
        $vaccinationOutcomeTotal = $this->vaccinationOutcome()->sum('fee');

        $fee = $consultationsTotal
            + $dispensingTotal
            + $paraclinicTotal
            + $vaccinationTotal
            + $vaccinePackageTotal
            + $vaccinationOutcomeTotal;
        $paidAmount = (float) $this->paid_amount;
        $balance = $fee - $paidAmount;

        return [
            'consultation_fees' => (float) $consultationsTotal,
            'dispensing_costs' => (float) $dispensingTotal,
            'paraclinic_costs' => (float) $paraclinicTotal,
            'vaccination_fees' => (float) $vaccinationTotal,
            'vaccine_package_fees' => (float) $vaccinePackageTotal,
            'vaccination_outcome_fees' => (float) $vaccinationOutcomeTotal,
            'fee' => $fee,
            'paid_amount' => $paidAmount,
            'balance' => $balance,
            'payment_status' => $this->payment_status,
            'payment_date' => $this->payment_date?->toISOString(),
        ];
    }
}
