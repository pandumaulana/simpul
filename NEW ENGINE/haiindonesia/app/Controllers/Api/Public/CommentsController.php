<?php

namespace App\Controllers\Api\Public;

use App\Models\CommentModel;
use CodeIgniter\Controller;
use CodeIgniter\HTTP\ResponseInterface;

/**
 * Public comment endpoints (no auth).
 * GET  /api/v1/comments?post_id=&page=   — list approved comments for a post
 * POST /api/v1/comments                  — submit a new comment (pending)
 */
class CommentsController extends Controller
{
    private array $site = [];

    public function initController(
        \CodeIgniter\HTTP\RequestInterface $request,
        ResponseInterface $response,
        \Psr\Log\LoggerInterface $logger
    ): void {
        parent::initController($request, $response, $logger);
        $this->site = $this->resolveSite();
    }

    public function index(): ResponseInterface
    {
        $postId  = (int) ($this->request->getGet('post_id') ?? 0);
        $page    = max(1, (int) ($this->request->getGet('page') ?? 1));
        $perPage = min(50, max(1, (int) ($this->request->getGet('per_page') ?? 20)));

        if (! $postId) {
            return $this->response->setStatusCode(422)
                ->setJSON(['error' => 'post_id_required']);
        }

        // Verify post belongs to this site
        $db   = \Config\Database::connect();
        $post = $db->table('posts')
            ->select('post_id')
            ->where('post_id', $postId)
            ->where('site_id', $this->site['site_id'])
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $post) {
            return $this->response->setStatusCode(404)
                ->setJSON(['error' => 'post_not_found']);
        }

        $model  = new CommentModel();
        $result = $model->listApprovedForPost($postId, $page, $perPage);

        return $this->response
            ->setHeader('Content-Type', 'application/json; charset=utf-8')
            ->setJSON([
                'data' => $result['data'],
                'meta' => [
                    'total'     => $result['total'],
                    'page'      => $page,
                    'per_page'  => $perPage,
                    'last_page' => $result['total'] > 0 ? (int) ceil($result['total'] / $perPage) : 1,
                ],
            ]);
    }

    public function create(): ResponseInterface
    {
        $body = $this->request->getJSON(true) ?? [];

        $postId = (int) ($body['post_id'] ?? 0);
        $name   = trim($body['author_name'] ?? '');
        $email  = trim($body['author_email'] ?? '');
        $url    = trim($body['author_url'] ?? '');
        $text   = trim($body['content'] ?? '');
        $parent = (int) ($body['parent_id'] ?? 0) ?: null;

        $errors = [];
        if (! $postId)          { $errors['post_id']     = 'post_id wajib diisi'; }
        if (strlen($name) < 2)  { $errors['author_name'] = 'Nama minimal 2 karakter'; }
        if (strlen($text) < 5)  { $errors['content']     = 'Komentar minimal 5 karakter'; }
        if (strlen($text) > 2000) { $errors['content']   = 'Komentar maksimal 2000 karakter'; }
        if ($email && ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $errors['author_email'] = 'Format email tidak valid';
        }

        if ($errors) {
            return $this->response->setStatusCode(422)->setJSON(['errors' => $errors]);
        }

        // Verify post belongs to this site
        $db   = \Config\Database::connect();
        $post = $db->table('posts')
            ->select('post_id')
            ->where('post_id', $postId)
            ->where('site_id', $this->site['site_id'])
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->get()->getRowArray();

        if (! $post) {
            return $this->response->setStatusCode(404)->setJSON(['error' => 'post_not_found']);
        }

        // Verify parent comment if provided
        if ($parent) {
            $parentRow = $db->table('comments')
                ->where('comment_id', $parent)
                ->where('post_id', $postId)
                ->where('status', 'approved')
                ->where('deleted_at IS NULL')
                ->get()->getRowArray();
            if (! $parentRow) { $parent = null; }
        }

        $ip = $this->request->getIPAddress();
        $ua = substr($this->request->getUserAgent()->getAgentString(), 0, 500);

        $model = new CommentModel();
        $id    = $model->insert([
            'post_id'      => $postId,
            'parent_id'    => $parent,
            'author_name'  => $name,
            'author_email' => $email ?: null,
            'author_url'   => $url ?: null,
            'author_ip'    => $ip,
            'content'      => $text,
            'status'       => 'pending',
            'user_agent'   => $ua,
        ]);

        return $this->response->setStatusCode(201)
            ->setHeader('Content-Type', 'application/json; charset=utf-8')
            ->setJSON([
                'data'    => ['comment_id' => $id, 'status' => 'pending'],
                'message' => 'Komentar menunggu moderasi',
            ]);
    }

    private function resolveSite(): array
    {
        $host = strtolower(explode(':', $_SERVER['HTTP_HOST'] ?? $_SERVER['SERVER_NAME'] ?? 'localhost')[0]);
        $db   = \Config\Database::connect();

        $site = $db->table('sites')->where('site_domain', $host)
            ->where('site_status', 'active')->get()->getRowArray();

        if (! $site) {
            $site = $db->table('sites')->where('site_status', 'active')->get()->getRowArray();
        }

        if (! $site) {
            throw \CodeIgniter\Exceptions\PageNotFoundException::forPageNotFound();
        }

        return $site;
    }
}
