<?php

namespace App\Controllers\Api\Admin;

use CodeIgniter\HTTP\ResponseInterface;
use CodeIgniter\RESTful\ResourceController;

class ReportsController extends ResourceController
{
    protected $format = 'json';

    private function authSiteId(): int
    {
        $ids = $_SERVER['ANS_SITE_IDS'] ?? [0];
        return (int) ($ids[0] ?? 0);
    }

    private function dateRange(): array
    {
        $start = $this->request->getGet('start_date') ?: date('Y-m-01', strtotime('-5 months'));
        $end   = $this->request->getGet('end_date')   ?: date('Y-m-d');
        return [$start, $end];
    }

    // Tab 1: articles published per month for this site
    public function bySite(): ResponseInterface
    {
        $siteId        = $this->authSiteId();
        [$start, $end] = $this->dateRange();

        $rows = \Config\Database::connect()
            ->table('posts')
            ->select("DATE_FORMAT(published_at, '%Y-%m') as month, COUNT(*) as total")
            ->where('site_id', $siteId)
            ->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->where('published_at >=', $start)
            ->where('published_at <=', $end . ' 23:59:59')
            ->groupBy('month')
            ->orderBy('month', 'ASC')
            ->get()->getResultArray();

        $total = array_sum(array_column($rows, 'total'));

        return $this->respond([
            'monthly' => $rows,
            'total'   => $total,
            'start'   => $start,
            'end'     => $end,
        ]);
    }

    // Tab 2: articles per author ranking
    public function byAuthor(): ResponseInterface
    {
        $siteId        = $this->authSiteId();
        [$start, $end] = $this->dateRange();

        $rows = \Config\Database::connect()
            ->table('posts p')
            ->select('p.author_id,
                      COALESCE(d.full_name, d.display_name, u.email) as name,
                      COUNT(*) as total')
            ->join('users u', 'u.user_id = p.author_id', 'left')
            ->join('user_details d', 'd.user_id = p.author_id', 'left')
            ->where('p.site_id', $siteId)
            ->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)
            ->where('p.published_at <=', $end . ' 23:59:59')
            ->groupBy('p.author_id')
            ->orderBy('total', 'DESC')
            ->get()->getResultArray();

        $grandTotal = array_sum(array_column($rows, 'total'));

        foreach ($rows as &$row) {
            $row['percent'] = $grandTotal > 0
                ? round($row['total'] / $grandTotal * 100, 1)
                : 0;
        }

        return $this->respond([
            'authors'     => $rows,
            'grand_total' => $grandTotal,
        ]);
    }

    // Tab 3: articles per editor ranking
    public function byEditor(): ResponseInterface
    {
        $siteId        = $this->authSiteId();
        [$start, $end] = $this->dateRange();

        $rows = \Config\Database::connect()
            ->table('posts p')
            ->select('p.editor_id,
                      COALESCE(d.full_name, d.display_name, u.email) as name,
                      COUNT(*) as total')
            ->join('users u', 'u.user_id = p.editor_id', 'left')
            ->join('user_details d', 'd.user_id = p.editor_id', 'left')
            ->where('p.site_id', $siteId)
            ->where('p.status', 'publish')
            ->where('p.editor_id IS NOT NULL')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)
            ->where('p.published_at <=', $end . ' 23:59:59')
            ->groupBy('p.editor_id')
            ->orderBy('total', 'DESC')
            ->get()->getResultArray();

        $grandTotal = array_sum(array_column($rows, 'total'));

        foreach ($rows as &$row) {
            $row['percent'] = $grandTotal > 0
                ? round($row['total'] / $grandTotal * 100, 1)
                : 0;
        }

        return $this->respond([
            'editors'     => $rows,
            'grand_total' => $grandTotal,
        ]);
    }

    // Tab 4: popular content by view count
    public function byContent(): ResponseInterface
    {
        $siteId        = $this->authSiteId();
        [$start, $end] = $this->dateRange();
        $limit         = min(50, (int) ($this->request->getGet('limit') ?? 20));

        $rows = \Config\Database::connect()
            ->table('posts p')
            ->select('p.post_id, p.title, p.slug, p.view_count, p.published_at,
                      c.name as category_name,
                      COALESCE(d.full_name, d.display_name, u.email) as author_name')
            ->join('categories c', 'c.category_id = p.category_id', 'left')
            ->join('users u', 'u.user_id = p.author_id', 'left')
            ->join('user_details d', 'd.user_id = p.author_id', 'left')
            ->where('p.site_id', $siteId)
            ->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)
            ->where('p.published_at <=', $end . ' 23:59:59')
            ->orderBy('p.view_count', 'DESC')
            ->limit($limit)
            ->get()->getResultArray();

        return $this->respond(['articles' => $rows]);
    }

    // Tab 5: articles per category
    public function byCategory(): ResponseInterface
    {
        $siteId        = $this->authSiteId();
        [$start, $end] = $this->dateRange();

        $rows = \Config\Database::connect()
            ->table('posts p')
            ->select('c.category_id, c.name, COUNT(*) as total')
            ->join('categories c', 'c.category_id = p.category_id', 'left')
            ->where('p.site_id', $siteId)
            ->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)
            ->where('p.published_at <=', $end . ' 23:59:59')
            ->groupBy('p.category_id')
            ->orderBy('total', 'DESC')
            ->get()->getResultArray();

        $grandTotal = array_sum(array_column($rows, 'total'));

