<?php

namespace App\Models;

use CodeIgniter\Model;

class PostRevisionModel extends Model
{
    protected $table      = 'post_revisions';
    protected $primaryKey = 'revision_id';
    protected $returnType = 'array';
    protected $useTimestamps = false;

    protected $allowedFields = [
        'post_id', 'user_id', 'title', 'content', 'excerpt', 'note',
    ];

    public function saveRevision(int $postId, int $userId, array $post, string $note = ''): void
    {
        $this->insert([
            'post_id'  => $postId,
            'user_id'  => $userId,
            'title'    => $post['title']   ?? '',
            'content'  => $post['content'] ?? '',
            'excerpt'  => $post['excerpt'] ?? '',
            'note'     => $note,
        ]);

        // Keep only the latest 30 revisions per post to avoid table bloat
        $ids = $this->db->table('post_revisions')
            ->select('revision_id')
            ->where('post_id', $postId)
            ->orderBy('revision_id', 'DESC')
            ->limit(100)
            ->get()
            ->getResultArray();

        if (count($ids) > 30) {
            $toDelete = array_slice(array_column($ids, 'revision_id'), 30);
            $this->db->table('post_revisions')
                ->whereIn('revision_id', $toDelete)
                ->delete();
        }
    }

    public function listForPost(int $postId, int $limit = 20): array
    {
        return $this->db->table('post_revisions pr')
            ->select('pr.revision_id, pr.post_id, pr.user_id, pr.title, pr.note, pr.created_at,
                      COALESCE(d.full_name, d.display_name, u.email) as user_name')
            ->join('users u', 'u.user_id = pr.user_id', 'left')
            ->join('user_details d', 'd.user_id = pr.user_id', 'left')
            ->where('pr.post_id', $postId)
            ->orderBy('pr.revision_id', 'DESC')
            ->limit($limit)
            ->get()
            ->getResultArray();
    }
}
