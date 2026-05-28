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
            $catModel = new CategoryModel();
            $category = $catModel->where('site_id', $this->site['site_id'])
                                 ->where('slug', $categorySlug)
                                 ->first();

            if (! $category) {
                throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
            }

            $db    = \Config\Database::connect();
            $limit = 12;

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
