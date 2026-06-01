<?php

namespace App\Controllers;

use App\Models\TagModel;

class Tag extends BaseController
{
    public function index(string $tagSlug): string
    {
        $db     = \Config\Database::connect();
        $siteId = $this->site['site_id'];

        $tag = $db->table('tags')
            ->where('site_id', $siteId)
            ->where('slug', $tagSlug)
            ->get()->getRowArray();

        if (! $tag) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        $page  = max(1, (int) ($this->request->getGet('page') ?? 1));
        $limit = 10;

        $posts = $db->table('posts p')
            ->join('post_tags pt', 'pt.post_id = p.post_id')
            ->where('p.site_id', $siteId)
            ->where('pt.tag_id', $tag['tag_id'])
            ->where('p.status', 'publish')
            ->where('p.type', 'konten')
            ->where('p.deleted_at IS NULL')
            ->orderBy('p.published_at', 'DESC')
            ->limit($limit, ($page - 1) * $limit)
            ->get()->getResultArray();

        $total = $db->table('posts p')
            ->join('post_tags pt', 'pt.post_id = p.post_id')
            ->where('p.site_id', $siteId)
            ->where('pt.tag_id', $tag['tag_id'])
            ->where('p.status', 'publish')
            ->where('p.type', 'konten')
            ->where('p.deleted_at IS NULL')
            ->countAllResults();

        $popular = $db->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->orderBy('view_count', 'DESC')
            ->limit(5)->get()->getResultArray();

        return $this->render('tag', compact('tag', 'posts', 'total', 'page', 'limit', 'popular'));
    }
}
