<?php

namespace App\Controllers\Api\Cron;

use App\Models\JobModel;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Called by: GET /cron/force-generate
 * Cron schedule: 0 1 * * * (daily at 1am)
 *
 * Enqueues regenerate_json for every published post on every site.
 * Use for cache recovery after server moves or bulk edits.
 */
class RegenerateController extends Controller
{
    public function run(): ResponseInterface
    {
        $secret   = env('CRON_SECRET', '');
        $provided = $this->request->getHeaderLine('X-Cron-Secret')
                    ?: $this->request->getGet('secret');

        if (empty($secret) || $provided !== $secret) {
            return $this->response->setStatusCode(403)
                ->setJSON(['error' => 'forbidden']);
        }

        $db   = \Config\Database::connect();
        $jobs = new JobModel();

        // Enqueue home-page regeneration per site
        $sites = $db->table('sites')
            ->where('status', 'active')
            ->where('deleted_at IS NULL')
            ->get()->getResultArray();

        $queued = 0;

        foreach ($sites as $site) {
            // Enqueue home JSON
            $jobs->enqueue('regenerate_json', [
                'site_id' => (int) $site['site_id'],
                'post_id' => null,
            ]);
            $queued++;
        }

        // Enqueue each published post
        $posts = $db->table('posts')
            ->select('post_id, site_id')
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->get()->getResultArray();

        foreach ($posts as $post) {
            $jobs->enqueue('regenerate_json', [
                'site_id' => (int) $post['site_id'],
                'post_id' => (int) $post['post_id'],
            ]);
            $queued++;
        }

        return $this->response->setJSON([
            'queued'       => $queued,
            'sites'        => count($sites),
            'posts'        => count($posts),
        ]);
    }
}
