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

            $data = [
                'headline' => $db->table('posts')->where('site_id', $siteId)->where('status', 'publish')->where('is_headline', 1)->where('deleted_at IS NULL')->orderBy('published_at', 'DESC')->limit(5)->get()->getResultArray(),
                'featured' => $db->table('posts')->where('site_id', $siteId)->where('status', 'publish')->where('is_featured', 1)->where('deleted_at IS NULL')->orderBy('published_at', 'DESC')->limit(6)->get()->getResultArray(),
                'recent'   => $db->table('posts')->where('site_id', $siteId)->where('status', 'publish')->where('deleted_at IS NULL')->orderBy('published_at', 'DESC')->limit(12)->get()->getResultArray(),
                'popular'  => $db->table('posts')->where('site_id', $siteId)->where('status', 'publish')->where('deleted_at IS NULL')->orderBy('view_count', 'DESC')->limit(5)->get()->getResultArray(),
            ];
        }

        return $this->render('home', $data);
    }
}
