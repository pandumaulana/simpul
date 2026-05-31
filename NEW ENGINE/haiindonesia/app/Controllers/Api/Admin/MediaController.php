<?php

namespace App\Controllers\Api\Admin;

use App\Models\JobModel;
use App\Models\MediaModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class MediaController extends ResourceController
{
    protected $format = 'json';

    private const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    private const MAX_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
    private const MIME_EXT = [
        'image/jpeg' => 'jpg',
        'image/png'  => 'png',
        'image/webp' => 'webp',
        'image/gif'  => 'gif',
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

    public function index(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $page   = max(1, (int) ($this->request->getGet('page') ?? 1));
        $model  = new MediaModel();
        return $this->respond($model->listBySite($siteId, $page));
    }

    public function upload(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $userId = $this->authUserId();
        $file   = $this->request->getFile('file');

        if (! $file || ! $file->isValid()) {
            return $this->respond(['error' => 'no_file_uploaded'], 422);
        }

        $mimeType  = $file->getMimeType();
        $fileSize  = $file->getSize();
        $origName  = $file->getClientName();

        if (! in_array($mimeType, self::ALLOWED_MIMES, true)) {
            return $this->respond(['error' => 'invalid_mime_type', 'allowed' => self::ALLOWED_MIMES], 422);
        }

        if ($fileSize > self::MAX_SIZE_BYTES) {
            return $this->respond(['error' => 'file_too_large', 'max_mb' => 10], 422);
        }

        $storagePath = rtrim(env('STORAGE_PATH', WRITEPATH . 'uploads'), '/');
        $subDir      = date('Y/m');
        $destDir     = $storagePath . '/' . $subDir;

        if (! is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        // Derive extension from validated MIME type — never trust client filename
        $ext        = self::MIME_EXT[$mimeType] ?? 'bin';
        $hashedName = bin2hex(random_bytes(16)) . '.' . $ext;
        $file->move($destDir, $hashedName);

        $fullPath  = $destDir . '/' . $hashedName;
        $filepath  = $subDir . '/' . $hashedName;
        [$width, $height] = @getimagesize($fullPath) ?: [null, null];

        $model   = new MediaModel();
        $mediaId = (int) $model->insert([
            'site_id'   => $siteId,
            'user_id'   => $userId,
            'filename'  => $origName,
            'filepath'  => $filepath,
            'mime_type' => $mimeType,
            'file_size' => $fileSize,
            'width'     => $width,
            'height'    => $height,
        ]);

        // Enqueue async resize
        $jobs = new JobModel();
        $jobs->enqueue('resize_image', [
            'media_id' => $mediaId,
            'filepath' => $fullPath,
            'subdir'   => $subDir,
        ]);

        return $this->respond($model->find($mediaId), 201);
    }

    public function update($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new MediaModel();
        $media  = $model->where('site_id', $siteId)->find($id);

        if (! $media) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $body = $this->request->getJSON(true) ?? [];
        $model->update($id, [
            'alt_text' => $body['alt_text'] ?? $media['alt_text'],
            'caption'  => $body['caption']  ?? $media['caption'],
            'credit'   => $body['credit']   ?? $media['credit'],
        ]);

        return $this->respond($model->find($id));
    }

    public function delete($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new MediaModel();
        $media  = $model->where('site_id', $siteId)->find($id);

        if (! $media) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $model->delete($id);
        return $this->respond(['message' => 'deleted']);
    }
}
