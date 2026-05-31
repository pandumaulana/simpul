<?php

namespace App\Filters;

use CodeIgniter\Filters\FilterInterface;
use CodeIgniter\HTTP\RequestInterface;
use CodeIgniter\HTTP\ResponseInterface;

class PublicApiRateLimit implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $throttler = \Config\Services::throttler();
        $ip        = preg_replace('/[^a-zA-Z0-9_\-]/', '_', $request->getIPAddress());

        // 60 requests per minute per IP
        if (! $throttler->check('pubapi_' . $ip, 60, MINUTE)) {
            return service('response')
                ->setStatusCode(429)
                ->setHeader('Retry-After', '60')
                ->setJSON(['error' => 'too_many_requests', 'retry_after' => 60]);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null): void {}
}
