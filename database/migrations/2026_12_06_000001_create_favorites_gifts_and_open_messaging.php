<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Favorites (heart) are separate from the shortlist (star).
        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->string('user_id', 20);
            $table->string('favorite_id', 20);
            $table->timestamps();
            $table->unique(['user_id', 'favorite_id'], 'uq_favorite_pair');
            $table->index('user_id', 'idx_favorite_user');
        });

        // Gift emoji catalogue managed by admin.
        Schema::create('gifts', function (Blueprint $table) {
            $table->id();
            $table->string('emoji', 16);
            $table->string('name_en', 60);
            $table->string('name_bn', 60);
            $table->decimal('price', 10, 2)->default(0);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // One row per purchased unit; admin approves, then it can be sent once.
        Schema::create('gift_purchases', function (Blueprint $table) {
            $table->id();
            $table->string('registration_id', 20)->index();
            $table->unsignedBigInteger('gift_id');
            $table->decimal('amount', 10, 2)->default(0);
            $table->string('gateway_name', 80)->nullable();
            $table->string('sender_number', 40)->nullable();
            $table->string('trx_id', 80)->nullable();
            $table->enum('status', ['pending', 'approved', 'rejected', 'used'])->default('pending');
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamp('used_at')->nullable();
            $table->timestamps();
            $table->foreign('gift_id')->references('id')->on('gifts')->onDelete('cascade');
        });

        // Direct messaging from a profile: a conversation no longer needs an accepted interest.
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropForeign(['connection_request_id']);
        });
        DB::statement('ALTER TABLE conversations MODIFY connection_request_id BIGINT UNSIGNED NULL');
        Schema::table('conversations', function (Blueprint $table) {
            $table->foreign('connection_request_id')->references('id')->on('connection_requests')->nullOnDelete();
        });

        $now = now();
        DB::table('gifts')->insert(array_map(fn ($g) => $g + ['is_active' => true, 'created_at' => $now, 'updated_at' => $now], [
            ['emoji' => '🌹', 'name_en' => 'Red Rose',   'name_bn' => 'লাল গোলাপ',   'price' => 20, 'sort_order' => 1],
            ['emoji' => '💐', 'name_en' => 'Bouquet',    'name_bn' => 'ফুলের তোড়া',  'price' => 50, 'sort_order' => 2],
            ['emoji' => '🍫', 'name_en' => 'Chocolate',  'name_bn' => 'চকলেট',       'price' => 30, 'sort_order' => 3],
            ['emoji' => '💍', 'name_en' => 'Ring',       'name_bn' => 'আংটি',        'price' => 100, 'sort_order' => 4],
            ['emoji' => '🧸', 'name_en' => 'Teddy Bear', 'name_bn' => 'টেডি বিয়ার',  'price' => 60, 'sort_order' => 5],
        ]));
    }

    public function down(): void
    {
        Schema::dropIfExists('gift_purchases');
        Schema::dropIfExists('gifts');
        Schema::dropIfExists('favorites');
    }
};
