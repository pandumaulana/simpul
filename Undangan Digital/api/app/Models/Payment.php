<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Payment extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id', 'plan', 'amount', 'bank_from',
        'transfer_proof_url', 'status', 'confirmed_at', 'confirmed_by',
    ];

    protected $casts = [
        'confirmed_at' => 'datetime',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function confirmedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'confirmed_by');
    }

    public function activatePlan(): void
    {
        $expiresAt = $this->plan === 'organizer' ? now()->addMonth() : null;
        $this->user->update([
            'plan'            => $this->plan,
            'plan_expires_at' => $expiresAt,
        ]);
    }
}
