<?php

namespace App\Controllers;

use App\Libraries\FlatCache;

class Home extends BaseController
{
    public function index(): string
    {
        $cache = new FlatCache();
        $data  = $cache->readHome($this->site['site_domain']);

        if (! $data) {
            $db     = \Config\Database::connect();
            $siteId = $this->site['site_id'];

            $select = 'posts.*, COALESCE(posts.category_name, c.name) AS category_name';

            $data = [
                'headline' => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.is_headline', 1)->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(5)->get()->getResultArray(),
                'featured' => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.is_featured', 1)->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(6)->get()->getResultArray(),
                'recent'      => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(10)->get()->getResultArray(),
                'recent_more' => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(10, 10)->get()->getResultArray(),
                'popular'  => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.deleted_at IS NULL')->orderBy('posts.view_count', 'DESC')->limit(5)->get()->getResultArray(),
                'foto'       => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'gallery')->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(6)->get()->getResultArray(),
                'video'      => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'video')->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(10)->get()->getResultArray(),
                'teknologi'  => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.category_id', 5)->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(4)->get()->getResultArray(),
                'gayahidup'  => $db->table('posts')->select($select)->join('categories c', 'c.category_id = posts.category_id', 'left')->where('posts.site_id', $siteId)->where('posts.status', 'publish')->where('posts.type', 'konten')->where('posts.category_id', 7)->where('posts.deleted_at IS NULL')->orderBy('posts.published_at', 'DESC')->limit(4)->get()->getResultArray(),
            ];
        }

        $data['is_home'] = true;
        return $this->render('home', $data);
    }
}
