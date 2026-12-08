<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Preferred complexion is now multi-select (comma-separated), so it needs more than 30 chars. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('biodatas', fn (Blueprint $t) => $t->string('partner_complexion', 120)->nullable()->change());
    }

    public function down(): void
    {
        Schema::table('biodatas', fn (Blueprint $t) => $t->string('partner_complexion', 30)->nullable()->change());
    }
};
