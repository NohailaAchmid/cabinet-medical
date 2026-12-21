<?php

namespace Tests\Unit;

use Tests\TestCase;
use Illuminate\Support\Facades\Validator;

class PatientValidationTest extends TestCase
{
    public function test_patient_name_is_required(): void
    {
        $validator = Validator::make(
            ['name' => ''],
            ['name' => 'required|string']
        );

        $this->assertTrue($validator->fails());
    }

    public function test_patient_name_is_valid(): void
    {
        $validator = Validator::make(
            ['name' => 'Sara'],
            ['name' => 'required|string']
        );

        $this->assertTrue($validator->passes());
    }
}
