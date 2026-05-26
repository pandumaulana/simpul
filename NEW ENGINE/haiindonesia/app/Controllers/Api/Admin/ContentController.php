<?php

namespace App\Controllers\Api\Admin;

use App\Models\ActivityLogModel;
use App\Models\JobModel;
use App\Models\PostModel;
use App\Models\UserModel;
use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class ContentController extends ResourceController
{
    protected $format = 'json';

    private const CAN_PUBLISH = ['superadmin', 'admin', 'editor'];

    private function authUserId(): int  { return (int) ($_SERVER['ANS_USER_ID'] ?? 0); }
    private function authRole(): string { return $_SERVER['ANS_ROLE'] ?? 'viewer'; }
    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    public function index(): ResponseInterface
    {
        $siteId  = $this->authSiteId();
        $filters = $this->request->getGet() ?? [];
        $model   = new PostModel();
        return $this->respond($model->listBySite($siteId, $filters));
    }

    public function show($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new PostModel();
        $post   = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $post['tag_ids'] = $model->getTagIds((int) $id);
        return $this->respond($post);
    }

    public function create(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $userId = $this->authUserId();
        $body   = $this->request->getJSON(true) ?? [];
        $title  = trim($body['title'] ?? '');

        if (! $title) {
            return $this->respond(['error' => 'title_required'], 422);
        }

        $userModel  = new UserModel();
        $userDetail = $userModel->getWithDetails($userId);

        $slug = $this->uniqueSlug($siteId, $title);

        $data = [
            'site_id'      => $siteId,
            'author_id'    => $userId,
            'author_name'  => $userDetail['full_name'] ?? '',
            'title'        => $title,
            'slug'         => $slug,
            'content'      => $body['content'] ?? null,
            'excerpt'      => $body['excerpt'] ?? null,
            'category_id'  => $body['category_id'] ?? null,
            'type'         => $body['type'] ?? 'konten',
            'status'       => 'draft',
            'is_headline'  => (int) ($body['is_headline'] ?? 0),
            'is_featured'  => (int) ($body['is_featured'] ?? 0),
            'is_indepth'   => (int) ($body['is_indepth'] ?? 0),
            'meta_title'   => $body['meta_title'] ?? null,
            'meta_desc'    => $body['meta_desc'] ?? null,
            'meta_keyword' => $body['meta_keyword'] ?? null,
            'scheduled_at' => $body['scheduled_at'] ?? null,
        ];

        $model  = new PostModel();
        $postId = (int) $model->insert($data);

        if (! empty($body['tag_ids'])) {
            $model->syncTags($postId, $body['tag_ids']);
        }

        return $this->respond(array_merge($data, ['post_id' => $postId]), 201);
    }

    public function update($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $userId = $this->authUserId();
        $role   = $this->authRole();
        $model  = new PostModel();
        $post   = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $editableRoles = ['superadmin', 'admin', 'editor', 'author'];
        if (! in_array($role, $editableRoles, true)) {
            return $this->respond(['error' => 'forbidden'], 403);
        }
        if ($role === 'author' && (int) $post['author_id'] !== $userId) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $body = $this->request->getJSON(true) ?? [];
        $slug = $post['slug'];
        if (isset($body['title']) && $body['title'] !== $post['title']) {
            $slug = $this->uniqueSlug($siteId, $body['title'], (int) $id);
        }

        $model->update($id, [
            'title'        => $body['title'] ?? $post['title'],
            'slug'         => $slug,
            'content'      => $body['content'] ?? $post['content'],
            'excerpt'      => $body['excerpt'] ?? $post['excerpt'],
            'category_id'  => $body['category_id'] ?? $post['category_id'],
            'is_headline'  => isset($body['is_headline']) ? (int) $body['is_headline'] : $post['is_headline'],
            'is_featured'  => isset($body['is_featured']) ? (int) $body['is_featured'] : $post['is_featured'],
            'is_indepth'   => isset($body['is_indepth']) ? (int) $body['is_indepth'] : $post['is_indepth'],
            'meta_title'   => $body['meta_title'] ?? $post['meta_title'],
            'meta_desc'    => $body['meta_desc'] ?? $post['meta_desc'],
            'meta_keyword' => $body['meta_keyword'] ?? $post['meta_keyword'],
            'scheduled_at' => $body['scheduled_at'] ?? $post['scheduled_at'],
        ]);

        if (isset($body['tag_ids'])) {
            $model->syncTags((int) $id, $body['tag_ids']);
        }

        return $this->respond($model->find($id));
    }

    public function delete($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $role   = $this->authRole();
        $model  = new PostModel();
        $post   = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        if ($role === 'author') {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        $model->delete($id);

        $log = new ActivityLogModel();
        $log->record([
            'user_id'     => $this->authUserId(),
            'site_id'     => $siteId,
            'action'      => 'post.delete',
            'entity_type' => 'post',
            'entity_id'   => $id,
            'description' => "deleted post_id={$id} \"{$post['title']}\"",
        ]);

        return $this->respond(['message' => 'deleted']);
    }

    public function changeStatus($id = null): ResponseInterface
    {
        $siteId   = $this->authSiteId();
        $userId   = $this->authUserId();
        $role     = $this->authRole();
        $model    = new PostModel();
        $post     = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $body     = $this->request->getJSON(true) ?? [];
        $toStatus = $body['status'] ?? '';

        $allowedRoles = ['superadmin', 'admin', 'editor', 'author'];
        if (! in_array($role, $allowedRoles, true)) {
            return $this->respond(['error' => 'forbidden'], 403);
        }

        if (! $model->canTransition($post['status'], $toStatus)) {
            return $this->respond([
                'error'   => 'invalid_transition',
                'from'    => $post['status'],
                'to'      => $toStatus,
                'allowed' => PostModel::TRANSITIONS[$post['status']] ?? [],
            ], 422);
        }

        if ($toStatus === 'publish' && ! in_array($role, self::CAN_PUBLISH, true)) {
            return $this->respond(['error' => 'insufficient_role'], 403);
        }

        $update = ['status' => $toStatus];

        if ($toStatus === 'publish') {
            $update['published_at'] = date('Y-m-d H:i:s');
            $userModel  = new UserModel();
            $editorName = $userModel->getWithDetails($userId)['full_name'] ?? '';
            $update['editor_id']   = $userId;
            $update['editor_name'] = $editorName;
        }

        $model->update($id, $update);

        if ($toStatus === 'publish') {
            $jobs = new JobModel();
            $jobs->enqueue('regenerate_json', ['site_id' => $siteId, 'post_id' => (int) $id]);
        }

        $log = new ActivityLogModel();
        $log->record([
            'user_id'     => $userId,
            'site_id'     => $siteId,
            'action'      => "post.{$toStatus}",
            'entity_type' => 'post',
            'entity_id'   => $id,
            'description' => "{$role} changed post_id={$id} status to {$toStatus}",
            'old_value'   => json_encode(['status' => $post['status']]),
            'new_value'   => json_encode(['status' => $toStatus]),
        ]);

        return $this->respond($model->find($id));
    }

    private function uniqueSlug(int $siteId, string $title, ?int $excludeId = null): string
    {
        helper('url');
        $base = url_title($title, '-', true);
        $slug = $base;
        $i    = 1;
        $model = new PostModel();

        $maxIter = 100;
        while ($maxIter-- > 0) {
            $builder = $model->where('site_id', $siteId)->where('slug', $slug);
            if ($excludeId !== null) {
                $builder->where('post_id !=', $excludeId);
            }
            if ($builder->countAllResults() === 0) {
                return $slug;
            }
            $slug = $base . '-' . $i++;
        }
        // Fallback: append timestamp if slug loop exhausted
        return $base . '-' . time();
    }
}
