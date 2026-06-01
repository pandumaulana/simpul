<?php

namespace App\Controllers;

class Search extends BaseController
{
    public function index(): string
    {
        $q      = trim($this->request->getGet('q') ?? '');
        $page   = max(1, (int) ($this->request->getGet('page') ?? 1));
        $limit  = 12;
        $posts  = [];
        $total  = 0;

        if ($q !== '') {
            $db    = \Config\Database::connect();
            $siteId = $this->site['site_id'];

            $base = $db->table('posts')
                ->where('site_id', $siteId)
                ->where('status', 'publish')
                ->where('type', 'konten')
                ->where('deleted_at IS NULL')
                ->groupStart()
                    ->like('title', $q)
                    ->orLike('excerpt', $q)
                ->groupEnd();

            $total = (clone $base)->countAllResults();
            $posts = $db->table('posts')
                ->where('site_id', $siteId)
                ->where('status', 'publish')
                ->where('type', 'konten')
                ->where('deleted_at IS NULL')
                ->groupStart()
                    ->like('title', $q)
                    ->orLike('excerpt', $q)
                ->groupEnd()
                ->orderBy('published_at', 'DESC')
                ->limit($limit, ($page - 1) * $limit)
                ->get()->getResultArray();
        }

        return $this->render('search', compact('q', 'posts', 'total', 'page', 'limit'));
    }
}
