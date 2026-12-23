<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Enums\Permission;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Spatie\Permission\Traits\HasRoles;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token', 'deactivated_at'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasRoles, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'deactivated_at' => 'datetime',
        ];
    }

    /**
     * @param  Builder<User>  $query
     */
    public function scopeActive(Builder $query): void
    {
        $query->whereNull('deactivated_at');
    }

    public function isActive(): bool
    {
        return $this->deactivated_at === null;
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(Role::ADMIN);
    }

    /**
     * Whether removing this user's access would leave nobody able to manage users and roles.
     * Call it inside the transaction that makes the change: it locks the Admin rows so two
     * Admins cannot remove each other at the same time.
     */
    public function isLastActiveAdmin(): bool
    {
        $activeAdminIds = static::query()
            ->active()
            ->role(Role::ADMIN)
            ->lockForUpdate()
            ->pluck('id');

        return $activeAdminIds->count() === 1 && $activeAdminIds->contains($this->id);
    }

    /**
     * @return list<string>
     */
    public function permissionNames(): array
    {
        if ($this->isAdmin()) {
            return array_column(Permission::cases(), 'value');
        }

        return $this->getAllPermissions()->pluck('name')->values()->all();
    }

    /**
     * The first page after login. Help is open to every signed-in user.
     */
    public function homeUrl(): string
    {
        $homeRoute = $this->can(Permission::ViewDashboard) ? 'dashboard' : 'help';

        return route($homeRoute, absolute: false);
    }
}
