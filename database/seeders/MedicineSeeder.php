<?php

namespace Database\Seeders;

use App\Models\Medicine;
use App\Models\Unit;
use Illuminate\Database\Seeder;

class MedicineSeeder extends Seeder
{
    public function run(): void
    {
        $units = Unit::pluck('id', 'name');

        $medicines = [
            [
                'name' => 'Paracetamol',
                'dosage_form' => 'tablet',
                'strength' => '500 mg',
                'unit' => 'tablet',
            ],
            [
                'name' => 'Amoxicillin',
                'dosage_form' => 'capsule',
                'strength' => '500 mg',
                'unit' => 'capsule',
            ],
            [
                'name' => 'Amoxicillin + Clavulanic acid',
                'dosage_form' => 'tablet',
                'strength' => '500 mg + 125 mg',
                'unit' => 'tablet',
            ],
            [
                'name' => 'Ceftriaxone',
                'dosage_form' => 'injection',
                'strength' => '1 g',
                'unit' => 'vial',
            ],
            [
                'name' => 'Azithromycin',
                'dosage_form' => 'tablet',
                'strength' => '500 mg',
                'unit' => 'tablet',
            ],
            [
                'name' => 'Metformin',
                'dosage_form' => 'tablet',
                'strength' => '500 mg',
                'unit' => 'tablet',
            ],
            [
                'name' => 'Amlodipine',
                'dosage_form' => 'tablet',
                'strength' => '5 mg',
                'unit' => 'tablet',
            ],
            [
                'name' => 'Omeprazole',
                'dosage_form' => 'capsule',
                'strength' => '20 mg',
                'unit' => 'capsule',
            ],
            [
                'name' => 'Salbutamol inhaler',
                'dosage_form' => 'spray',
                'strength' => '100 mcg/dose',
                'unit' => 'puff',
            ],
            [
                'name' => 'Ibuprofen',
                'dosage_form' => 'tablet',
                'strength' => '400 mg',
                'unit' => 'tablet',
            ],
        ];

        foreach ($medicines as $medicine) {
            Medicine::firstOrCreate(
                [
                    'name' => $medicine['name'],
                    'strength' => $medicine['strength'],
                    'dosage_form' => $medicine['dosage_form'],
                ],
                [
                    'unit_id' => $units[$medicine['unit']] ?? null,
                    'unit_price' => null,
                ]
            );
        }
    }
}
