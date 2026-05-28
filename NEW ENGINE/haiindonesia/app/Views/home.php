<?php
$seo_title = $site['site_title'] ?? $site['site_name'];
$seo_desc  = $site['site_desc'] ?? '';
?>

<?php if (!empty($headline)): ?>
<!-- ── HERO CAROUSEL ── -->
<section class="hero-carousel" aria-label="Berita utama" data-carousel>
    <?php foreach ($headline as $i => $h): ?>
    <article class="hero-slide<?= $i === 0 ? ' is-active' : '' ?>" aria-hidden="<?= $i === 0 ? 'false' : 'true' ?>">
        <?php if (!empty($h['image'])): ?>
        <img src="<?= esc(storage_url($h['image'])) ?>" alt="<?= esc($h['title']) ?>" loading="<?= $i === 0 ? 'eager' : 'lazy' ?>">
        <?php endif ?>
        <div class="hero-overlay">
            <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>" class="hero-eyebrow"><?= esc($h['category_name'] ?? '') ?></a>
            <h2 class="hero-title">
                <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>"><?= esc($h['title']) ?></a>
            </h2>
        </div>
    </article>
    <?php endforeach ?>

    <button class="hero-arrow prev" data-carousel-prev aria-label="Sebelumnya">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>
    </button>
    <button class="hero-arrow next" data-carousel-next aria-label="Berikutnya">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>
    </button>

    <ul class="hero-dots" data-carousel-dots>
        <?php foreach ($headline as $i => $h): ?>
        <li class="<?= $i === 0 ? 'is-active' : '' ?>"><button aria-label="Slide <?= $i + 1 ?>"></button></li>
        <?php endforeach ?>
    </ul>

    <?php if (count($headline) > 1): ?>
    <ul class="hero-thumbs container-kabar" data-carousel-thumbs>
        <?php foreach ($headline as $i => $h): ?>
        <li class="<?= $i === 0 ? 'is-active' : '' ?>">
            <button type="button">
                <?php if (!empty($h['image'])): ?>
                <div class="thumb-img"><img src="<?= esc(storage_url($h['image'])) ?>" alt="" loading="lazy"></div>
                <?php endif ?>
                <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>" class="thumb-title"><?= esc($h['title']) ?></a>
            </button>
        </li>
        <?php endforeach ?>
    </ul>
    <?php endif ?>
</section>
<?php endif ?>

<div class="container-kabar layout-main">

    <div class="content-area">

        <!-- ── RECENT NEWS ── -->
        <?php if (!empty($recent)): ?>
        <section aria-labelledby="recent-heading">
            <div class="section-header">
                <h2 class="section-title" id="recent-heading">Terbaru</h2>
            </div>
            <ul class="news-list">
                <?php foreach ($recent as $p): ?>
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
        </section>
        <?php endif ?>

        <!-- ── FEATURED ── -->
        <?php if (!empty($featured)): ?>
        <section aria-labelledby="featured-heading">
            <div class="section-header">
                <h2 class="section-title" id="featured-heading">Unggulan</h2>
            </div>
            <ul class="news-list">
                <?php foreach ($featured as $p): ?>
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
        </section>
        <?php endif ?>

    </div>

    <!-- ── SIDEBAR ── -->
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
