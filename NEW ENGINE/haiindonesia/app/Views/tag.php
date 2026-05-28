<?php
$seo_title = 'Tag: ' . ($tag['name'] ?? '') . ' — ' . $site['site_name'];
$seo_desc  = '';
?>
<div class="container-kabar layout-main">
    <div class="content-area">

        <header class="page-header">
            <h1 class="page-title">Tag: <em><?= esc($tag['name'] ?? '') ?></em></h1>
        </header>

        <?php if (!empty($posts)): ?>
        <div class="news-grid">
            <?php foreach ($posts as $p): ?>
            <article class="news-item">
                <?php if (!empty($p['image'])): ?>
                <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>" class="news-thumb">
                    <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                </a>
                <?php endif ?>
                <div class="news-body">
                    <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>" class="news-cat"><?= esc($p['category_name'] ?? '') ?></a>
                    <h3 class="news-title">
                        <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
                    </h3>
                    <time class="news-time" datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time>
                </div>
            </article>
            <?php endforeach ?>
        </div>

        <?php
        $totalPages = ceil($total / $limit);
        if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="Navigasi halaman">
            <?php if ($page > 1): ?><a href="?page=<?= $page - 1 ?>" class="page-btn">&#8249;</a><?php endif ?>
            <span class="page-info">Halaman <?= $page ?> dari <?= $totalPages ?></span>
            <?php if ($page < $totalPages): ?><a href="?page=<?= $page + 1 ?>" class="page-btn">&#8250;</a><?php endif ?>
        </nav>
        <?php endif ?>

        <?php else: ?>
        <p class="empty-state">Belum ada artikel dengan tag ini.</p>
        <?php endif ?>

    </div>
    <aside class="sidebar d-none d-lg-block"></aside>
</div>
