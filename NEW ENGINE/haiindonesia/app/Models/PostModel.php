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
        $page    = max(1, (int) ($filters['page'] ?? 1));
        $perPage = 20;

        // Build count query
        $countBuilder = $this->db->table('posts')
            ->where('site_id', $siteId)
            ->where('deleted_at IS NULL');

        if (! empty($filters['status'])) {
            $countBuilder->where('status', $filters['status']);
        }
        if (! empty($filters['author_id'])) {
            $countBuilder->where('author_id', $filters['author_id']);
        }
        if (! empty($filters['category_id'])) {
            $countBuilder->where('category_id', $filters['category_id']);
        }
        if (! empty($filters['q'])) {
            $countBuilder->like('title', $filters['q']);
        }
        if (! empty($filters['type'])) {
            $countBuilder->where('type', $filters['type']);
        } else {
            $countBuilder->where('type', 'konten');
        }
        $total = $countBuilder->countAllResults();

        // Build data query
        $dataBuilder = $this->db->table('posts')
            ->select('posts.*, c.slug AS category_slug')
            ->join('categories c', 'c.category_id = posts.category_id', 'left')
            ->where('posts.site_id', $siteId)
            ->where('posts.deleted_at IS NULL')
            ->orderBy('posts.post_id', 'DESC')
            ->limit($perPage, ($page - 1) * $perPage);

        if (! empty($filters['status'])) {
            $dataBuilder->where('posts.status', $filters['status']);
        }
        if (! empty($filters['author_id'])) {
            $dataBuilder->where('posts.author_id', $filters['author_id']);
        }
        if (! empty($filters['category_id'])) {
            $dataBuilder->where('posts.category_id', $filters['category_id']);
        }
        if (! empty($filters['q'])) {
            $dataBuilder->like('posts.title', $filters['q']);
        }
        if (! empty($filters['type'])) {
            $dataBuilder->where('posts.type', $filters['type']);
        } else {
            $dataBuilder->where('posts.type', 'konten');
        }

        return [
            'data'  => $dataBuilder->get()->getResultArray(),
            'total' => $total,
            'page'  => $page,
        ];
    }

    public function canTransition(string $from, string $to): bool
    {
        return in_array($to, self::TRANSITIONS[$from] ?? [], true);
    }

    public function syncTags(int $postId, array $tagIds): void
    {
        $this->db->transStart();
        $this->db->table('post_tags')->where('post_id', $postId)->delete();
        foreach ($tagIds as $tagId) {
            $this->db->table('post_tags')->insert([
                'post_id' => $postId,
                'tag_id'  => (int) $tagId,
            ]);
        }
        $this->db->transComplete();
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
