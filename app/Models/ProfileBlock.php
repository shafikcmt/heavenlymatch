<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ProfileBlock extends Model
{
    protected $fillable = ['user_id', 'target_id', 'type'];

    /** Registration IDs the user must not see (blocked/ignored by them, or who blocked them). */
    public static function hiddenFor(string $registrationId): array
    {
        $mine = static::where('user_id', $registrationId)->pluck('target_id');
        $blockedMe = static::where('target_id', $registrationId)->where('type', 'block')->pluck('user_id');

        return $mine->merge($blockedMe)->unique()->values()->all();
    }

    /** True when either side has blocked the other (blocks are mutual for interaction). */
    public static function blockedBetween(string $a, string $b): bool
    {
        return static::where('type', 'block')->where(function ($q) use ($a, $b) {
            $q->where(fn ($w) => $w->where('user_id', $a)->where('target_id', $b))
              ->orWhere(fn ($w) => $w->where('user_id', $b)->where('target_id', $a));
        })->exists();
    }
}
