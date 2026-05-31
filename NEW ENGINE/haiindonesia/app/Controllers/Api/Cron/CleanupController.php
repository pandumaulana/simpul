<?php

namespace App\Controllers\Api\Cron;

use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Called by: GET /cron/cleanup-logs
 * Cron schedule: 0 3 * * 0 (every Sunday at 3am)
 *
 * Deletes activity logs older than 90 days.
 */
class CleanupController extends Controller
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

        $db      = \Config\Database::connect();
        $cutoff  = date('Y-m-d H:i:s', strtotime('-90 days'));

        $deleted = $db->table('activity_logs')
            ->where('created_at <', $cutoff)
            ->delete();

        $affected = $db->affectedRows();

        return $this->response->setJSON([
            'deleted' => $affected,
            'cutoff'  => $cutoff,
        ]);
    }
}
