<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Unused contact views of an expired/renewed plan carry over into the next plan (admin-controlled). */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('membership_plans', function (Blueprint $table) {
            $table->boolean('allow_carryover')->default(true);
        });

        Schema::table('registrations', function (Blueprint $table) {
            $table->unsignedInteger('contact_bonus')->default(0);          // carried views added to the CURRENT plan's limit
            $table->unsignedInteger('carryover_contacts')->default(0);     // leftover waiting for the NEXT renewal
            $table->timestamp('carryover_expired_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('registrations', fn (Blueprint $t) => $t->dropColumn(['contact_bonus', 'carryover_contacts', 'carryover_expired_at']));
        Schema::table('membership_plans', fn (Blueprint $t) => $t->dropColumn('allow_carryover'));
    }
};
