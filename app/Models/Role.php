<?php

namespace App\Models;

use Spatie\Permission\Models\Role as SpatieRole;

class Role extends SpatieRole
{
    /**
     * Passes every permission check (see AppServiceProvider) and cannot be edited or deleted.
     */
    public const ADMIN = 'Admin';

    public function isAdmin(): bool
    {
        return $this->name === self::ADMIN;
    }
}
