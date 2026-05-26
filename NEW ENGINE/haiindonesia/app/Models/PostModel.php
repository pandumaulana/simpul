<?php

namespace App\Models;

use CodeIgniter\Model;

class PostModel extends Model
{
    protected $table      = 'posts';
    protected $primaryKey = 'post_id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'site_id', 'author_id', 'editor_id', 'category_id',
        'title', 'slug', 'content', 'excerpt',
        'image', 'image_caption', 'image_credit',
        'author_name', 'editor_name', 'category_name', 'tag_list',
        'type', 'status', 'published_at', 'scheduled_at', 'expired_at',
        'is_headline', 'is_featured', 'is_indepth',
        'meta_title', 'meta_desc', 'meta_keyword', 'attribute',
        'latitude', 'longitude', 'location_name', 'mime_type',
    ];

    public const TRANSITIONS = [
        'draft'   => ['pending'],
        'pending' => ['publish', 'draft'],
        'publish' => ['archive'],
        'archive' => [],
    ];

    public function listBySite(int $siteId, array $filters = []): array
    {
        $builder = $this->where('site_id', $siteId);

        if (! empty($filters['status'])) {
            $builder->where('status', $filters['status']);
        }
        if (! empty($filters['author_id'])) {
            $builder->where('author_id', $filters['author_id']);
        }
        if (! empty($filters['category_id'])) {
            $builder->where('category_id', $filters['category_id']);
        }
        if (! empty($filters['q'])) {
            $builder->like('title', $filters['q']);
        }

        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = 20;

        return [
            'data'  => $builder->orderBy('post_id', 'DESC')
                               ->findAll($perPage, ($page - 1) * $perPage),
            'total' => $builder->countAllResults(false),
            'page'  => $page,
        ];
    }

    public function canTransition(string $from, string $to): bool
    {
        return in_array($to, self::TRANSITIONS[$from] ?? [], true);
    }

    public function syncTags(int $postId, array $tagIds): void
    {
        $this->db->table('post_tags')->where('post_id', $postId)->delete();
        foreach ($tagIds as $tagId) {
            $this->db->table('post_tags')->insert([
                'post_id' => $postId,
                'tag_id'  => (int) $tagId,
            ]);
        }
    }

    public function getTagIds(int $postId): array
    {
        $rows = $this->db->table('post_tags')
            ->select('tag_id')
            ->where('post_id', $postId)
            ->get()->getResultArray();
        return array_column($rows, 'tag_id');
    }
}
