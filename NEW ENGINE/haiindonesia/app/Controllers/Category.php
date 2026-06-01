<?php

namespace App\Controllers;

use App\Libraries\FlatCache;
use App\Models\CategoryModel;

class Category extends BaseController
{
    public function index(string $categorySlug): string
    {
        $page = max(1, (int) ($this->request->getGet('page') ?? 1));
        $cache = new FlatCache();
        $data  = ($page === 1) ? $cache->readCategory($this->site['site_domain'], $categorySlug) : null;

        if (! $data) {
            $db       = \Config\Database::connect();

            // Indeks semua berita di /berita
            if ($categorySlug === 'berita') {
                $limit = 10;
                $posts = $db->table('posts')
                    ->where('site_id', $this->site['site_id'])
                    ->where('status', 'publish')
                    ->where('type', 'konten')
                    ->where('deleted_at IS NULL')
                    ->orderBy('published_at', 'DESC')
                    ->limit($limit, ($page - 1) * $limit)
                    ->get()->getResultArray();

                $total = $db->table('posts')
                    ->where('site_id', $this->site['site_id'])
                    ->where('status', 'publish')
                    ->where('type', 'konten')
                    ->where('deleted_at IS NULL')
                    ->countAllResults();

                $popular = $db->table('posts')
                    ->where('site_id', $this->site['site_id'])
                    ->where('status', 'publish')
                    ->where('type', 'konten')
                    ->where('deleted_at IS NULL')
                    ->orderBy('view_count', 'DESC')
                    ->limit(5)->get()->getResultArray();

                return $this->render('category', [
                    'category' => ['name' => 'Semua Berita', 'slug' => 'berita', 'description' => null],
                    'posts'    => $posts,
                    'total'    => $total,
                    'page'     => $page,
                    'perPage'  => $limit,
                    'popular'  => $popular,
                    'seo_title'   => 'Semua Berita — ' . ($this->site['site_name'] ?? ''),
                    'seo_desc'    => 'Kumpulan berita terbaru dan terkini.',
                ]);
            }

            $catModel = new CategoryModel();
            $category = $catModel->where('site_id', $this->site['site_id'])
                                 ->where('slug', $categorySlug)
                                 ->first();

            if (! $category) {
                // Fall back: check if it's a static page (type='halaman')
                $halamanPost = $db->table('posts')
                    ->where('site_id', $this->site['site_id'])
                    ->where('slug', $categorySlug)
                    ->where('type', 'halaman')
                    ->where('status', 'publish')
                    ->where('deleted_at IS NULL')
                    ->get()->getRowArray();

                if ($halamanPost) {
                    return $this->render('halaman', [
                        'post'         => $halamanPost,
                        'seo_title'    => $halamanPost['meta_title']   ?: $halamanPost['title'],
                        'seo_desc'     => $halamanPost['meta_desc']    ?: $halamanPost['excerpt'],
                        'seo_keywords' => $halamanPost['meta_keyword'] ?: null,
                        'seo_image'    => $halamanPost['image'] ? base_url('storage/' . $halamanPost['image']) : null,
                    ]);
                }

                throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
            }

            $limit = 10;

            $posts = $db->table('posts')
                ->where('site_id', $this->site['site_id'])
                ->where('category_id', $category['category_id'])
                ->where('status', 'publish')
                ->where('deleted_at IS NULL')
                ->orderBy('published_at', 'DESC')
                ->limit($limit, ($page - 1) * $limit)
                ->get()->getResultArray();

            $total = $db->table('posts')
                ->where('site_id', $this->site['site_id'])
                ->where('category_id', $category['category_id'])
                ->where('status', 'publish')
                ->where('deleted_at IS NULL')
                ->countAllResults();

            $popular = $db->table('posts')
                ->where('site_id', $this->site['site_id'])
                ->where('status', 'publish')
                ->where('type', 'konten')
                ->where('deleted_at IS NULL')
                ->orderBy('view_count', 'DESC')
                ->limit(5)->get()->getResultArray();

            $data = [
                'category' => $category,
                'posts'    => $posts,
                'total'    => $total,
                'page'     => $page,
                'perPage'  => $limit,
                'popular'  => $popular,
            ];
        } else {
            $data['page']    = $page;
            $data['perPage'] = 12;
            $data['total']   = count($data['posts'] ?? []);
            $data['popular'] = [];
        }

        return $this->render('category', $data);
    }
}
