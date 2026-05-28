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
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit(4)->get()->getResultArray();

        $popular = $db->table('posts')
            ->where('site_id', $this->site['site_id'])
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->orderBy('view_count', 'DESC')
            ->limit(5)->get()->getResultArray();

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
            return $this->render('video', [
                'post'      => $post,
                'popular'   => $popular,
                'seo_title' => $post['meta_title'] ?: $post['title'],
                'seo_desc'  => $post['meta_desc']  ?: $post['excerpt'],
                'seo_image' => $post['image'] ? storage_url($post['image']) : null,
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

        return $this->render('single', [
            'post'          => $post,
            'related'       => $related,
            'popular'       => $popular,
            'comments'      => $comments['data'],
            'comment_count' => $commentCount,
            'seo_title'     => $post['meta_title']   ?: $post['title'],
            'seo_desc'      => $post['meta_desc']    ?: $post['excerpt'],
            'seo_keywords'  => $post['meta_keyword'] ?: null,
            'seo_image'     => $post['image'] ? base_url('storage/' . $post['image']) : null,
        ]);
    }
}
