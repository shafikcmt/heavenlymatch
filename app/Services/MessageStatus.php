<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Biodata;
use App\Models\Conversation;
use App\Models\Message;
use Carbon\CarbonInterface;

/** Sent → read → reaction state of the messages between two members. */
class MessageStatus
{
    /** Labels: lang dashboard.react_<key>. Mirrored in chat/reactions.tsx and the app's message_status.dart. */
    public const REACTIONS = [
        'like', 'love', 'interested', 'thinking',
        'declined_profession', 'declined_education', 'declined_age', 'declined_location', 'declined_other',
    ];

    public static function isDecline(?string $reaction): bool
    {
        return str_starts_with((string) $reaction, 'declined_');
    }

    /**
     * Ticks like WhatsApp: sent, delivered, read. There is no push channel, so "delivered" means the
     * receiver has used the site/app since the message was sent (their inbox badge showed it).
     */
    public static function delivered(Message $m, ?CarbonInterface $receiverLastActive): bool
    {
        return $m->read_at !== null
            || ($receiverLastActive !== null && $m->created_at !== null && $receiverLastActive->gte($m->created_at));
    }

    public static function lastActive(string $registrationId): ?CarbonInterface
    {
        return Biodata::where('registration_id', $registrationId)->first(['id', 'registration_id', 'last_active_at'])?->last_active_at;
    }

    public static function conversation(string $me, string $other): ?Conversation
    {
        return Conversation::where(fn ($q) => $q->where('user_a_id', $me)->where('user_b_id', $other))
            ->orWhere(fn ($q) => $q->where('user_a_id', $other)->where('user_b_id', $me))
            ->first();
    }

    /**
     * last     = my latest message to them (did they read it, how did they react)
     * received = their latest message to me (so I can react). The text is withheld until
     *            I open the chat, otherwise I could read it while they still see "not read".
     *
     * @return array{conversation_id: ?int, last: ?array, received: ?array}
     */
    public static function between(string $me, string $other): array
    {
        $conv = self::conversation($me, $other);
        $latest = fn (string $from) => $conv
            ? Message::where('conversation_id', $conv->id)->where('sender_id', $from)->latest('id')->first()
            : null;
        $active = $conv ? self::lastActive($other) : null;
        $row = fn (?Message $m) => $m ? [
            'id'         => $m->id,
            'body'       => $m->body,
            'created_at' => $m->created_at?->toIso8601String(),
            'read_at'    => $m->read_at?->toIso8601String(),
            'delivered'  => $m->sender_id === $me && self::delivered($m, $active),
            'reaction'   => $m->reaction,
        ] : null;

        $received = $row($latest($other));
        if ($received && ! $received['read_at']) {
            $received['body'] = null;
        }

        return ['conversation_id' => $conv?->id, 'last' => $row($latest($me)), 'received' => $received];
    }
}
