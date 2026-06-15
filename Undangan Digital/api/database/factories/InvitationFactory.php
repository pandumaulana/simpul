<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

class InvitationFactory extends Factory
{
    public function definition(): array
    {
        $title = $this->faker->words(3, true);
        return [
            'user_id'    => User::factory(),
            'slug'       => Str::slug($title) . '-' . $this->faker->unique()->numberBetween(1, 9999),
            'title'      => $title,
            'type'       => 'pernikahan',
            'data'       => ['bride' => 'Salma', 'groom' => 'Arif'],
            'theme'      => ['palette' => '#3A1F3D', 'headingFont' => 'Cormorant'],
            'blocks'     => ['mempelai', 'tanggal', 'acara', 'rsvp'],
            'status'     => 'draft',
            'cover_text' => 'Kepada Yth.',
        ];
    }
}
