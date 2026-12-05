<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // One row per (viewer, profile) contact reveal — counted against the plan's contact_view_limit.
        Schema::create('contact_views', function (Blueprint $table) {
            $table->id();
            $table->string('viewer_id', 20);
            $table->string('profile_id', 20);
            $table->timestamps();
            $table->unique(['viewer_id', 'profile_id'], 'uq_contact_view_pair');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_views');
    }
};
