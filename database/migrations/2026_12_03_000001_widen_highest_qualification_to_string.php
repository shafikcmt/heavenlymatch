<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * The wizard (and its validation rule) offers ~30 qualification codes
 * (bachelor, masters, class5, o_level, dakhil …) but the column was a 12-value
 * ENUM, so saving step 4 with most of them crashed with a 500 (MySQL 1265
 * "Data truncated"). A short string accepts every code the app validates.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('biodatas', function (Blueprint $table) {
            $table->string('highest_qualification', 40)->nullable()->change();
        });
    }

    public function down(): void
    {
        // Intentionally irreversible: narrowing back would truncate saved data.
    }
};
