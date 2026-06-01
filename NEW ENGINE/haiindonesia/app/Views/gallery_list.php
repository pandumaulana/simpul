<?php
$seo_title = $seo_title ?? ('Galeri Foto — ' . $site['site_name']);
$seo_desc  = $seo_desc  ?? '';
?>
<style>
.glist-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem; }
.glist-card { display: block; text-decoration: none; color: inherit; border-radius: 10px; overflow: hidden; border: 1px solid var(--bs-border-color); background: var(--bs-body-bg); transition: box-shadow .15s; }
.glist-card:hover { box-shadow: 0 4px 20px rgba(0,0,0,.1); }
.glist-thumb { position: relative; aspect-ratio: 4/3; background: var(--bs-secondary-bg); overflow: hidden; }
.glist-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform .3s; }
.glist-card:hover .glist-thumb img { transform: scale(1.04); }
.glist-no-thumb { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 3rem; color: var(--bs-secondary-color); }
.glist-badge { position: absolute; bottom: 8px; right: 8px; background: rgba(0,0,0,.65); color: #fff; font-size: .7rem; font-weight: 700; padding: 3px 8px; border-radius: 20px; display: flex; align-items: center; gap: 4px; }
.glist-body { padding: 10px 12px 14px; }
.glist-cat { font-size: .7rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .5px; display: block; margin-bottom: 4px; }
.glist-title { font-size: .9rem; font-weight: 700; line-height: 1.35; margin: 0 0 6px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.glist-meta { font-size: .75rem; color: var(--bs-secondary-color); }
</style>

<div class="container-kabar" style="padding-block: 2rem 3rem;">
    <header class="page-header" style="margin-bottom: 1.5rem;">
        <h1 class="page-title">Galeri Foto</h1>
        <?php if (!empty($total)): ?>
        <p class="page-desc"><?= $total ?> galeri tersedia</p>
        <?php endif ?>
    </header>

    <?php if (empty($posts)): ?>
    <p class="empty-state">Belum ada galeri foto yang dipublikasikan.</p>
    <?php else: ?>
    <div class="glist-grid">
        <?php foreach ($posts as $p):
            $catSlug = url_title($p['category_name'] ?? 'gallery', '-', true);
            $href    = '/' . esc($catSlug) . '/' . esc($p['slug']);
        ?>
        <a class="glist-card" href="<?= $href ?>">
            <div class="glist-thumb">
                <?php if (!empty($p['image'])): ?>
                <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                <?php else: ?>
                <div class="glist-no-thumb">🖼</div>
                <?php endif ?>
                <span class="glist-badge">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="currentColor"><path d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5z"/></svg>
                    Foto
                </span>
            </div>
            <div class="glist-body">
                <?php if (!empty($p['category_name'])): ?>
                <span class="glist-cat"><?= esc($p['category_name']) ?></span>
                <?php endif ?>
                <h2 class="glist-title"><?= esc($p['title']) ?></h2>
                <span class="glist-meta"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></span>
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
