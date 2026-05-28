<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class ActivityLogController extends ResourceController
{
    protected $format = 'json';

    private function authRole(): string { return $_SERVER['ANS_ROLE'] ?? 'viewer'; }
    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    public function index(): ResponseInterface
    {
        $role   = $this->authRole();
        $siteId = $this->authSiteId();

        if (! in_array($role, ['superadmin', 'admin', 'editor'], true)) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $db      = \Config\Database::connect();
        $page    = max(1, (int) ($this->request->getGet('page') ?? 1));
        $perPage = 50;
        $offset  = ($page - 1) * $perPage;

        $q = $db->table('activity_logs al')
            ->select('al.*, u.email as user_email')
            ->join('users u', 'u.user_id = al.user_id', 'left')
            ->orderBy('al.created_at', 'DESC');

        if ($role !== 'superadmin') {
            $q->where('al.site_id', $siteId);
        }

        $action = $this->request->getGet('action');
        if ($action) {
            $q->like('al.action', $action, 'both');
        }

        $search = $this->request->getGet('q');
        if ($search) {
            $q->groupStart()
              ->like('al.description', $search)
              ->orLike('u.email', $search)
              ->groupEnd();
        }

        $dateFrom = $this->request->getGet('from');
        $dateTo   = $this->request->getGet('to');
        if ($dateFrom) $q->where('al.created_at >=', $dateFrom . ' 00:00:00');
        if ($dateTo)   $q->where('al.created_at <=', $dateTo . ' 23:59:59');

        $total = $q->countAllResults(false);
        $rows  = $q->limit($perPage, $offset)->get()->getResultArray();

        return $this->respond([
            'data'     => $rows,
            'total'    => $total,
            'page'     => $page,
            'per_page' => $perPage,
        ]);
    }
}
