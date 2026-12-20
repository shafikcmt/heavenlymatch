<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE registrations MODIFY profile_created_for ENUM('self','son','daughter','brother','sister','relative','friend') NOT NULL DEFAULT 'self'");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("UPDATE registrations SET profile_created_for='relative' WHERE profile_created_for='friend'");
            DB::statement("ALTER TABLE registrations MODIFY profile_created_for ENUM('self','son','daughter','brother','sister','relative') NOT NULL DEFAULT 'self'");
        }
    }
};
