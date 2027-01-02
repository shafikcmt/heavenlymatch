<?php

namespace Tests\Feature;

use App\Models\ConnectionRequest;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\ProfileBlock;
use App\Models\Registration;
use App\Models\UserNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessageReactionTest extends TestCase
{
    use RefreshDatabase;

    private Registration $sender;
    private Registration $receiver;
    private Message $message;

    protected function setUp(): void
    {
        parent::setUp();
        $this->sender = $this->member('HMT001', 'male');
        $this->receiver = $this->member('HMT002', 'female');
        $c = Conversation::create(['user_a_id' => 'HMT001', 'user_b_id' => 'HMT002', 'is_active' => true]);
        $this->message = Message::create(['conversation_id' => $c->id, 'sender_id' => 'HMT001', 'body' => 'Salam']);
    }

    private function member(string $id, string $gender): Registration
    {
        $r = new Registration();
        $r->forceFill([
            'registration_id' => $id, 'name' => "Member $id", 'email' => strtolower($id) . '@example.test',
            'password' => 'x', 'gender' => $gender, 'looking_for' => $gender === 'male' ? 'bride' : 'groom',
            'platform_mode' => 'general', 'account_status' => 'active', 'is_email_verified' => true,
        ])->save();
        (new \App\Models\Biodata())->forceFill(['registration_id' => $id, 'status' => 'approved', 'is_completed' => true])->save();

        return $r;
    }

    private function react(Registration $who, ?string $reaction)
    {
        return $this->actingAs($who, 'sanctum')->postJson("/api/v1/messages/{$this->message->id}/react", ['reaction' => $reaction]);
    }

    private function statusFor(Registration $who, string $other): array
    {
        return $this->actingAs($who, 'sanctum')->getJson("/api/v1/profile/$other")->assertOk()->json('messageStatus');
    }

    public function test_sender_sees_sent_then_read_then_reaction_on_the_profile(): void
    {
        $s = $this->statusFor($this->sender, 'HMT002');
        $this->assertSame('Salam', $s['last']['body']);
        $this->assertNull($s['last']['read_at']);

        $this->actingAs($this->receiver, 'sanctum')->getJson("/api/v1/conversations/{$this->message->conversation_id}")->assertOk();
        $this->assertNotNull($this->statusFor($this->sender, 'HMT002')['last']['read_at']);

        $this->react($this->receiver, 'declined_profession')->assertOk();
        $this->assertSame('declined_profession', $this->statusFor($this->sender, 'HMT002')['last']['reaction']);
    }

    public function test_list_cards_carry_the_state_of_my_last_message(): void
    {
        $state = fn () => \App\Services\MessageStatus::states('HMT001', ['HMT002', 'HMT999'])['HMT002'];
        $bio = \App\Models\Biodata::where('registration_id', 'HMT002');
        $bio->update(['last_active_at' => now()->subHour()]);
        $this->assertSame('sent', $state());
        $bio->update(['last_active_at' => now()->addMinute()]);
        $this->assertSame('waiting', $state());
        $this->message->update(['read_at' => now()]);
        $this->assertSame('read', $state());
        $this->react($this->receiver, 'declined_profile')->assertOk();
        $this->assertSame('declined', $state());

        // Only the latest message counts, and the receiver (who wrote nothing) has no state.
        Message::create(['conversation_id' => $this->message->conversation_id, 'sender_id' => 'HMT001', 'body' => 'Again']);
        $this->assertSame('waiting', $state());
        $this->assertSame([], \App\Services\MessageStatus::states('HMT002', ['HMT001']));

        \Illuminate\Support\Facades\DB::table('favorites')->insert(['user_id' => 'HMT001', 'favorite_id' => 'HMT002', 'created_at' => now(), 'updated_at' => now()]);
        $this->actingAs($this->sender, 'sanctum')->getJson('/api/v1/people/favorites')->assertOk()->assertJsonPath('data.0.message_state', 'waiting');
        $this->actingAs($this->sender, 'sanctum')->getJson('/api/v1/shortlist')->assertOk();
        ConnectionRequest::create(['sender_id' => 'HMT001', 'receiver_id' => 'HMT002', 'status' => 'pending']);
        $this->actingAs($this->sender, 'sanctum')->getJson('/api/v1/interests/sent')->assertOk()->assertJsonPath('data.0.person.message_state', 'waiting');
    }

    public function test_message_counts_as_delivered_once_the_receiver_was_active_after_it(): void
    {
        $bio = \App\Models\Biodata::where('registration_id', 'HMT002');
        $bio->update(['last_active_at' => now()->subHour()]);
        $this->assertFalse($this->statusFor($this->sender, 'HMT002')['last']['delivered']);

        $bio->update(['last_active_at' => now()->addMinute()]);
        $this->assertTrue($this->statusFor($this->sender, 'HMT002')['last']['delivered']);
        $this->actingAs($this->sender, 'sanctum')->getJson('/api/v1/conversations')->assertOk()
            ->assertJsonPath('data.0.last_message.delivered', true)->assertJsonPath('data.0.last_message.read_at', null);
    }

    public function test_using_the_app_updates_last_active(): void
    {
        \Illuminate\Support\Facades\Cache::forget('last_active:HMT002'); // throttled to once in 2 minutes
        $token = $this->receiver->createToken('app')->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/conversations')->assertOk();
        $this->assertNotNull(\App\Models\Biodata::where('registration_id', 'HMT002')->value('last_active_at'));
    }

    public function test_unread_text_is_withheld_from_the_receiver_on_the_profile(): void
    {
        $this->assertNull($this->statusFor($this->receiver, 'HMT001')['received']['body']);
        $this->assertNull($this->message->fresh()->read_at);
    }

    public function test_only_the_receiver_can_react_with_a_known_reaction(): void
    {
        $this->react($this->sender, 'like')->assertNotFound();
        $this->react($this->member('HMT003', 'female'), 'like')->assertNotFound();
        $this->react($this->receiver, 'nonsense')->assertStatus(422);
        ProfileBlock::query()->create(['user_id' => 'HMT001', 'target_id' => 'HMT002', 'type' => 'block']);
        $this->react($this->receiver, 'like')->assertForbidden();
        $this->assertNull($this->message->fresh()->reaction);
    }

    public function test_sender_is_notified_once_even_when_the_reaction_changes(): void
    {
        $this->react($this->receiver, 'like')->assertOk();
        $this->react($this->receiver, null)->assertOk();
        $this->react($this->receiver, 'love')->assertOk();
        $this->assertSame(1, UserNotification::where('user_id', 'HMT001')->where('type', 'message_reaction')->count());
    }

    public function test_poll_keeps_the_old_shape_and_adds_states_on_request(): void
    {
        $this->react($this->receiver, 'like');
        $url = "/api/v1/conversations/{$this->message->conversation_id}/poll/0";
        $this->actingAs($this->receiver, 'sanctum')->getJson($url)->assertOk()->assertJsonPath('0.body', 'Salam');
        $this->actingAs($this->sender, 'sanctum')->getJson($url . '?states=1')->assertOk()->assertJsonPath('states.0.reaction', 'like');
    }
}
