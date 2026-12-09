<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Approval-gated contact: owners can require a request before their contact details are shown. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'contact_needs_approval')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->boolean('contact_needs_approval')->default(false));
        }

        if (! Schema::hasTable('contact_requests')) {
            Schema::create('contact_requests', function (Blueprint $t) {
                $t->id();
                $t->string('requester_id', 30)->index();
                $t->string('owner_id', 30)->index();
                $t->string('status', 12)->default('pending'); // pending | approved | rejected
                $t->timestamp('responded_at')->nullable();
                $t->timestamps();
                $t->index(['owner_id', 'status']);
            });
        }

        if (! Schema::hasTable('contact_request_flags')) {
            Schema::create('contact_request_flags', function (Blueprint $t) {
                $t->id();
                $t->string('owner_id', 30)->unique();
                $t->timestamp('warned_at')->nullable();   // member got the "please be sincere" notice
                $t->timestamp('flagged_at')->nullable();  // listed for admin follow-up
                $t->timestamp('admin_noted_at')->nullable();
                $t->text('admin_note')->nullable();
                $t->timestamps();
            });
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('contact_request_flags');
        Schema::dropIfExists('contact_requests');
        if (Schema::hasColumn('biodatas', 'contact_needs_approval')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('contact_needs_approval'));
        }
    }
};
