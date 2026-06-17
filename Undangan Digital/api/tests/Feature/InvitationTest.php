<?php

namespace Tests\Feature;

use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvitationTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(array $attrs = []): array
    {
        $user  = User::factory()->create($attrs);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, $token];
    }

    public function test_user_can_create_invitation(): void
    {
        [$user, $token] = $this->actingAsUser();

        $response = $this->withToken($token)->postJson('/api/invitations', [
            'title' => 'Pernikahan Salma & Arif',
            'type'  => 'pernikahan',
        ]);

        $response->assertStatus(201)
                 ->assertJsonStructure(['id', 'slug', 'title', 'status']);

        $this->assertDatabaseHas('invitations', ['title' => 'Pernikahan Salma & Arif']);
    }

    public function test_free_user_cannot_create_second_active_invitation(): void
    {
        [$user, $token] = $this->actingAsUser(['plan' => 'free']);

        Invitation::factory()->create(['user_id' => $user->id, 'status' => 'active']);

        $response = $this->withToken($token)->postJson('/api/invitations', [
            'title' => 'Undangan Kedua',
            'type'  => 'pernikahan',
        ]);

        $response->assertStatus(403);
    }

    public function test_user_can_list_own_invitations(): void
    {
        [$user, $token] = $this->actingAsUser();
        Invitation::factory(3)->create(['user_id' => $user->id]);

        $other = User::factory()->create();
        Invitation::factory(2)->create(['user_id' => $other->id]);

        $response = $this->withToken($token)->getJson('/api/invitations');

        $response->assertStatus(200)
                 ->assertJsonCount(3, 'data');
    }

    public function test_user_can_update_own_invitation(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);

        $response = $this->withToken($token)->putJson("/api/invitations/{$invitation->id}", [
            'title' => 'Judul Baru',
            'data'  => ['bride' => 'Salma', 'groom' => 'Arif'],
        ]);

        $response->assertStatus(200)
                 ->assertJsonFragment(['title' => 'Judul Baru']);
    }

    public function test_user_cannot_update_others_invitation(): void
    {
        [$user, $token] = $this->actingAsUser();
        $other      = User::factory()->create();
        $invitation = Invitation::factory()->create(['user_id' => $other->id]);

        $response = $this->withToken($token)->putJson("/api/invitations/{$invitation->id}", [
            'title' => 'Hack',
        ]);

        $response->assertStatus(403);
    }

    public function test_public_can_view_active_invitation_by_slug(): void
    {
        $invitation = Invitation::factory()->create(['status' => 'active']);

        $response = $this->getJson("/api/i/{$invitation->slug}");

        $response->assertStatus(200)
                 ->assertJsonFragment(['slug' => $invitation->slug]);
    }

    public function test_public_cannot_view_draft_invitation(): void
    {
        $invitation = Invitation::factory()->create(['status' => 'draft']);

        $response = $this->getJson("/api/i/{$invitation->slug}");

        $response->assertStatus(404);
    }
}
