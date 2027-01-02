<?php

namespace Tests\Feature;

use App\Models\Biodata;
use App\Models\ConnectionRequest;
use App\Models\Registration;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InterestReminderTest extends TestCase
{
    use RefreshDatabase;

    public function test_each_reminder_reports_its_number_and_the_fifth_suggests_direct_contact(): void
    {
        foreach (['HMT001' => 'male', 'HMT002' => 'female'] as $id => $gender) {
            (new Registration())->forceFill([
                'registration_id' => $id, 'name' => "Member $id", 'email' => strtolower($id) . '@example.test',
                'password' => 'x', 'gender' => $gender, 'looking_for' => $gender === 'male' ? 'bride' : 'groom',
                'platform_mode' => 'general', 'account_status' => 'active', 'is_email_verified' => true,
            ])->save();
            (new Biodata())->forceFill(['registration_id' => $id, 'status' => 'approved', 'is_completed' => true, 'birth_date' => '1998-01-01'])->save();
        }
        ConnectionRequest::create(['sender_id' => 'HMT001', 'receiver_id' => 'HMT002', 'status' => 'pending']);
        $this->actingAs(Registration::where('registration_id', 'HMT001')->first(), 'sanctum');
        app()->setLocale('bn');
        $remind = fn () => $this->postJson('/api/v1/interests/remind', ['receiver_id' => 'HMT002'], ['Accept-Language' => 'bn']);

        foreach (['একবার', '২য় বার', '৩য় বার', '৪র্থ বার'] as $nth) {
            $expected = "$nth আগ্রহ রিমাইন্ড দেওয়া হয়েছে। ২৪ ঘণ্টা অপেক্ষা করুন।";
            $remind()->assertOk()->assertJsonPath('message', $expected);
            $remind()->assertStatus(429)->assertJsonPath('message', $expected);
            $card = collect($this->getJson('/api/v1/browse/all')->assertOk()->json('data'))->firstWhere('registration_id', 'HMT002');
            $this->assertNotNull($card['interest_cooldown']);
            $this->travel(25)->hours();
        }
        $last = 'আপনি মেসেজের মাধ্যমে অথবা সরাসরি যোগাযোগ করুন।';
        $remind()->assertOk()->assertJsonPath('message', $last);
        $this->travel(25)->hours();
        $remind()->assertStatus(422)->assertJsonPath('message', $last);
    }
}
