<?php

namespace Tests\Feature;

use App\Models\DigitalEnvelope;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DigitalEnvelopeTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(array $attrs = []): array
    {
        $user  = User::factory()->create($attrs);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, $token];
    }

    public function test_owner_can_list_envelopes(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);
        DigitalEnvelope::create([
            'invitation_id'  => $invitation->id,
            'bank_name'      => 'BCA',
            'account_name'   => 'Salma N.',
            'account_number' => '1234567890',
        ]);

        $response = $this->withToken($token)
            ->getJson("/api/invitations/{$invitation->id}/envelopes");

        $response->assertStatus(200)
                 ->assertJsonCount(1);
    }

    public function test_owner_can_create_envelope(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);

        $response = $this->withToken($token)
            ->postJson("/api/invitations/{$invitation->id}/envelopes", [
                'bank_name'      => 'BCA',
                'account_name'   => 'Salma N.',
                'account_number' => '1234567890',
            ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['bank_name' => 'BCA']);

        $this->assertDatabaseHas('digital_envelopes', ['bank_name' => 'BCA']);
    }

    public function test_non_owner_cannot_create_envelope(): void
    {
        [$owner, ]       = $this->actingAsUser();
        [$other, $token] = $this->actingAsUser();
        $invitation      = Invitation::factory()->create(['user_id' => $owner->id]);

        $response = $this->withToken($token)
            ->postJson("/api/invitations/{$invitation->id}/envelopes", [
                'bank_name'      => 'BCA',
                'account_name'   => 'Salma N.',
                'account_number' => '1234567890',
            ]);

        $response->assertStatus(403);
    }

    public function test_owner_can_delete_envelope(): void
    {
        [$user, $token] = $this->actingAsUser();
        $invitation = Invitation::factory()->create(['user_id' => $user->id]);
        $envelope   = DigitalEnvelope::create([
            'invitation_id'  => $invitation->id,
            'bank_name'      => 'BCA',
            'account_name'   => 'Salma N.',
            'account_number' => '1234567890',
        ]);

        $response = $this->withToken($token)
            ->deleteJson("/api/envelopes/{$envelope->id}");

        $response->assertStatus(204);
        $this->assertDatabaseMissing('digital_envelopes', ['id' => $envelope->id]);
    }

    public function test_public_invitation_includes_envelopes(): void
    {
        $user       = User::factory()->create();
        $invitation = Invitation::factory()->create([
            'user_id' => $user->id,
            'status'  => 'active',
        ]);
        DigitalEnvelope::create([
            'invitation_id'  => $invitation->id,
            'bank_name'      => 'BCA',
            'account_name'   => 'Salma N.',
            'account_number' => '1234567890',
        ]);

        $response = $this->getJson("/api/i/{$invitation->slug}");

        $response->assertStatus(200)
                 ->assertJsonPath('digital_envelopes.0.bank_name', 'BCA');
    }
}
