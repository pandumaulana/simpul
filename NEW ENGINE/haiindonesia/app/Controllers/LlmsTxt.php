<?php

namespace App\Controllers;

use App\Models\CategoryModel;

class LlmsTxt extends BaseController
{
    public function index(): \CodeIgniter\HTTP\Response
    {
        $domain   = $this->site['site_domain'] ?? '';
        $base     = 'https://' . $domain;
        $name     = $this->site['site_name']    ?? $domain;
        $tagline  = $this->site['site_tagline'] ?? '';
        $desc     = $this->site['site_desc']    ?? '';

        // Categories
        $catModel  = new CategoryModel();
        $cats      = $catModel->where('site_id', $this->site['site_id'])
                              ->where('status', 'active')
                              ->orderBy('name', 'ASC')
                              ->findAll();

        // Recent articles with category slug
        $db      = \Config\Database::connect();
        $recents = $db->table('posts p')
            ->select('p.title, p.slug, p.excerpt, c.slug AS category_slug')
            ->join('categories c', 'c.category_id = p.category_id', 'left')
            ->where('p.site_id', $this->site['site_id'])
            ->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->orderBy('p.published_at', 'DESC')
            ->limit(20)->get()->getResultArray();

        $lines   = [];
        $lines[] = "# {$name}";
        $lines[] = '';
        if ($tagline) {
            $lines[] = "> {$tagline}";
            $lines[] = '';
        }
        if ($desc) {
            $lines[] = $desc;
            $lines[] = '';
        }
        $lines[] = "Situs berita Indonesia yang menyajikan informasi terkini, terpercaya, dan mendalam.";
        $lines[] = '';

        if (!empty($cats)) {
            $lines[] = '## Kategori';
            $lines[] = '';
            foreach ($cats as $cat) {
                $catDesc = $cat['description'] ?? '';
                $line    = "- [{$cat['name']}]({$base}/{$cat['slug']})";
                if ($catDesc) {
                    $line .= ': ' . trim(strip_tags($catDesc));
                }
                $lines[] = $line;
            }
            $lines[] = '';
        }

        if (!empty($recents)) {
            $lines[] = '## Artikel Terbaru';
            $lines[] = '';
            foreach ($recents as $r) {
                $url     = $base . '/' . ($r['category_slug'] ? $r['category_slug'] . '/' : '') . $r['slug'];
                $excerpt = $r['excerpt'] ? ': ' . trim(strip_tags($r['excerpt'])) : '';
                $lines[] = "- [{$r['title']}]({$url}){$excerpt}";
            }
            $lines[] = '';
        }

        $lines[] = '## Halaman Penting';
        $lines[] = '';
        $lines[] = "- [Beranda]({$base}/)";
        $lines[] = "- [Sitemap XML]({$base}/sitemap.xml)";
        $lines[] = "- [RSS Feed]({$base}/rss.xml)";
        $lines[] = '';

        $body = implode("\n", $lines);

        return $this->response
            ->setStatusCode(200)
            ->setHeader('Content-Type', 'text/plain; charset=UTF-8')
            ->setBody($body);
    }
}
