<?php

namespace Tests\Feature;

use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;

class CategoryTest extends CIUnitTestCase
{
    use FeatureTestTrait;

    protected $migrate  = false;
    protected $basePath = '';
    protected $namespace = null;

    private function jwtCookie(): string
    {
        $jwt = new \App\Libraries\JwtHelper();
        return $jwt->generateAccess(1, 'admin', [1]);
    }

    private function setAuthCookie(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie();
    }

    protected function setUp(): void
    {
        parent::setUp();
        $db = \Config\Database::connect('tests');
        $db->query('SET FOREIGN_KEY_CHECKS=0');
        $db->table('categories')->truncate();
        $db->table('user_sites')->truncate();
        $db->table('user_details')->truncate();
        $db->table('users')->truncate();
        $db->table('sites')->truncate();
        $db->query('SET FOREIGN_KEY_CHECKS=1');

        $db->table('sites')->insert([
            'site_id' => 1, 'site_name' => 'Test', 'site_domain' => 'test.local',
            'site_title' => 'Test', 'site_status' => 'active',
        ]);
        $db->table('users')->insert([
            'user_id' => 1, 'email' => 'admin@test.local',
            'password' => password_hash('x', PASSWORD_BCRYPT, ['cost' => 4]),
            'role' => 'admin', 'is_active' => 1,
        ]);
        $db->table('user_sites')->insert(['user_id' => 1, 'site_id' => 1]);
    }

    protected function tearDown(): void
    {
        unset($_COOKIE['ans_access']);
        parent::tearDown();
    }

    public function testCreateCategoryReturns201(): void
    {
        $this->setAuthCookie();

        $result = $this
            ->withBody(json_encode(['name' => 'Teknologi', 'type' => 'kategori']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post('/admin/category');

        $result->assertStatus(201);
        $result->assertJSONFragment(['name' => 'Teknologi']);
    }

    public function testListCategoriesReturnsArray(): void
    {
        $this->setAuthCookie();

        $result = $this->get('/admin/category');

        $result->assertStatus(200);
        $this->assertIsArray(json_decode($result->getJSON(), true));
    }

    public function testCreateDuplicateSlugReturns409(): void
    {
        $this->setAuthCookie();
        $body    = json_encode(['name' => 'Tekno', 'type' => 'kategori']);
        $headers = ['Content-Type' => 'application/json'];

        $this->withBody($body)->withHeaders($headers)->post('/admin/category');

        $this->setAuthCookie();
        $result = $this->withBody($body)->withHeaders($headers)->post('/admin/category');

        $result->assertStatus(409);
    }

    public function testNoTokenReturns401(): void
    {
        unset($_COOKIE['ans_access']);
        $result = $this->get('/admin/category');
        $result->assertStatus(401);
    }
}
