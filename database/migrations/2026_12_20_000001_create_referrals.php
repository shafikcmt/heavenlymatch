<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('registrations', function (Blueprint $t) {
            $t->string('referred_by', 20)->nullable()->index()->after('platform_mode');
            $t->timestamp('referred_at')->nullable()->after('referred_by');
        });

        Schema::create('referral_commissions', function (Blueprint $t) {
            $t->id();
            $t->string('referrer_id', 20)->index();
            $t->string('referred_id', 20)->index();
            $t->unsignedBigInteger('payment_transaction_id')->unique();
            $t->string('plan_name')->nullable();
            $t->decimal('payment_amount', 10, 2)->default(0);
            $t->decimal('percent', 5, 2)->default(10);
            $t->decimal('commission', 10, 2)->default(0);
            $t->string('status', 10)->default('pending'); // pending | paid
            $t->timestamp('paid_at')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referral_commissions');
        Schema::table('registrations', function (Blueprint $t) {
            $t->dropColumn(['referred_by', 'referred_at']);
        });
    }
};
