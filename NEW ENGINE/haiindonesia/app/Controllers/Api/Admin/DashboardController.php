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
            ->select('media_id, filename, filepath, sizes')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->orderBy('media_id', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        // Publish trend: articles published per day for last 30 days
        $trendStart = date('Y-m-d', strtotime('-29 days'));
        $trendRows  = $db->table('posts')
            ->select('DATE(published_at) AS day, COUNT(*) AS count')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->where('status', 'publish')
            ->where('published_at >=', $trendStart . ' 00:00:00')
            ->groupBy('DATE(published_at)')
            ->orderBy('day', 'ASC')
            ->get()
            ->getResultArray();

        // Build a full 30-day array (fill missing days with 0)
        $trendMap = array_column($trendRows, 'count', 'day');
        $trend = [];
        for ($i = 29; $i >= 0; $i--) {
            $day = date('Y-m-d', strtotime("-{$i} days"));
            $trend[] = [
                'day'   => date('d/m', strtotime($day)),
                'count' => (int) ($trendMap[$day] ?? 0),
            ];
        }

        // Status distribution for donut chart
        $archiveCount = (int) ($counts['archive'] ?? 0);
        $statusDist   = [
            ['name' => 'Draft',   'value' => $draft],
            ['name' => 'Pending', 'value' => $pending],
            ['name' => 'Publish', 'value' => (int) ($counts['publish'] ?? 0)],
            ['name' => 'Archive', 'value' => $archiveCount],
        ];

        // Top 5 categories by published article count
        $topCategories = $db->table('posts p')
            ->select('c.name AS category, COUNT(*) AS count')
            ->join('categories c', 'c.category_id = p.category_id', 'inner')
            ->where('p.site_id', $siteId)
            ->where('p.deleted_at IS NULL')
            ->where('p.status', 'publish')
            ->groupBy('p.category_id')
            ->orderBy('count', 'DESC')
            ->limit(5)
            ->get()
            ->getResultArray();

        $topCategories = array_map(fn($r) => [
            'category' => $r['category'],
            'count'    => (int) $r['count'],
        ], $topCategories);

        return $this->respond([
            'stats' => [
                'total'                => $total,
                'draft'                => $draft,
                'pending'              => $pending,
                'published_this_month' => $publishedThisMonth,
            ],
            'recent_articles' => $recentArticles,
            'recent_media'    => $recentMedia,
            'publish_trend'   => $trend,
            'status_dist'     => $statusDist,
            'top_categories'  => $topCategories,
        ]);
    }
}
