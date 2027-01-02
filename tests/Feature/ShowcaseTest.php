<?php

namespace Tests\Feature;

use App\Http\Controllers\Admin\AdminSettingsController;
use App\Models\Registration;
use App\Models\SystemSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ShowcaseTest extends TestCase
{
    use RefreshDatabase;

    public function test_members_get_the_uploaded_pictures(): void
    {
        $this->getJson('/api/v1/showcase')->assertUnauthorized();

        $reg = new Registration();
        $reg->forceFill([
            'registration_id' => 'HM700001', 'name' => 'Member', 'email' => 'm@example.test', 'password' => Hash::make('password123'),
            'gender' => 'male', 'looking_for' => 'bride', 'platform_mode' => 'general', 'account_status' => 'active', 'is_email_verified' => true,
        ])->save();
        SystemSetting::setValue('marketing.work_decor_image', 'marketing/decor.jpg');
        Sanctum::actingAs($reg);

        $data = collect($this->getJson('/api/v1/showcase')->assertOk()->json('data'))->pluck('url', 'key');
        $this->assertSame(AdminSettingsController::SHOWCASE_KEYS, $data->keys()->all());
        $this->assertStringStartsWith('http', $data['work_decor']);
        $this->assertStringEndsWith('/storage/marketing/decor.jpg', $data['work_decor']);
        $this->assertNull($data['work_car']);
    }

    public function test_admin_upload_fills_a_slot(): void
    {
        \Illuminate\Support\Facades\Storage::fake('public');
        $this->withoutMiddleware();

        $file = \Illuminate\Http\UploadedFile::fake()->image('wedding.jpg', 1200, 800);
        $this->post(route('admin.settings.media.upload', ['key' => 'work_wedding']), ['image' => $file])->assertSessionHasNoErrors()->assertRedirect();

        $path = SystemSetting::get('marketing.work_wedding_image');
        $this->assertNotEmpty($path);
        \Illuminate\Support\Facades\Storage::disk('public')->assertExists($path);
    }
}
