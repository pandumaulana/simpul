<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

/**
 * AI Assist — generates tags, SEO keywords, and article summaries.
 *
 * Configured via .env:
 *   AI_PROVIDER=gemini          # gemini | openai
 *   GEMINI_API_KEY=AIza...
 *   OPENAI_API_KEY=sk-...
 *   OPENAI_MODEL=gpt-4o-mini    # optional, default gpt-4o-mini
 */
class AiAssistController extends ResourceController
{
    protected $format = 'json';

    private const ACTIONS = ['tags', 'keywords', 'summarize', 'meta_title', 'meta_desc'];

    public function generate(): ResponseInterface
    {
        $body   = $this->request->getJSON(true) ?? [];
        $action = $body['action'] ?? '';
        $title  = trim($body['title'] ?? '');
        $text   = trim(strip_tags($body['content'] ?? ''));

        if (! in_array($action, self::ACTIONS, true)) {
            return $this->respond(['error' => 'invalid_action'], 422);
        }
        if (! $title && ! $text) {
            return $this->respond(['error' => 'title_or_content_required'], 422);
        }

        $prompt = $this->buildPrompt($action, $title, $text);

        try {
            $raw = $this->callAi($prompt);
            $result = $this->parseResult($action, $raw);
            return $this->respond(['result' => $result]);
        } catch (\Throwable $e) {
            log_message('error', '[AiAssist] ' . $e->getMessage());
            return $this->respond(['error' => 'ai_error', 'message' => $e->getMessage()], 502);
        }
    }

    private function buildPrompt(string $action, string $title, string $text): string
    {
        $snippet = mb_substr($text, 0, 2000);

        return match ($action) {
            'tags' =>
                "Berikan 5 hingga 8 tag yang relevan untuk artikel berita berikut.\n" .
                "Kembalikan HANYA JSON array of strings, tanpa markdown, tanpa penjelasan.\n" .
                "Contoh: [\"tag1\",\"tag2\",\"tag3\"]\n\n" .
                "Judul: {$title}\nKonten: {$snippet}",

            'keywords' =>
                "Berikan 5 hingga 10 long-tail keyword SEO dalam Bahasa Indonesia untuk artikel berita ini.\n" .
                "Kembalikan HANYA JSON array of strings, tanpa markdown, tanpa penjelasan.\n" .
                "Contoh: [\"keyword satu\",\"keyword dua\"]\n\n" .
                "Judul: {$title}\nKonten: {$snippet}",

            'summarize' =>
                "Buat ringkasan artikel berikut dalam 2-3 kalimat Bahasa Indonesia yang natural.\n" .
                "Gunakan sebagai excerpt berita. Kembalikan HANYA teks ringkasan, tanpa label, tanpa tanda kutip.\n\n" .
                "Judul: {$title}\nKonten: {$snippet}",

            'meta_title' =>
                "Buat SEO title untuk artikel berita berikut dalam Bahasa Indonesia.\n" .
                "Maksimal 60 karakter, menarik, mengandung keyword utama.\n" .
                "Kembalikan HANYA teks judul, tanpa label, tanpa tanda kutip, tanpa penjelasan.\n\n" .
                "Judul: {$title}\nKonten: {$snippet}",

            'meta_desc' =>
                "Buat meta description untuk artikel berita berikut dalam Bahasa Indonesia.\n" .
                "Antara 120-155 karakter, informatif, mengandung keyword utama, ajak pembaca klik.\n" .
                "Kembalikan HANYA teks deskripsi, tanpa label, tanpa tanda kutip, tanpa penjelasan.\n\n" .
                "Judul: {$title}\nKonten: {$snippet}",

            default => '',
        };
    }

    private function callAi(string $prompt): string
    {
        $provider = strtolower(env('AI_PROVIDER', 'gemini'));

        return match ($provider) {
            'openai'  => $this->callOpenAi($prompt),
            default   => $this->callGemini($prompt),
        };
    }

    private function callGemini(string $prompt): string
    {
        $key   = env('GEMINI_API_KEY', '');
        if (! $key) throw new \RuntimeException('GEMINI_API_KEY not configured');

        $model = env('GEMINI_MODEL', 'gemini-2.0-flash');
        $url   = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$key}";

        $payload = json_encode([
            'contents' => [[
                'parts' => [['text' => $prompt]],
            ]],
            'generationConfig' => [
                'temperature'     => 0.3,
                'maxOutputTokens' => 512,
            ],
        ]);

        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => ['Content-Type: application/json'],
            CURLOPT_TIMEOUT        => 30,
        ]);
        $resp = curl_exec($ch);
        $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($resp === false || $http >= 400) {
            throw new \RuntimeException("Gemini API error HTTP {$http}: " . ($resp ?: 'no response'));
        }

        $data = json_decode($resp, true);
        return $data['candidates'][0]['content']['parts'][0]['text'] ?? '';
    }

    private function callOpenAi(string $prompt): string
    {
        $key   = env('OPENAI_API_KEY', '');
        if (! $key) throw new \RuntimeException('OPENAI_API_KEY not configured');

        $model   = env('OPENAI_MODEL', 'gpt-4o-mini');
        $payload = json_encode([
            'model'    => $model,
            'messages' => [['role' => 'user', 'content' => $prompt]],
            'temperature' => 0.3,
            'max_tokens'  => 512,
        ]);

        $ch = curl_init('https://api.openai.com/v1/chat/completions');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST           => true,
            CURLOPT_POSTFIELDS     => $payload,
            CURLOPT_HTTPHEADER     => [
                'Content-Type: application/json',
                "Authorization: Bearer {$key}",
            ],
            CURLOPT_TIMEOUT => 30,
        ]);
        $resp = curl_exec($ch);
        $http = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);

        if ($resp === false || $http >= 400) {
            throw new \RuntimeException("OpenAI API error HTTP {$http}: " . ($resp ?: 'no response'));
        }

        $data = json_decode($resp, true);
        return $data['choices'][0]['message']['content'] ?? '';
    }

    private function parseResult(string $action, string $raw): array|string
    {
        $raw = trim($raw);

        if (in_array($action, ['summarize', 'meta_title', 'meta_desc'], true)) {
            $raw = preg_replace('/^```[a-z]*\n?/i', '', $raw);
            $raw = preg_replace('/\n?```$/', '', $raw);
            return trim($raw);
        }

        // Tags and keywords: expect JSON array
        // Strip possible markdown fences
        $cleaned = preg_replace('/^```[a-z]*\n?/i', '', $raw);
        $cleaned = preg_replace('/\n?```$/', '', trim($cleaned));

        // Extract JSON array if AI added prose before it
        if (preg_match('/(\[.*\])/s', $cleaned, $m)) {
            $cleaned = $m[1];
        }

        $arr = json_decode($cleaned, true);
        if (is_array($arr)) {
            return array_values(array_filter(array_map('strval', $arr)));
        }

        // Fallback: split by newlines or commas
        $parts = preg_split('/[\n,]+/', $cleaned);
        return array_values(array_filter(array_map(fn($p) => trim(trim($p, '"\'- ')), $parts)));
    }
}
