<?php
$seo_title = $seo_title ?? ('E-Paper — ' . $site['site_name']);
$seo_desc  = $seo_desc  ?? '';
?>
<style>
.elist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1.5rem; }
.elist-card { display: block; text-decoration: none; color: inherit; border-radius: 10px; overflow: hidden; border: 1px solid var(--bs-border-color); background: var(--bs-body-bg); transition: box-shadow .15s; }
.elist-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,.12); }
.elist-cover { aspect-ratio: 3/4; background: linear-gradient(135deg, var(--bs-secondary-bg), var(--bs-tertiary-bg, #e2e8f0)); display: flex; align-items: center; justify-content: center; overflow: hidden; }
.elist-cover img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s; }
.elist-card:hover .elist-cover img { transform: scale(1.03); }
.elist-cover-placeholder { font-size: 3.5rem; }
.elist-body { padding: 10px 12px 14px; }
.elist-label { font-size: .68rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .6px; display: block; margin-bottom: 4px; }
.elist-title { font-size: .875rem; font-weight: 700; line-height: 1.35; margin: 0 0 6px; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.elist-meta { font-size: .72rem; color: var(--bs-secondary-color); }
.elist-dl { display: inline-flex; align-items: center; gap: 4px; margin-top: 6px; font-size: .72rem; font-weight: 600; color: var(--kabar-primary); }
</style>

<div class="container-kabar" style="padding-block: 2rem 3rem;">
    <header class="page-header" style="margin-bottom: 1.5rem;">
        <h1 class="page-title">E-Paper</h1>
        <?php if (!empty($total)): ?>
        <p class="page-desc"><?= $total ?> edisi tersedia</p>
        <?php endif ?>
    </header>

    <?php if (empty($posts)): ?>
    <p class="empty-state">Belum ada e-paper yang dipublikasikan.</p>
    <?php else: ?>
    <div class="elist-grid">
        <?php foreach ($posts as $p):
            $catSlug = url_title($p['category_name'] ?? 'epaper', '-', true);
            $href    = '/' . esc($catSlug) . '/' . esc($p['slug']);
        ?>
        <a class="elist-card" href="<?= $href ?>">
            <div class="elist-cover">
                <?php if (!empty($p['image'])): ?>
                <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                <?php else: ?>
                <span class="elist-cover-placeholder">📰</span>
                <?php endif ?>
            </div>
            <div class="elist-body">
                <span class="elist-label">E-Paper</span>
                <h2 class="elist-title"><?= esc($p['title']) ?></h2>
                <span class="elist-meta"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></span>
                <?php if (!empty($p['content'])): ?>
                <div class="elist-dl">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Baca / Unduh
                </div>
                <?php endif ?>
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
