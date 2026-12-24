<?php

namespace App\Enums;

enum StockMovementType: string
{
    case Opening = 'opening';
    case Purchase = 'purchase';
    case PurchaseVoid = 'purchase_void';
    case Dispensing = 'dispensing';
    case DispensingReturn = 'dispensing_return';
    case Adjustment = 'adjustment';
}
