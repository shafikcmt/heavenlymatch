<?php

namespace Tests\Feature;

use App\Models\Biodata;
use App\Models\Registration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ApiSecurityTest extends TestCase
{
    use RefreshDatabase;

    private const PRIVATE_VALUES = [
        'whatsapp_number'   => '01700000001',
        'guardian_whatsapp' => '01700000002',
        'guardian_mobile'   => '01700000003',
        'present_address'   => 'Secret Road 7',
        'admin_note'        => 'INTERNAL-NOTE',
    ];

    private function member(string $id, string $gender, string $status = 'active'): Registration
    {
        $reg = new Registration();
        $reg->forceFill([
            'registration_id'   => $id,
            'name'              => "Member $id",
            'email'             => strtolower($id) . '@example.test',
            'password'          => Hash::make('password123'),
            'gender'            => $gender,
            'looking_for'       => $gender === 'male' ? 'bride' : 'groom',
            'platform_mode'     => 'general',
            'account_status'    => $status,
            'is_email_verified' => true,
        ])->save();

        (new Biodata())->forceFill(self::PRIVATE_VALUES + [
            'registration_id' => $id,
            'status'          => 'approved',
            'is_completed'    => true,
        ])->save();

        return $reg;
    }

    private function login(Registration $reg, string $password = 'password123')
    {
        return $this->postJson('/api/auth/login', ['email' => $reg->email, 'password' => $password]);
    }

    public function test_guests_cannot_read_a_profile_through_the_api(): void
    {
        $this->member('HMT001', 'female');

        $this->getJson('/api/profile/HMT001')->assertNotFound();
        $this->getJson('/api/v1/profile/HMT001')->assertUnauthorized();
    }

    public function test_members_do_not_receive_private_contact_or_moderation_fields(): void
    {
        $this->member('HMT001', 'female');
        $viewer = $this->member('HMT002', 'male');

        $body = $this->withToken($this->login($viewer)->json('token'))
            ->getJson('/api/v1/profile/HMT001')->assertOk()->getContent();

        foreach (self::PRIVATE_VALUES as $field => $value) {
            $this->assertStringNotContainsString($value, $body, "$field leaked");
        }
    }

    public function test_hidden_profile_is_not_available_to_other_members(): void
    {
        $this->member('HMT001', 'female', 'inactive');
        $viewer = $this->member('HMT002', 'male');

        $this->withToken($this->login($viewer)->json('token'))
            ->getJson('/api/v1/profile/HMT001')->assertNotFound();
    }

    public function test_biodata_cannot_be_written_around_the_wizard(): void
    {
        $member = $this->member('HMT002', 'male');

        $this->withToken($this->login($member)->json('token'))
            ->putJson('/api/biodata/me', ['is_featured' => true, 'about_me' => 'call me'])
            ->assertNotFound();

        $this->assertFalse((bool) $member->biodata()->first()->is_featured);
    }

    public function test_api_registration_without_otp_is_closed(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'X', 'email' => 'x@example.test', 'gender' => 'male', 'platform_mode' => 'general',
            'password' => 'password123', 'password_confirmation' => 'password123',
        ])->assertNotFound();

        $this->assertDatabaseMissing('registrations', ['email' => 'x@example.test']);
    }

    public function test_login_is_limited_after_five_failures(): void
    {
        $member = $this->member('HMT002', 'male');
        $other  = $this->member('HMT003', 'male');

        for ($i = 0; $i < 5; $i++) {
            $this->login($member, 'wrong')->assertUnauthorized();
        }
        // Even the right password is refused while limited; other accounts are unaffected.
        $this->login($member)->assertStatus(429)->assertHeader('Retry-After');
        $this->login($other)->assertOk();

        $this->travel(61)->seconds();
        $this->login($member)->assertOk();
    }

    public function test_banned_and_suspended_members_cannot_log_in(): void
    {
        $this->login($this->member('HMT004', 'male', 'banned'))->assertForbidden();
        $this->login($this->member('HMT005', 'male', 'suspended'))->assertForbidden();
    }

    public function test_forged_forwarded_host_and_prefix_do_not_change_generated_links(): void
    {
        \Illuminate\Support\Facades\Route::get('/_link', fn () => url('/reset-password/x'))->middleware('web');

        $link = $this->get('/_link', [
            'X-Forwarded-Host'   => 'evil.test',
            'X-Forwarded-Prefix' => '//evil.test',
            'X-Forwarded-Proto'  => 'https',
        ])->assertOk()->getContent();

        $this->assertStringNotContainsString('evil.test', $link);
        $this->assertStringStartsWith('https://', $link);
    }
}
