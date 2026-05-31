<?php
$seo_title = ($q ? 'Hasil pencarian: ' . $q : 'Pencarian') . ' — ' . $site['site_name'];
$seo_desc  = '';
?>
<div class="container-kabar layout-main">
    <div class="content-area">

        <header class="page-header">
            <h1 class="page-title">
                <?= $q ? 'Hasil pencarian: <em>' . esc($q) . '</em>' : 'Pencarian' ?>
            </h1>
            <?php if ($q && $total > 0): ?>
            <p class="page-desc"><?= $total ?> artikel ditemukan</p>
            <?php endif ?>
        </header>

        <form class="search-form-full" action="/search" method="get" role="search">
            <div class="search-inline" style="max-width:480px;flex:1;">
                <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
                <input type="search" name="q" value="<?= esc($q) ?>" placeholder="Cari berita…" aria-label="Kata kunci pencarian" autofocus>
            </div>
            <button type="submit" class="btn-primary">Cari</button>
        </form>

        <?php if ($q && empty($posts)): ?>
        <p class="empty-state">Tidak ada artikel untuk <strong><?= esc($q) ?></strong>. Coba kata kunci lain.</p>

        <?php elseif (!empty($posts)): ?>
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
                    <?php if (!empty($p['excerpt'])): ?>
                    <p class="news-excerpt"><?= esc($p['excerpt']) ?></p>
                    <?php endif ?>
                    <time class="news-time" datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time>
                </div>
            </article>
            <?php endforeach ?>
        </div>

        <?php
        $totalPages = ceil($total / $limit);
        if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="Navigasi halaman">
            <?php if ($page > 1): ?><a href="?q=<?= urlencode($q) ?>&page=<?= $page - 1 ?>" class="page-btn">&#8249;</a><?php endif ?>
            <span class="page-info">Halaman <?= $page ?> dari <?= $totalPages ?></span>
            <?php if ($page < $totalPages): ?><a href="?q=<?= urlencode($q) ?>&page=<?= $page + 1 ?>" class="page-btn">&#8250;</a><?php endif ?>
        </nav>
        <?php endif ?>
        <?php endif ?>

    </div>
    <aside class="sidebar d-none d-lg-block">
        <?= $this->setData(['position' => 'sidebar_top'])->include('partials/ad') ?>
    </aside>
</div>
