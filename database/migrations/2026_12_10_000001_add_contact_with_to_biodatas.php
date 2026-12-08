<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'contact_with')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->string('contact_with', 10)->nullable());
        }

        // Keep existing behaviour: guardian was always shown; personal contacts only
        // when the old privacy setting was not "private".
        DB::table('biodatas')->whereNull('contact_with')->where(fn ($q) => $q->whereNull('contact_privacy')->orWhere('contact_privacy', 'private'))->update(['contact_with' => 'guardian']);
        DB::table('biodatas')->whereNull('contact_with')->update(['contact_with' => 'both']);
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'contact_with')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('contact_with'));
        }
    }
};
