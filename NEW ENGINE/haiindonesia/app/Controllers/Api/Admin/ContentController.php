<?php

namespace App\Controllers\Api\Admin;

use App\Libraries\HtmlSanitizer;
use App\Models\ActivityLogModel;
use App\Models\JobModel;
use App\Models\PostModel;
use App\Models\PostRevisionModel;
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

    // Superadmin can pass ?site_id=X to switch context
    private function resolveSiteId(): int
    {
        $role    = $this->authRole();
        $ids     = (array) ($_SERVER['ANS_SITE_IDS'] ?? [0]);
        $default = (int) ($ids[0] ?? 0);

        if ($role !== 'superadmin') return $default;

        $requested = (int) ($this->request->getGet('site_id') ?? 0);
        if ($requested && in_array($requested, array_map('intval', $ids))) {
            return $requested;
        }
        return $default;
    }

    public function index(): ResponseInterface
    {
        $siteId  = $this->resolveSiteId();
        $filters = $this->request->getGet() ?? [];
        $model   = new PostModel();
        return $this->respond($model->listBySite($siteId, $filters));
    }

    public function pendingCount(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $count  = \Config\Database::connect()
            ->table('posts')
            ->where('site_id', $siteId)
            ->where('status', 'pending')
            ->where('deleted_at IS NULL')
            ->countAllResults();

        return $this->respond(['count' => $count]);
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

        // Use user-provided slug if given, otherwise generate from title
        $slugBase = trim($body['slug'] ?? '');
        $slug     = $slugBase
            ? $this->uniqueSlugFromBase($siteId, $slugBase)
            : $this->uniqueSlug($siteId, $title);

        $reqStatus = in_array($body['status'] ?? '', ['draft', 'pending', 'publish'], true)
            ? $body['status']
            : 'draft';

        $data = [
            'site_id'      => $siteId,
            'author_id'    => $userId,
            'author_name'  => $userDetail['full_name'] ?? '',
            'title'        => $title,
            'slug'         => $slug,
            'content'      => HtmlSanitizer::clean($body['content'] ?? null),
            'excerpt'      => $body['excerpt'] ?? null,
            'image'         => $body['image'] ?? null,
            'image_caption' => $body['image_caption'] ?? (!empty($body['image']) ? $title : null),
            'image_credit'  => $body['image_credit'] ?? null,
            'category_id'   => $body['category_id'] ?? null,
            'category_name' => !empty($body['category_id']) ? (\Config\Database::connect()->table('categories')->select('name')->where('category_id', $body['category_id'])->get()->getRowArray()['name'] ?? null) : null,
            'type'         => $body['type'] ?? 'konten',
            'status'       => $reqStatus,
            'published_at' => $reqStatus === 'publish'
                ? (! empty($body['published_at']) ? date('Y-m-d H:i:s', strtotime($body['published_at'])) : date('Y-m-d H:i:s'))
                : null,
            'is_headline'  => (int) ($body['is_headline'] ?? 0),
            'is_featured'  => (int) ($body['is_featured'] ?? 0),
            'is_indepth'   => (int) ($body['is_indepth'] ?? 0),
            'meta_title'   => $body['meta_title'] ?? null,
            'meta_desc'    => $body['meta_desc'] ?? null,
            'meta_keyword' => $body['meta_keyword'] ?? null,
            'scheduled_at' => $body['scheduled_at'] ?? null,
        ];

        $model  = new PostModel();

        try {
            $postId = (int) $model->insert($data);
        } catch (\Throwable $e) {
            return $this->respond([
                'error'  => 'db_insert_failed',
                'message' => $e->getMessage(),
            ], 500);
        }

        if (! $postId) {
            $dbErr = $model->db->error();
            return $this->respond([
                'error'   => 'db_insert_failed',
                'message' => $dbErr['message'] ?? 'Unknown DB error',
                'code'    => $dbErr['code'] ?? 0,
            ], 500);
        }

        if (! empty($body['tag_ids'])) {
            $model->syncTags($postId, $body['tag_ids']);
            $model->update($postId, ['tag_list' => $this->buildTagList($postId)]);
        }

        if ($reqStatus === 'publish') {
            $jobs = new JobModel();
            $jobs->enqueue('regenerate_json', ['site_id' => $siteId, 'post_id' => $postId]);
            $this->enqueueGoogleNotify($jobs, $siteId, $slug);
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
        if (!empty($body['slug']) && trim($body['slug']) !== $post['slug']) {
            // User explicitly changed the slug
            $slug = $this->uniqueSlugFromBase($siteId, trim($body['slug']), (int) $id);
        } elseif (isset($body['title']) && $body['title'] !== $post['title'] && empty($body['slug'])) {
            // Title changed but no explicit slug provided: auto-generate
            $slug = $this->uniqueSlug($siteId, $body['title'], (int) $id);
        }

        $newStatus = isset($body['status']) && in_array($body['status'], ['draft', 'pending', 'publish', 'archive'], true)
            ? $body['status']
            : $post['status'];

        $updateData = [
            'title'        => $body['title'] ?? $post['title'],
            'slug'         => $slug,
            'content'      => $body['content'] ?? $post['content'],
            'excerpt'      => $body['excerpt'] ?? $post['excerpt'],
            'image'         => array_key_exists('image', $body) ? $body['image'] : $post['image'],
            'image_caption' => $body['image_caption'] ?? ($post['image_caption'] ?: (!empty($body['image'] ?? $post['image']) ? ($body['title'] ?? $post['title']) : null)),
            'image_credit'  => $body['image_credit'] ?? $post['image_credit'],
            'category_id'   => $body['category_id'] ?? $post['category_id'],
            'category_name' => isset($body['category_id'])
                ? ($body['category_id'] ? (\Config\Database::connect()->table('categories')->select('name')->where('category_id', $body['category_id'])->get()->getRowArray()['name'] ?? null) : null)
                : $post['category_name'],
            'status'       => $newStatus,
            'is_headline'  => isset($body['is_headline']) ? (int) $body['is_headline'] : $post['is_headline'],
            'is_featured'  => isset($body['is_featured']) ? (int) $body['is_featured'] : $post['is_featured'],
            'is_indepth'   => isset($body['is_indepth']) ? (int) $body['is_indepth'] : $post['is_indepth'],
            'meta_title'   => $body['meta_title'] ?? $post['meta_title'],
            'meta_desc'    => $body['meta_desc'] ?? $post['meta_desc'],
            'meta_keyword' => $body['meta_keyword'] ?? $post['meta_keyword'],
            'scheduled_at' => $body['scheduled_at'] ?? $post['scheduled_at'],
        ];

        if ($newStatus === 'publish') {
            $updateData['published_at'] = ! empty($body['published_at'])
                ? date('Y-m-d H:i:s', strtotime($body['published_at']))
                : ($post['published_at'] ?? date('Y-m-d H:i:s'));
        }

        // Save revision before overwriting (skip auto-saves marked with auto_save=true)
        if (empty($body['auto_save'])) {
            $revModel = new PostRevisionModel();
            $note = $body['revision_note'] ?? ($newStatus !== $post['status'] ? "Status: {$post['status']} → {$newStatus}" : '');
            $revModel->saveRevision((int) $id, $userId, $post, $note);
        }

        $model->update($id, $updateData);

        if (isset($body['tag_ids'])) {
            $model->syncTags((int) $id, $body['tag_ids']);
            $model->update($id, ['tag_list' => $this->buildTagList((int) $id)]);
        }

        return $this->respond($model->find($id));
    }

    private function buildTagList(int $postId): string
    {
        $rows = \Config\Database::connect()->table('tags t')
            ->join('post_tags pt', 'pt.tag_id = t.tag_id')
            ->where('pt.post_id', $postId)
            ->select('t.name')
            ->get()->getResultArray();
        return implode(', ', array_column($rows, 'name'));
    }

    private function enqueueGoogleNotify(JobModel $jobs, int $siteId, string $slug): void
    {
        $site = \Config\Database::connect()->table('sites')
            ->select('site_domain')
            ->where('site_id', $siteId)
            ->get()->getRowArray();

        if ($site && $slug) {
            $jobs->enqueue('notify_google', [
                'domain' => $site['site_domain'],
                'slug'   => $slug,
                'type'   => 'URL_UPDATED',
            ]);
        }
    }

    /** POST /admin/content/bulk — bulk publish / archive / delete */
    public function bulk(): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $role   = $this->authRole();
        $body   = $this->request->getJSON(true) ?? [];
        $ids    = array_filter(array_map('intval', $body['ids'] ?? []));
        $action = $body['action'] ?? '';

        if (empty($ids) || ! in_array($action, ['publish', 'archive', 'delete'], true)) {
            return $this->respond(['error' => 'invalid_request'], 422);
        }

        if ($action === 'publish' && ! in_array($role, self::CAN_PUBLISH, true)) {
            return $this->respond(['error' => 'insufficient_role'], 403);
        }
        if ($action === 'delete' && ! in_array($role, ['superadmin', 'admin', 'editor'], true)) {
            return $this->respond(['error' => 'insufficient_role'], 403);
        }

        $model = new PostModel();
        $db    = \Config\Database::connect();

        // Fetch posts scoped to this site
        $posts = $db->table('posts')
            ->whereIn('post_id', $ids)
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL')
            ->get()->getResultArray();

        if (empty($posts)) {
            return $this->respond(['affected' => 0]);
        }

        $affected = 0;
        $now      = date('Y-m-d H:i:s');
        $userId   = $this->authUserId();
        $jobs     = new JobModel();

        foreach ($posts as $post) {
            $pid = (int) $post['post_id'];

            if ($action === 'delete') {
                $model->delete($pid);
            } elseif ($action === 'publish' && $post['status'] !== 'publish') {
                $userModel = new UserModel();
                $editor    = $userModel->getWithDetails($userId);
                $model->update($pid, [
                    'status'       => 'publish',
                    'published_at' => $now,
                    'editor_id'    => $userId,
                    'editor_name'  => $editor['full_name'] ?? '',
                ]);
                $jobs->enqueue('regenerate_json', ['site_id' => $siteId, 'post_id' => $pid]);
                $this->enqueueGoogleNotify($jobs, $siteId, $post['slug'] ?? '');
            } elseif ($action === 'archive' && $post['status'] !== 'archive') {
                $model->update($pid, ['status' => 'archive']);
            }
            $affected++;
        }

        return $this->respond(['affected' => $affected]);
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
            $jobs   = new JobModel();
            $postNow = $model->find($id);
            $jobs->enqueue('regenerate_json', ['site_id' => $siteId, 'post_id' => (int) $id]);
            $this->enqueueGoogleNotify($jobs, $siteId, $postNow['slug'] ?? '');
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

    private function uniqueSlugFromBase(int $siteId, string $base, ?int $excludeId = null): string
    {
        helper('url');
        // Sanitize the user-provided base slug
        $base = url_title($base, '-', true);
        return $this->resolveSlug($siteId, $base, $excludeId);
    }

    private function uniqueSlug(int $siteId, string $title, ?int $excludeId = null): string
    {
        helper('url');
        $base = url_title($title, '-', true);
        return $this->resolveSlug($siteId, $base, $excludeId);
    }

    private function resolveSlug(int $siteId, string $base, ?int $excludeId = null): string
    {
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

    public function revisions($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $model  = new PostModel();
        $post   = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $revModel  = new PostRevisionModel();
        $revisions = $revModel->listForPost((int) $id);
        return $this->respond($revisions);
    }

    public function restoreRevision($id = null, $revId = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $userId = $this->authUserId();
        $model  = new PostModel();
        $post   = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $revModel = new PostRevisionModel();
        $revision = $revModel->find($revId);

        if (! $revision || (int) $revision['post_id'] !== (int) $id) {
            return $this->respond(['error' => 'revision_not_found'], 404);
        }

        // Save current state as a revision before overwriting
        $revModel->saveRevision((int) $id, $userId, $post, 'Before restore to revision #' . $revId);

        $model->update($id, [
            'title'   => $revision['title'],
            'content' => $revision['content'],
            'excerpt' => $revision['excerpt'],
        ]);

        return $this->respond($model->find($id));
    }

    public function clone($id = null): ResponseInterface
    {
        $siteId = $this->authSiteId();
        $userId = $this->authUserId();
        $model  = new PostModel();
        $post   = $model->where('site_id', $siteId)->find($id);

        if (! $post) {
            return $this->respond(['error' => 'not_found'], 404);
        }

        $userModel  = new UserModel();
        $userDetail = $userModel->getWithDetails($userId);

        $newTitle = 'Salinan: ' . $post['title'];
        $newSlug  = $this->uniqueSlug($siteId, $newTitle);

        $cloneData = [
            'site_id'       => $siteId,
            'author_id'     => $userId,
            'author_name'   => $userDetail['full_name'] ?? '',
            'title'         => $newTitle,
            'slug'          => $newSlug,
            'content'       => $post['content'],
            'excerpt'       => $post['excerpt'],
            'image'         => $post['image'],
            'image_caption' => $post['image_caption'],
            'image_credit'  => $post['image_credit'],
            'category_id'   => $post['category_id'],
            'type'          => $post['type'],
            'status'        => 'draft',
            'published_at'  => null,
            'is_headline'   => 0,
            'is_featured'   => 0,
            'is_indepth'    => 0,
            'meta_title'    => $post['meta_title'],
            'meta_desc'     => $post['meta_desc'],
            'meta_keyword'  => $post['meta_keyword'],
            'scheduled_at'  => null,
        ];

        $newId  = (int) $model->insert($cloneData);
        $tagIds = $model->getTagIds((int) $id);
        if (! empty($tagIds)) {
            $model->syncTags($newId, $tagIds);
        }

        return $this->respond(array_merge($cloneData, ['post_id' => $newId]), 201);
    }

    // PDF upload for e-paper
    public function uploadPdf(): ResponseInterface
    {
        $file = $this->request->getFile('file');

        if (! $file || ! $file->isValid()) {
            return $this->respond(['error' => 'no_file_uploaded'], 422);
        }

        $mimeType = $file->getMimeType();
        $fileSize = $file->getSize();

        if ($mimeType !== 'application/pdf') {
            return $this->respond(['error' => 'only_pdf_allowed'], 422);
        }
        if ($fileSize > 30 * 1024 * 1024) {
            return $this->respond(['error' => 'file_too_large', 'max_mb' => 30], 422);
        }

        $storagePath = rtrim(env('STORAGE_PATH', WRITEPATH . 'uploads'), '/');
        $destDir     = $storagePath . '/epaper';

        if (! is_dir($destDir)) {
            mkdir($destDir, 0755, true);
        }

        $hashedName = bin2hex(random_bytes(8)) . '.pdf';
        $file->move($destDir, $hashedName);

        return $this->respond(['path' => 'epaper/' . $hashedName], 201);
    }
}
