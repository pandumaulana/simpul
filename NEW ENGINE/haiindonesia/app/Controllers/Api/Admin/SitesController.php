<?php

namespace App\Controllers\Api\Admin;

use App\Libraries\FlatCache;
use App\Models\SiteModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class SitesController extends ResourceController
{
    protected $format = 'json';

    private function authRole(): string { return $_SERVER['ANS_ROLE'] ?? 'viewer'; }
    private function isSuperAdmin(): bool { return $this->authRole() === 'superadmin'; }
    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    private function decodeSocial(array $site): array
    {
        if (isset($site['site_social']) && is_string($site['site_social'])) {
            $site['site_social'] = json_decode($site['site_social'], true) ?? null;
        }
        return $site;
    }

    public function index(): ResponseInterface
    {
        $model = new SiteModel();

        if ($this->isSuperAdmin()) {
            $sites = $model->findAll();
        } else {
            $siteId = $this->authSiteId();
            $sites  = $model->find($siteId) ? [$model->find($siteId)] : [];
        }

        return $this->respond(array_map([$this, 'decodeSocial'], $sites));
    }

    public function show($id = null): ResponseInterface
    {
        $model = new SiteModel();
        $site  = $model->find($id);

        if (! $site) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        if (! $this->isSuperAdmin() && (int) $id !== $this->authSiteId()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        return $this->respond($this->decodeSocial($site));
    }

    public function create(): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $body = $this->request->getJSON(true) ?? [];

        if (empty($body['site_name']) || empty($body['site_domain'])) {
            return $this->respond(['error' => 'name_and_domain_required'], 422);
        }

        $model = new SiteModel();

        if ($model->where('site_domain', $body['site_domain'])->countAllResults() > 0) {
            return $this->respond(['error' => 'domain_already_exists'], 422);
        }

        $data = [
            'site_name'       => trim($body['site_name']),
            'site_domain'     => trim($body['site_domain']),
            'site_title'      => $body['site_title'] ?? trim($body['site_name']),
            'site_tagline'    => $body['site_tagline'] ?? null,
            'site_desc'       => $body['site_desc'] ?? null,
            'site_keyword'    => $body['site_keyword'] ?? null,
            'site_logo'       => $body['site_logo'] ?? null,
            'site_favicon'    => $body['site_favicon'] ?? null,
            'site_color'      => $body['site_color'] ?? '#000000',
            'site_company'    => $body['site_company'] ?? null,
            'site_address'    => $body['site_address'] ?? null,
            'site_workshop'   => $body['site_workshop'] ?? null,
            'site_email'      => $body['site_email'] ?? null,
            'site_phone'      => $body['site_phone'] ?? null,
            'site_social'     => isset($body['site_social']) ? json_encode($body['site_social']) : null,
            'site_ga_id'       => $body['site_ga_id'] ?? null,
            'site_adsense_id'  => $body['site_adsense_id'] ?? null,
            'site_status'      => in_array($body['site_status'] ?? '', ['active', 'maintenance', 'inactive'], true)
                                    ? $body['site_status'] : 'active',
            'trakteer_url'     => !empty($body['trakteer_url']) ? trim((string) $body['trakteer_url']) : null,
        ];

        $siteId = $model->insert($data);
        (new FlatCache())->generateNetwork();

        return $this->respond(array_merge($data, ['site_id' => $siteId]), 201);
    }

    public function update($id = null): ResponseInterface
    {
        $model = new SiteModel();
        $site  = $model->find($id);

        if (! $site) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        if (! $this->isSuperAdmin() && (int) $id !== $this->authSiteId()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $body = $this->request->getJSON(true) ?? [];

        if (isset($body['site_domain']) && $body['site_domain'] !== $site['site_domain']) {
            if ($model->where('site_domain', $body['site_domain'])->where('site_id !=', $id)->countAllResults() > 0) {
                return $this->respond(['error' => 'domain_already_exists'], 422);
            }
        }

        $data = [];
        $fields = [
            'site_name', 'site_domain', 'site_title', 'site_tagline', 'site_desc',
            'site_keyword', 'site_logo', 'site_favicon', 'site_color', 'site_company',
            'site_address', 'site_workshop', 'site_email', 'site_phone',
            'site_ga_id', 'site_adsense_id',
        ];

        if (array_key_exists('trakteer_url', $body)) {
            $data['trakteer_url'] = !empty($body['trakteer_url']) ? trim((string) $body['trakteer_url']) : null;
        }

        foreach ($fields as $f) {
            if (array_key_exists($f, $body)) {
                $data[$f] = $body[$f];
            }
        }

        if (array_key_exists('site_social', $body)) {
            $data['site_social'] = is_array($body['site_social'])
                ? json_encode($body['site_social'])
                : $body['site_social'];
        }

        if (isset($body['site_status']) && in_array($body['site_status'], ['active', 'maintenance', 'inactive'], true)) {
            $data['site_status'] = $body['site_status'];
        }

        $model->update($id, $data);
        (new FlatCache())->generateNetwork();

        return $this->respond($this->decodeSocial($model->find($id)));
    }

    public function delete($id = null): ResponseInterface
    {
        if (! $this->isSuperAdmin()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $model = new SiteModel();
        $site  = $model->find($id);

        if (! $site) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $model->delete($id);
        (new FlatCache())->generateNetwork();

        return $this->respond(['message' => 'deleted']);
    }

    public function uploadLogo(): ResponseInterface
    {
        if (! $this->isSuperAdmin() && ! in_array($this->authRole(), ['admin'], true)) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $file = $this->request->getFile('file');

        if (! $file || ! $file->isValid()) {
            return $this->respond(['error' => 'no_file_uploaded'], 422);
        }

        $allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml'];
        if (! in_array($file->getMimeType(), $allowed, true)) {
            return $this->respond(['error' => 'invalid_file_type'], 422);
        }

        if ($file->getSize() > 2 * 1024 * 1024) {
            return $this->respond(['error' => 'file_too_large', 'max_mb' => 2], 422);
        }

        $storagePath = rtrim(env('STORAGE_PATH', WRITEPATH . 'uploads'), '/');
        $destDir     = $storagePath . '/sites';

        if (! is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        $ext        = strtolower($file->getClientExtension());
        $hashedName = bin2hex(random_bytes(8)) . '.' . $ext;
        $file->move($destDir, $hashedName);

        return $this->respond(['path' => 'sites/' . $hashedName], 201);
    }
}
