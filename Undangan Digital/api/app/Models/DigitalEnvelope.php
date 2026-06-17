<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DigitalEnvelope extends Model
{
    use HasFactory;

    protected $fillable = [
        'invitation_id', 'bank_name', 'account_name',
        'account_number', 'qris_image_url',
    ];

    public function invitation(): BelongsTo
    {
        return $this->belongsTo(Invitation::class);
    }
}
