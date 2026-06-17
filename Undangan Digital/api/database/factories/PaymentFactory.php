<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

class PaymentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'user_id'            => User::factory(),
            'plan'               => $this->faker->randomElement(['pro', 'organizer']),
            'amount'             => $this->faker->randomElement([99000, 299000]),
            'bank_from'          => 'BCA a.n. ' . $this->faker->name(),
            'transfer_proof_url' => 'https://via.placeholder.com/300',
            'status'             => 'pending',
        ];
    }
}
