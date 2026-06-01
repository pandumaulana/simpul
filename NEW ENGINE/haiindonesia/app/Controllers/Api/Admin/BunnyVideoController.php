<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class BunnyVideoController extends ResourceController
{
    protected $format = 'json';

    private function apiKey(): string
    {
        return env('BUNNY_STREAM_API_KEY', '');
    }

    private function libraryId(): int
    {
        return (int) env('BUNNY_STREAM_LIBRARY_ID', 0);
    }

    private function authRole(): string
    {
        return $_SERVER['ANS_ROLE'] ?? 'viewer';
    }

    private function canManage(): bool
    {
        return in_array($this->authRole(), ['superadmin', 'admin', 'editor'], true);
    }

    /**
     * POST /admin/bunny/video/create
     * Creates a video in Bunny Stream and returns TUS upload credentials.
     */
    public function createVideo(): ResponseInterface
    {
        if (! $this->canManage()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $apiKey    = $this->apiKey();
        $libraryId = $this->libraryId();

        if (! $apiKey || ! $libraryId) {
            return $this->respond(['error' => 'bunny_not_configured'], 503);
        }

        $body  = $this->request->getJSON(true) ?? [];
        $title = trim($body['title'] ?? 'Untitled');

        // Create video entry in Bunny Stream
        $ch = curl_init("https://video.bunnycdn.com/library/{$libraryId}/videos");
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST           => true,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                'Accept: application/json',
                "AccessKey: {$apiKey}",
            ],
            CURLOPT_POSTFIELDS     => json_encode(['title' => $title]),
            CURLOPT_TIMEOUT        => 15,
        ]);
        $raw  = curl_exec($ch);
        $code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($code !== 200 && $code !== 201) {
            return $this->respond(['error' => 'bunny_create_failed', 'detail' => $raw], 502);
        }

        $video = json_decode($raw, true);
        $guid  = $video['guid'] ?? null;

        if (! $guid) {
            return $this->respond(['error' => 'no_guid_returned'], 502);
        }

        // TUS auth signature — valid 6 hours
        $expireTime = time() + 21600;
        $signature  = hash('sha256', $libraryId . $apiKey . $expireTime . $guid);

        return $this->respond([
            'guid'                    => $guid,
            'library_id'              => $libraryId,
            'embed_url'               => "https://iframe.mediadelivery.net/embed/{$libraryId}/{$guid}",
            'tus_endpoint'            => 'https://video.bunnycdn.com/tusupload',
            'authorization_signature' => $signature,
            'authorization_expire'    => $expireTime,
        ], 201);
    }

    /**
     * DELETE /admin/bunny/video/{guid}
     * Deletes a video from Bunny Stream (called when a video post is deleted).
     */
    public function deleteVideo(string $guid = ''): ResponseInterface
    {
        if (! $this->canManage()) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $apiKey    = $this->apiKey();
        $libraryId = $this->libraryId();

        if (! $apiKey || ! $libraryId || ! $guid) {
            return $this->respond(['error' => 'invalid_request'], 400);
        }

        $ch = curl_init("https://video.bunnycdn.com/library/{$libraryId}/videos/{$guid}");
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_CUSTOMREQUEST  => 'DELETE',
            CURLOPT_HTTPHEADER     => ["AccessKey: {$apiKey}"],
            CURLOPT_TIMEOUT        => 15,
        ]);
        curl_exec($ch);
        curl_close($ch);

        return $this->respond(['deleted' => true]);
    }
}
