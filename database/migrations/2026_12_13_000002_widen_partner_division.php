<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Preferred division is now multi-select (comma-separated). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('biodatas', function (Blueprint $t) {
            $t->string('partner_division', 255)->nullable()->change();
            $t->string('partner_district', 255)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('biodatas', function (Blueprint $t) {
            $t->string('partner_division', 60)->nullable()->change();
            $t->string('partner_district', 60)->nullable()->change();
        });
    }
};
