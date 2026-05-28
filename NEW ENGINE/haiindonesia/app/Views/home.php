<?php
$seo_title = $site['site_title'] ?? $site['site_name'];
$seo_desc  = $site['site_desc'] ?? '';
?>

<?php if (!empty($headline)): ?>
<!-- ── HERO CAROUSEL ── -->
<section class="hero-wrap" aria-label="Berita utama" data-carousel>
    <div class="hero-slides">
        <?php foreach ($headline as $i => $h): ?>
        <article class="hero-slide<?= $i === 0 ? ' is-active' : '' ?>" aria-hidden="<?= $i === 0 ? 'false' : 'true' ?>">
            <?php if (!empty($h['image'])): ?>
            <img class="hero-img" src="<?= esc(storage_url($h['image'])) ?>" alt="<?= esc($h['title']) ?>" loading="<?= $i === 0 ? 'eager' : 'lazy' ?>">
            <?php endif ?>
            <div class="hero-overlay"></div>
            <div class="hero-caption">
                <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>" class="hero-eyebrow"><?= esc($h['category_name'] ?? '') ?></a>
                <h2 class="hero-title">
                    <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>"><?= esc($h['title']) ?></a>
                </h2>
            </div>
        </article>
        <?php endforeach ?>
    </div>

    <button class="hero-prev" data-carousel-prev aria-label="Sebelumnya">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>
    </button>
    <button class="hero-next" data-carousel-next aria-label="Berikutnya">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>
    </button>

    <ul class="hero-dots" data-carousel-dots>
        <?php foreach ($headline as $i => $h): ?>
        <li class="<?= $i === 0 ? 'is-active' : '' ?>"><button aria-label="Slide <?= $i + 1 ?>"></button></li>
        <?php endforeach ?>
    </ul>

    <!-- Thumbnail strip -->
    <?php if (count($headline) > 1): ?>
    <ul class="hero-thumbs container-kabar" data-carousel-thumbs>
        <?php foreach ($headline as $i => $h): ?>
        <li class="<?= $i === 0 ? 'is-active' : '' ?>">
            <button type="button">
                <?php if (!empty($h['image'])): ?>
                <img src="<?= esc(storage_url($h['image'])) ?>" alt="" loading="lazy">
                <?php endif ?>
                <span><?= esc($h['title']) ?></span>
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
        <section class="section-block" aria-labelledby="recent-heading">
            <h2 class="section-title" id="recent-heading">Terbaru</h2>
            <div class="news-grid">
                <?php foreach ($recent as $p): ?>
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
        </section>
        <?php endif ?>

        <!-- ── FEATURED ── -->
        <?php if (!empty($featured)): ?>
        <section class="section-block" aria-labelledby="featured-heading">
            <h2 class="section-title" id="featured-heading">Unggulan</h2>
            <div class="news-grid news-grid--featured">
                <?php foreach ($featured as $p): ?>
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
        </section>
        <?php endif ?>

    </div>

    <!-- ── SIDEBAR ── -->
    <aside class="sidebar d-none d-lg-block" aria-label="Sidebar">
        <?php if (!empty($popular)): ?>
        <section class="sidebar-widget">
            <h3 class="widget-title">Terpopuler</h3>
            <ol class="popular-list">
                <?php foreach ($popular as $i => $p): ?>
                <li>
                    <span class="popular-num"><?= $i + 1 ?></span>
                    <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
                </li>
                <?php endforeach ?>
            </ol>
        </section>
        <?php endif ?>
    </aside>

</div>
