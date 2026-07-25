<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Per-user dismissal log for the "New" badge shown on the Just Joined listing.
 *
 * Once a user has seen a recently-joined profile in their Just Joined list, a
 * row is recorded here so that profile's "New" badge no longer shows for THAT
 * user (other users who haven't seen it still get the badge). New table only —
 * nothing existing is altered.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('new_badge_dismissals', function (Blueprint $table) {
            $table->id();
            $table->string('user_id', 20);        // viewer (registration_id)
            $table->string('profile_id', 20);     // the profile whose badge was seen
            $table->timestamp('dismissed_at')->useCurrent();

            // One dismissal per (viewer, profile) — lets insertOrIgnore dedupe.
            $table->unique(['user_id', 'profile_id'], 'uq_new_badge_pair');

            $table->foreign('user_id')->references('registration_id')->on('registrations')->onDelete('cascade');
            $table->foreign('profile_id')->references('registration_id')->on('registrations')->onDelete('cascade');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('new_badge_dismissals');
    }
};
