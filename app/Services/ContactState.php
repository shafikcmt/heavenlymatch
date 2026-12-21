<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\ConnectionRequest;
use Illuminate\Support\Facades\DB;

/** Which of these profiles has the viewer already "contacted" (contact details viewed, or interest accepted)? */
class ContactState
{
    /** Every profile id this viewer has contacted. @return array<int,string> */
    public static function allFor(string $viewerId): array
    {
        $viewed = DB::table('contact_views')->where('viewer_id', $viewerId)->pluck('profile_id')->all();
        $accepted = ConnectionRequest::where('status', 'accepted')
            ->where(fn ($q) => $q->where('sender_id', $viewerId)->orWhere('receiver_id', $viewerId))
            ->get(['sender_id', 'receiver_id'])
            ->map(fn ($c) => $c->sender_id === $viewerId ? $c->receiver_id : $c->sender_id)->all();

        return array_values(array_unique(array_merge($viewed, $accepted)));
    }

    /** @param  array<int,string>  $profileIds  @return array<string,true> */
    public static function forViewer(string $viewerId, array $profileIds): array
    {
        if ($profileIds === []) {
            return [];
        }
        $viewed = DB::table('contact_views')->where('viewer_id', $viewerId)->whereIn('profile_id', $profileIds)->pluck('profile_id')->all();
        $accepted = ConnectionRequest::where('status', 'accepted')
            ->where(fn ($q) => $q->where(fn ($a) => $a->where('sender_id', $viewerId)->whereIn('receiver_id', $profileIds))
                ->orWhere(fn ($b) => $b->where('receiver_id', $viewerId)->whereIn('sender_id', $profileIds)))
            ->get(['sender_id', 'receiver_id'])
            ->map(fn ($c) => $c->sender_id === $viewerId ? $c->receiver_id : $c->sender_id)->all();

        return array_fill_keys(array_merge($viewed, $accepted), true);
    }
}
