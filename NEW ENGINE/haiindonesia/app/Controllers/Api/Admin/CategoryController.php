<?php

namespace App\Controllers\Api\Admin;

use App\Models\CategoryModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class CategoryController extends ResourceController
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
        $model  = new CategoryModel();
        return $this->respond($model->listBySite($siteId));
    }

    public function create(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $body   = $this->request->getJSON(true) ?? [];
        $name   = trim($body['name'] ?? '');

        if (! $name) {
            return $this->respond(['error' => 'name_required'], 422);
        }

        helper('url');
        $slug  = url_title($name, '-', true);
        $model = new CategoryModel();

        if ($model->slugExists($siteId, $slug)) {
            return $this->respond(['error' => 'slug_exists'], 409);
        }

        $data = [
            'site_id'     => $siteId,
            'name'        => $name,
            'slug'        => $slug,
            'type'        => $body['type'] ?? 'kategori',
            'parent_id'   => $body['parent_id'] ?? null,
            'description' => $body['description'] ?? null,
            'sort_order'  => (int) ($body['sort_order'] ?? 0),
            'status'      => 'active',
        ];

        $id = $model->insert($data);
        return $this->respond(array_merge($data, ['category_id' => $id]), 201);
    }

    public function update($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new CategoryModel();
        $cat    = $model->where('site_id', $siteId)->find($id);

        if (! $cat) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $body = $this->request->getJSON(true) ?? [];
        $name = trim($body['name'] ?? $cat['name']);
        helper('url');
        $slug = url_title($name, '-', true);

        if ($model->slugExists($siteId, $slug, (int) $id)) {
            return $this->respond(['error' => 'slug_exists'], 409);
        }

        $data = [
            'name'         => $name,
            'slug'         => $slug,
            'type'         => $body['type'] ?? $cat['type'],
            'parent_id'    => $body['parent_id'] ?? $cat['parent_id'],
            'description'  => $body['description'] ?? $cat['description'],
            'sort_order'   => (int) ($body['sort_order'] ?? $cat['sort_order']),
            'status'       => $body['status'] ?? $cat['status'],
        ];
        if (array_key_exists('show_in_menu', $body)) {
            $data['show_in_menu'] = (int) (bool) $body['show_in_menu'];
        }
        $model->update($id, $data);

        return $this->respond($model->find($id));
    }

    public function delete($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new CategoryModel();
        $cat    = $model->where('site_id', $siteId)->find($id);

        if (! $cat) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $model->delete($id);
        return $this->respond(['message' => 'deleted']);
    }
}
