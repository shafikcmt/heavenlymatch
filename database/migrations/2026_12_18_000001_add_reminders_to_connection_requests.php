<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('connection_requests', 'reminder_count')) {
            Schema::table('connection_requests', function (Blueprint $table) {
                $table->unsignedTinyInteger('reminder_count')->default(0)->after('status');
                $table->timestamp('last_reminded_at')->nullable()->after('reminder_count');
            });
        }
    }

    public function down(): void
    {
        Schema::table('connection_requests', fn (Blueprint $t) => $t->dropColumn(['reminder_count', 'last_reminded_at']));
    }
};
