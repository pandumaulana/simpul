<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class SitesController extends ResourceController
{
    protected $format = 'json';

    public function index(): ResponseInterface
    {
        $sites = \Config\Database::connect()
            ->table('sites')
            ->select('site_id, site_name, site_domain')
            ->where('deleted_at IS NULL')
            ->orderBy('site_name', 'ASC')
            ->get()->getResultArray();

        return $this->respond($sites);
    }
}
