<?php

namespace Tests\Feature;

use App\Models\Guest;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class GuestTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_can_submit_rsvp(): void
    {
        $invitation = Invitation::factory()->create(['status' => 'active']);

        $response = $this->postJson("/api/i/{$invitation->slug}/rsvp", [
            'name'        => 'Budi Santoso',
            'rsvp_status' => 'hadir',
            'pax'         => 2,
            'message'     => 'Semoga bahagia selalu!',
        ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['name' => 'Budi Santoso']);

        $this->assertDatabaseHas('guests', [
            'invitation_id' => $invitation->id,
            'name'          => 'Budi Santoso',
            'rsvp_status'   => 'hadir',
        ]);
    }

    public function test_free_plan_blocks_rsvp_after_50_guests(): void
    {
        $user       = User::factory()->create(['plan' => 'free']);
        $invitation = Invitation::factory()->create(['user_id' => $user->id, 'status' => 'active']);
        Guest::factory(50)->create(['invitation_id' => $invitation->id]);

        $response = $this->postJson("/api/i/{$invitation->slug}/rsvp", [
            'name'        => 'Tamu ke-51',
            'rsvp_status' => 'hadir',
        ]);

        $response->assertStatus(403);
    }

    public function test_host_can_list_guests(): void
    {
        $user       = User::factory()->create();
        $token      = $user->createToken('test')->plainTextToken;
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);
        Guest::factory(5)->create(['invitation_id' => $invitation->id]);

        $response = $this->withToken($token)
            ->getJson("/api/invitations/{$invitation->id}/guests");

        $response->assertStatus(200)
                 ->assertJsonCount(5, 'data');
    }

    public function test_host_cannot_view_other_invitation_guests(): void
    {
        $user       = User::factory()->create();
        $token      = $user->createToken('test')->plainTextToken;
        $other      = User::factory()->create();
        $invitation = Invitation::factory()->create(['user_id' => $other->id]);
        Guest::factory(3)->create(['invitation_id' => $invitation->id]);

        $response = $this->withToken($token)
            ->getJson("/api/invitations/{$invitation->id}/guests");

        $response->assertStatus(403);
    }
}
