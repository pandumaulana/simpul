<?php

namespace App\Libraries;

/**
 * Google Indexing API v3
 *
 * Requires a service account JSON key file with Indexing API enabled.
 * Configure via .env:
 *   GOOGLE_INDEXING_KEY_FILE=/path/to/service-account.json
 *
 * Setup steps:
 *   1. Enable Indexing API in Google Cloud Console
 *   2. Create service account → download JSON key
 *   3. Add service account email as Owner in Google Search Console
 *   4. Set GOOGLE_INDEXING_KEY_FILE in .env
 */
class GoogleIndexingService
{
    private const TOKEN_ENDPOINT = 'https://oauth2.googleapis.com/token';
    private const INDEXING_ENDPOINT = 'https://indexing.googleapis.com/v3/urlNotifications:publish';
    private const SCOPE = 'https://www.googleapis.com/auth/indexing';

    private ?string $accessToken = null;
    private int     $tokenExpiry = 0;

    /**
     * Notify Google that a URL was updated or deleted.
     *
     * @param  string $url  Full URL, e.g. https://example.com/news/article-slug
     * @param  string $type URL_UPDATED | URL_DELETED
     * @throws \RuntimeException on configuration or API error
     */
    public function notify(string $url, string $type = 'URL_UPDATED'): void
    {
        $token = $this->getAccessToken();

        $payload = json_encode(['url' => $url, 'type' => $type]);

        $ch = curl_init(self::INDEXING_ENDPOINT);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 15,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                "Authorization: Bearer {$token}",
            ],
        ]);

        $body   = curl_exec($ch);
        $status = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err    = curl_error($ch);
        curl_close($ch);

        if ($err) {
            throw new \RuntimeException("Google Indexing cURL error: {$err}");
        }

        if ($status >= 400) {
            $decoded = json_decode($body, true);
            $msg = $decoded['error']['message'] ?? $body;
            throw new \RuntimeException("Google Indexing API error {$status}: {$msg}");
        }
    }

    // ── OAuth2 service-account token ──────────────────────────────────────

    private function getAccessToken(): string
    {
        if ($this->accessToken && time() < $this->tokenExpiry - 30) {
            return $this->accessToken;
        }

        $keyFile = env('GOOGLE_INDEXING_KEY_FILE', '');
        if (! $keyFile || ! file_exists($keyFile)) {
            throw new \RuntimeException('GOOGLE_INDEXING_KEY_FILE not configured or file not found');
        }

        $key = json_decode(file_get_contents($keyFile), true);
        if (! isset($key['client_email'], $key['private_key'])) {
            throw new \RuntimeException('Invalid service account key file');
        }

        $now = time();
        $exp = $now + 3600;

        $header  = $this->base64url(json_encode(['alg' => 'RS256', 'typ' => 'JWT']));
        $claims  = $this->base64url(json_encode([
            'iss'   => $key['client_email'],
            'scope' => self::SCOPE,
            'aud'   => self::TOKEN_ENDPOINT,
            'exp'   => $exp,
            'iat'   => $now,
        ]));

        $input = "{$header}.{$claims}";
        $sig   = '';

        if (! openssl_sign($input, $sig, $key['private_key'], 'SHA256')) {
            throw new \RuntimeException('Failed to sign JWT for Google service account');
        }

        $jwt = $input . '.' . $this->base64url($sig);

        $ch = curl_init(self::TOKEN_ENDPOINT);
        curl_setopt_array($ch, [
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => http_build_query([
                'grant_type' => 'urn:ietf:params:oauth:grant-type:jwt-bearer',
                'assertion'  => $jwt,
            ]),
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_TIMEOUT        => 15,
        ]);

        $body = curl_exec($ch);
        $err  = curl_error($ch);
        curl_close($ch);

        if ($err) {
            throw new \RuntimeException("Google OAuth2 cURL error: {$err}");
        }

        $data = json_decode($body, true);
        if (empty($data['access_token'])) {
            throw new \RuntimeException('Failed to obtain Google access token: ' . $body);
        }

        $this->accessToken = $data['access_token'];
        $this->tokenExpiry = $now + (int) ($data['expires_in'] ?? 3600);

        return $this->accessToken;
    }

    private function base64url(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }
}
