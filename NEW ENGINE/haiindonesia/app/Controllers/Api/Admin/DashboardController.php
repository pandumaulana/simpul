<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class DashboardController extends ResourceController
{
    protected $format = 'json';

    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    public function index(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $db = \Config\Database::connect();

        // Single query for all status counts
        $rows = $db->table('posts')
            ->select('status, COUNT(*) AS cnt')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->groupBy('status')
            ->get()->getResultArray();

        $counts = array_column($rows, 'cnt', 'status');
        $total   = array_sum(array_map('intval', $counts));
        $draft   = (int) ($counts['draft']   ?? 0);
        $pending = (int) ($counts['pending'] ?? 0);

        // Published this month
        $monthStart = date('Y-m-01 00:00:00');
        $monthEnd   = date('Y-m-01 00:00:00', strtotime('+1 month'));

        $publishedThisMonth = (int) $db->table('posts')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->where('status', 'publish')
            ->where('published_at >=', $monthStart)
            ->where('published_at <', $monthEnd)
            ->countAllResults();

        // Recent articles (5 most recent)
        $recentArticles = $db->table('posts')
            ->select('post_id, title, status, author_name, created_at')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->orderBy('created_at', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        // Recent media (5 most recent)
        $recentMedia = $db->table('media')
            ->select('media_id, filename, sizes')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->orderBy('media_id', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        return $this->respond([
            'stats' => [
                'total'                => $total,
                'draft'                => $draft,
                'pending'              => $pending,
                'published_this_month' => $publishedThisMonth,
            ],
            'recent_articles' => $recentArticles,
            'recent_media'    => $recentMedia,
        ]);
    }
}
