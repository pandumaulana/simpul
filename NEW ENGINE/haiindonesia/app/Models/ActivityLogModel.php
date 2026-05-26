<?php

namespace App\Models;

use CodeIgniter\Model;

class ActivityLogModel extends Model
{
    protected $table      = 'activity_logs';
    protected $primaryKey = 'log_id';
    protected $returnType = 'array';
    protected $useTimestamps = false;

    protected $allowedFields = [
        'user_id', 'site_id', 'action', 'entity_type', 'entity_id',
        'description', 'old_value', 'new_value', 'ip_address', 'user_agent',
    ];

    public function record(array $data): void
    {
        $request = service('request');
        $this->insert(array_merge([
            'ip_address' => $request->getIPAddress(),
            'user_agent' => $request->getUserAgent()->getAgentString(),
        ], $data));
    }
}
