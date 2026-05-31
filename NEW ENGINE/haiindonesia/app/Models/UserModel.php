<?php

namespace App\Models;

use CodeIgniter\Model;

class UserModel extends Model
{
    protected $table      = 'users';
    protected $primaryKey = 'user_id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'email', 'password', 'role', 'is_active', 'last_login',
    ];

    public function findByEmail(string $email): ?array
    {
        return $this->where('email', $email)
                    ->where('is_active', 1)
                    ->first();
    }

    public function getWithDetails(int $userId): ?array
    {
        return $this->db->table('users u')
            ->select('u.user_id, u.email, u.role, u.is_active, u.last_login,
                      d.full_name, d.display_name, d.profile_picture, d.bio, d.social_media')
            ->join('user_details d', 'd.user_id = u.user_id', 'left')
            ->where('u.user_id', $userId)
            ->where('u.deleted_at IS NULL')
            ->get()->getRowArray();
    }

    public function getSiteIds(int $userId): array
    {
        $user = $this->find($userId);

        // Superadmin gets all active sites automatically — no user_sites entry needed
        if ($user && $user['role'] === 'superadmin') {
            $rows = $this->db->table('sites')
                ->select('site_id')
                ->where('site_status', 'active')
                ->get()->getResultArray();
            return array_column($rows, 'site_id');
        }

        $rows = $this->db->table('user_sites')
            ->select('site_id')
            ->where('user_id', $userId)
            ->get()->getResultArray();

        return array_column($rows, 'site_id');
    }

    public function touchLastLogin(int $userId): void
    {
        $this->db->table('users')
            ->where('user_id', $userId)
            ->update(['last_login' => date('Y-m-d H:i:s')]);
    }

    public function listAll(array $filters = []): array
    {
        $q = $this->db->table('users u')
            ->select('u.user_id, u.email, u.role, u.is_active, u.last_login, u.created_at,
                      d.full_name, d.display_name, d.profile_picture')
            ->join('user_details d', 'd.user_id = u.user_id', 'left')
            ->where('u.deleted_at IS NULL');

        if (!empty($filters['role'])) {
            $q->where('u.role', $filters['role']);
        }
        if (!empty($filters['q'])) {
            $q->groupStart()
              ->like('u.email', $filters['q'])
              ->orLike('d.full_name', $filters['q'])
              ->groupEnd();
        }

        $rows = $q->orderBy('u.created_at', 'DESC')->get()->getResultArray();

        foreach ($rows as &$row) {
            $row['site_ids']   = $this->getSiteIds((int) $row['user_id']);
            $row['site_names'] = $this->getSiteNames((int) $row['user_id']);
        }

        return $rows;
    }

    public function getSiteNames(int $userId): array
    {
        $rows = $this->db->table('user_sites us')
            ->select('s.site_id, s.site_name')
            ->join('sites s', 's.site_id = us.site_id')
            ->where('us.user_id', $userId)
            ->get()->getResultArray();

        return array_column($rows, 'site_name');
    }

    public function syncSites(int $userId, array $siteIds): void
    {
        $this->db->table('user_sites')->where('user_id', $userId)->delete();

        foreach (array_unique($siteIds) as $siteId) {
            $this->db->table('user_sites')->insert([
                'user_id'    => $userId,
                'site_id'    => (int) $siteId,
                'created_at' => date('Y-m-d H:i:s'),
            ]);
        }
    }

    public function createWithDetails(array $data): int
    {
        $this->db->transStart();

        $userId = (int) $this->insert([
            'email'    => $data['email'],
            'password' => password_hash($data['password'], PASSWORD_BCRYPT),
            'role'     => $data['role'],
            'is_active' => 1,
        ]);

        $this->db->table('user_details')->insert([
            'user_id'      => $userId,
            'full_name'    => $data['full_name'],
            'display_name' => $data['display_name'] ?? $data['full_name'],
        ]);

        $this->db->transComplete();

        return $userId;
    }
}
