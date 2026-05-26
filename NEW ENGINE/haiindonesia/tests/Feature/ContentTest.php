<?php

namespace Tests\Feature;

use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;

class ContentTest extends CIUnitTestCase
{
    use FeatureTestTrait;

    protected $migrate  = false;
    protected $basePath = '';
    protected $namespace = null;

    private function jwtCookie(string $role = 'author', array $siteIds = [1]): string
    {
        $jwt = new \App\Libraries\JwtHelper();
        return $jwt->generateAccess(1, $role, $siteIds);
    }

    protected function setUp(): void
    {
        parent::setUp();
        $db = \Config\Database::connect('tests');
        $db->query('SET FOREIGN_KEY_CHECKS=0');
        foreach (['post_tags', 'post_revisions', 'jobs', 'activity_logs', 'posts', 'categories', 'user_sites', 'user_details', 'users', 'sites'] as $t) {
            $db->table($t)->truncate();
        }
        $db->query('SET FOREIGN_KEY_CHECKS=1');

        $db->table('sites')->insert([
            'site_id' => 1, 'site_name' => 'Test', 'site_domain' => 'test.local',
            'site_title' => 'Test', 'site_status' => 'active',
        ]);
        $db->table('users')->insert([
            'user_id' => 1, 'email' => 'author@test.local',
            'password' => password_hash('x', PASSWORD_BCRYPT, ['cost' => 4]),
            'role' => 'author', 'is_active' => 1,
        ]);
        $db->table('user_details')->insert(['user_id' => 1, 'full_name' => 'Test Author']);
        $db->table('user_sites')->insert(['user_id' => 1, 'site_id' => 1]);
    }

    protected function tearDown(): void
    {
        unset($_COOKIE['ans_access']);
        parent::tearDown();
    }

    private function insertPost(array $override = []): int
    {
        $db = \Config\Database::connect('tests');
        $db->table('posts')->insert(array_merge([
            'site_id'     => 1,
            'author_id'   => 1,
            'author_name' => 'Test Author',
            'title'       => 'Test Post',
            'slug'        => 'test-post',
            'type'        => 'konten',
            'status'      => 'draft',
        ], $override));
        return (int) $db->insertID();
    }

    public function testCreatePostReturns201(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('author');

        $result = $this
            ->withBody(json_encode(['title' => 'Berita Pertama', 'type' => 'konten']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->post('/admin/content');

        $result->assertStatus(201);
        $result->assertJSONFragment(['title' => 'Berita Pertama', 'status' => 'draft']);
    }

    public function testShowPostReturns200(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('author');
        $postId = $this->insertPost();

        $result = $this->get("/admin/content/{$postId}");
        $result->assertStatus(200);
        $result->assertJSONFragment(['title' => 'Test Post']);
    }

    public function testAuthorCannotPublishDirectly(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('author');
        $postId = $this->insertPost(['status' => 'pending']);

        $result = $this
            ->withBody(json_encode(['status' => 'publish']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->patch("/admin/content/{$postId}/status");

        $result->assertStatus(403);
    }

    public function testEditorCanPublishFromPending(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('editor');
        $postId = $this->insertPost(['status' => 'pending']);

        $result = $this
            ->withBody(json_encode(['status' => 'publish']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->patch("/admin/content/{$postId}/status");

        $result->assertStatus(200);
        $result->assertJSONFragment(['status' => 'publish']);
    }

    public function testInvalidTransitionReturns422(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('editor');
        $postId = $this->insertPost(['status' => 'draft']);

        $result = $this
            ->withBody(json_encode(['status' => 'archive']))
            ->withHeaders(['Content-Type' => 'application/json'])
            ->patch("/admin/content/{$postId}/status");

        $result->assertStatus(422);
    }

    public function testAuthorCannotDeletePost(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('author');
        $postId = $this->insertPost();

        $result = $this->delete("/admin/content/{$postId}");
        $result->assertStatus(403);
    }

    public function testEditorCanDeletePost(): void
    {
        $_COOKIE['ans_access'] = $this->jwtCookie('editor');
        $postId = $this->insertPost();

        $result = $this->delete("/admin/content/{$postId}");
        $result->assertStatus(200);
    }
}
