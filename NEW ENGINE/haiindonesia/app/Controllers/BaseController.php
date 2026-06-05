<?php

namespace App\Controllers;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Psr\Log\LoggerInterface;
use App\Models\SiteModel;
use App\Models\CategoryModel;

abstract class BaseController extends Controller
{
    protected array $site       = [];
    protected array $categories = [];
    protected array $ads        = [];
    protected array $jaringan   = [];
    protected array $pages      = [];

    public function initController(RequestInterface $request, ResponseInterface $response, LoggerInterface $logger): void
    {
        parent::initController($request, $response, $logger);
        $this->resolveSite();
    }

    protected function resolveSite(): void
    {
        $host = $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost';
        $host = strtolower(explode(':', $host)[0]);

        $siteModel  = new SiteModel();
        $site       = $siteModel->findByDomain($host);

        if (! $site) {
            // Dev fallback: serve first active site
            $site = $siteModel->where('site_status', 'active')->first();
        }

        if (! $site) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        $rawSocial = is_string($site['site_social'])
            ? (json_decode($site['site_social'], true) ?? [])
            : ($site['site_social'] ?? []);

        // Normalize: ensure all social links are absolute URLs
        $socialBaseUrls = [
            'facebook'  => 'https://facebook.com/',
            'twitter'   => 'https://x.com/',
            'instagram' => 'https://instagram.com/',
            'youtube'   => 'https://youtube.com/@',
            'tiktok'    => 'https://tiktok.com/@',
        ];
        foreach ($rawSocial as $platform => $val) {
            if (empty($val)) continue;
            $val = trim((string) $val);
            if (! str_starts_with($val, 'http://') && ! str_starts_with($val, 'https://')) {
                $handle = ltrim($val, '@');
                $val    = ($socialBaseUrls[$platform] ?? 'https://') . $handle;
            }
            $rawSocial[$platform] = $val;
        }
        $site['social_links'] = $rawSocial;

        $this->site = $site;

        $catModel         = new CategoryModel();
        $this->categories = $catModel->where('site_id', $site['site_id'])
                                     ->where('status', 'active')
                                     ->where('show_in_menu', 1)
                                     ->where('parent_id', null)
                                     ->orderBy('sort_order', 'ASC')
                                     ->findAll();

        $this->ads = $this->loadAds($site['site_id']);

        $this->pages = \Config\Database::connect()
            ->table('posts')
            ->select('title, slug')
            ->where('site_id', $site['site_id'])
            ->where('type', 'halaman')
            ->where('status', 'publish')
            ->orderBy('title', 'ASC')
            ->get()->getResultArray();

        $this->jaringan = $siteModel->where('site_status', 'active')
                                    ->where('site_id !=', $site['site_id'])
                                    ->orderBy('site_name', 'ASC')
                                    ->findAll();
    }

    private function loadAds(int $siteId): array
    {
        $today = date('Y-m-d');
        $rows  = \Config\Database::connect()
            ->table('ads')
            ->where('site_id', $siteId)
            ->where('status', 'active')
            ->where('deleted_at IS NULL')
            ->groupStart()
                ->where('start_date IS NULL')
                ->orWhere('start_date <=', $today)
            ->groupEnd()
            ->groupStart()
                ->where('end_date IS NULL')
                ->orWhere('end_date >=', $today)
            ->groupEnd()
            ->get()->getResultArray();

        // Group by position for easy lookup in views
        $grouped = [];
        foreach ($rows as $row) {
            $grouped[$row['position']][] = $row;
        }
        return $grouped;
    }

    protected function render(string $view, array $data = []): string
    {
        $data['site']       = $this->site;
        $data['categories'] = $this->categories;
        $data['ads']        = $this->ads;
        $data['jaringan']   = $this->jaringan;
        $data['pages']      = $this->pages;
        return view('layouts/main', array_merge($data, ['_content_view' => $view]));
    }
}
