<?php

namespace App\Controllers;

class Author extends BaseController
{
    public function index(int $userId): string
    {
        $db = \Config\Database::connect();

        $author = $db->table('users u')
            ->select('u.user_id, u.role, ud.full_name, ud.display_name, ud.bio, ud.profile_picture, ud.social_media')
            ->join('user_details ud', 'ud.user_id = u.user_id', 'left')
            ->where('u.user_id', $userId)
            ->where('u.is_active', 1)
            ->where('u.deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $author) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        $author['social_media'] = is_string($author['social_media'])
            ? (json_decode($author['social_media'], true) ?? [])
            : ($author['social_media'] ?? []);

        $page    = max(1, (int) ($this->request->getGet('page') ?? 1));
        $limit   = 10;

        $posts = $db->table('posts')
            ->where('site_id', $this->site['site_id'])
            ->where('author_id', $userId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->orderBy('published_at', 'DESC')
            ->limit($limit, ($page - 1) * $limit)
            ->get()->getResultArray();

        $total = $db->table('posts')
            ->where('site_id', $this->site['site_id'])
            ->where('author_id', $userId)
            ->where('status', 'publish')
            ->where('type', 'konten')
            ->where('deleted_at IS NULL')
            ->countAllResults();

        $name = $author['full_name'] ?: $author['display_name'] ?: 'Author';

        return $this->render('author', [
            'author'     => $author,
            'posts'      => $posts,
            'total'      => $total,
            'page'       => $page,
            'perPage'    => $limit,
            'seo_title'  => $name . ' — ' . ($this->site['site_name'] ?? ''),
            'seo_desc'   => $author['bio'] ?: 'Artikel oleh ' . $name,
            'seo_image'  => $author['profile_picture'] ? base_url('storage/' . $author['profile_picture']) : null,
        ]);
    }
}
