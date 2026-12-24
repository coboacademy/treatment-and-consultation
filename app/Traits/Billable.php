<?php

namespace App\Traits;

use App\Enums\Permission;
use App\Models\Charge;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\MorphOne;

trait Billable
{
    /** @return MorphOne<Charge, $this> */
    public function charge(): MorphOne
    {
        return $this->morphOne(Charge::class, 'source');
    }

    public function invoiceLock(User $user): ?string
    {
        $invoice = $this->charge?->invoice;

        if (! $invoice) {
            return null;
        }

        return $user->can(Permission::ViewBilling)
            ? "This service is on invoice {$invoice->number}. Void the invoice first to change the price or delete the service."
            : 'This service is invoiced. Its price cannot be changed and it cannot be deleted.';
    }
}
