<?php

namespace App\Models;

use Spatie\Permission\Models\Role as SpatieRole;

class Role extends SpatieRole
{
    public const ADMIN = 'Admin';

    public function isAdmin(): bool
    {
        return $this->name === self::ADMIN;
    }
}
