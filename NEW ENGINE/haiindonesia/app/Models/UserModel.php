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
}
