<?php

namespace Tests\Feature;

use App\Libraries\JwtHelper;
use CodeIgniter\Test\CIUnitTestCase;

class JwtHelperTest extends CIUnitTestCase
{
    private JwtHelper $jwt;

    protected function setUp(): void
    {
        parent::setUp();
        $this->jwt = new JwtHelper();
    }

    public function testGenerateAccessTokenReturnsString(): void
    {
        $token = $this->jwt->generateAccess(1, 'editor', [2, 3]);
        $this->assertIsString($token);
        $this->assertNotEmpty($token);
    }

    public function testVerifyAccessTokenReturnsPayload(): void
    {
        $token   = $this->jwt->generateAccess(1, 'editor', [2, 3]);
        $payload = $this->jwt->verify($token);

        $this->assertEquals(1, $payload->sub);
        $this->assertEquals('editor', $payload->role);
        $this->assertEquals([2, 3], (array) $payload->site_ids);
    }

    public function testVerifyInvalidTokenReturnsNull(): void
    {
        $result = $this->jwt->verify('totally.invalid.token');
        $this->assertNull($result);
    }

    public function testGenerateRefreshTokenIsDistinctFromAccess(): void
    {
        $access  = $this->jwt->generateAccess(1, 'editor', [1]);
        $refresh = $this->jwt->generateRefresh(1);

        $this->assertNotEquals($access, $refresh);

        $payload = $this->jwt->verify($refresh);
        $this->assertEquals('refresh', $payload->type);
    }
}
