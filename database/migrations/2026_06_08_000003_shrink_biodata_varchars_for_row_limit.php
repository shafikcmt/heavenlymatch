<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * MySQL 8 (InnoDB) rejects `biodatas` once its VARCHAR columns pass the
 * ~8126-byte row limit ("Row size too large", error 1118), which blocked
 * every later ALTER TABLE. Convert the wide, unindexed, default-less VARCHAR
 * columns to TEXT (which only counts a few bytes in the row). Data is
 * preserved. Named to run BEFORE the later migrations that add columns.
 */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('biodatas')) {
            return;
        }

        $db = DB::getDatabaseName();

        $rows = DB::select(
            "SELECT c.COLUMN_NAME AS name, c.IS_NULLABLE AS nullable
               FROM information_schema.COLUMNS c
              WHERE c.TABLE_SCHEMA = ? AND c.TABLE_NAME = 'biodatas'
                AND c.DATA_TYPE = 'varchar' AND c.CHARACTER_MAXIMUM_LENGTH >= 60
                AND (c.COLUMN_DEFAULT IS NULL OR c.COLUMN_DEFAULT = 'NULL')
                AND c.COLUMN_NAME NOT IN (
                    SELECT s.COLUMN_NAME FROM information_schema.STATISTICS s
                     WHERE s.TABLE_SCHEMA = ? AND s.TABLE_NAME = 'biodatas')",
            [$db, $db]
        );

        if (! $rows) {
            return;
        }

        $parts = array_map(
            fn ($r) => '`' . str_replace('`', '', $r->name) . '` TEXT ' . ($r->nullable === 'YES' ? 'NULL' : 'NOT NULL'),
            $rows
        );

        DB::statement('ALTER TABLE `biodatas` MODIFY ' . implode(', MODIFY ', $parts));
    }

    public function down(): void
    {
        // Not reversed: TEXT is a safe superset of the former VARCHAR columns.
    }
};
