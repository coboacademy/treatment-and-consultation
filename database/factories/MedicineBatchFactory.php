<?php

namespace Database\Factories;

use App\Models\Medicine;
use App\Models\MedicineBatch;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<MedicineBatch>
 */
class MedicineBatchFactory extends Factory
{
    public function definition(): array
    {
        return [
            'medicine_id' => Medicine::factory(),
            'expiry_date' => now()->addYear()->toDateString(),
            'remaining_quantity' => 1000,
        ];
    }
}
