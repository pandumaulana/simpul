<?php

namespace App\Models;

use CodeIgniter\Model;

class MediaModel extends Model
{
    protected $table      = 'media';
    protected $primaryKey = 'media_id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'site_id', 'user_id', 'filename', 'filepath', 'mime_type',
        'file_size', 'width', 'height', 'alt_text', 'caption', 'credit', 'sizes',
    ];

    public function listBySite(int $siteId, int $page = 1): array
    {
        $perPage = 30;
        $total   = $this->db->table('media')
                            ->where('site_id', $siteId)
                            ->where('deleted_at IS NULL')
                            ->countAllResults();

        $data = $this->db->table('media')
                         ->where('site_id', $siteId)
                         ->where('deleted_at IS NULL')
                         ->orderBy('media_id', 'DESC')
                         ->limit($perPage, ($page - 1) * $perPage)
                         ->get()->getResultArray();

        return [
            'data'  => $data,
            'total' => $total,
            'page'  => $page,
        ];
    }
}
