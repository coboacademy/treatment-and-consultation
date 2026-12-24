<?php

namespace App\Enums;

enum StockMovementType: string
{
    case Opening = 'opening';
    case Purchase = 'purchase';
    case Dispensing = 'dispensing';
    case DispensingReturn = 'dispensing_return';
    case Adjustment = 'adjustment';
}
