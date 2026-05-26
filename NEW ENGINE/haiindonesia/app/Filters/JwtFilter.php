<?php

namespace App\Filters;

use App\Libraries\JwtHelper;
use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class JwtFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $token = $request->getCookie('ans_access');

        if (! $token) {
            return response()->setStatusCode(401)->setJSON(['error' => 'unauthenticated']);
        }

        $jwt     = new JwtHelper();
        $payload = $jwt->verify($token);

        if (! $payload) {
            return response()->setStatusCode(401)->setJSON(['error' => 'token_invalid']);
        }

        $_SERVER['ANS_USER_ID']  = $payload->sub;
        $_SERVER['ANS_ROLE']     = $payload->role;
        $_SERVER['ANS_SITE_IDS'] = (array) $payload->site_ids;
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        // nothing
    }
}
