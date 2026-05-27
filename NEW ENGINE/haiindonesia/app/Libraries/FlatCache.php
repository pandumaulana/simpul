<?php

namespace App\Libraries;

use App\Models\PostModel;
use App\Models\SiteModel;

class FlatCache
{
    private string $basePath;

    public function __construct()
    {
        $this->basePath = rtrim(env('FLAT_CACHE_PATH', WRITEPATH . 'flat-cache'), '/');
    }

    public function generatePost(int $siteId, int $postId): bool
    {
        $siteModel = new SiteModel();
        $site      = $siteModel->find($siteId);
        if (! $site) {
            return false;
        }

        $postModel = new PostModel();
        $post      = $postModel->where('site_id', $siteId)->find($postId);
        if (! $post) {
            return false;
        }

        $post['tag_ids'] = $postModel->getTagIds($postId);

        $dir = $this->basePath . '/' . $site['site_domain'] . '/single-content';
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        $dateStr  = date('Y-m-d', strtotime($post['published_at'] ?? $post['created_at']));
        $filename = $dir . '/' . $dateStr . '-' . $post['slug'] . '.json';

        return file_put_contents($filename, json_encode($post, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) !== false;
    }

    public function generateHome(int $siteId): bool
    {
        $siteModel = new SiteModel();
        $site      = $siteModel->find($siteId);
        if (! $site) {
            return false;
        }

        $postModel = new PostModel();
        $db        = \Config\Database::connect();

        $headline = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('is_headline', 1)
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(5)->get()->getResultArray();

        $featured = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('is_featured', 1)
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(6)->get()->getResultArray();

        $recent = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(10)->get()->getResultArray();

        $popular = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->orderBy('view_count', 'DESC')
            ->limit(5)->get()->getResultArray();

        $data = [
            'site_id'      => $siteId,
            'headline'     => $headline,
            'featured'     => $featured,
            'recent'       => $recent,
            'popular'      => $popular,
            'generated_at' => date('Y-m-d H:i:s'),
        ];

        $dir = $this->basePath . '/' . $site['site_domain'];
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        return file_put_contents($dir . '/home.json', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)) !== false;
    }

    public function deletePost(int $siteId, string $slug): void
    {
        $siteModel = new SiteModel();
        $site      = $siteModel->find($siteId);
        if (! $site) {
            return;
        }

        $pattern = $this->basePath . '/' . $site['site_domain'] . '/single-content/*-' . $slug . '.json';
        foreach (glob($pattern) as $file) {
            @unlink($file);
        }
    }

    // ── Read methods for site frontend ────────────────────────────

    public function readHome(string $domain): ?array
    {
        $file = $this->basePath . '/' . $domain . '/home.json';
        return $this->readJson($file);
    }

    public function readSingle(string $domain, string $slug): ?array
    {
        $pattern = $this->basePath . '/' . $domain . '/single-content/*-' . $slug . '.json';
        $files   = glob($pattern);
        if (! $files) {
            return null;
        }
        return $this->readJson($files[0]);
    }

    public function readNetwork(): ?array
    {
        $file = $this->basePath . '/network.json';
        return $this->readJson($file);
    }

    public function readCategory(string $domain, string $slug): ?array
    {
        $file = $this->basePath . '/' . $domain . '/category-' . $slug . '.json';
        return $this->readJson($file);
    }

    public function generateNetwork(): bool
    {
        $siteModel = new SiteModel();
        $sites     = $siteModel->where('site_status', 'active')->findAll();

        $network = array_map(fn($s) => [
            'site_id'     => $s['site_id'],
            'site_name'   => $s['site_name'],
            'site_domain' => $s['site_domain'],
            'site_color'  => $s['site_color'],
        ], $sites);

        if (! is_dir($this->basePath)) {
            mkdir($this->basePath, 0755, true);
        }

        return file_put_contents(
            $this->basePath . '/network.json',
            json_encode($network, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
        ) !== false;
    }

    public function generateCategory(int $siteId, string $categorySlug): bool
    {
        $siteModel = new SiteModel();
        $site      = $siteModel->find($siteId);
        if (! $site) {
            return false;
        }

        $db   = \Config\Database::connect();
        $cat  = $db->table('categories')
            ->where('site_id', $siteId)
            ->where('slug', $categorySlug)
            ->where('deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $cat) {
            return false;
        }

        $posts = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('category_id', $cat['category_id'])
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(20)->get()->getResultArray();

        $data = [
            'category'     => $cat,
            'posts'        => $posts,
            'generated_at' => date('Y-m-d H:i:s'),
        ];

        $dir = $this->basePath . '/' . $site['site_domain'];
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        return file_put_contents(
            $dir . '/category-' . $categorySlug . '.json',
            json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT)
        ) !== false;
    }

    private function readJson(string $path): ?array
    {
        if (! file_exists($path)) {
            return null;
        }
        $data = json_decode(file_get_contents($path), true);
        return is_array($data) ? $data : null;
    }
}
