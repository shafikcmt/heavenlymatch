<?php

namespace App\Console\Commands;

use App\Models\Biodata;
use App\Models\Registration;
use Database\Seeders\AdminUserSeeder;
use Database\Seeders\BiodataFieldSeeder;
use Database\Seeders\DummyMatrimonySeeder;
use Database\Seeders\IslamicDemoSeeder;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

/**
 * Seeds demo members + an admin with a RANDOM password (never a default),
 * so a staging/production site can be reviewed. `--purge` removes the demo
 * members again (the admin account is kept).
 */
class SeedDemoData extends Command
{
    protected $signature = 'demo:seed {--password= : Password for demo accounts (random if omitted)} {--purge : Delete demo members instead} {--islamic : Seed only the Islamic-mode demo members} {--once : Deploy mode: run only the first time, password from ADMIN_PASSWORD env}';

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

        if ($this->option('islamic')) {
            $pw = $this->option('password') ?: 'password123';
            (new IslamicDemoSeeder())->setPassword($pw)->setCommand($this)->setContainer(app())->run();
            return self::SUCCESS;
        }

        if ($this->option('once')) {
            if (\App\Models\SystemSetting::bool('demo.seeded', false)) {
                // Main demo set already exists — add the Islamic demo members once.
                if (! \App\Models\SystemSetting::bool('demo.islamic_seeded', false)) {
                    $pw = (string) getenv('ADMIN_PASSWORD');
                    if (strlen($pw) >= 10) {
                        (new IslamicDemoSeeder())->setPassword($pw)->setCommand($this)->setContainer(app())->run();
                        \App\Models\SystemSetting::setValue('demo.islamic_seeded', '1', 'boolean');
                        $this->info('Islamic demo members added.');
                        return self::SUCCESS;
                    }
                }
                $this->line('Demo data already bootstrapped; skipping.');
                return self::SUCCESS;
            }
            $password = (string) getenv('ADMIN_PASSWORD');
            if (strlen($password) < 10) {
                $this->warn('ADMIN_PASSWORD secret missing or shorter than 10 chars; skipping demo bootstrap.');
                return self::SUCCESS;
            }
        } else {
            $password = $this->option('password') ?: Str::password(14, symbols: false);
        }

        $this->callSilent('db:seed', ['--class' => BiodataFieldSeeder::class, '--force' => true]);

        $admin = new AdminUserSeeder();
        $admin->setPassword($password)->setCommand($this)->setContainer(app())->run();

        $demo = new DummyMatrimonySeeder();
        $demo->setPassword($password)->setCommand($this)->setContainer(app())->run();

        if ($this->option('once')) {
            (new IslamicDemoSeeder())->setPassword($password)->setCommand($this)->setContainer(app())->run();
            \App\Models\SystemSetting::setValue('demo.seeded', '1', 'boolean');
            \App\Models\SystemSetting::setValue('demo.islamic_seeded', '1', 'boolean');
            $this->info('Demo bootstrap done.');
            return self::SUCCESS;
        }

        $this->newLine();
        $this->info('Login with this password (shown once):');
        $this->line("  Admin  : admin@heavenlymatch.test");
        $this->line("  Groom  : demo.groom@heavenlymatch.test");
        $this->line("  Bride  : demo.bride@heavenlymatch.test");
        $this->line("  Password: {$password}");

        return self::SUCCESS;
    }
}
