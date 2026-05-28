<?php

namespace App\Controllers\Api\Admin;

use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class UserController extends ResourceController
{
    protected $format = 'json';

    private function authRole(): string { return $_SERVER['ANS_ROLE'] ?? 'viewer'; }

    private function isSuperAdmin(): bool { return $this->authRole() === 'superadmin'; }

    private function generatePassword(int $length = 12): string
    {
        $chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789@#$!';
        $pass  = '';
        for ($i = 0; $i < $length; $i++) {
            $pass .= $chars[random_int(0, strlen($chars) - 1)];
        }
        return $pass;
    }

    public function index(): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $filters = $this->request->getGet() ?? [];
        $model   = new UserModel();
        return $this->respond($model->listAll($filters));
    }

    public function show($id = null): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $model = new UserModel();
        $user  = $model->getWithDetails((int) $id);

        if (! $user) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $user['site_ids']   = $model->getSiteIds((int) $id);
        $user['site_names'] = $model->getSiteNames((int) $id);
        return $this->respond($user);
    }

    public function create(): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $body     = $this->request->getJSON(true) ?? [];
        $email    = trim($body['email'] ?? '');
        $fullName = trim($body['full_name'] ?? '');
        $role     = $body['role'] ?? 'author';
        $siteIds  = $body['site_ids'] ?? [];

        if (! $email || ! $fullName) {
            return $this->respond(['error' => 'email_and_name_required'], 422);
        }

        $model = new UserModel();
        if ($model->where('email', $email)->where('deleted_at IS NULL')->first()) {
            return $this->respond(['error' => 'email_exists'], 422);
        }

        $validRoles = ['superadmin', 'admin', 'editor', 'author', 'viewer'];
        if (! in_array($role, $validRoles, true)) {
            return $this->respond(['error' => 'invalid_role'], 422);
        }

        $plainPassword = $this->generatePassword();

        $userId = $model->createWithDetails([
            'email'     => $email,
            'full_name' => $fullName,
            'role'      => $role,
            'password'  => $plainPassword,
        ]);

        if ($siteIds) {
            $model->syncSites($userId, $siteIds);
        }

        $user = $model->getWithDetails($userId);
        $user['site_ids']          = $model->getSiteIds($userId);
        $user['site_names']        = $model->getSiteNames($userId);
        $user['generated_password'] = $plainPassword;

        return $this->respond($user, 201);
    }

    public function update($id = null): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $model = new UserModel();
        $user  = $model->find((int) $id);

        if (! $user) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $body     = $this->request->getJSON(true) ?? [];
        $fullName = trim($body['full_name'] ?? '');
        $role     = $body['role'] ?? null;
        $siteIds  = $body['site_ids'] ?? null;
        $isActive = isset($body['is_active']) ? (int) $body['is_active'] : null;

        $updateData = [];
        if ($role !== null) {
            $validRoles = ['superadmin', 'admin', 'editor', 'author', 'viewer'];
            if (! in_array($role, $validRoles, true)) {
                return $this->respond(['error' => 'invalid_role'], 422);
            }
            $updateData['role'] = $role;
        }
        if ($isActive !== null) {
            $updateData['is_active'] = $isActive;
        }

        if ($updateData) {
            $model->update((int) $id, $updateData);
        }

        if ($fullName) {
            $this->db ?? ($this->db = \Config\Database::connect());
            \Config\Database::connect()->table('user_details')
                ->where('user_id', $id)
                ->update(['full_name' => $fullName, 'display_name' => $fullName]);
        }

        if ($siteIds !== null) {
            $model->syncSites((int) $id, $siteIds);
        }

        $updated = $model->getWithDetails((int) $id);
        $updated['site_ids']   = $model->getSiteIds((int) $id);
        $updated['site_names'] = $model->getSiteNames((int) $id);
        return $this->respond($updated);
    }

    public function delete($id = null): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $model = new UserModel();
        if (! $model->find((int) $id)) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $model->delete((int) $id);
        return $this->respond(['deleted' => true]);
    }

    public function resetPassword($id = null): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $model = new UserModel();
        if (! $model->find((int) $id)) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $plainPassword = $this->generatePassword();
        $model->update((int) $id, ['password' => password_hash($plainPassword, PASSWORD_BCRYPT)]);

        return $this->respond(['generated_password' => $plainPassword]);
    }
}
