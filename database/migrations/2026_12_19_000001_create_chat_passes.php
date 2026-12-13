<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Per-person chat coupons (৳100) and single-profile contact coupons (৳200) for free members. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('chat_passes')) {
            Schema::create('chat_passes', function (Blueprint $table) {
                $table->id();
                $table->string('registration_id', 20);
                $table->string('target_id', 20);
                $table->unsignedBigInteger('payment_transaction_id')->nullable();
                $table->timestamps();
                $table->unique(['registration_id', 'target_id']);
            });
        }
        if (! Schema::hasColumn('payment_transactions', 'coupon_kind')) {
            Schema::table('payment_transactions', function (Blueprint $table) {
                $table->string('coupon_kind', 10)->nullable()->after('contact_pack_id');   // chat | contact
                $table->string('chat_target_id', 20)->nullable()->after('coupon_kind');
            });
        }
    }

    public function down(): void
    {
        Schema::table('payment_transactions', fn (Blueprint $t) => $t->dropColumn(['coupon_kind', 'chat_target_id']));
        Schema::dropIfExists('chat_passes');
    }
};
