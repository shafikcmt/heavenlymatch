<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Production-safe essentials — always seeded.
        $this->call([
            // Idempotent biodata field registry (Phase E1) — seed before any
            // biodata is generated so the registry/sections exist up front.
            BiodataFieldSeeder::class,
            AdminUserSeeder::class,
            // Sample marketing features on the migration-seeded membership plans.
            MembershipPlanFeaturesSeeder::class,
        ]);

        // Fake/demo profiles — local & testing only. Guarded so a plain
        // `php artisan db:seed --force` on production never seeds dummy data.
        if (app()->environment('local', 'testing')) {
            $this->call(DummyMatrimonySeeder::class);
        }
    }
}
