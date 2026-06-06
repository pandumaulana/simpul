<?php

namespace App\Models;

use CodeIgniter\Model;

class CategoryModel extends Model
{
    protected $table      = 'categories';
    protected $primaryKey = 'category_id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'site_id', 'parent_id', 'name', 'slug', 'title',
        'description', 'keyword', 'type', 'sort_order', 'status', 'show_in_menu',
    ];

    public function listBySite(int $siteId): array
    {
        return $this->where('site_id', $siteId)
                    ->orderBy('sort_order', 'ASC')
                    ->findAll();
    }

    public function slugExists(int $siteId, string $slug, ?int $excludeId = null): bool
    {
        $builder = $this->where('site_id', $siteId)->where('slug', $slug);
        if ($excludeId) {
            $builder->where('category_id !=', $excludeId);
        }
        return $builder->countAllResults() > 0;
    }
}
