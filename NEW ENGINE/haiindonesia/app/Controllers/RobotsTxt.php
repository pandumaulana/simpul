<?php

namespace App\Controllers;

class RobotsTxt extends BaseController
{
    public function index(): \CodeIgniter\HTTP\Response
    {
        $domain   = $this->site['site_domain'] ?? '';
        $protocol = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';

        $body  = "User-agent: *\n";
        $body .= "Disallow: /admin\n";
        $body .= "Disallow: /api/\n";
        $body .= "Disallow: /writable/\n";
        $body .= "Disallow: /search?\n";
        $body .= "Disallow: /tag/*/page/\n";
        $body .= "Disallow: /?page=\n";
        $body .= "\n";
        $body .= "# AI crawlers — izinkan untuk GEO\n";
        $body .= "User-agent: GPTBot\n";
        $body .= "Allow: /\n";
        $body .= "\n";
        $body .= "User-agent: ClaudeBot\n";
        $body .= "Allow: /\n";
        $body .= "\n";
        $body .= "User-agent: PerplexityBot\n";
        $body .= "Allow: /\n";
        $body .= "\n";
        $body .= "User-agent: Googlebot-Extended\n";
        $body .= "Allow: /\n";
        $body .= "\n";
        $body .= "# Sitemap\n";
        $body .= "Sitemap: {$protocol}://{$domain}/sitemap.xml\n";

        return $this->response
            ->setStatusCode(200)
            ->setHeader('Content-Type', 'text/plain; charset=UTF-8')
            ->setBody($body);
    }
}
