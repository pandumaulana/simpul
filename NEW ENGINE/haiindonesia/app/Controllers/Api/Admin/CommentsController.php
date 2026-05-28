<?php

namespace App\Controllers\Api\Admin;

use App\Models\CommentModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class CommentsController extends ResourceController
{
    protected $format = 'json';

    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    /** GET /admin/comments */
    public function index(): ResponseInterface
    {
        $siteId  = $this->authSiteId();
        $filters = $this->request->getGet() ?? [];
        $model   = new CommentModel();
        return $this->respond($model->listForAdmin($siteId, $filters));
    }

    /** PATCH /admin/comments/{id}/status */
    public function status(int $id): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $db     = \Config\Database::connect();

        // Verify comment belongs to this site
        $row = $db->table('comments c')
            ->join('posts p', 'p.post_id = c.post_id')
            ->select('c.comment_id, c.status')
            ->where('c.comment_id', $id)
            ->where('p.site_id', $siteId)
            ->where('c.deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $row) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $body   = $this->request->getJSON(true) ?? [];
        $status = $body['status'] ?? '';
        $allowed = ['approved', 'pending', 'spam', 'trash'];

        if (! in_array($status, $allowed, true)) {
            return $this->respond(['error' => 'invalid_status'], 422);
        }

        $db->table('comments')->where('comment_id', $id)->update(['status' => $status]);

        return $this->respond(['comment_id' => $id, 'status' => $status]);
    }

    /** DELETE /admin/comments/{id} */
    public function delete($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $db     = \Config\Database::connect();

        $row = $db->table('comments c')
            ->join('posts p', 'p.post_id = c.post_id')
            ->select('c.comment_id')
            ->where('c.comment_id', $id)
            ->where('p.site_id', $siteId)
            ->where('c.deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $row) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $now = date('Y-m-d H:i:s');
        $db->table('comments')->where('comment_id', $id)->update(['deleted_at' => $now]);

        return $this->respond(['message' => 'deleted']);
    }

    /** POST /admin/comments/bulk — bulk status update */
    public function bulk(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $body   = $this->request->getJSON(true) ?? [];
        $ids    = array_filter(array_map('intval', $body['ids'] ?? []));
        $action = $body['action'] ?? '';

        $statusMap = ['approve' => 'approved', 'spam' => 'spam', 'trash' => 'trash'];
        if (empty($ids) || ! isset($statusMap[$action])) {
            return $this->respond(['error' => 'invalid_request'], 422);
        }

        $db      = \Config\Database::connect();
        $newStatus = $statusMap[$action];

        // Only update comments that belong to this site
        $validIds = $db->table('comments c')
            ->join('posts p', 'p.post_id = c.post_id')
            ->select('c.comment_id')
            ->whereIn('c.comment_id', $ids)
            ->where('p.site_id', $siteId)
            ->where('c.deleted_at IS NULL')
            ->get()->getResultArray();

        $validIds = array_column($validIds, 'comment_id');

        if ($validIds) {
            $db->table('comments')->whereIn('comment_id', $validIds)->update(['status' => $newStatus]);
        }

        return $this->respond(['updated' => count($validIds)]);
    }
}
