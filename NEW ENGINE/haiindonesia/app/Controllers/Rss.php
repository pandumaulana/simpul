<?php

namespace App\Controllers;

use App\Models\SiteModel;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Psr\Log\LoggerInterface;

class Rss extends Controller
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
        return $this->buildFeed(null);
    }

    public function category(string $slug): ResponseInterface
    {
        return $this->buildFeed($slug);
    }

    private function buildFeed(?string $categorySlug): ResponseInterface
    {
        $siteId = $this->site['site_id'];
        $base   = base_url();

        $db = \Config\Database::connect();
        $q  = $db->table('posts')
            ->select('post_id, title, slug, excerpt, content, image, published_at, author_name, category_name')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL');

        if ($categorySlug !== null) {
            $q->where('LOWER(category_name) =', strtolower(str_replace('-', ' ', $categorySlug)));
        }

        $posts = $q->orderBy('published_at', 'DESC')->limit(50)->get()->getResultArray();

        $siteName  = esc($this->site['site_name'], 'xml');
        $siteTitle = esc($this->site['site_title'] ?? $this->site['site_name'], 'xml');
        $siteDesc  = esc($this->site['site_desc'] ?? '', 'xml');
        $feedUrl   = $base . 'rss' . ($categorySlug ? '/' . $categorySlug : '') . '.xml';

        $xml  = '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
        $xml .= '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">' . "\n";
        $xml .= "<channel>\n";
        $xml .= "  <title>{$siteTitle}</title>\n";
        $xml .= '  <link>' . esc($base, 'xml') . '</link>' . "\n";
        $xml .= "  <description>{$siteDesc}</description>\n";
        $xml .= "  <language>id</language>\n";
        $xml .= '  <atom:link href="' . esc($feedUrl, 'xml') . '" rel="self" type="application/rss+xml" />' . "\n";
        $xml .= '  <lastBuildDate>' . date('r') . "</lastBuildDate>\n";

        foreach ($posts as $p) {
            $catSlug = url_title($p['category_name'] ?? 'berita', '-', true);
            $url     = $base . $catSlug . '/' . $p['slug'];
            $pubDate = date('r', strtotime($p['published_at']));
            $desc    = strip_tags($p['excerpt'] ?: mb_substr(strip_tags($p['content']), 0, 300));

            $xml .= "  <item>\n";
            $xml .= '    <title>' . esc($p['title'], 'xml') . '</title>' . "\n";
            $xml .= '    <link>' . esc($url, 'xml') . '</link>' . "\n";
            $xml .= '    <guid isPermaLink="true">' . esc($url, 'xml') . '</guid>' . "\n";
            $xml .= '    <pubDate>' . $pubDate . "</pubDate>\n";
            $xml .= '    <description>' . esc($desc, 'xml') . '</description>' . "\n";
            $xml .= '    <author>' . esc($p['author_name'] ?? '', 'xml') . '</author>' . "\n";
            $xml .= '    <category>' . esc($p['category_name'] ?? '', 'xml') . '</category>' . "\n";

            if (! empty($p['image'])) {
                $imgUrl = base_url('storage/' . ltrim($p['image'], '/'));
                $xml .= '    <media:content url="' . esc($imgUrl, 'xml') . '" medium="image" />' . "\n";
                $xml .= '    <enclosure url="' . esc($imgUrl, 'xml') . '" type="image/jpeg" length="0" />' . "\n";
            }

            $xml .= "  </item>\n";
        }

        $xml .= "</channel>\n</rss>";

        return $this->response->setHeader('Content-Type', 'application/rss+xml; charset=utf-8')->setBody($xml);
    }
}
