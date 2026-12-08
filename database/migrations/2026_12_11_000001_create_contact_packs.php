<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Pay-per-profile contact packs (e.g. 1 / 5 / 10 profiles) alongside time-based membership plans. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contact_packs', function (Blueprint $table) {
            $table->id();
            $table->string('name', 80);
            $table->unsignedSmallInteger('profile_count');
            $table->decimal('price', 12, 2)->default(0);
            $table->string('currency', 10)->default('BDT');
            $table->string('description', 255)->nullable();
            $table->boolean('is_popular')->default(false);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('contact_credits', function (Blueprint $table) {
            $table->id();
            $table->string('registration_id', 20)->index();
            $table->unsignedBigInteger('contact_pack_id')->nullable();
            $table->unsignedBigInteger('payment_transaction_id')->nullable();
            $table->unsignedSmallInteger('total');
            $table->unsignedSmallInteger('used')->default(0);
            $table->timestamps();
        });

        Schema::table('payment_transactions', function (Blueprint $table) {
            $table->unsignedBigInteger('contact_pack_id')->nullable()->after('membership_plan_id');
        });

        Schema::table('contact_views', function (Blueprint $table) {
            // 'plan' = counted against the membership quota, 'pack' = paid from a contact pack credit.
            $table->string('source', 10)->default('plan')->after('profile_id');
        });
    }

    public function down(): void
    {
        Schema::table('contact_views', fn (Blueprint $t) => $t->dropColumn('source'));
        Schema::table('payment_transactions', fn (Blueprint $t) => $t->dropColumn('contact_pack_id'));
        Schema::dropIfExists('contact_credits');
        Schema::dropIfExists('contact_packs');
    }
};
