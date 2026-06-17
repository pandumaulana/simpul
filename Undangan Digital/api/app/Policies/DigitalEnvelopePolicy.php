<?php

namespace App\Policies;

use App\Models\DigitalEnvelope;
use App\Models\Invitation;
use App\Models\User;

class DigitalEnvelopePolicy
{
    public function create(User $user, Invitation $invitation): bool
    {
        return $user->id === $invitation->user_id;
    }

    public function delete(User $user, DigitalEnvelope $envelope): bool
    {
        return $user->id === $envelope->invitation->user_id;
    }
}
