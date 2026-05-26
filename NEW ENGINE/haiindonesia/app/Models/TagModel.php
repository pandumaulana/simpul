<?php

namespace App\Models;

use CodeIgniter\Model;

class TagModel extends Model
{
    protected $table      = 'tags';
    protected $primaryKey = 'tag_id';
    protected $returnType = 'array';
    protected $useTimestamps = true;

    protected $allowedFields = [
        'site_id', 'name', 'slug', 'count',
    ];

    public function listBySite(int $siteId, string $search = ''): array
    {
        $builder = $this->where('site_id', $siteId);
        if ($search !== '') {
            $builder->like('name', $search);
        }
        return $builder->orderBy('count', 'DESC')->findAll(50);
    }

    public function findOrCreate(int $siteId, string $name): int
    {
        helper('url');
        $slug = url_title($name, '-', true);
        $tag  = $this->where('site_id', $siteId)->where('slug', $slug)->first();
        if ($tag) {
            return (int) $tag['tag_id'];
        }
        return (int) $this->insert(['site_id' => $siteId, 'name' => $name, 'slug' => $slug]);
    }
}
