<?php
$seo_title = 'Tag: ' . ($tag['name'] ?? '') . ' — ' . $site['site_name'];
$seo_desc  = '';
$siteBase  = 'https://' . $site['site_domain'];
$tagUrl    = $siteBase . '/tag/' . ($tag['slug'] ?? '');
?>
<script type="application/ld+json"><?= json_encode([
    '@context'   => 'https://schema.org',
    '@type'      => 'CollectionPage',
    'name'       => 'Tag: ' . ($tag['name'] ?? ''),
    'url'        => $tagUrl,
    'inLanguage' => 'id-ID',
    'isPartOf'   => ['@type' => 'WebSite', 'name' => $site['site_name'], 'url' => $siteBase],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<script type="application/ld+json"><?= json_encode([
    '@context'        => 'https://schema.org',
    '@type'           => 'BreadcrumbList',
    'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Beranda',              'item' => $siteBase . '/'],
        ['@type' => 'ListItem', 'position' => 2, 'name' => 'Tag: ' . ($tag['name'] ?? ''), 'item' => $tagUrl],
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<div class="container-kabar layout-main">
    <div class="content-area">

        <header class="page-header">
            <h1 class="page-title">Tag: <em><?= esc($tag['name'] ?? '') ?></em></h1>
        </header>

        <?php if (!empty($posts)): ?>
        <ul class="news-list">
            <?php foreach ($posts as $p): ?>
            <li>
                <div class="news-item">
                    <?php if (!empty($p['image'])): ?>
                    <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>" class="news-thumb">
                        <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                    </a>
                    <?php else: ?>
                    <div class="news-thumb"></div>
                    <?php endif ?>
                    <div class="news-body">
                        <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>" class="news-cat"><?= esc($p['category_name'] ?? '') ?></a>
                        <h3 class="news-title">
                            <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
                        </h3>
                        <div class="news-meta">
                            <time datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time>
                        </div>
                    </div>
                </div>
            </li>
            <?php endforeach ?>
        </ul>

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

    <aside class="sidebar d-none d-lg-block" aria-label="Sidebar">
        <?= $this->setData(['position' => 'sidebar_top'])->include('partials/ad') ?>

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

        <?= $this->setData(['position' => 'sidebar_mid'])->include('partials/ad') ?>
    </aside>
</div>
