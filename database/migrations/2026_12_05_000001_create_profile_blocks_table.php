<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('profile_blocks')) {
            return;
        }

        Schema::create('profile_blocks', function (Blueprint $table) {
            $table->id();
            $table->string('user_id', 20);     // who blocked / ignored
            $table->string('target_id', 20);   // the profile that was blocked / ignored
            $table->enum('type', ['block', 'ignore'])->default('block');
            $table->timestamps();

            $table->unique(['user_id', 'target_id', 'type'], 'uq_profile_blocks');
            $table->index('target_id', 'idx_profile_blocks_target');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profile_blocks');
    }
};
