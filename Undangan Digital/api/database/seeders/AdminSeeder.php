<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@simpul.id'],
            [
                'name'     => 'Admin SIMPUL',
                'password' => Hash::make('simpul-admin-2026'),
                'role'     => 'admin',
                'plan'     => 'organizer',
            ]
        );
    }
}
