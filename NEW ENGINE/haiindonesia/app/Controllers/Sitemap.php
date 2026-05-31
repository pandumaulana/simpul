<?php

namespace App\Controllers;

use App\Models\SiteModel;
use App\Models\PostModel;
use App\Models\CategoryModel;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Psr\Log\LoggerInterface;

class Sitemap extends Controller
{
    private array $site = [];

    public function initController(RequestInterface $request, ResponseInterface $response, LoggerInterface $logger): void
    {
        parent::initController($request, $response, $logger);
        $this->resolveSite();
    }

    private function resolveSite(): void
    {
        $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? 'localhost')[0]);
        $siteModel = new SiteModel();
        $site = $siteModel->findByDomain($host) ?? $siteModel->where('site_status', 'active')->first();

        if (! $site) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        $this->site = $site;
    }

    public function index(): ResponseInterface
    {
        $siteId = $this->site['site_id'];
        $base   = base_url();
        $db     = \Config\Database::connect();

        $catModel = new CategoryModel();
        $cats = $catModel->where('site_id', $siteId)
                         ->where('status', 'active')
                         ->where('deleted_at IS NULL')
                         ->findAll();

        // Latest post date for lastmod
        $latestRow = $db->table('posts')
            ->selectMax('updated_at', 'latest')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->get()->getRowArray();
        $globalLastmod = $latestRow['latest']
            ? date('Y-m-d', strtotime($latestRow['latest']))
            : date('Y-m-d');

        $xml  = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";
        $xml .= "  <sitemap><loc>" . esc($base . 'sitemap/news.xml', 'xml') . "</loc><lastmod>{$globalLastmod}</lastmod></sitemap>\n";
        $xml .= "  <sitemap><loc>" . esc($base . 'sitemap/posts.xml', 'xml') . "</loc><lastmod>{$globalLastmod}</lastmod></sitemap>\n";

        foreach ($cats as $cat) {
            $catLastRow = $db->table('posts')
                ->selectMax('updated_at', 'latest')
                ->where('site_id', $siteId)
                ->where('category_id', $cat['category_id'])
                ->where('status', 'publish')
                ->where('deleted_at IS NULL')
                ->get()->getRowArray();
            $catLastmod = $catLastRow['latest']
                ? date('Y-m-d', strtotime($catLastRow['latest']))
                : $globalLastmod;
            $xml .= "  <sitemap><loc>" . esc($base . 'sitemap/' . $cat['slug'] . '.xml', 'xml') . "</loc><lastmod>{$catLastmod}</lastmod></sitemap>\n";
        }

        $xml .= '</sitemapindex>';

        return $this->response->setHeader('Content-Type', 'application/xml; charset=utf-8')->setBody($xml);
    }

    public function news(): ResponseInterface
    {
        $siteId = $this->site['site_id'];
        $base   = base_url();

        $db = \Config\Database::connect();
        $posts = $db->table('posts')
            ->select('slug, title, published_at, category_name')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->where('published_at >=', date('Y-m-d H:i:s', strtotime('-2 days')))
            ->orderBy('published_at', 'DESC')
            ->limit(1000)
            ->get()->getResultArray();

        $siteName = esc($this->site['site_name'], 'xml');

        $xml  = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
        $xml .= ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">' . "\n";

        foreach ($posts as $p) {
            $catSlug = url_title($p['category_name'] ?? 'berita', '-', true);
            $url = $base . $catSlug . '/' . $p['slug'];

            $xml .= "  <url>\n";
            $xml .= '    <loc>' . esc($url, 'xml') . '</loc>' . "\n";
            $xml .= "    <news:news>\n";
            $xml .= "      <news:publication>\n";
            $xml .= "        <news:name>{$siteName}</news:name>\n";
            $xml .= "        <news:language>id</news:language>\n";
            $xml .= "      </news:publication>\n";
            $xml .= '      <news:publication_date>' . esc(date('c', strtotime($p['published_at'])), 'xml') . '</news:publication_date>' . "\n";
            $xml .= '      <news:title>' . esc($p['title'], 'xml') . '</news:title>' . "\n";
            $xml .= "    </news:news>\n";
            $xml .= "  </url>\n";
        }

        $xml .= '</urlset>';

        return $this->response->setHeader('Content-Type', 'application/xml; charset=utf-8')->setBody($xml);
    }

    public function posts(): ResponseInterface
    {
        $siteId = $this->site['site_id'];
        $base   = base_url();

        $db = \Config\Database::connect();
        $posts = $db->table('posts')
            ->select('slug, published_at, updated_at, category_name, image, title')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(50000)
            ->get()->getResultArray();

        $xml  = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
        $xml .= ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";

        foreach ($posts as $p) {
            $catSlug = url_title($p['category_name'] ?? 'berita', '-', true);
            $url     = $base . $catSlug . '/' . $p['slug'];
            $lastmod = date('Y-m-d', strtotime($p['updated_at'] ?? $p['published_at']));

            $xml .= "  <url>\n";
            $xml .= '    <loc>' . esc($url, 'xml') . '</loc>' . "\n";
            $xml .= "    <lastmod>{$lastmod}</lastmod>\n";
            $xml .= "    <changefreq>monthly</changefreq>\n";
            $xml .= "    <priority>0.7</priority>\n";
            if (!empty($p['image'])) {
                $imgUrl = base_url('storage/' . $p['image']);
                $xml .= "    <image:image>\n";
                $xml .= '      <image:loc>' . esc($imgUrl, 'xml') . '</image:loc>' . "\n";
                $xml .= '      <image:title>' . esc($p['title'], 'xml') . '</image:title>' . "\n";
                $xml .= "    </image:image>\n";
            }
            $xml .= "  </url>\n";
        }

        $xml .= '</urlset>';

        return $this->response->setHeader('Content-Type', 'application/xml; charset=utf-8')->setBody($xml);
    }

    public function category(string $slug): ResponseInterface
    {
        $siteId = $this->site['site_id'];
        $base   = base_url();

        $db = \Config\Database::connect();
        $posts = $db->table('posts')
            ->select('slug, published_at, updated_at, category_name, image, title')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->where('LOWER(category_name) =', strtolower(str_replace('-', ' ', $slug)))
            ->orderBy('published_at', 'DESC')
            ->limit(50000)
            ->get()->getResultArray();

        $xml  = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"';
        $xml .= ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">' . "\n";

        foreach ($posts as $p) {
            $catSlug = url_title($p['category_name'] ?? 'berita', '-', true);
            $url     = $base . $catSlug . '/' . $p['slug'];
            $lastmod = date('Y-m-d', strtotime($p['updated_at'] ?? $p['published_at']));

            $xml .= "  <url>\n";
            $xml .= '    <loc>' . esc($url, 'xml') . '</loc>' . "\n";
            $xml .= "    <lastmod>{$lastmod}</lastmod>\n";
            $xml .= "    <changefreq>daily</changefreq>\n";
            $xml .= "    <priority>0.8</priority>\n";
            if (!empty($p['image'])) {
                $imgUrl = base_url('storage/' . $p['image']);
                $xml .= "    <image:image>\n";
                $xml .= '      <image:loc>' . esc($imgUrl, 'xml') . '</image:loc>' . "\n";
                $xml .= '      <image:title>' . esc($p['title'], 'xml') . '</image:title>' . "\n";
                $xml .= "    </image:image>\n";
            }
            $xml .= "  </url>\n";
        }

        $xml .= '</urlset>';

        return $this->response->setHeader('Content-Type', 'application/xml; charset=utf-8')->setBody($xml);
    }
}
