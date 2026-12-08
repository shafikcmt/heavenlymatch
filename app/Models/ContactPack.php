<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ContactPack extends Model
{
    protected $fillable = ['name', 'profile_count', 'price', 'currency', 'description', 'is_popular', 'is_active', 'sort_order'];

    protected $casts = [
        'price'         => 'decimal:2',
        'profile_count' => 'integer',
        'is_popular'    => 'boolean',
        'is_active'     => 'boolean',
        'sort_order'    => 'integer',
    ];
}
