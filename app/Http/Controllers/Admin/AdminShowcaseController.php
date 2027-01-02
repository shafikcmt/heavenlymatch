<?php

declare(strict_types=1);

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

/** The moving pictures on the app's home screen ("Our successful work"). Kept as one ordered list in system_settings. */
class AdminShowcaseController extends Controller
{
    private const KEY = 'app.showcase';
    private const MAX = 15;

    /** Shown until the admin changes something; the drawings ship with the site. */
    private const DEFAULTS = [
        ['wedding', 'সফল বিয়ে', 'Successful weddings'],
        ['photography', 'ওয়েডিং ফটোগ্রাফি', 'Wedding photography'],
        ['decor', 'স্টেজ ও হলুদ ডেকোরেশন', 'Stage & holud decor'],
        ['catering', 'ক্যাটারিং', 'Catering'],
        ['car', 'বিয়ের গাড়ি', 'Wedding car'],
    ];

    /** @return list<array{id: string, image: string, title_bn: string, title_en: string, active: bool}> */
    public static function items(): array
    {
        $saved = json_decode((string) SystemSetting::get(self::KEY, ''), true);

        return is_array($saved) ? $saved : array_map(fn (array $d) => [
            'id' => $d[0], 'image' => "images/showcase/{$d[0]}.jpg", 'title_bn' => $d[1], 'title_en' => $d[2], 'active' => true,
        ], self::DEFAULTS);
    }

    public static function url(array $item): string
    {
        return self::isBundled($item) ? url($item['image']) : url(Storage::disk('public')->url($item['image']));
    }

    public function index(): Response
    {
        return Inertia::render('Admin/Showcase', [
            'items' => array_map(fn (array $i) => $i + ['url' => self::url($i)], self::items()),
            'max'   => self::MAX,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data  = $request->validate(['image' => $this->imageRule(true)] + $this->titleRules());
        $items = self::items();
        if (count($items) >= self::MAX) {
            return back()->withErrors(['image' => __('admin.showcase_full', ['max' => self::MAX])]);
        }
        $items[] = [
            'id'       => (string) Str::uuid(),
            'image'    => $request->file('image')->store('showcase', 'public'),
            'title_bn' => $data['title_bn'],
            'title_en' => $data['title_en'],
            'active'   => true,
        ];

        return $this->save($items);
    }

    /** Title, visibility and, when sent, a new picture. */
    public function update(Request $request, string $id): RedirectResponse
    {
        $items = self::items();
        $k     = $this->find($items, $id);
        $data  = $request->validate(['image' => $this->imageRule(false), 'active' => ['required', 'boolean']] + $this->titleRules());

        if ($request->hasFile('image')) {
            $this->deleteFile($items[$k]);
            $items[$k]['image'] = $request->file('image')->store('showcase', 'public');
        }
        $items[$k] = ['title_bn' => $data['title_bn'], 'title_en' => $data['title_en'], 'active' => (bool) $data['active']] + $items[$k];

        return $this->save($items);
    }

    public function move(Request $request, string $id): RedirectResponse
    {
        $step  = $request->validate(['direction' => ['required', 'in:up,down']])['direction'] === 'up' ? -1 : 1;
        $items = self::items();
        $k     = $this->find($items, $id);
        if (isset($items[$k + $step])) {
            [$items[$k], $items[$k + $step]] = [$items[$k + $step], $items[$k]];
        }

        return $this->save($items);
    }

    public function destroy(string $id): RedirectResponse
    {
        $items = self::items();
        $k     = $this->find($items, $id);
        $this->deleteFile($items[$k]);
        unset($items[$k]);

        return $this->save($items);
    }

    private function titleRules(): array
    {
        return ['title_bn' => ['required', 'string', 'max:60'], 'title_en' => ['required', 'string', 'max:60']];
    }

    private function imageRule(bool $required): array
    {
        return [$required ? 'required' : 'nullable', 'image', 'mimes:jpeg,png,jpg,webp', 'max:5120'];
    }

    private function find(array $items, string $id): int
    {
        $k = array_search($id, array_column($items, 'id'), true);
        abort_if($k === false, 404);

        return $k;
    }

    private static function isBundled(array $item): bool
    {
        return str_starts_with($item['image'], 'images/');
    }

    private function deleteFile(array $item): void
    {
        if (! self::isBundled($item)) {
            Storage::disk('public')->delete($item['image']);
        }
    }

    private function save(array $items): RedirectResponse
    {
        SystemSetting::setValue(self::KEY, array_values($items));

        return back()->with('success', __('admin.showcase_saved'));
    }
}
