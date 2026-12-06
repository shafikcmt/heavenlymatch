<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Public (no-login) account-deletion requests — required by Google Play.
        Schema::create('deletion_requests', function (Blueprint $table) {
            $table->id();
            $table->string('registration_id', 20)->nullable();
            $table->string('email', 150)->nullable();
            $table->string('mobile', 30)->nullable();
            $table->text('note')->nullable();
            $table->enum('status', ['pending', 'done', 'rejected'])->default('pending');
            $table->string('ip', 45)->nullable();
            $table->timestamp('handled_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('deletion_requests');
    }
};
