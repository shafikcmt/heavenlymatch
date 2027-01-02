<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'active_days')) {
            // Number of different days the member used the site or app (counted from this update on).
            Schema::table('biodatas', fn (Blueprint $t) => $t->unsignedInteger('active_days')->default(0)->after('last_active_at'));
            DB::table('biodatas')->whereNotNull('last_active_at')->update(['active_days' => 1]);
        }

        if (! Schema::hasTable('inactivity_contacts')) {
            Schema::create('inactivity_contacts', function (Blueprint $t) {
                $t->id();
                $t->string('registration_id', 30)->unique();
                $t->timestamp('contacted_at')->nullable();
                $t->string('note', 500)->nullable();
                $t->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('inactivity_contacts');
        Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('active_days'));
    }
};
