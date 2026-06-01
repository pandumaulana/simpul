<?php

namespace App\Controllers;

use App\Libraries\FlatCache;
use App\Models\CommentModel;
use App\Models\PostModel;

class Single extends BaseController
{
    public function index(string $categorySlug, string $postSlug): string
    {
        $cache = new FlatCache();
        $post  = $cache->readSingle($this->site['site_domain'], $postSlug);

        if (! $post) {
            $db   = \Config\Database::connect();
            $post = $db->table('posts')
                ->where('site_id', $this->site['site_id'])
                ->where('slug', $postSlug)
                ->where('status', 'publish')
                ->where('deleted_at IS NULL')
                ->get()->getRowArray();

            if (! $post) {
                throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
            }
        }

        // Increment view count async (fire-and-forget)
        $db = \Config\Database::connect();
        $db->table('posts')->where('post_id', $post['post_id'])->set('view_count', 'view_count + 1', false)->update();

        // Related posts (same category, exclude current)
        $db      = \Config\Database::connect();
        $related = $db->table('posts')
            ->where('site_id', $this->site['site_id'])
            ->where('category_id', $post['category_id'])
            ->where('post_id !=', $post['post_id'])
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(4)->get()->getResultArray();

        $popular = $db->table('posts')
            ->where('site_id', $this->site['site_id'])
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->orderBy('view_count', 'DESC')
            ->limit(5)->get()->getResultArray();

        // Baca Juga — tag-based first, then category fallback
        $bacaJuga = [];
        $tagIds   = $db->table('post_tags')
            ->select('tag_id')
            ->where('post_id', $post['post_id'])
            ->get()->getResultArray();

        if (!empty($tagIds)) {
            $tagIdList = array_column($tagIds, 'tag_id');
            $bacaJuga  = $db->table('posts p')
                ->select('p.post_id, p.title, p.slug, p.image, p.category_name, p.published_at')
                ->join('post_tags pt', 'pt.post_id = p.post_id')
                ->whereIn('pt.tag_id', $tagIdList)
                ->where('p.post_id !=', $post['post_id'])
                ->where('p.site_id', $this->site['site_id'])
                ->where('p.status', 'publish')
                ->where('p.deleted_at IS NULL')
                ->groupBy('p.post_id')
                ->orderBy('p.published_at', 'DESC')
                ->limit(2)->get()->getResultArray();
        }

        if (count($bacaJuga) < 2) {
            $excludeIds   = array_column($bacaJuga, 'post_id');
            $excludeIds[] = $post['post_id'];
            $fromCat = $db->table('posts')
                ->select('post_id, title, slug, image, category_name, published_at')
                ->where('site_id', $this->site['site_id'])
                ->where('category_id', $post['category_id'])
                ->whereNotIn('post_id', $excludeIds)
                ->where('status', 'publish')
                ->where('deleted_at IS NULL')
                ->orderBy('published_at', 'DESC')
                ->limit(2 - count($bacaJuga))->get()->getResultArray();
            $bacaJuga = array_merge($bacaJuga, $fromCat);
        }

        $type = $post['type'] ?? 'konten';

        // Static pages — no comments, no related
        if ($type === 'halaman') {
            return $this->render('halaman', [
                'post'        => $post,
                'seo_title'   => $post['meta_title']   ?: $post['title'],
                'seo_desc'    => $post['meta_desc']    ?: $post['excerpt'],
                'seo_keywords'=> $post['meta_keyword'] ?: null,
                'seo_image'   => $post['image'] ? base_url('storage/' . $post['image']) : null,
            ]);
        }

        // Gallery — photo grid
        if ($type === 'gallery') {
            $items = [];
            try { $items = json_decode($post['content'] ?? '[]', true) ?: []; } catch (\Throwable $e) {}
            return $this->render('gallery', [
                'post'      => $post,
                'items'     => $items,
                'popular'   => $popular,
                'seo_title' => $post['meta_title'] ?: $post['title'],
                'seo_desc'  => $post['meta_desc']  ?: $post['excerpt'],
                'seo_image' => !empty($items[0]['image']) ? storage_url($items[0]['image']) : null,
            ]);
        }

        // Video — embed
        if ($type === 'video') {
            // Fallback thumbnail: custom image → YouTube auto-thumb → null (layout uses og-default)
            $videoSeoImage = null;
            if ($post['image']) {
                $videoSeoImage = storage_url($post['image']);
            } elseif (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $post['content'] ?? '', $ytm)) {
                $videoSeoImage = 'https://img.youtube.com/vi/' . $ytm[1] . '/maxresdefault.jpg';
            }
            return $this->render('video', [
                'post'      => $post,
                'popular'   => $popular,
                'seo_title' => $post['meta_title'] ?: $post['title'],
                'seo_desc'  => $post['meta_desc']  ?: $post['excerpt'],
                'seo_image' => $videoSeoImage,
            ]);
        }

        // E-paper — PDF viewer
        if ($type === 'epaper') {
            return $this->render('epaper', [
                'post'      => $post,
                'seo_title' => $post['meta_title'] ?: $post['title'],
                'seo_desc'  => $post['meta_desc']  ?: $post['excerpt'],
                'seo_image' => $post['image'] ? storage_url($post['image']) : null,
            ]);
        }

        // Default: artikel (konten)
        $commentModel = new CommentModel();
        $comments     = $commentModel->listApprovedForPost((int) $post['post_id'], 1, 30);
        $commentCount = (int) ($post['comment_count'] ?? $comments['total']);

        $authorDetail = $db->table('user_details')
            ->select('full_name, display_name, bio, profile_picture, social_media')
            ->where('user_id', $post['author_id'])
            ->get()->getRowArray();

        if ($authorDetail) {
            $authorDetail['social_media'] = is_string($authorDetail['social_media'])
                ? (json_decode($authorDetail['social_media'], true) ?? [])
                : ($authorDetail['social_media'] ?? []);
        }

        return $this->render('single', [
            'post'          => $post,
            'related'       => $related,
            'popular'       => $popular,
            'baca_juga'     => $bacaJuga,
            'author_detail' => $authorDetail ?? null,
            'comments'      => $comments['data'],
            'comment_count' => $commentCount,
            'category_slug' => $categorySlug,
            'seo_title'     => $post['meta_title']   ?: $post['title'],
            'seo_desc'      => $post['meta_desc']    ?: $post['excerpt'],
            'seo_keywords'  => $post['meta_keyword'] ?: null,
            'seo_image'     => $post['image'] ? base_url('storage/' . $post['image']) : null,
        ]);
    }
}
