<?php

namespace Tests\Feature;

use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;

class AuthTest extends CIUnitTestCase
{
    use FeatureTestTrait;

    protected $migrate  = false;
    protected $basePath = '';
    protected $namespace = null;

    private function seedUser(): void
    {
        $db = \Config\Database::connect('tests');
        // Clean slate — disable FK checks temporarily
        $db->query('SET FOREIGN_KEY_CHECKS=0');
        $db->table('user_sites')->truncate();
        $db->table('user_details')->truncate();
        $db->table('activity_logs')->truncate();
        $db->table('users')->truncate();
        $db->table('sites')->truncate();
        $db->query('SET FOREIGN_KEY_CHECKS=1');

        $db->table('sites')->insert([
            'site_id'     => 1,
            'site_name'   => 'Test Site',
            'site_domain' => 'test.local',
            'site_title'  => 'Test',
            'site_status' => 'active',
        ]);
        $db->table('users')->insert([
            'user_id'   => 1,
            'email'     => 'editor@test.local',
            'password'  => password_hash('Secret@123', PASSWORD_BCRYPT, ['cost' => 4]),
            'role'      => 'editor',
            'is_active' => 1,
        ]);
        $db->table('user_details')->insert([
            'user_id'   => 1,
            'full_name' => 'Test Editor',
        ]);
        $db->table('user_sites')->insert(['user_id' => 1, 'site_id' => 1]);
    }

    public function testLoginSuccessReturns200(): void
    {
        $this->seedUser();

        $result = $this
            ->withBody(json_encode(['email' => 'editor@test.local', 'password' => 'Secret@123']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post('/auth/login');

        $result->assertStatus(200);
        $result->assertJSONFragment(['role' => 'editor']);
    }

    public function testLoginWrongPasswordReturns401(): void
    {
        $this->seedUser();

        $result = $this
            ->withBody(json_encode(['email' => 'editor@test.local', 'password' => 'wrong']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post('/auth/login');

        $result->assertStatus(401);
    }

    public function testLogoutReturns200(): void
    {
        $result = $this->post('/auth/logout');
        $result->assertStatus(200);
    }

    public function testMissingCredentialsReturns422(): void
    {
        $result = $this
            ->withBody(json_encode(['email' => '']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post('/auth/login');

        $result->assertStatus(422);
    }
}
