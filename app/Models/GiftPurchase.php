<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GiftPurchase extends Model
{
    protected $fillable = [
        'registration_id', 'gift_id', 'amount', 'gateway_name', 'sender_number',
        'trx_id', 'status', 'reviewed_at', 'used_at',
    ];

    protected $casts = ['amount' => 'decimal:2', 'reviewed_at' => 'datetime', 'used_at' => 'datetime'];

    public function gift()
    {
        return $this->belongsTo(Gift::class);
    }

    public function registration()
    {
        return $this->belongsTo(Registration::class, 'registration_id', 'registration_id');
    }
}
