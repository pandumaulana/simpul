<?php

namespace App\Controllers\Api\Admin;

use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class MeController extends ResourceController
{
    protected $format = 'json';

    private function authUserId(): int  { return (int) ($_SERVER['ANS_USER_ID'] ?? 0); }
    private function authRole(): string { return $_SERVER['ANS_ROLE'] ?? 'viewer'; }
    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    public function show(): ResponseInterface
    {
        $userId = $this->authUserId();
        if (! $userId) return $this->respond(['error' => 'unauthorized'], 401);

        $model = new UserModel();
        $user  = $model->getWithDetails($userId);
        if (! $user) return $this->respond(['error' => 'user_not_found'], 404);

        return $this->respond($this->formatUser($user));
    }

    /** PUT /me — update profile fields */
    public function update(): ResponseInterface
    {
        $userId = $this->authUserId();
        if (! $userId) return $this->respond(['error' => 'unauthorized'], 401);

        $body      = $this->request->getJSON(true) ?? [];
        $fullName  = trim($body['full_name']    ?? '');
        $dispName  = trim($body['display_name'] ?? '');
        $bio       = trim($body['bio']          ?? '');
        $social    = $body['social_media']      ?? null;

        if (strlen($fullName) < 2) {
            return $this->respond(['error' => 'full_name_required'], 422);
        }

        $db = \Config\Database::connect();

        // Upsert user_details
        $existing = $db->table('user_details')->where('user_id', $userId)->get()->getRowArray();
        $detailData = [
            'full_name'    => $fullName,
            'display_name' => $dispName ?: $fullName,
            'bio'          => $bio ?: null,
            'social_media' => $social ? json_encode($social) : null,
        ];

        if ($existing) {
            $db->table('user_details')->where('user_id', $userId)->update($detailData);
        } else {
            $db->table('user_details')->insert(array_merge($detailData, ['user_id' => $userId]));
        }

        $model = new UserModel();
        return $this->respond($this->formatUser($model->getWithDetails($userId)));
    }

    /** POST /me/change-password */
    public function changePassword(): ResponseInterface
    {
        $userId = $this->authUserId();
        if (! $userId) return $this->respond(['error' => 'unauthorized'], 401);

        $body        = $this->request->getJSON(true) ?? [];
        $current     = $body['current_password'] ?? '';
        $newPass     = $body['new_password']     ?? '';
        $confirm     = $body['confirm_password'] ?? '';

        if (! $current || ! $this->isStrongPassword($newPass)) {
            return $this->respond(['error' => 'Password baru minimal 8 karakter, mengandung huruf besar, huruf kecil, angka, dan karakter spesial'], 422);
        }
        if ($newPass !== $confirm) {
            return $this->respond(['error' => 'Konfirmasi password tidak cocok'], 422);
        }

        $model = new UserModel();
        $user  = $model->find($userId);
        if (! $user || ! password_verify($current, $user['password'])) {
            return $this->respond(['error' => 'Password saat ini salah'], 422);
        }

        $model->update($userId, ['password' => password_hash($newPass, PASSWORD_BCRYPT)]);

        return $this->respond(['message' => 'Password berhasil diubah']);
    }

    private function isStrongPassword(string $pass): bool
    {
        return strlen($pass) >= 8
            && preg_match('/[A-Z]/', $pass)
            && preg_match('/[a-z]/', $pass)
            && preg_match('/[0-9]/', $pass)
            && preg_match('/[^A-Za-z0-9]/', $pass);
    }

    /** POST /me/upload-photo — multipart form upload */
    public function uploadPhoto(): ResponseInterface
    {
        $userId = $this->authUserId();
        if (! $userId) return $this->respond(['error' => 'unauthorized'], 401);

        $file = $this->request->getFile('photo');
        if (! $file || ! $file->isValid()) {
            return $this->respond(['error' => 'no_file'], 422);
        }

        $allowed = ['image/jpeg', 'image/png', 'image/webp'];
        if (! in_array($file->getMimeType(), $allowed, true)) {
            return $this->respond(['error' => 'Hanya JPG, PNG, WebP yang didukung'], 422);
        }
        if ($file->getSize() > 2 * 1024 * 1024) {
            return $this->respond(['error' => 'Ukuran maksimal 2MB'], 422);
        }

        $storagePath = rtrim(env('STORAGE_PATH', WRITEPATH . 'uploads'), '/');
        $dir         = $storagePath . '/avatars';
        if (! is_dir($dir)) { mkdir($dir, 0755, true); }

        $ext      = $file->getClientExtension();
        $filename = 'avatar-' . $userId . '-' . time() . '.' . $ext;
        $file->move($dir, $filename, true);

        $path = 'avatars/' . $filename;

        $db = \Config\Database::connect();
        $existing = $db->table('user_details')->where('user_id', $userId)->get()->getRowArray();
        if ($existing) {
            $db->table('user_details')->where('user_id', $userId)->update(['profile_picture' => $path]);
        } else {
            $db->table('user_details')->insert(['user_id' => $userId, 'full_name' => '', 'profile_picture' => $path]);
        }

        return $this->respond(['profile_picture' => $path]);
    }

    private function formatUser(array $user): array
    {
        $storageUrl = rtrim(env('STORAGE_URL', '/storage'), '/');
        $pic = $user['profile_picture'] ?? null;

        return [
            'id'              => (int) $user['user_id'],
            'email'           => $user['email'],
            'role'            => $user['role'],
            'name'            => $user['full_name'] ?: $user['email'],
            'full_name'       => $user['full_name']    ?? '',
            'display_name'    => $user['display_name'] ?? '',
            'bio'             => $user['bio']           ?? '',
            'social_media'    => is_string($user['social_media'] ?? null)
                                    ? (json_decode($user['social_media'], true) ?? [])
                                    : ($user['social_media'] ?? []),
            'profile_picture' => $pic ? "{$storageUrl}/{$pic}" : null,
            'site_ids'        => array_map('intval', (array) ($_SERVER['ANS_SITE_IDS'] ?? [])),
        ];
    }
}
