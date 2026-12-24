<?php

namespace App\Providers;

use App\Models\Consultation;
use App\Models\MedicineDispensing;
use App\Models\ParaClinicRequest;
use App\Models\User;
use App\Models\VaccineCourseDose;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void {}

    public function boot(): void
    {
        Vite::prefetch(concurrency: 3);

        Relation::morphMap([
            'consultation' => Consultation::class,
            'medicine_dispensing' => MedicineDispensing::class,
            'para_clinic_request' => ParaClinicRequest::class,
            'vaccine_course_dose' => VaccineCourseDose::class,
        ]);

        Gate::before(fn (User $user): ?bool => $user->isAdmin() ? true : null);
    }
}
