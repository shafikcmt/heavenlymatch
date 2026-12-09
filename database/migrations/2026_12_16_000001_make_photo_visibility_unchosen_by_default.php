<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * New members must choose their photo visibility themselves — nothing is
 * pre-selected. NULL means "not chosen yet" (treated as the safe, private
 * behaviour until they choose). Existing values are left untouched.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::statement("ALTER TABLE registrations MODIFY photo_visibility ENUM('public','members_only','blurred') NULL DEFAULT NULL");
        }
    }

    public function down(): void
    {
        if (DB::getDriverName() === 'mysql') {
            DB::table('registrations')->whereNull('photo_visibility')->update(['photo_visibility' => 'members_only']);
            DB::statement("ALTER TABLE registrations MODIFY photo_visibility ENUM('public','members_only','blurred') NOT NULL DEFAULT 'members_only'");
        }
    }
};
