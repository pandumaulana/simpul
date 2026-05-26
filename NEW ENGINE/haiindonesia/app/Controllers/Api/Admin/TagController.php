<?php

namespace App\Controllers\Api\Admin;

use App\Models\TagModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class TagController extends ResourceController
{
    protected $format = 'json';

    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    public function index(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $search = $this->request->getGet('q') ?? '';
        $model  = new TagModel();
        return $this->respond($model->listBySite($siteId, (string) $search));
    }

    public function create(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $body   = $this->request->getJSON(true) ?? [];
        $name   = trim($body['name'] ?? '');

        if (! $name) {
            return $this->respond(['error' => 'name_required'], 422);
        }

        $model = new TagModel();
        $id    = $model->findOrCreate($siteId, $name);
        return $this->respond($model->find($id), 201);
    }

    public function delete($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new TagModel();
        $tag    = $model->where('site_id', $siteId)->find($id);

        if (! $tag) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $model->delete($id);
        return $this->respond(['message' => 'deleted']);
    }
}
