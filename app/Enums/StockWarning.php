<?php

namespace App\Enums;

enum StockWarning: string
{
    case Low = 'low';
    case Expiring = 'expiring';
    case Expired = 'expired';
}