        foreach ($rows as &$row) {
            $row['percent'] = $grandTotal > 0
                ? round($row['total'] / $grandTotal * 100, 1)
                : 0;
        }

        return $this->respond([
            'categories'  => $rows,
            'grand_total' => $grandTotal,
        ]);
    }

    // CSV export
    public function export(): ResponseInterface
    {
        $type          = $this->request->getGet('type') ?? 'author';
        [$start, $end] = $this->dateRange();

        $map = [
            'site'     => 'bySiteData',
            'author'   => 'byAuthorData',
            'editor'   => 'byEditorData',
            'content'  => 'byContentData',
            'category' => 'byCategoryData',
        ];

        if (! isset($map[$type])) {
            return $this->respond(['error' => 'invalid_type'], 422);
        }

        [$headers, $rows] = $this->{$map[$type]}($start, $end);

        $csv = implode(',', $headers) . "\n";
        foreach ($rows as $row) {
            $csv .= implode(',', array_map(
                fn($v) => '"' . str_replace('"', '""', (string) $v) . '"',
                $row
            )) . "\n";
        }

        return $this->response
            ->setHeader('Content-Type', 'text/csv; charset=utf-8')
            ->setHeader('Content-Disposition', "attachment; filename=\"report-{$type}-{$start}--{$end}.csv\"")
            ->setBody("\xEF\xBB\xBF" . $csv); // BOM for Excel UTF-8
    }

    // ── Private data helpers for CSV ───────────────────────────────────────

    private function bySiteData(string $start, string $end): array
    {
        $siteId = $this->authSiteId();
        $rows   = \Config\Database::connect()
            ->table('posts')
            ->select("DATE_FORMAT(published_at, '%Y-%m') as Bulan, COUNT(*) as Jumlah")
            ->where('site_id', $siteId)->where('status', 'publish')
            ->where('deleted_at IS NULL')
            ->where('published_at >=', $start)->where('published_at <=', $end . ' 23:59:59')
            ->groupBy('Bulan')->orderBy('Bulan', 'ASC')
            ->get()->getResultArray();

        return [['Bulan', 'Jumlah Artikel'], array_map(fn($r) => [$r['Bulan'], $r['Jumlah']], $rows)];
    }

    private function byAuthorData(string $start, string $end): array
    {
        $siteId = $this->authSiteId();
        $rows   = \Config\Database::connect()
            ->table('posts p')
            ->select('COALESCE(d.full_name, u.email) as Penulis, COUNT(*) as Jumlah')
            ->join('users u', 'u.user_id = p.author_id', 'left')
            ->join('user_details d', 'd.user_id = p.author_id', 'left')
            ->where('p.site_id', $siteId)->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)->where('p.published_at <=', $end . ' 23:59:59')
            ->groupBy('p.author_id')->orderBy('Jumlah', 'DESC')
            ->get()->getResultArray();

        return [['Penulis', 'Jumlah Artikel'], array_map(fn($r) => [$r['Penulis'], $r['Jumlah']], $rows)];
    }

    private function byEditorData(string $start, string $end): array
    {
        $siteId = $this->authSiteId();
        $rows   = \Config\Database::connect()
            ->table('posts p')
            ->select('COALESCE(d.full_name, u.email) as Editor, COUNT(*) as Jumlah')
            ->join('users u', 'u.user_id = p.editor_id', 'left')
            ->join('user_details d', 'd.user_id = p.editor_id', 'left')
            ->where('p.site_id', $siteId)->where('p.status', 'publish')
            ->where('p.editor_id IS NOT NULL')->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)->where('p.published_at <=', $end . ' 23:59:59')
            ->groupBy('p.editor_id')->orderBy('Jumlah', 'DESC')
            ->get()->getResultArray();

        return [['Editor', 'Jumlah Artikel'], array_map(fn($r) => [$r['Editor'], $r['Jumlah']], $rows)];
    }

    private function byContentData(string $start, string $end): array
    {
        $siteId = $this->authSiteId();
        $rows   = \Config\Database::connect()
            ->table('posts p')
            ->select('p.title as Judul, p.view_count as Views, c.name as Kategori, p.published_at as Tanggal')
            ->join('categories c', 'c.category_id = p.category_id', 'left')
            ->where('p.site_id', $siteId)->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)->where('p.published_at <=', $end . ' 23:59:59')
            ->orderBy('p.view_count', 'DESC')->limit(100)
            ->get()->getResultArray();

        return [
            ['Judul', 'Views', 'Kategori', 'Tanggal Terbit'],
            array_map(fn($r) => [$r['Judul'], $r['Views'], $r['Kategori'], $r['Tanggal']], $rows),
        ];
    }

    private function byCategoryData(string $start, string $end): array
    {
        $siteId = $this->authSiteId();
        $rows   = \Config\Database::connect()
            ->table('posts p')
            ->select('COALESCE(c.name, "Tanpa Kategori") as Kategori, COUNT(*) as Jumlah')
            ->join('categories c', 'c.category_id = p.category_id', 'left')
            ->where('p.site_id', $siteId)->where('p.status', 'publish')
            ->where('p.deleted_at IS NULL')
            ->where('p.published_at >=', $start)->where('p.published_at <=', $end . ' 23:59:59')
            ->groupBy('p.category_id')->orderBy('Jumlah', 'DESC')
            ->get()->getResultArray();

        return [['Kategori', 'Jumlah Artikel'], array_map(fn($r) => [$r['Kategori'], $r['Jumlah']], $rows)];
    }
}
