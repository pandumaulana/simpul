<?php

namespace App\Controllers;

class AiTxt extends BaseController
{
    public function index(): \CodeIgniter\HTTP\Response
    {
        $domain  = $this->site['site_domain'] ?? '';
        $base    = 'https://' . $domain;
        $name    = $this->site['site_name'] ?? $domain;

        $body  = "# AI Access Policy for {$name}\n";
        $body .= "# Generated dynamically — {$base}/ai.txt\n";
        $body .= "\n";
        $body .= "User-agent: *\n";
        $body .= "Allow: /\n";
        $body .= "Disallow: /admin\n";
        $body .= "Disallow: /api/\n";
        $body .= "Disallow: /writable/\n";
        $body .= "\n";
        $body .= "# Training\n";
        $body .= "Training: allowed\n";
        $body .= "Attribution: required\n";
        $body .= "\n";
        $body .= "# Commercial use of scraped content requires prior written consent.\n";
        $body .= "# Contact: " . ($this->site['site_email'] ?? "redaksi@{$domain}") . "\n";
        $body .= "\n";
        $body .= "# Structured resources\n";
        $body .= "Sitemap: {$base}/sitemap.xml\n";
        $body .= "LLMs: {$base}/llms.txt\n";
        $body .= "RSS: {$base}/rss.xml\n";

        return $this->response
            ->setStatusCode(200)
            ->setHeader('Content-Type', 'text/plain; charset=UTF-8')
            ->setBody($body);
    }
}
