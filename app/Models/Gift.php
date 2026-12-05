<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Gift extends Model
{
    protected $fillable = ['emoji', 'name_en', 'name_bn', 'price', 'is_active', 'sort_order'];

    protected $casts = ['price' => 'decimal:2', 'is_active' => 'boolean', 'sort_order' => 'integer'];
}
