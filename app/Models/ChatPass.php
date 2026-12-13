<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** A bought ৳100 coupon: unlimited messages with ONE specific member (no contact details). */
class ChatPass extends Model
{
    protected $fillable = ['registration_id', 'target_id', 'payment_transaction_id'];
}
