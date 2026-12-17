<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ReferralCommission extends Model
{
    protected $fillable = [
        'referrer_id', 'referred_id', 'payment_transaction_id', 'plan_name',
        'payment_amount', 'percent', 'commission', 'status', 'paid_at',
    ];

    protected $casts = [
        'payment_amount' => 'decimal:2',
        'percent'        => 'decimal:2',
        'commission'     => 'decimal:2',
        'paid_at'        => 'datetime',
    ];
}
