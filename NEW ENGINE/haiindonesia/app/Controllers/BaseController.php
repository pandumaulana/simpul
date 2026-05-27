<?php

namespace App\Controllers;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;
use Psr\Log\LoggerInterface;
use App\Models\SiteModel;
use App\Models\CategoryModel;

abstract class BaseController extends Controller
{
    protected array $site       = [];
    protected array $categories = [];

    public function initController(RequestInterface $request, ResponseInterface $response, LoggerInterface $logger): void
    {
        parent::initController($request, $response, $logger);
        $this->resolveSite();
    }

    protected function resolveSite(): void
    {
        $host = $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost';
        $host = strtolower(explode(':', $host)[0]);

        $siteModel  = new SiteModel();
        $site       = $siteModel->findByDomain($host);

        if (! $site) {
            // Dev fallback: serve first active site
            $site = $siteModel->where('site_status', 'active')->first();
        }

        if (! $site) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        $site['social_links'] = is_string($site['site_social'])
            ? (json_decode($site['site_social'], true) ?? [])
            : ($site['site_social'] ?? []);

        $this->site = $site;

        $catModel         = new CategoryModel();
        $this->categories = $catModel->where('site_id', $site['site_id'])
                                     ->where('status', 'active')
                                     ->where('parent_id', null)
                                     ->orderBy('sort_order', 'ASC')
                                     ->findAll();
    }

    protected function render(string $view, array $data = []): string
    {
        $data['site']       = $this->site;
        $data['categories'] = $this->categories;
        return view('layouts/main', array_merge($data, ['_content_view' => $view]));
    }
}
