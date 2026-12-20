<?php

namespace App\Console\Commands;

use App\Models\Biodata;
use App\Models\Registration;
use App\Models\SystemSetting;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Demo members (@heavenlymatch.test) must not show random foreign stock faces.
 *   demo:photos --clear   remove their photos (default avatar shows)
 *   demo:photos           assign photos from database/demo-photos/{male,female}/ (Bangladeshi photos)
 *   --once                run only the first time (deploy mode, used with --clear)
 */
class DemoPhotos extends Command
{
    protected $signature = 'demo:photos {--clear : Remove demo member photos} {--once : Run only the first time}';

    protected $description = 'Clear demo member photos, or assign them from database/demo-photos/{male,female}.';

    public function handle(): int
    {
        if ($this->option('once')) {
            if (SystemSetting::bool('demo.photos_cleared', false)) {
                $this->line('Demo photos already handled; skipping.');
                return self::SUCCESS;
            }
            SystemSetting::setValue('demo.photos_cleared', '1', 'boolean');
        }

        $regs = Registration::where('email', 'like', '%@heavenlymatch.test')
            ->where('email', '!=', 'admin@heavenlymatch.test')
            ->get(['registration_id', 'gender']);

        $n = 0;
        foreach ($regs as $r) {
            $bio = Biodata::where('registration_id', $r->registration_id)->first();
            if (! $bio) {
                continue;
            }

            if ($this->option('clear')) {
                Storage::disk('private')->deleteDirectory('photos/' . $r->registration_id);
                $bio->photos = null;
                $bio->save();
                $n++;
                continue;
            }

            $dir   = base_path('database/demo-photos/' . ($r->gender === 'female' ? 'female' : 'male'));
            $files = glob($dir . '/*.{jpg,jpeg,png}', GLOB_BRACE) ?: [];
            if ($files === []) {
                continue;
            }
            sort($files);
            $file = $files[abs(crc32($r->registration_id)) % count($files)];
            $path = 'photos/' . $r->registration_id . '/avatar.' . pathinfo($file, PATHINFO_EXTENSION);
            Storage::disk('private')->put($path, file_get_contents($file));
            $bio->photos = [['path' => $path, 'is_primary' => true, 'uploaded_at' => now()->toISOString()]];
            $bio->save();
            $n++;
        }

        $this->info(($this->option('clear') ? 'Cleared' : 'Assigned') . " photos for {$n} demo members.");

        return self::SUCCESS;
    }
}
