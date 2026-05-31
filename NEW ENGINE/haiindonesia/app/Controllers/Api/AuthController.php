<?php

namespace App\Controllers\Api;

use App\Libraries\JwtHelper;
use App\Models\ActivityLogModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class AuthController extends ResourceController
{
    protected $format = 'json';

    public function login(): ResponseInterface
    {
        // Rate limit: 5 attempts per IP per 15 minutes
        $throttler = \Config\Services::throttler();
        $ip        = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $this->request->getIPAddress());
        if (! $throttler->check('login_' . $ip, 5, MINUTE * 15)) {
            $wait = $throttler->getTokentime();
            return $this->respond([
                'error'      => 'too_many_attempts',
                'retry_after' => $wait,
            ], 429);
        }

        $body  = $this->request->getJSON(true) ?? [];
        $email = trim($body['email'] ?? '');
        $pass  = $body['password'] ?? '';

        if (! $email || ! $pass) {
            return $this->respond(['error' => 'email_and_password_required'], 422);
        }

        $userModel = new UserModel();
        $user      = $userModel->findByEmail($email);

        if (! $user || ! password_verify($pass, $user['password'])) {
            return $this->respond(['error' => 'invalid_credentials'], 401);
        }

        // Reset throttle on successful login
        $throttler->check('login_success_' . $ip, 1, 1);

        $siteIds = $userModel->getSiteIds((int) $user['user_id']);
        $jwt     = new JwtHelper();
        $access  = $jwt->generateAccess((int) $user['user_id'], $user['role'], $siteIds);
        $refresh = $jwt->generateRefresh((int) $user['user_id']);

        $userModel->touchLastLogin((int) $user['user_id']);
        $this->setJwtCookies($access, $refresh);

        $log = new ActivityLogModel();
        $log->record([
            'user_id'     => $user['user_id'],
            'action'      => 'login.success',
            'entity_type' => 'user',
            'entity_id'   => $user['user_id'],
            'description' => "login success for {$user['email']}",
        ]);

        $detail = $userModel->getWithDetails((int) $user['user_id']);

        return $this->respond([
            'user_id'      => $user['user_id'],
            'email'        => $user['email'],
            'role'         => $user['role'],
            'full_name'    => $detail['full_name'] ?? '',
            'display_name' => $detail['display_name'] ?? '',
            'site_ids'     => $siteIds,
        ]);
    }

    public function logout(): ResponseInterface
    {
        $this->clearJwtCookies();
        return $this->respond(['message' => 'logged_out']);
    }

    public function refresh(): ResponseInterface
    {
        $token = $this->request->getCookie('ans_refresh');
        if (! $token) {
            return $this->respond(['error' => 'no_refresh_token'], 401);
        }

        $jwt     = new JwtHelper();
        $payload = $jwt->verify($token);

        if (! $payload || ($payload->type ?? '') !== 'refresh') {
            return $this->respond(['error' => 'invalid_refresh_token'], 401);
        }

        $userModel = new UserModel();
        $user      = $userModel->find($payload->sub);
        if (! $user || ! $user['is_active']) {
            return $this->respond(['error' => 'user_inactive'], 401);
        }

        $siteIds = $userModel->getSiteIds((int) $user['user_id']);
        $access  = $jwt->generateAccess((int) $user['user_id'], $user['role'], $siteIds);
        $this->setJwtCookies($access, $token);

        return $this->respond(['message' => 'token_refreshed']);
    }

    private function setJwtCookies(string $access, string $refresh): void
    {
        $isSecure = ENVIRONMENT === 'production';
        helper('cookie');
        set_cookie([
            'name'     => 'ans_access',
            'value'    => $access,
            'expire'   => 900,
            'httponly' => true,
            'secure'   => $isSecure,
            'samesite' => 'Strict',
        ]);
        set_cookie([
            'name'     => 'ans_refresh',
            'value'    => $refresh,
            'expire'   => 2592000,
            'httponly' => true,
            'secure'   => $isSecure,
            'samesite' => 'Strict',
        ]);
    }

    private function clearJwtCookies(): void
    {
        helper('cookie');
        delete_cookie('ans_access');
        delete_cookie('ans_refresh');
    }
}
