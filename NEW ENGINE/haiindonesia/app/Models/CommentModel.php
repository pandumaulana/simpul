<?php

namespace App\Models;

use CodeIgniter\Model;

class CommentModel extends Model
{
    protected $table      = 'comments';
    protected $primaryKey = 'comment_id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'post_id', 'parent_id',
        'author_name', 'author_email', 'author_url', 'author_ip',
        'content', 'status', 'user_agent',
    ];

    public function listForAdmin(int $siteId, array $filters = []): array
    {
        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = 20;

        $base = $this->db->table('comments c')
            ->join('posts p', 'p.post_id = c.post_id')
            ->where('p.site_id', $siteId)
            ->where('c.deleted_at IS NULL');

        if (! empty($filters['status'])) {
            $base->where('c.status', $filters['status']);
        }
        if (! empty($filters['post_id'])) {
            $base->where('c.post_id', $filters['post_id']);
        }
        if (! empty($filters['q'])) {
            $base->groupStart()
                ->like('c.author_name', $filters['q'])
                ->orLike('c.content', $filters['q'])
            ->groupEnd();
        }

        $total = (clone $base)->countAllResults(false);

        $rows = (clone $base)
            ->select('c.*, p.title AS post_title, p.slug AS post_slug')
            ->orderBy('c.created_at', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()->getResultArray();

        return ['data' => $rows, 'total' => $total, 'page' => $page, 'per_page' => $perPage];
    }

    public function listApprovedForPost(int $postId, int $page = 1, int $perPage = 20): array
    {
        $base = $this->db->table('comments')
            ->where('post_id', $postId)
            ->where('status', 'approved')
            ->where('parent_id IS NULL')
            ->where('deleted_at IS NULL');

        $total = (clone $base)->countAllResults(false);

        $comments = (clone $base)
            ->select('comment_id, parent_id, author_name, author_url, content, created_at')
            ->orderBy('created_at', 'ASC')
            ->limit($perPage, ($page - 1) * $perPage)
            ->get()->getResultArray();

        // Fetch replies for these comments
        $ids = array_column($comments, 'comment_id');
        if ($ids) {
            $replies = $this->db->table('comments')
                ->whereIn('parent_id', $ids)
                ->where('status', 'approved')
                ->where('deleted_at IS NULL')
                ->select('comment_id, parent_id, author_name, author_url, content, created_at')
                ->orderBy('created_at', 'ASC')
                ->get()->getResultArray();

            $replyMap = [];
            foreach ($replies as $r) {
                $replyMap[(int) $r['parent_id']][] = $r;
            }
            foreach ($comments as &$c) {
                $c['replies'] = $replyMap[(int) $c['comment_id']] ?? [];
            }
        }

        return ['data' => $comments, 'total' => $total];
    }
}
