<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\Conversation;
use App\Models\Gift;
use App\Models\GiftPurchase;
use App\Models\Message;
use App\Models\PaymentGateway;
use App\Models\ProfileBlock;
use App\Models\Registration;
use App\Models\UserNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

/** "Send message" window on profiles: quick text + admin-priced gift emoji. */
class ComposeController extends Controller
{
    /** Gift catalogue + how many of each the user already owns + payment info. */
    public function gifts(): JsonResponse
    {
        $me = Auth::user()->registration_id;
        $owned = GiftPurchase::where('registration_id', $me)->where('status', 'approved')
            ->selectRaw('gift_id, COUNT(*) c')->groupBy('gift_id')->pluck('c', 'gift_id');
        $pending = GiftPurchase::where('registration_id', $me)->where('status', 'pending')
            ->selectRaw('gift_id, COUNT(*) c')->groupBy('gift_id')->pluck('c', 'gift_id');

        return response()->json([
            'gifts' => Gift::where('is_active', true)->orderBy('sort_order')->get()->map(fn ($g) => [
                'id' => $g->id, 'emoji' => $g->emoji, 'name_en' => $g->name_en, 'name_bn' => $g->name_bn,
                'price' => (float) $g->price, 'owned' => (int) ($owned[$g->id] ?? 0), 'pending' => (int) ($pending[$g->id] ?? 0),
            ]),
            'gateways' => PaymentGateway::where('is_active', true)->orderBy('sort_order')
                ->get(['id', 'name', 'instructions']),
        ]);
    }

    public function purchase(Request $request, Gift $gift): JsonResponse
    {
        abort_unless($gift->is_active, 404);
        $data = $request->validate([
            'gateway_name'  => ['nullable', 'string', 'max:80'],
            'sender_number' => ['required', 'string', 'max:40'],
            'trx_id'        => ['required', 'string', 'max:80'],
        ]);

        GiftPurchase::create($data + [
            'registration_id' => Auth::user()->registration_id,
            'gift_id'         => $gift->id,
            'amount'          => $gift->price,
            'status'          => 'pending',
        ]);

        return response()->json(['ok' => true]);
    }

    /** My last message to that member: sent, delivered, read, reaction. */
    public function status(string $target): JsonResponse
    {
        return response()->json(\App\Services\MessageStatus::between(Auth::user()->registration_id, $target));
    }

    public function send(Request $request): JsonResponse
    {
        /** @var Registration $user */
        $user = Auth::user();
        $me   = $user->registration_id;

        $data = $request->validate([
            'target_id' => ['required', 'string', 'exists:registrations,registration_id'],
            'body'      => ['nullable', 'string', 'max:2000'],
            'gift_id'   => ['nullable', 'integer', 'exists:gifts,id'],
        ]);
        $target = $data['target_id'];

        if ($target === $me) {
            return response()->json(['message' => __('common.error')], 422);
        }
        if (ProfileBlock::blockedBetween($me, $target)) {
            return response()->json(['message' => __('settings.blocked_cannot_message')], 403);
        }
        $existing = Conversation::where(fn ($q) => $q->where('user_a_id', $me)->where('user_b_id', $target))
            ->orWhere(fn ($q) => $q->where('user_a_id', $target)->where('user_b_id', $me))->first();
        if (! \App\Services\CouponService::canMessage($user, $target, $existing)) {
            return response()->json(\App\Services\CouponService::chatRequired($target, $existing), 402);
        }
        $body = trim((string) ($data['body'] ?? ''));
        if ($body === '' && empty($data['gift_id'])) {
            return response()->json(['message' => __('dashboard.compose_empty')], 422);
        }

        DB::transaction(function () use ($me, $target, $data, &$body) {
            if (!empty($data['gift_id'])) {
                $purchase = GiftPurchase::where('registration_id', $me)->where('gift_id', $data['gift_id'])
                    ->where('status', 'approved')->lockForUpdate()->first();
                abort_unless($purchase, 402, __('dashboard.gift_not_owned'));
                $purchase->update(['status' => 'used', 'used_at' => now()]);
                $g    = Gift::find($data['gift_id']);
                $body = trim($g->emoji . ' ' . (app()->getLocale() === 'bn' ? $g->name_bn : $g->name_en) . ($body !== '' ? "\n" . $body : ''));
            }

            [$a, $b] = strcmp($me, $target) < 0 ? [$me, $target] : [$target, $me];
            $convo = Conversation::where(fn ($q) => $q->where('user_a_id', $me)->where('user_b_id', $target))
                ->orWhere(fn ($q) => $q->where('user_a_id', $target)->where('user_b_id', $me))
                ->first()
                ?? Conversation::create(['user_a_id' => $a, 'user_b_id' => $b, 'is_active' => true]);

            Message::create(['conversation_id' => $convo->id, 'sender_id' => $me, 'body' => $body]);
            $convo->touch();
        });

        $recipient = Registration::where('registration_id', $target)->first(['id', 'registration_id', 'preferred_language']);
        if ($recipient) {
            $lang = $recipient->preferred_language ?? 'bn';
            UserNotification::send(
                $recipient->registration_id, 'message',
                trans('notifications.message_received_title', ['name' => $user->name], $lang),
                trans('notifications.message_received_body', ['name' => $user->name], $lang),
                ['from' => $user->registration_id],
            );
        }

        return response()->json(['ok' => true]);
    }
}
