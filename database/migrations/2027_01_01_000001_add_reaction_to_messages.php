<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('messages', 'reaction')) {
            Schema::table('messages', function (Blueprint $table) {
                $table->string('reaction', 30)->nullable()->after('read_at');
                $table->timestamp('reacted_at')->nullable()->after('reaction');
            });
        }
    }

    public function down(): void
    {
        Schema::table('messages', fn (Blueprint $t) => $t->dropColumn(['reaction', 'reacted_at']));
    }
};
