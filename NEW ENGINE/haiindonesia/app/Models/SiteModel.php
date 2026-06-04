<?php

namespace App\Models;

use CodeIgniter\Model;

class SiteModel extends Model
{
    protected $table      = 'sites';
    protected $primaryKey = 'site_id';
    protected $returnType = 'array';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'site_name', 'site_domain', 'site_title', 'site_tagline',
        'site_desc', 'site_keyword', 'site_logo', 'site_favicon',
        'site_color', 'site_company', 'site_address', 'site_workshop',
        'site_email', 'site_phone', 'site_social', 'site_ga_id',
        'site_adsense_id', 'site_status', 'donation_enabled',
    ];

    public function findByDomain(string $domain): ?array
    {
        return $this->where('site_domain', $domain)
                    ->where('site_status', 'active')
                    ->first();
    }
}
