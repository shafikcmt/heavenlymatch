<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Additional education systems (e.g. General + Alia + Qawmi) beside the primary one. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'education_extra')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->json('education_extra')->nullable());
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'education_extra')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('education_extra'));
        }
    }
};
