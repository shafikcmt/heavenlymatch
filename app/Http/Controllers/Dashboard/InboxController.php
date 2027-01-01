<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Registration;
use App\Models\UserNotification;
use App\Notifications\HeavenlyMatchNotification;
use App\Services\MessageStatus;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class InboxController extends Controller
{
    public function index(): Response
    {
        /** @var Registration $user */
        $user  = Auth::user();
        $myId  = $user->registration_id;

        $conversations = Conversation::where(function ($q) use ($myId) {
                $q->where('user_a_id', $myId)
                  ->orWhere('user_b_id', $myId);
            })
            ->with([
                'latestMessage',
                'userA:registration_id,name,gender,platform_mode',
                'userB:registration_id,name,gender,platform_mode',
            ])
            ->orderByDesc('updated_at')
            ->paginate(20)
            ->through(function ($convo) use ($myId) {
                $other = $convo->user_a_id === $myId ? $convo->userB : $convo->userA;
                $convo->latestMessage?->setAttribute('delivered', $convo->latestMessage->sender_id === $myId
                    && $other && MessageStatus::delivered($convo->latestMessage, MessageStatus::lastActive($other->registration_id)));
                $convo->other_participant = $other ? [
                    'registration_id' => $other->registration_id,
                    'name'            => $other->name,
                    'gender'          => $other->gender,
                    'platform_mode'   => $other->platform_mode,
                ] : null;
                $convo->unread_count = Message::where('conversation_id', $convo->id)
                    ->where('sender_id', '!=', $myId)
                    ->whereNull('read_at')
                    ->count();
                return $convo;
            });

        return Inertia::render('Dashboard/Inbox/Index', [
            'conversations' => $conversations,
            'myId'          => $myId,
        ]);
    }

    public function show(int $conversationId): Response
    {
        /** @var Registration $user */
        $user = Auth::user();
        $myId = $user->registration_id;

        $conversation = Conversation::where(function ($q) use ($myId) {
                $q->where('user_a_id', $myId)->orWhere('user_b_id', $myId);
            })
            ->findOrFail($conversationId);

        $messages = Message::where('conversation_id', $conversationId)
            ->oldest()
            ->get(['id', 'sender_id', 'body', 'read_at', 'reaction', 'created_at']);

        // Mark unread messages as read
        Message::where('conversation_id', $conversationId)
            ->where('sender_id', '!=', $myId)
            ->whereNull('read_at')
            ->update(['read_at' => now()]);

        $otherId = $conversation->user_a_id === $myId
            ? $conversation->user_b_id
            : $conversation->user_a_id;

        $other = Registration::with('biodata')->where('registration_id', $otherId)->first();
        $messages->each(fn (Message $m) => $m->setAttribute('delivered',
            $m->sender_id === $myId && MessageStatus::delivered($m, $other?->biodata?->last_active_at)));

        return Inertia::render('Dashboard/Inbox/Thread', [
            'conversation'  => $conversation,
            'messages'      => $messages,
            'other'         => $other,
            'myId'          => $myId,
            'chatOffer'     => \App\Services\CouponService::canMessage($user, (string) $otherId, $conversation)
                ? null
                : \App\Services\CouponService::chatRequired((string) $otherId, $conversation),
            'conversations' => $this->sidebarConversations($myId),
        ]);
    }

    /**
     * Compact conversation list for the split-view sidebar (latest 50).
     * Mirrors the shape produced by index()'s paginated `through()`.
     */
    private function sidebarConversations(string $myId): array
    {
        return Conversation::where(function ($q) use ($myId) {
                $q->where('user_a_id', $myId)->orWhere('user_b_id', $myId);
            })
            ->with([
                'latestMessage',
                'userA:registration_id,name,gender,platform_mode',
                'userB:registration_id,name,gender,platform_mode',
            ])
            ->orderByDesc('updated_at')
            ->limit(50)
            ->get()
            ->map(function ($convo) use ($myId) {
                $other = $convo->user_a_id === $myId ? $convo->userB : $convo->userA;
                $latest = $convo->latestMessage;

                return [
                    'id'                => $convo->id,
                    'updated_at'        => $convo->updated_at,
                    'unread_count'      => Message::where('conversation_id', $convo->id)
                        ->where('sender_id', '!=', $myId)
                        ->whereNull('read_at')
                        ->count(),
                    'latest_message'    => $latest ? [
                        'body'       => $latest->body,
                        'sender_id'  => $latest->sender_id,
                        'created_at' => $latest->created_at,
                        'read_at'    => $latest->read_at,
                        'delivered'  => $latest->sender_id === $myId && $other
                            && MessageStatus::delivered($latest, MessageStatus::lastActive($other->registration_id)),
                    ] : null,
                    'other_participant' => $other ? [
                        'registration_id' => $other->registration_id,
                        'name'            => $other->name,
                        'gender'          => $other->gender,
                        'platform_mode'   => $other->platform_mode,
                    ] : null,
                ];
            })
            ->all();
    }

    public function send(Request $request, int $conversationId): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $myId = $user->registration_id;

        $conversation = Conversation::where(function ($q) use ($myId) {
                $q->where('user_a_id', $myId)->orWhere('user_b_id', $myId);
            })
            ->findOrFail($conversationId);

        $validated = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $otherId = $conversation->user_a_id === $myId ? $conversation->user_b_id : $conversation->user_a_id;
        if (\App\Models\ProfileBlock::blockedBetween($myId, (string) $otherId)) {
            return response()->json(['message' => __('settings.blocked_cannot_message')], 403);
        }

        if (! \App\Services\CouponService::canMessage($user, (string) $otherId, $conversation)) {
            return response()->json(\App\Services\CouponService::chatRequired((string) $otherId, $conversation), 402);
        }

        $message = Message::create([
            'conversation_id' => $conversation->id,
            'sender_id'       => $myId,
            'body'            => $validated['body'],
        ]);

        $conversation->touch();

        // Notify the recipient (one DB write per message; acceptable for MVP)
        $otherId   = $conversation->user_a_id === $myId ? $conversation->user_b_id : $conversation->user_a_id;
        $recipient = Registration::where('registration_id', $otherId)
            ->select(['id', 'registration_id', 'name', 'email', 'preferred_language'])
            ->first();

        if ($recipient) {
            $lang = $recipient->preferred_language ?? 'bn';
            UserNotification::send(
                $recipient->registration_id,
                'message',
                trans('notifications.message_received_title', ['name' => $user->name], $lang),
                trans('notifications.message_received_body', ['name' => $user->name], $lang),
                ['from' => $user->registration_id],
            );
        }

        return response()->json([
            'id'         => $message->id,
            'sender_id'  => $message->sender_id,
            'body'       => $message->body,
            'created_at' => $message->created_at,
        ]);
    }

    public function poll(Request $request, int $conversationId, int $afterId): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $myId = $user->registration_id;

        $conversation = Conversation::where(function ($q) use ($myId) {
                $q->where('user_a_id', $myId)->orWhere('user_b_id', $myId);
            })
            ->findOrFail($conversationId);

        $messages = Message::where('conversation_id', $conversationId)
            ->where('id', '>', $afterId)
            ->where('sender_id', '!=', $myId)
            ->oldest()
            ->get(['id', 'sender_id', 'body', 'created_at']);

        if ($messages->isNotEmpty()) {
            Message::where('conversation_id', $conversationId)
                ->where('sender_id', '!=', $myId)
                ->whereNull('read_at')
                ->update(['read_at' => now()]);
        }

        // ?states=1 also reports read/reaction changes of recent messages (older app builds expect the bare list).
        if ($request->boolean('states')) {
            $active = MessageStatus::lastActive((string) ($conversation->user_a_id === $myId ? $conversation->user_b_id : $conversation->user_a_id));

            return response()->json([
                'messages' => $messages,
                'states'   => Message::where('conversation_id', $conversationId)->latest('id')->limit(50)
                    ->get(['id', 'sender_id', 'read_at', 'reaction', 'created_at'])
                    ->map(fn (Message $m) => [
                        'id' => $m->id, 'read_at' => $m->read_at, 'reaction' => $m->reaction,
                        'delivered' => $m->sender_id === $myId && MessageStatus::delivered($m, $active),
                    ]),
            ]);
        }

        return response()->json($messages);
    }

    /** React to a message I received ({reaction: key|null}); the sender sees it on my profile and in the chat. */
    public function react(Request $request, int $messageId): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $myId = $user->registration_id;

        $data = $request->validate([
            'reaction' => ['present', 'nullable', 'string', \Illuminate\Validation\Rule::in(MessageStatus::REACTIONS)],
        ]);

        $message = Message::where('sender_id', '!=', $myId)
            ->whereHas('conversation', fn ($q) => $q->where(fn ($w) => $w->where('user_a_id', $myId)->orWhere('user_b_id', $myId)))
            ->findOrFail($messageId);

        if (\App\Models\ProfileBlock::blockedBetween($myId, $message->sender_id)) {
            return response()->json(['message' => __('settings.blocked_cannot_message')], 403);
        }

        $first = $message->reacted_at === null; // notify once per message, not on every change
        $message->update([
            'reaction'   => $data['reaction'],
            'reacted_at' => $data['reaction'] ? now() : $message->reacted_at,
            'read_at'    => $message->read_at ?? now(),
        ]);

        if ($first && $data['reaction']) {
            $sender = Registration::where('registration_id', $message->sender_id)->first(['id', 'registration_id', 'preferred_language']);
            if ($sender) {
                $lang  = $sender->preferred_language ?? 'bn';
                $key   = MessageStatus::isDecline($data['reaction']) ? 'message_declined' : 'message_reaction';
                $label = trans('dashboard.react_' . $data['reaction'], [], $lang);
                UserNotification::send(
                    $sender->registration_id,
                    'message_reaction',
                    trans("notifications.{$key}_title", ['name' => $user->name], $lang),
                    trans("notifications.{$key}_body", ['name' => $user->name, 'reaction' => $label], $lang),
                    ['from' => $myId],
                );
            }
        }

        return response()->json(['ok' => true, 'id' => $message->id, 'reaction' => $message->reaction]);
    }
}
