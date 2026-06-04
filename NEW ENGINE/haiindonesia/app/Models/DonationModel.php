<?php

namespace App\Models;

use CodeIgniter\Model;

class DonationModel extends Model
{
    protected $table      = 'donations';
    protected $primaryKey = 'id';
    protected $returnType = 'array';
    protected $useTimestamps = true;

    protected $allowedFields = [
        'site_id', 'article_id', 'order_id', 'donor_name', 'donor_email',
        'amount', 'message', 'status', 'snap_token', 'payment_type', 'paid_at',
    ];

    public function listForAdmin(array $filters = [], int $page = 1, int $perPage = 20): array
    {
        $db = $this->db;
        $builder = $db->table('donations d')
            ->select('d.*, p.title AS article_title')
            ->join('posts p', 'p.post_id = d.article_id', 'left');

        if (!empty($filters['site_id'])) {
            $builder->where('d.site_id', (int) $filters['site_id']);
        }
        if (!empty($filters['status'])) {
            $builder->where('d.status', $filters['status']);
        }
        if (!empty($filters['date_from'])) {
            $builder->where('d.created_at >=', $filters['date_from'] . ' 00:00:00');
        }
        if (!empty($filters['date_to'])) {
            $builder->where('d.created_at <=', $filters['date_to'] . ' 23:59:59');
        }

        $total = (clone $builder)->countAllResults(false);

        $rows = $builder
            ->orderBy('d.created_at', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()
            ->getResultArray();

        return [
            'data'       => $rows,
            'total'      => $total,
            'page'       => $page,
            'per_page'   => $perPage,
            'last_page'  => (int) ceil($total / $perPage),
        ];
    }
}
