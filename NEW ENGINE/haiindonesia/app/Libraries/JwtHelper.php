<?php

namespace App\Libraries;

use Config\Jwt as JwtConfig;
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use stdClass;

class JwtHelper
{
    private string $secret;
    private int    $accessExp;
    private int    $refreshExp;
    private string $algo = 'HS256';

    public function __construct()
    {
        $config           = new JwtConfig();
        $this->secret     = $config->secret;
        $this->accessExp  = $config->accessExp;
        $this->refreshExp = $config->refreshExp;
    }

    public function generateAccess(int $userId, string $role, array $siteIds): string
    {
        $now = time();
        return JWT::encode([
            'iss'      => 'ans-api',
            'sub'      => $userId,
            'iat'      => $now,
            'exp'      => $now + $this->accessExp,
            'role'     => $role,
            'site_ids' => $siteIds,
        ], $this->secret, $this->algo);
    }

    public function generateRefresh(int $userId): string
    {
        $now = time();
        return JWT::encode([
            'iss'  => 'ans-api',
            'sub'  => $userId,
            'iat'  => $now,
            'exp'  => $now + $this->refreshExp,
            'type' => 'refresh',
        ], $this->secret, $this->algo);
    }

    public function verify(string $token): ?stdClass
    {
        try {
            return JWT::decode($token, new Key($this->secret, $this->algo));
        } catch (\Throwable) {
            return null;
        }
    }
}
