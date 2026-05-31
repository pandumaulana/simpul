<?php

namespace App\Controllers\Api\Cron;

use App\Models\JobModel;
use App\Models\PostModel;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Called by: GET /cron/publish-scheduled
 * Cron schedule: every minute (* * * * *)
 *
 * Finds all posts with status='draft' or 'pending' where
 * scheduled_at <= NOW() and publishes them, then enqueues JSON regeneration.
 */
class PublishController extends Controller
{
    public function run(): ResponseInterface
    {
        $secret = env('CRON_SECRET', '');
        $provided = $this->request->getHeaderLine('X-Cron-Secret')
                    ?: $this->request->getGet('secret');

        if (empty($secret) || $provided !== $secret) {
            return $this->response->setStatusCode(403)
                ->setJSON(['error' => 'forbidden']);
        }

        $now   = date('Y-m-d H:i:s');
        $model = new PostModel();
        $db    = \Config\Database::connect();

        $posts = $db->table('posts')
            ->where('status IN', "('draft','pending')", false)
            ->where('scheduled_at IS NOT NULL')
            ->where('scheduled_at <=', $now)
            ->where('deleted_at IS NULL')
            ->get()
            ->getResultArray();

        if (empty($posts)) {
            return $this->response->setJSON(['published' => 0, 'message' => 'nothing to publish']);
        }

        $published = 0;
        $jobs = new JobModel();

        foreach ($posts as $post) {
            $model->update($post['post_id'], [
                'status'       => 'publish',
                'published_at' => $now,
                'scheduled_at' => null,
            ]);

            $jobs->enqueue('regenerate_json', [
                'site_id' => (int) $post['site_id'],
                'post_id' => (int) $post['post_id'],
            ]);

            $site = $db->table('sites')->select('site_domain')
                ->where('site_id', $post['site_id'])->get()->getRowArray();

            if ($site && ! empty($post['slug'])) {
                $jobs->enqueue('notify_google', [
                    'domain' => $site['site_domain'],
                    'slug'   => $post['slug'],
                    'type'   => 'URL_UPDATED',
                ]);
            }

            $published++;
        }

        return $this->response->setJSON([
            'published' => $published,
            'published_ids' => array_column($posts, 'post_id'),
        ]);
    }
}
