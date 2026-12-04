<?php

namespace App\Console\Commands;

use App\Models\Biodata;
use App\Models\Registration;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\BiodataFieldSeeder;
use Database\Seeders\DummyMatrimonySeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/**
 * Seeds demo members + an admin with a RANDOM password (never a default),
 * so a staging/production site can be reviewed. `--purge` removes the demo
 * members again (the admin account is kept).
 */
class SeedDemoData extends Command
{
    protected $signature = 'demo:seed {--password= : Password for demo accounts (random if omitted)} {--purge : Delete demo members instead}';

    protected $description = 'Seed demo members and an admin account (random password), or purge the demo members.';

    public function handle(): int
    {
        if ($this->option('purge')) {
            $ids = Registration::where('email', 'like', '%@heavenlymatch.test')
                ->where('email', '!=', 'admin@heavenlymatch.test')
                ->pluck('registration_id');
            Biodata::whereIn('registration_id', $ids)->delete();
            Registration::whereIn('registration_id', $ids)->delete();
            $this->info("Removed {$ids->count()} demo members.");
            return self::SUCCESS;
        }

        $password = $this->option('password') ?: Str::password(14, symbols: false);

        $this->callSilent('db:seed', ['--class' => BiodataFieldSeeder::class, '--force' => true]);

        $admin = new AdminUserSeeder();
        $admin->setPassword($password)->setCommand($this)->setContainer(app())->run();

        $demo = new DummyMatrimonySeeder();
        $demo->setPassword($password)->setCommand($this)->setContainer(app())->run();

        $this->newLine();
        $this->info('Login with this password (shown once):');
        $this->line("  Admin  : admin@heavenlymatch.test");
        $this->line("  Groom  : demo.groom@heavenlymatch.test");
        $this->line("  Bride  : demo.bride@heavenlymatch.test");
        $this->line("  Password: {$password}");

        return self::SUCCESS;
    }
}
