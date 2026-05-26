<?php

namespace App\Controllers\Api\Admin;

use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class MeController extends ResourceController
{
    protected $format = 'json';

    private function authUserId(): int
    {
        return (int) ($_SERVER['ANS_USER_ID'] ?? 0);
    }

    private function authRole(): string
    {
        return $_SERVER['ANS_ROLE'] ?? 'viewer';
    }

    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    public function show(): ResponseInterface
    {
        $userId = $this->authUserId();
        if (! $userId) {
            return $this->respond(['error' => 'unauthorized'], 401);
        }
        $model  = new UserModel();
        $user   = $model->getWithDetails($userId);

        if (! $user) {
            return $this->respond(['error' => 'user_not_found'], 404);
        }

        $name = (! empty($user['full_name'])) ? $user['full_name'] : $user['email'];

        return $this->respond([
            'id'       => $userId,
            'email'    => $user['email'],
            'name'     => $name,
            'role'     => $user['role'],
            'site_ids' => array_map('intval', (array) ($_SERVER['ANS_SITE_IDS'] ?? [])),
        ]);
    }
}
