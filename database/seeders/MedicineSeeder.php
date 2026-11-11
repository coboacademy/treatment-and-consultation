<?php

namespace Database\Seeders;

use App\Models\Medicine;
use App\Models\Unit;
use Illuminate\Database\Seeder;

class MedicineSeeder extends Seeder
{
    /**
     * Seed medicines from the WHO Model List of Essential Medicines (2025).
     */
    public function run(): void
    {
        $units = Unit::pluck('id', 'name');

        $medicines = [
            [
                'name' => 'Paracetamol 500 mg',
                'type' => 'tablet',
                'dosage' => '500 mg',
                'unit' => 'tablet',
                'description' => 'WHO EML 2025: analgesic and antipyretic.',
            ],
            [
                'name' => 'Amoxicillin 500 mg',
                'type' => 'capsule',
                'dosage' => '500 mg',
                'unit' => 'capsule',
                'description' => 'WHO EML 2025: Access-group antibiotic for bacterial infections.',
            ],
            [
                'name' => 'Amoxicillin + Clavulanic acid 500 mg + 125 mg',
                'type' => 'tablet',
                'dosage' => '500 mg + 125 mg',
                'unit' => 'tablet',
                'description' => 'WHO EML 2025: Access-group antibiotic for bacterial infections.',
            ],
            [
                'name' => 'Ceftriaxone 1 g',
                'type' => 'injection',
                'dosage' => '1 g',
                'unit' => 'vial',
                'description' => 'WHO EML 2025: Watch-group antibiotic for severe bacterial infections.',
            ],
            [
                'name' => 'Azithromycin 500 mg',
                'type' => 'tablet',
                'dosage' => '500 mg',
                'unit' => 'tablet',
                'description' => 'WHO EML 2025: Watch-group antibiotic for respiratory and other infections.',
            ],
            [
                'name' => 'Metformin 500 mg',
                'type' => 'tablet',
                'dosage' => '500 mg',
                'unit' => 'tablet',
                'description' => 'WHO EML 2025: first-line oral treatment for type 2 diabetes.',
            ],
            [
                'name' => 'Amlodipine 5 mg',
                'type' => 'tablet',
                'dosage' => '5 mg',
                'unit' => 'tablet',
                'description' => 'WHO EML 2025: calcium-channel blocker for hypertension.',
            ],
            [
                'name' => 'Omeprazole 20 mg',
                'type' => 'capsule',
                'dosage' => '20 mg',
                'unit' => 'capsule',
                'description' => 'WHO EML 2025: proton-pump inhibitor for acid-related disorders.',
            ],
            [
                'name' => 'Salbutamol 100 mcg inhaler',
                'type' => 'spray',
                'dosage' => '100 mcg/dose',
                'unit' => 'puff',
                'description' => 'WHO EML 2025: short-acting bronchodilator for asthma and COPD.',
            ],
            [
                'name' => 'Ibuprofen 400 mg',
                'type' => 'tablet',
                'dosage' => '400 mg',
                'unit' => 'tablet',
                'description' => 'WHO EML 2025: non-steroidal anti-inflammatory for pain, fever and inflammation.',
            ],
        ];

        foreach ($medicines as $medicine) {
            Medicine::firstOrCreate(
                ['name' => $medicine['name']],
                [
                    'type' => $medicine['type'],
                    'description' => $medicine['description'],
                    'dosage' => $medicine['dosage'],
                    'unit_id' => $units[$medicine['unit']] ?? null,
                    'category_id' => null,
                    'unit_price' => null,
                ]
            );
        }
    }
}
