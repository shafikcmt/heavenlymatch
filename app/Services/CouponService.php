<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\ChatPass;
use App\Models\Conversation;
use App\Models\Registration;
use App\Models\SystemSetting;

/** Pay-per-person coupons for free members (messaging and contact details). */
class CouponService
{
    public static function chatPrice(): int
    {
        return max(1, (int) SystemSetting::get('pricing.chat_pass_price', 100));
    }

    public static function contactPrice(): int
    {
        return max(1, (int) SystemSetting::get('pricing.contact_single_price', 200));
    }

    /** Members, people with a chat coupon, and accepted-interest conversations may message. */
    public static function canMessage(Registration $user, string $targetId, ?Conversation $conversation = null): bool
    {
        if ($user->hasActiveMembership()) {
            return true;
        }
        if ($conversation && $conversation->connection_request_id) {
            return true; // both sides agreed (interest accepted)
        }

        return ChatPass::where('registration_id', $user->registration_id)->where('target_id', $targetId)->exists();
    }

    /** JSON body for the 402 answer that makes the browser show the coupon offer. */
    public static function chatRequired(string $targetId, ?Conversation $conversation = null): array
    {
        // The other person already wrote to this member: they can read it, but replying needs a coupon.
        $isReply = $conversation
            && $conversation->messages()->where('sender_id', $targetId)->exists();

        return [
            'coupon'  => 'chat',
            'price'   => self::chatPrice(),
            'url'     => route('upgrade.coupon', ['kind' => 'chat', 'target' => $targetId]),
            'message' => __($isReply ? 'dashboard.coupon_reply_msg' : 'dashboard.coupon_chat_msg', ['price' => self::chatPrice()]),
        ];
    }
}
