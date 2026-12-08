<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'relatives_details')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->text('relatives_details')->nullable());
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'relatives_details')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('relatives_details'));
        }
    }
};
