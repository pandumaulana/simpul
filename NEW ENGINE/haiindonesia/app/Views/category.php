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
            <li><a class="news-item" href="/<?= esc($cat['slug'] ?? '') ?>/<?= esc($p['slug']) ?>">
                <figure class="news-thumb">
                    <?php if (!empty($p['image'])): ?>
                    <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                    <?php endif ?>
                </figure>
                <div class="news-body">
                    <span class="news-eyebrow"><?= esc($p['category_name'] ?? $cat['name'] ?? '') ?></span>
                    <h3 class="news-title"><?= esc($p['title']) ?></h3>
                    <?php if (!empty($p['excerpt'])): ?>
                    <p class="news-excerpt"><?= esc($p['excerpt']) ?></p>
                    <?php endif ?>
                    <p class="news-meta"><time datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time></p>
                </div>
            </a></li>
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
        <?= $this->setData(['position' => 'sidebar_top'])->include('partials/ad') ?>

        <?php if (!empty($popular)): ?>
        <section aria-labelledby="trending-cat-heading">
            <header class="section-header" style="padding-top: 0;">
                <h2 class="section-title" id="trending-cat-heading">Trending</h2>
            </header>
            <ol class="news-list news-list--numbered">
                <?php foreach ($popular as $p): ?>
                <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                    <div class="news-body">
                        <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                        <h3 class="news-title"><?= esc($p['title']) ?></h3>
                        <p class="news-meta"><span><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?><?= !empty($p['view_count']) ? ' • ' . number_format($p['view_count']) . ' dibaca' : '' ?></span></p>
                    </div>
                </a></li>
                <?php endforeach ?>
            </ol>
        </section>
        <?php endif ?>

        <?= $this->setData(['position' => 'sidebar_mid'])->include('partials/ad') ?>
    </aside>
</div>
