<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class AdsController extends ResourceController
{
    protected $format = 'json';

    private const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    private const MAX_SIZE_BYTES = 5 * 1024 * 1024;

    private const POSITIONS = [
        'header_banner', 'sidebar_top', 'sidebar_mid',
        'in_content_1', 'in_content_2', 'bottom_home',
        'flying_left', 'flying_right', 'footer_banner',
    ];

    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    private function authUserId(): int
    {
        return (int) ($_SERVER['ANS_USER_ID'] ?? 0);
    }

    private function authRole(): string
    {
        return $_SERVER['ANS_ROLE'] ?? 'viewer';
    }

    private function canManage(): bool
    {
        return in_array($this->authRole(), ['superadmin', 'admin'], true);
    }

    public function index(): ResponseInterface
    {
        $db = \Config\Database::connect();

        $q = $db->table('ads a')
            ->select('a.*, s.site_name')
            ->join('sites s', 's.site_id = a.site_id', 'left')
            ->where('a.deleted_at IS NULL')
            ->orderBy('a.created_at', 'DESC');

        // Superadmin sees all; others scoped to their site
        if ($this->authRole() !== 'superadmin') {
            $q->where('a.site_id', $this->authSiteId());
        } elseif ($siteFilter = $this->request->getGet('site_id')) {
            $q->where('a.site_id', (int) $siteFilter);
        }

        if ($status = $this->request->getGet('status')) {
            $q->where('a.status', $status);
        }
        if ($position = $this->request->getGet('position')) {
            $q->where('a.position', $position);
        }

        return $this->respond($q->get()->getResultArray());
    }

    public function show($id = null): ResponseInterface
    {
        $db = \Config\Database::connect();
        $q  = $db->table('ads')->where('ads_id', $id)->where('deleted_at IS NULL');

        if ($this->authRole() !== 'superadmin') {
            $q->where('site_id', $this->authSiteId());
        }

        $ad = $q->get()->getRowArray();

        if (! $ad) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        return $this->respond($ad);
    }

    public function create(): ResponseInterface
    {
        if (! $this->canManage()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $userId  = $this->authUserId();

        // Support both multipart (with image upload) and JSON
        $isMultipart = str_contains($this->request->getHeaderLine('Content-Type'), 'multipart');
        $body        = $isMultipart
            ? $this->request->getPost()
            : ($this->request->getJSON(true) ?? []);

        // Superadmin may specify site_id explicitly; others are locked to their own site
        $siteId = $this->authRole() === 'superadmin' && ! empty($body['site_id'])
            ? (int) $body['site_id']
            : $this->authSiteId();

        $title    = trim($body['title'] ?? '');
        $position = $body['position'] ?? '';
        $type     = $body['type'] ?? 'image';

        if (! $title) {
            return $this->respond(['error' => 'title_required'], 422);
        }
        if (! in_array($position, self::POSITIONS, true)) {
            return $this->respond(['error' => 'invalid_position'], 422);
        }

        $imagePath = null;

        if ($isMultipart) {
            $file = $this->request->getFile('image');
            if ($file && $file->isValid()) {
                $result = $this->uploadImage($file);
                if (isset($result['error'])) {
                    return $this->respond($result, 422);
                }
                $imagePath = $result['path'];
            }
        }

        if (! $imagePath && ! empty($body['image_url'])) {
            $imagePath = $body['image_url'];
        }

        $db = \Config\Database::connect();
        $db->table('ads')->insert([
            'site_id'    => $siteId,
            'user_id'    => $userId,
            'title'      => $title,
            'position'   => $position,
            'type'       => $type,
            'image'      => $imagePath,
            'link'       => $body['link'] ?? null,
            'script'     => $body['script'] ?? null,
            'start_date' => $body['start_date'] ?: null,
            'end_date'   => $body['end_date'] ?: null,
            'status'     => $body['status'] ?? 'active',
        ]);

        $id = $db->insertID();
        $ad = $db->table('ads')->where('ads_id', $id)->get()->getRowArray();

        return $this->respond($ad, 201);
    }

    public function update($id = null): ResponseInterface
    {
        if (! $this->canManage()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $isSuperadmin = $this->authRole() === 'superadmin';
        $db           = \Config\Database::connect();

        $q = $db->table('ads')->where('ads_id', $id)->where('deleted_at IS NULL');
        if (! $isSuperadmin) {
            $q->where('site_id', $this->authSiteId());
        }
        $ad = $q->get()->getRowArray();

        if (! $ad) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $isMultipart = str_contains($this->request->getHeaderLine('Content-Type'), 'multipart');
        $body        = $isMultipart
            ? $this->request->getPost()
            : ($this->request->getJSON(true) ?? []);

        $data = [];

        // Superadmin can reassign an ad to a different site
        if ($isSuperadmin && ! empty($body['site_id'])) {
            $data['site_id'] = (int) $body['site_id'];
        }

        foreach (['title', 'position', 'type', 'link', 'script', 'status'] as $field) {
            if (isset($body[$field])) {
                $data[$field] = $body[$field];
            }
        }
        foreach (['start_date', 'end_date'] as $field) {
            $data[$field] = isset($body[$field]) ? ($body[$field] ?: null) : $ad[$field];
        }

        if ($isMultipart) {
            $file = $this->request->getFile('image');
            if ($file && $file->isValid()) {
                $result = $this->uploadImage($file);
                if (isset($result['error'])) {
                    return $this->respond($result, 422);
                }
                $data['image'] = $result['path'];
            }
        }

        if (isset($body['image_url'])) {
            $data['image'] = $body['image_url'] ?: null;
        }

        if ($data) {
            $db->table('ads')->where('ads_id', $id)->update($data);
        }

        $updated = $db->table('ads')->where('ads_id', $id)->get()->getRowArray();
        return $this->respond($updated);
    }

    public function delete($id = null): ResponseInterface
    {
        if (! $this->canManage()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $db = \Config\Database::connect();
        $q  = $db->table('ads')->where('ads_id', $id)->where('deleted_at IS NULL');
        if ($this->authRole() !== 'superadmin') {
            $q->where('site_id', $this->authSiteId());
        }
        $ad = $q->get()->getRowArray();

        if (! $ad) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $db->table('ads')->where('ads_id', $id)->update(['deleted_at' => date('Y-m-d H:i:s')]);
        return $this->respond(['deleted' => true]);
    }

    public function toggleStatus($id = null): ResponseInterface
    {
        if (! $this->canManage()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $db = \Config\Database::connect();
        $q  = $db->table('ads')->where('ads_id', $id)->where('deleted_at IS NULL');
        if ($this->authRole() !== 'superadmin') {
            $q->where('site_id', $this->authSiteId());
        }
        $ad = $q->get()->getRowArray();

        if (! $ad) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $newStatus = $ad['status'] === 'active' ? 'inactive' : 'active';
        $db->table('ads')->where('ads_id', $id)->update(['status' => $newStatus]);

        $updated = $db->table('ads')->where('ads_id', $id)->get()->getRowArray();
        return $this->respond($updated);
    }

    private function uploadImage($file): array
    {
        $mimeType = $file->getMimeType();
        $fileSize = $file->getSize();

        if (! in_array($mimeType, self::ALLOWED_MIMES, true)) {
            return ['error' => 'invalid_mime_type'];
        }
        if ($fileSize > self::MAX_SIZE_BYTES) {
            return ['error' => 'file_too_large', 'max_mb' => 5];
        }

        $storagePath = rtrim(env('STORAGE_PATH', WRITEPATH . 'uploads'), '/');
        $destDir     = $storagePath . '/ads';

        if (! is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        $ext        = strtolower($file->getExtension());
        $hashedName = bin2hex(random_bytes(8)) . '.' . $ext;
        $file->move($destDir, $hashedName);

        return ['path' => 'ads/' . $hashedName];
    }
}
