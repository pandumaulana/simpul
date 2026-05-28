<?php

namespace App\Controllers\Api\Public;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Public API v1 — Categories, Tags, Search
 */
class TaxonomyController extends Controller
{
    private array $site = [];

    public function initController(
        \CodeIgniter\HTTP\RequestInterface $request,
        ResponseInterface $response,
        \Psr\Log\LoggerInterface $logger
    ): void {
        parent::initController($request, $response, $logger);
        $this->site = $this->resolveSite();
    }

    /** GET /api/v1/categories */
    public function categories(): ResponseInterface
    {
        $siteId = (int) $this->site['site_id'];
        $db     = \Config\Database::connect();

        $rows = $db->table('categories')
            ->select('category_id, name, slug, description, post_count, parent_id')
            ->where('site_id', $siteId)
            ->where('status', 'active')
            ->where('deleted_at IS NULL')
            ->orderBy('sort_order', 'ASC')
            ->get()->getResultArray();

        foreach ($rows as &$r) {
            $r['category_id'] = (int) $r['category_id'];
            $r['parent_id']   = $r['parent_id'] ? (int) $r['parent_id'] : null;
            $r['post_count']  = (int) $r['post_count'];
        }

        return $this->json($rows);
    }

    /** GET /api/v1/tags */
    public function tags(): ResponseInterface
    {
        $siteId  = (int) $this->site['site_id'];
        $limit   = min(100, max(1, (int) ($this->request->getGet('limit') ?? 50)));
        $db      = \Config\Database::connect();

        $rows = $db->table('tags')
            ->select('tag_id, name, slug, count')
            ->where('site_id', $siteId)
            ->orderBy('count', 'DESC')
            ->limit($limit)
            ->get()->getResultArray();

        foreach ($rows as &$r) {
            $r['tag_id'] = (int) $r['tag_id'];
            $r['count']  = (int) $r['count'];
        }

        return $this->json($rows);
    }

    /** GET /api/v1/search?q= */
    public function search(): ResponseInterface
    {
        $siteId  = (int) $this->site['site_id'];
        $q       = trim($this->request->getGet('q') ?? '');
        $page    = max(1, (int) ($this->request->getGet('page') ?? 1));
        $perPage = min(50, max(1, (int) ($this->request->getGet('per_page') ?? 12)));
        $db      = \Config\Database::connect();

        if (strlen($q) < 2) {
            return $this->response->setStatusCode(422)
                ->setJSON(['error' => 'query_too_short', 'message' => 'q must be at least 2 characters']);
        }

        $cols = 'post_id, title, slug, excerpt, image, author_name, category_name,
                 tag_list, type, published_at, is_headline, is_featured';

        $base = $db->table('posts')
            ->select($cols)
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->groupStart()
                ->like('title', $q)
                ->orLike('excerpt', $q)
                ->orLike('tag_list', $q)
            ->groupEnd();

        $total = (clone $base)->countAllResults(false);
        $posts = (clone $base)->orderBy('published_at', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()->getResultArray();

        $base64 = $this->site['site_domain'];
        foreach ($posts as &$p) {
            $p = $this->formatPost($p, $base64);
        }

        return $this->response
            ->setHeader('Content-Type', 'application/json; charset=utf-8')
            ->setJSON([
                'data' => $posts,
                'meta' => [
                    'site'      => $this->site['site_domain'],
                    'query'     => $q,
                    'total'     => $total,
                    'page'      => $page,
                    'per_page'  => $perPage,
                    'last_page' => $total > 0 ? (int) ceil($total / $perPage) : 1,
                ],
            ]);
    }

    // ── Helpers ─────────────────────────────────────────────────────────────

    private function formatPost(array $p, string $domain): array
    {
        $slug    = $p['slug'] ?? '';
        $cat     = $p['category_name'] ?? '';
        $catSlug = $cat ? strtolower(preg_replace('/[^a-z0-9]+/i', '-', $cat)) : 'berita';

        return [
            'id'           => (int) $p['post_id'],
            'title'        => $p['title'],
            'slug'         => $slug,
            'excerpt'      => $p['excerpt'] ?? null,
            'image'        => $p['image'] ? storage_url($p['image']) : null,
            'author'       => $p['author_name'] ?? null,
            'category'     => $cat ?: null,
            'tags'         => $p['tag_list'] ? explode(', ', $p['tag_list']) : [],
            'type'         => $p['type'] ?? 'konten',
            'published_at' => $p['published_at'] ?? null,
            'is_headline'  => (bool) ($p['is_headline'] ?? false),
            'is_featured'  => (bool) ($p['is_featured'] ?? false),
            'url'          => "https://{$domain}/{$catSlug}/{$slug}",
        ];
    }

    private function json(array $data): ResponseInterface
    {
        return $this->response
            ->setHeader('Content-Type', 'application/json; charset=utf-8')
            ->setJSON([
                'data' => $data,
                'meta' => ['site' => $this->site['site_domain']],
            ]);
    }

    private function resolveSite(): array
    {
        $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost')[0]);
        $db   = \Config\Database::connect();

        $site = $db->table('sites')->where('site_domain', $host)
            ->where('site_status', 'active')->get()->getRowArray();

        if (! $site) {
            $site = $db->table('sites')->where('site_status', 'active')
                ->get()->getRowArray();
        }

        if (! $site) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        return $site;
    }
}
