<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Free-text description of the father's occupation (shown under his profession). */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'father_profession_details')) {
            Schema::table('biodatas', function (Blueprint $t) {
                $t->text('father_profession_details')->nullable()->after('father_profession');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'father_profession_details')) {
            Schema::table('biodatas', function (Blueprint $t) {
                $t->dropColumn('father_profession_details');
            });
        }
    }
};
