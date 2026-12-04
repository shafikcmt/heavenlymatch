<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Safety net: some databases were missing `biodatas.permanent_country`
 * (address step 500'd with "Unknown column"). Add it if absent. Idempotent.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('biodatas') && ! Schema::hasColumn('biodatas', 'permanent_country')) {
            Schema::table('biodatas', function (Blueprint $table) {
                $table->string('permanent_country', 60)->nullable();
            });
        }
    }

    public function down(): void
    {
        // Intentionally empty: the original migration owns this column.
    }
};
