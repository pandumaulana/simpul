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
        $db     = \Config\Database::connect();

        // Total posts (all statuses, non-deleted)
        $total = (int) $db->table('posts')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->countAllResults();

        // Draft count
        $draft = (int) $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'draft')
            ->where('deleted_at IS NULL')
            ->countAllResults();

        // Pending count
        $pending = (int) $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'pending')
            ->where('deleted_at IS NULL')
            ->countAllResults();

        // Published this month
        $publishedThisMonth = (int) $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->where('MONTH(published_at) = MONTH(NOW())', null, false)
            ->where('YEAR(published_at) = YEAR(NOW())', null, false)
            ->countAllResults();

        // Recent articles (5 most recent)
        $recentArticles = $db->table('posts')
            ->select('post_id, title, status, author_name, created_at')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->orderBy('post_id', 'DESC')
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
