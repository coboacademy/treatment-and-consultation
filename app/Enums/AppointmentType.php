<?php

namespace App\Enums;

enum AppointmentType: string
{
    case Consultation = 'consultation';
    case Vaccination = 'vaccination';
    case FollowUp = 'follow_up';
    case Checkup = 'checkup';
    case Other = 'other';

    public function startsVisit(): bool
    {
        return $this !== self::Vaccination;
    }
}
