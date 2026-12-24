<?php

namespace App\Enums;

enum StockAdjustmentReason: string
{
    case CountCorrection = 'count_correction';
    case Damaged = 'damaged';
    case Expired = 'expired';
    case Lost = 'lost';
    case ReturnedToSupplier = 'returned_to_supplier';
    case UsedInClinic = 'used_in_clinic';
    case Other = 'other';

    /** @return list<self> */
    public static function forAdding(): array
    {
        return [self::CountCorrection, self::Other];
    }
}
