<?php

namespace Tests\Feature;

use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;

class TagTest extends CIUnitTestCase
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
        $db->table('tags')->truncate();
        $db->table('user_sites')->truncate();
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

    public function testCreateTagReturns201(): void
    {
        $this->setAuthCookie();

        $result = $this
            ->withBody(json_encode(['name' => 'PHP']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post('/admin/tag');

        $result->assertStatus(201);
        $result->assertJSONFragment(['name' => 'PHP']);
    }

    public function testCreateDuplicateTagReturnsSameId(): void
    {
        $this->setAuthCookie();
        $body    = json_encode(['name' => 'Laravel']);
        $headers = ['Content-Type' => 'application/json'];

        $r1 = $this->withBody($body)->withHeaders($headers)->post('/admin/tag');

        $this->setAuthCookie();
        $r2 = $this->withBody($body)->withHeaders($headers)->post('/admin/tag');

        $id1 = json_decode($r1->getJSON(), true)['tag_id'];
        $id2 = json_decode($r2->getJSON(), true)['tag_id'];

        $this->assertEquals($id1, $id2);
    }

    public function testListTagsReturnsArray(): void
    {
        $this->setAuthCookie();

        $result = $this->get('/admin/tag');

        $result->assertStatus(200);
        $this->assertIsArray(json_decode($result->getJSON(), true));
    }
}
