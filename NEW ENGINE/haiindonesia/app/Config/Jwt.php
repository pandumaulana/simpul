<?php

namespace Config;

use CodeIgniter\Config\BaseConfig;

class Jwt extends BaseConfig
{
    public string $secret     = '';
    public int    $accessExp  = 900;
    public int    $refreshExp = 2592000;

    public function __construct()
    {
        parent::__construct();
        $this->secret     = env('JWT_SECRET', 'change-me');
        $this->accessExp  = (int) env('JWT_ACCESS_EXP', 900);
        $this->refreshExp = (int) env('JWT_REFRESH_EXP', 2592000);
    }
}
