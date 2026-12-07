<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'family_special_note')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->text('family_special_note')->nullable());
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'family_special_note')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('family_special_note'));
        }
    }
};
