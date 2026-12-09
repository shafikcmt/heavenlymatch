<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Short courses / trainings (computer, IELTS, graphics …) listed separately from formal education. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasColumn('biodatas', 'training_courses')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->json('training_courses')->nullable());
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('biodatas', 'training_courses')) {
            Schema::table('biodatas', fn (Blueprint $t) => $t->dropColumn('training_courses'));
        }
    }
};
