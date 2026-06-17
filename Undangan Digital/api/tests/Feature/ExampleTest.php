<?php

namespace Tests\Feature;

// use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ExampleTest extends TestCase
{
    /**
     * A basic test example.
     */
    public function test_api_health_check(): void
    {
        $response = $this->getJson('/api/auth/me');

        // Unauthenticated request returns 401 — API is responding
        $response->assertStatus(401);
    }
}
