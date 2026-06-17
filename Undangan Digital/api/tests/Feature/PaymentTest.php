<?php

namespace Tests\Feature;

use App\Models\Payment;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    private function actingAsUser(array $attrs = []): array
    {
        $user  = User::factory()->create($attrs);
        $token = $user->createToken('test')->plainTextToken;
        return [$user, $token];
    }

    public function test_user_can_submit_payment(): void
    {
        Storage::fake('public');
        [$user, $token] = $this->actingAsUser();

        $response = $this->withToken($token)
            ->postJson('/api/payments', [
                'plan'           => 'pro',
                'bank_from'      => 'BCA a.n. Budi Santoso - 1234567890',
                'transfer_proof' => UploadedFile::fake()->image('proof.jpg'),
            ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['plan' => 'pro', 'status' => 'pending'])
                 ->assertJsonStructure(['id', 'plan', 'amount', 'status', 'transfer_proof_url']);

        $this->assertDatabaseHas('payments', [
            'user_id' => $user->id,
            'plan'    => 'pro',
            'amount'  => 99000,
            'status'  => 'pending',
        ]);
    }

    public function test_user_can_list_own_payments(): void
    {
        [$user, $token] = $this->actingAsUser();
        Payment::factory()->create(['user_id' => $user->id]);

        $other = User::factory()->create();
        Payment::factory()->create(['user_id' => $other->id]);

        $response = $this->withToken($token)->getJson('/api/payments');

        $response->assertStatus(200);
        $this->assertCount(1, $response->json());
    }

    public function test_organizer_payment_amount_is_correct(): void
    {
        Storage::fake('public');
        [$user, $token] = $this->actingAsUser();

        $response = $this->withToken($token)
            ->postJson('/api/payments', [
                'plan'           => 'organizer',
                'bank_from'      => 'BCA a.n. Budi - 9876543210',
                'transfer_proof' => UploadedFile::fake()->image('proof.jpg'),
            ]);

        $response->assertStatus(201)
                 ->assertJsonFragment(['amount' => 299000]);
    }

    public function test_plan_activates_after_confirmation(): void
    {
        $user    = User::factory()->create(['plan' => 'free']);
        $payment = Payment::factory()->create([
            'user_id' => $user->id,
            'plan'    => 'pro',
            'status'  => 'pending',
        ]);

        $payment->activatePlan();

        $this->assertDatabaseHas('users', [
            'id'   => $user->id,
            'plan' => 'pro',
        ]);
    }
}
