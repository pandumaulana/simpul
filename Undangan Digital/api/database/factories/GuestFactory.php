<?php

namespace Database\Factories;

use App\Models\Invitation;
use Illuminate\Database\Eloquent\Factories\Factory;

class GuestFactory extends Factory
{
    public function definition(): array
    {
        return [
            'invitation_id' => Invitation::factory(),
            'name'          => $this->faker->name(),
            'phone'         => $this->faker->phoneNumber(),
            'rsvp_status'   => 'hadir',
            'pax'           => $this->faker->numberBetween(1, 4),
            'message'       => $this->faker->sentence(),
        ];
    }
}
