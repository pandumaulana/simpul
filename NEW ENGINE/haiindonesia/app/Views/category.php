<?php
$cat       = $category ?? [];
$seo_title = ($cat['title'] ?? $cat['name'] ?? '') . ' — ' . $site['site_name'];
$seo_desc  = $cat['description'] ?? '';
?>
<div class="container-kabar layout-main">
    <div class="content-area">

        <header class="page-header">
            <h1 class="page-title"><?= esc($cat['name'] ?? '') ?></h1>
            <?php if (!empty($cat['description'])): ?>
            <p class="page-desc"><?= esc($cat['description']) ?></p>
            <?php endif ?>
        </header>

        <?php if (!empty($posts)): ?>
        <ul class="news-list">
            <?php foreach ($posts as $p): ?>
            <li>
                <div class="news-item">
                    <?php if (!empty($p['image'])): ?>
                    <a href="/<?= esc($cat['slug'] ?? '') ?>/<?= esc($p['slug']) ?>" class="news-thumb">
                        <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                    </a>
                    <?php else: ?>
                    <div class="news-thumb"></div>
                    <?php endif ?>
                    <div class="news-body">
                        <h3 class="news-title">
                            <a href="/<?= esc($cat['slug'] ?? '') ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
                        </h3>
                        <?php if (!empty($p['excerpt'])): ?>
                        <p class="news-excerpt"><?= esc($p['excerpt']) ?></p>
                        <?php endif ?>
                        <div class="news-meta">
                            <time datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time>
                        </div>
                    </div>
                </div>
            </li>
            <?php endforeach ?>
        </ul>

        <?php
        $totalPages = ceil(($total ?? 0) / ($perPage ?? 12));
        if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="Navigasi halaman">
            <?php if ($page > 1): ?>
            <a href="?page=<?= $page - 1 ?>" class="page-btn" aria-label="Sebelumnya">&#8249;</a>
            <?php endif ?>
            <span class="page-info">Halaman <?= $page ?> dari <?= $totalPages ?></span>
            <?php if ($page < $totalPages): ?>
            <a href="?page=<?= $page + 1 ?>" class="page-btn" aria-label="Berikutnya">&#8250;</a>
            <?php endif ?>
        </nav>
        <?php endif ?>

        <?php else: ?>
        <p class="empty-state">Belum ada artikel di kategori ini.</p>
        <?php endif ?>

    </div>

    <aside class="sidebar d-none d-lg-block" aria-label="Sidebar">
        <?= $this->include('partials/ad', ['position' => 'sidebar_top']) ?>

        <?php if (!empty($popular)): ?>
        <div class="sidebar-widget">
            <h3 class="widget-title">Terpopuler</h3>
            <ol class="popular-list">
                <?php foreach ($popular as $i => $p): ?>
                <li>
                    <span class="popular-num"><?= $i + 1 ?></span>
                    <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
                </li>
                <?php endforeach ?>
            </ol>
        </div>
        <?php endif ?>
    </aside>
</div>
