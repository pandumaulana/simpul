<?php

namespace App\Controllers;

use App\Libraries\FlatCache;
use App\Models\CategoryModel;

class Category extends BaseController
{
    public function index(string $categorySlug): string
    {
        $cache = new FlatCache();
        $data  = $cache->readCategory($this->site['site_domain'], $categorySlug);

        if (! $data) {
            $catModel = new CategoryModel();
            $category = $catModel->where('site_id', $this->site['site_id'])
                                 ->where('slug', $categorySlug)
                                 ->first();

            if (! $category) {
                throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
            }

            $db    = \Config\Database::connect();
            $page  = (int) ($this->request->getGet('page') ?? 1);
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

            $data = [
                'category' => $category,
                'posts'    => $posts,
                'total'    => $total,
                'page'     => $page,
                'perPage'  => $limit,
            ];
        } else {
            $page  = (int) ($this->request->getGet('page') ?? 1);
            $data['page']    = $page;
            $data['perPage'] = 12;
            $data['total']   = count($data['posts'] ?? []);
        }

        return $this->render('category', $data);
    }
}
