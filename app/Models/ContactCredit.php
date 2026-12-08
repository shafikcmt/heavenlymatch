<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactCredit extends Model
{
    protected $fillable = ['registration_id', 'contact_pack_id', 'payment_transaction_id', 'total', 'used'];

    /** Remaining profile contact views across all of a member's packs. */
    public static function remaining(string $registrationId): int
    {
        return (int) static::where('registration_id', $registrationId)
            ->selectRaw('COALESCE(SUM(total - used), 0) as r')->value('r');
    }

    /** Spend one credit (oldest pack first). Returns false when none are left. */
    public static function consume(string $registrationId): bool
    {
        $row = static::where('registration_id', $registrationId)
            ->whereColumn('used', '<', 'total')->orderBy('id')->lockForUpdate()->first();
        if (! $row) {
            return false;
        }
        $row->increment('used');

        return true;
    }
}
