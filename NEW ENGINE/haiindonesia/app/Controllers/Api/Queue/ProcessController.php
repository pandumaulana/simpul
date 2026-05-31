<?php

namespace App\Controllers\Api\Queue;

use App\Libraries\FlatCache;
use App\Libraries\GoogleIndexingService;
use App\Models\JobModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class ProcessController extends ResourceController
{
    protected $format = 'json';

    private const BATCH_SIZE = 10;

    public function run(): ResponseInterface
    {
        $secret   = env('CRON_SECRET', '');
        $provided = $this->request->getHeaderLine('X-Cron-Secret')
                    ?: $this->request->getGet('secret');
        if (empty($secret) || $provided !== $secret) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $jobs      = new JobModel();
        $flatCache = new FlatCache();
        $processed = 0;
        $errors    = 0;

        for ($i = 0; $i < self::BATCH_SIZE; $i++) {
            $job = $jobs->claimNext();
            if (! $job) {
                break;
            }

            try {
                $this->handle($job, $flatCache);
                $jobs->markDone((int) $job['job_id']);
                $processed++;
            } catch (\Throwable $e) {
                $jobs->markFailed((int) $job['job_id'], $e->getMessage());
                $errors++;
            }
        }

        return $this->respond([
            'processed' => $processed,
            'errors'    => $errors,
        ]);
    }

    private function handle(array $job, FlatCache $flatCache): void
    {
        $payload = $job['payload'];

        match ($job['type']) {
            'regenerate_json' => $this->handleRegenerateJson(
                (int) $payload['site_id'],
                (int) $payload['post_id'],
                $flatCache
            ),
            'notify_google' => $this->handleNotifyGoogle($payload),
            'resize_image'  => $this->handleResizeImage($payload),
            default         => throw new \RuntimeException("Unknown job type: {$job['type']}"),
        };
    }

    private function handleRegenerateJson(int $siteId, int $postId, FlatCache $flatCache): void
    {
        $flatCache->generatePost($siteId, $postId);
        $flatCache->generateHome($siteId);
    }

    private function handleNotifyGoogle(array $payload): void
    {
        $keyFile = env('GOOGLE_INDEXING_KEY_FILE', '');
        if (! $keyFile || ! file_exists($keyFile)) {
            // Key not configured — skip silently (not an error)
            log_message('info', '[GoogleIndexing] Key file not configured, skipping.');
            return;
        }

        $domain = $payload['domain'] ?? '';
        $slug   = $payload['slug']   ?? '';
        $type   = $payload['type']   ?? 'URL_UPDATED';

        if (! $domain || ! $slug) {
            throw new \RuntimeException('notify_google payload missing domain or slug');
        }

        $url = 'https://' . rtrim($domain, '/') . '/' . ltrim($slug, '/');

        $service = new GoogleIndexingService();
        $service->notify($url, $type);

        log_message('info', "[GoogleIndexing] Notified: {$url} ({$type})");
    }

    private function handleResizeImage(array $payload): void
    {
        $filepath = $payload['filepath'];

        if (! file_exists($filepath)) {
            throw new \RuntimeException("Source file not found: {$filepath}");
        }

        $mediaId     = $payload['media_id'];
        $subdir      = $payload['subdir'];
        $storagePath = rtrim(env('STORAGE_PATH', WRITEPATH . 'uploads'), '/');
        $destDir     = $storagePath . '/' . $subdir;

        if (! is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        $imageInfo = getimagesize($filepath);
        if (! $imageInfo) {
            throw new \RuntimeException("Cannot read image: {$filepath}");
        }

        [$origWidth, $origHeight, $type] = $imageInfo;

        $baseName = pathinfo($filepath, PATHINFO_FILENAME);
        $ext      = pathinfo($filepath, PATHINFO_EXTENSION);

        // Load original image once — reused for all resize operations
        $origSrc = match ($type) {
            IMAGETYPE_JPEG => imagecreatefromjpeg($filepath),
            IMAGETYPE_PNG  => imagecreatefrompng($filepath),
            IMAGETYPE_WEBP => imagecreatefromwebp($filepath),
            IMAGETYPE_GIF  => imagecreatefromgif($filepath),
            default        => throw new \RuntimeException("Unsupported image type: {$type}"),
        };

        $canWebp = ! in_array($type, [IMAGETYPE_WEBP, IMAGETYPE_GIF], true);

        $resized = ['original' => $subdir . '/' . basename($filepath)];

        // Convert original to WebP (skip if already WebP or animated GIF)
        if ($canWebp) {
            $origWebpFile             = $destDir . '/' . $baseName . '.webp';
            imagewebp($origSrc, $origWebpFile, 85);
            $resized['original_webp'] = $subdir . '/' . $baseName . '.webp';
        }

        foreach (['large' => 1200, 'medium' => 600, 'thumb' => 300] as $label => $maxW) {
            if ($origWidth <= $maxW) {
                // Image is already smaller — point to original files
                $resized[$label] = $resized['original'];
                if ($canWebp) {
                    $resized[$label . '_webp'] = $resized['original_webp'];
                }
                continue;
            }

            $newW = $maxW;
            $newH = (int) ($origHeight * ($maxW / $origWidth));
            $dst  = imagecreatetruecolor($newW, $newH);

            if (in_array($type, [IMAGETYPE_PNG, IMAGETYPE_GIF], true)) {
                imagealphablending($dst, false);
                imagesavealpha($dst, true);
                $transparent = imagecolorallocatealpha($dst, 0, 0, 0, 127);
                imagefilledrectangle($dst, 0, 0, $newW, $newH, $transparent);
            }

            imagecopyresampled($dst, $origSrc, 0, 0, 0, 0, $newW, $newH, $origWidth, $origHeight);

            // Save in original format
            $destFile = $destDir . '/' . $baseName . '-' . $label . '.' . $ext;
            match ($type) {
                IMAGETYPE_JPEG => imagejpeg($dst, $destFile, 85),
                IMAGETYPE_PNG  => imagepng($dst, $destFile, 6),
                IMAGETYPE_WEBP => imagewebp($dst, $destFile, 85),
                IMAGETYPE_GIF  => imagegif($dst, $destFile),
                default        => null,
            };
            $resized[$label] = $subdir . '/' . $baseName . '-' . $label . '.' . $ext;

            // Save WebP variant
            if ($canWebp) {
                $webpFile                  = $destDir . '/' . $baseName . '-' . $label . '.webp';
                imagewebp($dst, $webpFile, 85);
                $resized[$label . '_webp'] = $subdir . '/' . $baseName . '-' . $label . '.webp';
            }

            imagedestroy($dst);
        }

        imagedestroy($origSrc);

        $db = \Config\Database::connect();
        $db->table('media')->where('media_id', $mediaId)->update([
            'sizes' => json_encode($resized),
        ]);
    }
}
