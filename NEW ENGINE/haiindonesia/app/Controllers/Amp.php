<?php

namespace App\Controllers;

use App\Models\SiteModel;
use CodeIgniter\Controller;

class Amp extends Controller
{
    private array $site = [];

    public function index(string $slug): string
    {
        $this->resolveSite();

        $db   = \Config\Database::connect();
        $post = $db->table('posts')
            ->where('site_id', $this->site['site_id'])
            ->where('slug', $slug)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $post) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        // Build canonical URL: /category-slug/post-slug
        helper('url');
        $catSlug   = url_title($post['category_name'] ?? 'berita', '-', true);
        $canonical = 'https://' . $this->site['site_domain'] . '/' . $catSlug . '/' . $post['slug'];

        $post['content_amp'] = self::sanitizeForAmp($post['content'] ?? '', $this->site['site_domain']);

        $this->response->setHeader('Content-Type', 'text/html; charset=utf-8');

        return view('amp', [
            'site'      => $this->site,
            'post'      => $post,
            'canonical' => $canonical,
        ]);
    }

    private function resolveSite(): void
    {
        $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost')[0]);

        $siteModel = new SiteModel();
        $site      = $siteModel->findByDomain($host)
                  ?? $siteModel->where('site_status', 'active')->first();

        if (! $site) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        $this->site = $site;
    }

    /**
     * Convert HTML content to AMP-valid HTML.
     * - Removes script/style/iframe/form tags
     * - Converts <img> to <amp-img layout="responsive">
     * - Strips event handler attributes
     */
    public static function sanitizeForAmp(string $html, string $domain = ''): string
    {
        if (! $html) {
            return '';
        }

        // Strip disallowed block elements
        $html = preg_replace('/<script\b[^>]*>.*?<\/script>/is', '', $html);
        $html = preg_replace('/<style\b[^>]*>.*?<\/style>/is', '', $html);
        $html = preg_replace('/<iframe\b[^>]*>.*?<\/iframe>/is', '', $html);
        $html = preg_replace('/<form\b[^>]*>.*?<\/form>/is', '', $html);
        $html = preg_replace('/<link\b[^>]*>/i', '', $html);

        // Strip inline event handlers (on*)
        $html = preg_replace('/\s+on\w+="[^"]*"/i', '', $html);
        $html = preg_replace("/\s+on\w+='[^']*'/i", '', $html);

        // Convert <img> to <amp-img>
        $html = preg_replace_callback(
            '/<img\b([^>]*)>/i',
            static function (array $m) use ($domain): string {
                $attrs = $m[1];

                // Extract known attributes
                $src = '';
                if (preg_match('/\bsrc=["\']([^"\']+)["\']/i', $attrs, $ms)) {
                    $src = $ms[1];
                    // Make absolute if relative
                    if ($src && ! preg_match('/^https?:\/\//i', $src)) {
                        $src = 'https://' . $domain . '/' . ltrim($src, '/');
                    }
                }

                $alt = '';
                if (preg_match('/\balt=["\']([^"\']*)["\']?/i', $attrs, $ma)) {
                    $alt = htmlspecialchars($ma[1], ENT_QUOTES | ENT_XML1, 'UTF-8');
                }

                $w = '';
                if (preg_match('/\bwidth=["\']?(\d+)["\']?/i', $attrs, $mw)) {
                    $w = $mw[1];
                }
                $h = '';
                if (preg_match('/\bheight=["\']?(\d+)["\']?/i', $attrs, $mh)) {
                    $h = $mh[1];
                }

                // AMP requires explicit width/height; default to 800×450 for unknowns
                if (! $w) { $w = '800'; }
                if (! $h) { $h = '450'; }

                if (! $src) {
                    return '';
                }

                return sprintf(
                    '<amp-img src="%s" alt="%s" width="%s" height="%s" layout="responsive"></amp-img>',
                    htmlspecialchars($src, ENT_QUOTES | ENT_XML1, 'UTF-8'),
                    $alt,
                    $w,
                    $h
                );
            },
            $html
        );

        return $html;
    }
}
