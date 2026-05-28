<?php

namespace App\Controllers\Api\Public;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Public API v1 — Posts
 *
 * All endpoints are read-only, unauthenticated, site-scoped by domain.
 * Response envelope: { "data": ..., "meta": { "site": "domain", ... } }
 */
class PostsController extends Controller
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

    /** GET /api/v1/posts */
    public function index(): ResponseInterface
    {
        $siteId  = (int) $this->site['site_id'];
        $db      = \Config\Database::connect();
        $req     = $this->request;

        $page     = max(1, (int) ($req->getGet('page') ?? 1));
        $perPage  = min(50, max(1, (int) ($req->getGet('per_page') ?? 12)));
        $q        = trim($req->getGet('q') ?? '');
        $category = trim($req->getGet('category') ?? '');
        $tag      = trim($req->getGet('tag') ?? '');
        $type     = trim($req->getGet('type') ?? 'konten');
        $headline = $req->getGet('headline');
        $featured = $req->getGet('featured');

        $cols = 'post_id, title, slug, excerpt, image, author_name, category_name,
                 tag_list, type, status, published_at, is_headline, is_featured, is_indepth,
                 view_count';

        $build = fn() => $db->table('posts')
            ->select($cols)
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->where('type', $type ?: 'konten');

        $base = $build();
        if ($q)        { $base->like('title', $q); }
        if ($category) {
            $cat = $db->table('categories')->select('category_id')
                ->where('site_id', $siteId)->where('slug', $category)
                ->get()->getRowArray();
            if ($cat) { $base->where('category_id', $cat['category_id']); }
        }
        if ($tag) {
            $tagRow = $db->table('tags')->select('tag_id')
                ->where('site_id', $siteId)->where('slug', $tag)
                ->get()->getRowArray();
            if ($tagRow) {
                $ids = $db->table('post_tags')->select('post_id')
                    ->where('tag_id', $tagRow['tag_id'])->get()->getResultArray();
                $postIds = array_column($ids, 'post_id');
                if ($postIds) { $base->whereIn('post_id', $postIds); }
                else           { return $this->json([], 0, $page, $perPage); }
            }
        }
        if ($headline !== null) { $base->where('is_headline', (int)(bool)$headline); }
        if ($featured !== null) { $base->where('is_featured', (int)(bool)$featured); }

        $total = (clone $base)->countAllResults(false);
        $posts = (clone $base)->orderBy('published_at', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()->getResultArray();

        foreach ($posts as &$p) {
            $p = $this->formatPost($p);
        }

        return $this->json($posts, $total, $page, $perPage);
    }

    /** GET /api/v1/posts/{slug} */
    public function show(string $slug): ResponseInterface
    {
        $siteId = (int) $this->site['site_id'];
        $db     = \Config\Database::connect();

        $post = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('slug', $slug)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $post) {
            return $this->response->setStatusCode(404)
                ->setJSON(['error' => 'not_found', 'message' => 'Post not found']);
        }

        // Increment view count asynchronously (best-effort)
        $db->table('posts')->where('post_id', $post['post_id'])
            ->set('view_count', 'view_count + 1', false)->update();

        // Tags
        $tags = $db->table('tags t')
            ->join('post_tags pt', 'pt.tag_id = t.tag_id')
            ->where('pt.post_id', $post['post_id'])
            ->select('t.tag_id, t.name, t.slug')
            ->get()->getResultArray();

        // Related posts (same category, exclude self)
        $related = [];
        if ($post['category_id']) {
            $related = $db->table('posts')
                ->select('post_id, title, slug, excerpt, image, author_name, category_name, published_at')
                ->where('site_id', $siteId)
                ->where('category_id', $post['category_id'])
                ->where('post_id !=', $post['post_id'])
                ->where('status', 'publish')
                ->where('deleted_at IS NULL')
                ->orderBy('published_at', 'DESC')
                ->limit(5)
                ->get()->getResultArray();

            foreach ($related as &$r) {
                $r = $this->formatPost($r);
            }
        }

        $post = $this->formatPost($post, true);
        $post['tags']    = $tags;
        $post['related'] = $related;

        return $this->response
            ->setHeader('Content-Type', 'application/json; charset=utf-8')
            ->setJSON([
                'data' => $post,
                'meta' => ['site' => $this->site['site_domain']],
            ]);
    }

    // ── Helpers ────────────────────────────────────────────────────────────

    private function formatPost(array $p, bool $full = false): array
    {
        $base = $this->site['site_domain'];
        $slug = $p['slug'] ?? '';
        $cat  = $p['category_name'] ?? '';
        $catSlug = $cat ? strtolower(preg_replace('/[^a-z0-9]+/i', '-', $cat)) : 'berita';

        $out = [
            'id'            => (int) $p['post_id'],
            'title'         => $p['title'],
            'slug'          => $slug,
            'excerpt'       => $p['excerpt'] ?? null,
            'image'         => $p['image'] ? (storage_url($p['image'])) : null,
            'author'        => $p['author_name'] ?? null,
            'category'      => $cat ?: null,
            'tags'          => $p['tag_list'] ? explode(', ', $p['tag_list']) : [],
            'type'          => $p['type'] ?? 'konten',
            'published_at'  => $p['published_at'] ?? null,
            'is_headline'   => (bool) ($p['is_headline'] ?? false),
            'is_featured'   => (bool) ($p['is_featured'] ?? false),
            'url'           => "https://{$base}/{$catSlug}/{$slug}",
        ];

        if ($full) {
            $out['content']     = $p['content'] ?? null;
            $out['view_count']  = (int) ($p['view_count'] ?? 0);
            $out['meta_title']  = $p['meta_title'] ?? null;
            $out['meta_desc']   = $p['meta_desc'] ?? null;
            $out['amp_url']     = "https://{$base}/amp/{$slug}";
        }

        return $out;
    }

    private function json(array $data, int $total, int $page, int $perPage): ResponseInterface
    {
        $lastPage = $total > 0 ? (int) ceil($total / $perPage) : 1;
        return $this->response
            ->setHeader('Content-Type', 'application/json; charset=utf-8')
            ->setJSON([
                'data' => $data,
                'meta' => [
                    'site'      => $this->site['site_domain'],
                    'total'     => $total,
                    'page'      => $page,
                    'per_page'  => $perPage,
                    'last_page' => $lastPage,
                ],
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
