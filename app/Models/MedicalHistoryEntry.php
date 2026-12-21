<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;

#[Fillable(['section', 'name', 'date', 'status', 'severity', 'clinician', 'source', 'notes'])]
class MedicalHistoryEntry extends Model
{
    public const STATUSES = [
        'conditions' => ['active', 'resolved', 'recorded'],
        'surgeries' => ['completed'],
        'allergies' => ['active', 'resolved', 'recorded'],
        'medications' => ['active', 'stopped', 'completed', 'recorded'],
        'vaccinations' => ['recorded'],
        'family' => ['recorded'],
        'social' => ['recorded', 'active', 'stopped'],
    ];
}
