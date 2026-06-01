<?php
$seo_title = $seo_title ?? ('Video — ' . $site['site_name']);
$seo_desc  = $seo_desc  ?? '';

function extractYtId(string $url): ?string {
    if (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $url, $m)) {
        return $m[1];
    }
    return null;
}
?>
<style>
.vlist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.25rem; }
.vlist-card { background: var(--bs-body-bg); border: 1px solid var(--bs-border-color); border-radius: 10px; overflow: hidden; text-decoration: none; color: inherit; display: flex; flex-direction: column; transition: box-shadow .15s; }
.vlist-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,.1); }
.vlist-thumb { position: relative; aspect-ratio: 16/9; background: var(--bs-secondary-bg); overflow: hidden; }
.vlist-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s; }
.vlist-card:hover .vlist-thumb img { transform: scale(1.04); }
.vlist-play { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; }
.vlist-play span { width: 44px; height: 44px; background: rgba(0,0,0,.65); border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 18px; padding-left: 3px; }
.vlist-no-thumb { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 3rem; color: var(--bs-secondary-color); }
.vlist-body { padding: 12px 14px 14px; flex: 1; display: flex; flex-direction: column; gap: 6px; }
.vlist-cat { font-size: .7rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .5px; }
.vlist-title { font-size: .95rem; font-weight: 700; line-height: 1.35; margin: 0; color: var(--bs-body-color); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.vlist-meta { font-size: .75rem; color: var(--bs-secondary-color); margin-top: auto; }
</style>

<div class="container-kabar" style="padding-block: 2rem 3rem;">
    <header class="page-header" style="margin-bottom: 1.5rem;">
        <h1 class="page-title">Video</h1>
        <?php if (!empty($total)): ?>
        <p class="page-desc"><?= $total ?> video tersedia</p>
        <?php endif ?>
    </header>

    <?php if (empty($posts)): ?>
    <p class="empty-state">Belum ada video yang dipublikasikan.</p>
    <?php else: ?>
    <div class="vlist-grid">
        <?php foreach ($posts as $p):
            $catSlug = url_title($p['category_name'] ?? 'video', '-', true);
            $href    = '/' . esc($catSlug) . '/' . esc($p['slug']);
            $ytId    = !empty($p['content']) ? extractYtId($p['content']) : null;
            $isBunny = !empty($p['content']) && str_contains($p['content'], 'iframe.mediadelivery.net');
        ?>
        <a class="vlist-card" href="<?= $href ?>">
            <div class="vlist-thumb">
                <?php if (!empty($p['image'])): ?>
                <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                <?php elseif ($ytId): ?>
                <img src="https://img.youtube.com/vi/<?= esc($ytId) ?>/hqdefault.jpg" alt="<?= esc($p['title']) ?>" loading="lazy">
                <?php else: ?>
                <div class="vlist-no-thumb">🎬</div>
                <?php endif ?>
                <div class="vlist-play"><span>&#9654;</span></div>
            </div>
            <div class="vlist-body">
                <?php if (!empty($p['category_name'])): ?>
                <span class="vlist-cat"><?= esc($p['category_name']) ?></span>
                <?php endif ?>
                <h2 class="vlist-title"><?= esc($p['title']) ?></h2>
                <span class="vlist-meta"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></span>
            </div>
        </a>
        <?php endforeach ?>
    </div>

    <?php
    $totalPages = ceil($total / $limit);
    if ($totalPages > 1): ?>
    <nav class="pagination" aria-label="Navigasi halaman" style="margin-top: 2rem;">
        <?php if ($page > 1): ?><a href="?page=<?= $page - 1 ?>" class="page-btn">&#8249;</a><?php endif ?>
        <span class="page-info">Halaman <?= $page ?> dari <?= $totalPages ?></span>
        <?php if ($page < $totalPages): ?><a href="?page=<?= $page + 1 ?>" class="page-btn">&#8250;</a><?php endif ?>
    </nav>
    <?php endif ?>
    <?php endif ?>
</div>
