<?php

namespace Tests\Feature;

use App\Http\Controllers\Admin\AdminShowcaseController as Showcase;
use App\Models\Registration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ShowcaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->withoutMiddleware(\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class);
        \Illuminate\Support\Facades\Cache::forget(\App\Models\SystemSetting::CACHE_KEY);
    }

    private function member(string $id, string $role = 'user', array $extra = []): Registration
    {
        $r = new Registration();
        $r->forceFill($extra + [
            'registration_id' => $id, 'name' => "Member $id", 'email' => strtolower($id) . '@example.test', 'password' => Hash::make('password123'), 'role' => $role,
            'gender' => 'male', 'looking_for' => 'bride', 'platform_mode' => 'general', 'account_status' => 'active', 'is_email_verified' => true,
        ])->save();

        return $r;
    }

    private function biodata(string $id, int $daysAgo): void
    {
        DB::table('biodatas')->insert(['registration_id' => $id, 'status' => 'approved', 'last_active_at' => now()->subDays($daysAgo), 'active_days' => 1, 'created_at' => now(), 'updated_at' => now()]);
    }

    public function test_admin_manages_the_pictures_the_app_shows(): void
    {
        Storage::fake('public');
        $this->getJson('/api/v1/showcase')->assertUnauthorized();
        $user = $this->member('HM700001');
        $this->actingAs($user)->post(route('admin.showcase.store'))->assertForbidden();

        $this->actingAs($this->member('HM700002', 'admin'));
        $file = fn () => UploadedFile::fake()->image('a.jpg', 1200, 800);
        $this->post(route('admin.showcase.store'), ['title_bn' => 'নতুন', 'title_en' => 'New', 'image' => $file()])->assertSessionHasNoErrors();
        $this->assertCount(6, Showcase::items());
        $new = Showcase::items()[5];
        Storage::disk('public')->assertExists($new['image']);

        $this->post(route('admin.showcase.move', ['id' => $new['id']]), ['direction' => 'up'])->assertSessionHasNoErrors();
        $this->assertSame($new['id'], Showcase::items()[4]['id']);

        $this->post(route('admin.showcase.update', ['id' => $new['id']]), ['title_bn' => 'ক', 'title_en' => 'K', 'active' => '1', 'image' => $file()])->assertSessionHasNoErrors();
        Storage::disk('public')->assertMissing($new['image']);
        $this->post(route('admin.showcase.update', ['id' => 'wedding']), ['title_bn' => 'খ', 'title_en' => 'Kh', 'active' => '0'])->assertSessionHasNoErrors();
        $this->delete(route('admin.showcase.destroy', ['id' => 'car']))->assertSessionHasNoErrors();

        Sanctum::actingAs($user);
        $data = $this->getJson('/api/v1/showcase')->assertOk()->json('data');
        $this->assertSame(['Wedding photography', 'Stage & holud decor', 'Catering', 'K'], array_column($data, 'title_en'));
        $this->assertStringStartsWith('http', $data[3]['url']);
    }

    public function test_activity_list_contact_and_close(): void
    {
        foreach (['HM700011' => 0, 'HM700012' => 40, 'HM700013' => 70, 'HM700014' => 100] as $id => $days) {
            $this->member($id);
            $this->biodata($id, $days);
        }
        $this->actingAs($this->member('HM700002', 'admin'));
        $list = fn (string $f) => array_column($this->get(route('admin.activity.index', ['filter' => $f]))->assertOk()->viewData('page')['props']['members']['data'], 'registration_id');

        $this->assertSame(['HM700014', 'HM700013', 'HM700012'], $list('30'));
        $this->assertSame(['HM700014', 'HM700013'], $list('60'));
        $this->assertSame(['HM700014'], $list('90'));
        $this->assertSame(['HM700011'], $list('active'));

        $this->post(route('admin.activity.contacted', ['registrationId' => 'HM700014']), ['note' => '=1+1'])->assertSessionHasNoErrors();
        $csv = $this->get(route('admin.activity.export', ['filter' => '90']))->assertOk()->streamedContent();
        $this->assertStringContainsString('HM700014', $csv);
        $this->assertStringContainsString("'=1+1", $csv);
        $this->assertStringNotContainsString('HM700013', $csv);

        $this->post(route('admin.biodatas.hide', ['id' => DB::table('biodatas')->where('registration_id', 'HM700014')->value('id')]))->assertSessionHasNoErrors();
        $this->assertSame([], $list('90'));
        $this->assertSame(['HM700014'], $list('closed'));
    }

    public function test_active_days_goes_up_once_per_day(): void
    {
        $u = $this->member('HM700021');
        $this->biodata('HM700021', 3);
        \Illuminate\Support\Facades\Cache::forget('last_active:HM700021');
        Sanctum::actingAs($u);
        $days = fn () => (int) DB::table('biodatas')->where('registration_id', 'HM700021')->value('active_days');

        $this->getJson('/api/v1/showcase')->assertOk();
        $this->assertSame(2, $days());
        \Illuminate\Support\Facades\Cache::forget('last_active:HM700021');
        $this->getJson('/api/v1/showcase')->assertOk();
        $this->assertSame(2, $days());
    }
}
