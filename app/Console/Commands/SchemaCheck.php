<?php

namespace App\Console\Commands;

use App\Models\Biodata;
use App\Models\Registration;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Schema;

/** Reports model fillable columns that don't exist in the database (catches un-run / partial migrations). */
class SchemaCheck extends Command
{
    protected $signature = 'schema:check';

    protected $description = 'List fillable model attributes that are missing as DB columns.';

    public function handle(): int
    {
        $problems = 0;

        foreach ([Biodata::class, Registration::class] as $class) {
            $model = new $class();
            $table = $model->getTable();
            if (! Schema::hasTable($table)) {
                $this->error("Table {$table} is missing.");
                $problems++;
                continue;
            }
            $missing = array_values(array_diff($model->getFillable(), Schema::getColumnListing($table)));
            if ($missing) {
                $problems += count($missing);
                $this->error("{$table}: missing columns: " . implode(', ', $missing));
            } else {
                $this->info("{$table}: OK");
            }
        }

        return $problems ? self::FAILURE : self::SUCCESS;
    }
}
