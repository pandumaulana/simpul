<?php

namespace App\Controllers;

class Gallery extends BaseController
{
    public function index(): string
    {
        $page  = max(1, (int) ($this->request->getGet('page') ?? 1));
        $limit = 12;
        $db    = \Config\Database::connect();
        $siteId = $this->site['site_id'];

        $posts = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('type', 'gallery')
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit($limit, ($page - 1) * $limit)
            ->get()->getResultArray();

        $total = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('type', 'gallery')
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->countAllResults();

        return $this->render('gallery_list', [
            'posts'     => $posts,
            'total'     => $total,
            'page'      => $page,
            'limit'     => $limit,
            'seo_title' => 'Berita Foto — ' . $this->site['site_name'],
            'seo_desc'  => 'Kumpulan berita foto terbaru dari ' . $this->site['site_name'],
        ]);
    }
}
