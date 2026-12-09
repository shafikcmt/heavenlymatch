<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Free-text "other educational qualifications" (extra mediums, courses, deeni study …). */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'other_education')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->text('other_education')->nullable());
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'other_education')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('other_education'));
        }
    }
};
