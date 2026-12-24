<?php

namespace App\Models;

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

    /**
     * @param  Builder<User>  $query
     */
    public function scopeDoctors(Builder $query): void
    {
        $query->active()->where(fn (Builder $query) => $query
            ->permission(Permission::CreateConsultation)
            ->orWhereHas('roles', fn (Builder $query) => $query->where('name', Role::ADMIN)));
    }

    public function isActive(): bool
    {
        return $this->deactivated_at === null;
    }

    public function isAdmin(): bool
    {
        return $this->hasRole(Role::ADMIN);
    }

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

    public function homeUrl(): string
    {
        $homeRoute = $this->can(Permission::ViewDashboard) ? 'dashboard' : 'help';

        return route($homeRoute, absolute: false);
    }
}
