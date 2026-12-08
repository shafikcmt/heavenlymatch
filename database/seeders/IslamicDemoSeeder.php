<?php

namespace Database\Seeders;

/**
 * Islamic-mode demo members (HM91xxxx) for reviewing the Islamic profile type,
 * badges and blurred-photo behaviour. Reuses DummyMatrimonySeeder's mapping.
 */
class IslamicDemoSeeder extends DummyMatrimonySeeder
{
    protected string $mode = 'islamic';

    protected function registrationId(int $index): string
    {
        return 'HM91' . str_pad((string) ($index + 1), 4, '0', STR_PAD_LEFT);
    }

    protected function profiles(): array
    {
        $rows = [
            ['Hafiz Mahmudul Hasan', 'male', 'Dhaka', 'Dhaka', 'Mohammadpur', '1994-03-09', 'Alim', 'Alim', 'Hafez, Mufti', 'Madrasa teacher', 'self'],
            ['Tanvir Ahmed Chowdhury', 'male', 'Sylhet', 'Sylhet', 'Zindabazar', '1992-11-25', 'BSc in Civil Engineering', 'Civil Engineering', null, 'Civil Engineer', 'self'],
            ['Mohammad Ibrahim Khalil', 'male', 'Chattogram', 'Cox\'s Bazar', 'Kolatoli', '1997-06-14', 'BBA', 'Business Administration', null, 'Bank Officer', 'son'],
            ['Maryam Akter', 'female', 'Dhaka', 'Dhaka', 'Uttara', '1999-02-17', 'BA in Islamic Studies', 'Islamic Studies', 'Alima', 'Teacher', 'daughter'],
            ['Khadija Sultana', 'female', 'Rajshahi', 'Bogura', 'Sherpur Road', '2000-09-03', 'BSc in Nursing', 'Nursing', null, 'Nurse', 'sister'],
            ['Aisha Siddika', 'female', 'Khulna', 'Jashore', 'Daratana', '1998-12-28', 'Fazil', 'Fazil', 'Hafiza', 'Quran teacher', 'self'],
        ];

        $out = [];
        foreach ($rows as $i => [$name, $gender, $division, $district, $area, $dob, $qual, $subject, $titles, $occupation, $for]) {
            $male = $gender === 'male';
            $n = $i + 1;
            $out[] = [
                'name' => $name, 'email' => 'islamic' . $n . '@heavenlymatch.test',
                'mobile' => '0171000' . str_pad((string) (200 + $n), 4, '0', STR_PAD_LEFT),
                'guardian_mobile' => '0171001' . str_pad((string) (200 + $n), 4, '0', STR_PAD_LEFT),
                'profile_created_for' => $for, 'gender' => $gender,
                'birth_date' => $dob, 'height' => $male ? '5 ft 8 in' : '5 ft 2 in', 'weight' => $male ? '68 kg' : '52 kg',
                'complexion' => 'Fair', 'blood_group' => ['A+', 'B+', 'O+', 'AB+', 'O+', 'B+'][$i],
                'division' => $division, 'district' => $district, 'present_address' => $area . ', ' . $district,
                'grew_up' => $district, 'area' => $area,
                'qualification' => $qual,
                'graduation_subject' => $subject, 'graduation_institution' => $titles ? 'Jamia Islamia' : 'Public University', 'graduation_year' => '2018',
                'postgraduation_subject' => null, 'postgraduation_institution' => null, 'postgraduation_year' => null,
                'education_method' => $titles ? 'Islamic' : 'General + Islamic',
                'islamic_titles' => $titles, 'islamic_institution' => 'Local madrasa', 'islamic_year' => '2012',
                'occupation' => $occupation, 'income' => 30000 + $n * 7000,
                'profession_details' => 'Works as ' . strtolower($occupation) . ' with halal income.',
                'financial_status' => 'Middle Class',
                'father_name' => 'Md Abdur Rahman', 'father_profession' => 'Retired teacher.',
                'mother_name' => 'Mst Rokeya Begum',
                'brothers' => $n % 3, 'sisters' => ($n + 1) % 3,
                'partner_age' => $male ? '19-26' : '25-33', 'partner_height' => '5 ft 0 in - 5 ft 6 in',
                'partner_education' => 'Practicing, Islamic knowledge preferred',
                'partner_district' => 'Dhaka, Sylhet, Chattogram',
                'approval_status' => 'approved',
            ];
        }

        return $out;
    }
}
