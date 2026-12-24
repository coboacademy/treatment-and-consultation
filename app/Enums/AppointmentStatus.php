<?php

namespace App\Enums;

enum AppointmentStatus: string
{
    case Scheduled = 'scheduled';
    case Arrived = 'arrived';
    case Cancelled = 'cancelled';
    case NoShow = 'no_show';
}
