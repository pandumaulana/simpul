<?php
$seo_title = $site['site_title'] ?? $site['site_name'];
$seo_desc  = $site['site_desc'] ?? '';
?>

<div class="container-kabar">

    <div class="home-grid">

        <!-- ===== KOLOM UTAMA ===== -->
        <div>

            <?php if (!empty($headline)): ?>
            <!-- HERO CAROUSEL -->
            <article class="hero-carousel" aria-roledescription="carousel" aria-label="Berita pilihan">

                <div class="hero-reel" data-carousel>
                    <?php foreach ($headline as $i => $h): ?>
                    <div class="hero-slide<?= $i === 0 ? ' is-active' : '' ?>" aria-hidden="<?= $i === 0 ? 'false' : 'true' ?>" data-slide-index="<?= $i ?>">
                        <?php if (!empty($h['image'])): ?>
                        <img src="<?= esc(storage_url($h['image'])) ?>" alt="<?= esc($h['title']) ?>" loading="<?= $i === 0 ? 'eager' : 'lazy' ?>">
                        <?php endif ?>
                        <div class="hero-overlay">
                            <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>" class="hero-eyebrow"><?= esc($h['category_name'] ?? '') ?></a>
                            <h2 class="hero-title">
                                <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>"><?= esc($h['title']) ?></a>
                            </h2>
                            <p class="hero-meta"><?= esc(timeAgo($h['published_at'] ?? $h['created_at'])) ?></p>
                        </div>
                    </div>
                    <?php endforeach ?>

                    <button class="hero-arrow prev" type="button" data-carousel-prev aria-label="Sebelumnya">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>
                    </button>
                    <button class="hero-arrow next" type="button" data-carousel-next aria-label="Berikutnya">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>
                    </button>

                    <?php if (count($headline) > 1): ?>
                    <ol class="hero-dots" data-carousel-dots>
                        <?php foreach ($headline as $i => $h): ?>
                        <li class="<?= $i === 0 ? 'is-active' : '' ?>">
                            <button type="button" aria-label="Slide <?= $i + 1 ?>"></button>
                        </li>
                        <?php endforeach ?>
                    </ol>
                    <?php endif ?>
                </div>

                <?php if (count($headline) > 1): ?>
                <ul class="hero-thumbs" data-carousel-thumbs aria-label="Pilih berita unggulan">
                    <?php foreach ($headline as $i => $h): if ($i >= 4) break; ?>
                    <li class="<?= $i === 0 ? 'is-active' : '' ?>" data-thumb-index="<?= $i ?>">
                        <button type="button" class="thumb-img" aria-label="Tampilkan: <?= esc($h['title']) ?>">
                            <?php if (!empty($h['image'])): ?>
                            <img src="<?= esc(storage_url($h['image'])) ?>" alt="" loading="lazy">
                            <?php endif ?>
                        </button>
                        <a href="/<?= esc($h['category_name'] ? url_title($h['category_name'], '-', true) : 'berita') ?>/<?= esc($h['slug']) ?>" class="thumb-title"><?= esc($h['title']) ?></a>
                    </li>
                    <?php endforeach ?>
                </ul>
                <?php endif ?>

            </article>
            <?php endif ?>

            <!-- FEED TERBARU -->
            <?php if (!empty($recent)): ?>
            <section aria-labelledby="terbaru-heading">
                <header class="section-header">
                    <h2 class="section-title" id="terbaru-heading">Terbaru</h2>
                    <a class="section-link" href="/berita">Selengkapnya →</a>
                </header>
                <ul class="news-list feed-list">
                    <?php foreach ($recent as $p): ?>
                    <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                        <figure class="news-thumb">
                            <?php if (!empty($p['image'])): ?>
                            <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                            <?php endif ?>
                        </figure>
                        <div class="news-body">
                            <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                            <h3 class="news-title"><?= esc($p['title']) ?></h3>
                            <p class="news-meta"><time datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time></p>
                        </div>
                    </a></li>
                    <?php endforeach ?>
                </ul>
            </section>
            <?php endif ?>


        </div><!-- /.left-column -->

        <!-- ===== SIDEBAR (desktop) ===== -->
        <?php if (!empty($popular) || !empty($featured) || !empty($ads['sidebar_top'])): ?>
        <aside aria-label="Sidebar" class="d-none d-lg-block" style="padding-top: 1.5rem;">

            <?= $this->setData(['position' => 'sidebar_top'])->include('partials/ad') ?>

            <?php if (!empty($popular)): ?>
            <section aria-labelledby="trending-heading">
                <header class="section-header" style="padding-top: 0;">
                    <h2 class="section-title" id="trending-heading">Trending</h2>
                </header>
                <ol class="news-list news-list--numbered">
                    <?php foreach ($popular as $p): ?>
                    <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                        <div class="news-body">
                            <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                            <h3 class="news-title"><?= esc($p['title']) ?></h3>
                            <p class="news-meta"><span><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></span></p>
                        </div>
                    </a></li>
                    <?php endforeach ?>
                </ol>
            </section>
            <?php endif ?>

            <?= $this->setData(['position' => 'sidebar_mid'])->include('partials/ad') ?>

            <?php if (!empty($featured)): ?>
            <section aria-labelledby="unggulan-heading" style="margin-top: 2rem;">
                <header class="section-header" style="padding-top: 0;">
                    <h2 class="section-title" id="unggulan-heading">Artikel Pilihan</h2>
                </header>
                <ul class="news-list news-list--compact">
                    <?php foreach ($featured as $p): ?>
                    <li><a class="news-item news-item--compact" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                        <figure class="news-thumb news-thumb--sm">
                            <?php if (!empty($p['image'])): ?>
                            <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                            <?php endif ?>
                        </figure>
                        <div class="news-body news-body--compact">
                            <span class="news-eyebrow news-eyebrow--xs"><?= esc($p['category_name'] ?? '') ?></span>
                            <h3 class="news-title news-title--sm"><?= esc($p['title']) ?></h3>
                        </div>
                    </a></li>
                    <?php endforeach ?>
                </ul>
            </section>
            <?php endif ?>

        </aside>
        <?php endif ?>

    </div><!-- /.home-grid -->

</div><!-- /.container-kabar -->

<?php if (!empty($video)):
    $themeColor = $site['site_color'] ?? '#1E5BD9';
?>
<section class="vstrip" aria-labelledby="vstrip-heading">
    <div class="vstrip-inner">
        <header class="section-header vstrip-header">
            <h2 class="section-title vstrip-title-head" id="vstrip-heading">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-.2em;margin-right:.35rem"><path d="M8 5v14l11-7z"/></svg>
                Video
            </h2>
            <a class="section-link vstrip-more" href="/video">Selengkapnya →</a>
        </header>
        <div class="vstrip-wrapper">
            <button class="vstrip-arrow vstrip-prev" type="button" id="vstripPrev" aria-label="Sebelumnya">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M15 18l-6-6 6-6"/></svg>
            </button>
            <div class="vstrip-rail" id="vstripRail">
                <?php foreach ($video as $p):
                    $href = '/' . esc(url_title($p['category_name'] ?? 'video', '-', true)) . '/' . esc($p['slug']);
                    $ytId = null;
                    if (!empty($p['content']) && preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $p['content'], $ytm)) {
                        $ytId = $ytm[1];
                    }
                ?>
                <a class="vstrip-card" href="<?= $href ?>">
                    <figure class="vstrip-thumb">
                        <?php if (!empty($p['image'])): ?>
                        <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                        <?php elseif ($ytId): ?>
                        <img src="https://img.youtube.com/vi/<?= esc($ytId) ?>/hqdefault.jpg" alt="<?= esc($p['title']) ?>" loading="lazy">
                        <?php else: ?>
                        <div class="vstrip-placeholder"></div>
                        <?php endif ?>
                        <span class="vstrip-play-btn">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                        </span>
                        <div class="vstrip-overlay">
                            <p class="vstrip-card-title"><?= esc($p['title']) ?></p>
                        </div>
                    </figure>
                </a>
                <?php endforeach ?>
            </div>
            <button class="vstrip-arrow vstrip-next" type="button" id="vstripNext" aria-label="Berikutnya">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M9 18l6-6-6-6"/></svg>
            </button>
        </div>
    </div>
</section>
<script>
(function(){
    var rail=document.getElementById('vstripRail');
    if(!rail)return;
    document.getElementById('vstripPrev').addEventListener('click',function(){rail.scrollBy({left:-560,behavior:'smooth'});});
    document.getElementById('vstripNext').addEventListener('click',function(){rail.scrollBy({left:560,behavior:'smooth'});});
})();
</script>
<?php endif ?>

<?php if (!empty($recent_more)): ?>
<div class="container-kabar">
    <div class="home-grid">

        <div>
            <ul class="news-list feed-list">
                <?php foreach ($recent_more as $p): ?>
                <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                    <figure class="news-thumb">
                        <?php if (!empty($p['image'])): ?>
                        <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                        <?php endif ?>
                    </figure>
                    <div class="news-body">
                        <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                        <h3 class="news-title"><?= esc($p['title']) ?></h3>
                        <p class="news-meta"><time datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time></p>
                    </div>
                </a></li>
                <?php endforeach ?>
            </ul>
            <div style="text-align:center;margin-top:1.25rem;padding-bottom:2rem;">
                <a href="/berita" class="more-btn">Selengkapnya →</a>
            </div>
        </div>

        <?php if (!empty($popular) || !empty($featured) || !empty($ads['sidebar_top'])): ?>
        <aside aria-label="Sidebar" class="d-none d-lg-block" style="padding-top: 1.5rem;">

            <?= $this->setData(['position' => 'sidebar_top'])->include('partials/ad') ?>

            <?php if (!empty($popular)): ?>
            <section aria-labelledby="trending2-heading">
                <header class="section-header" style="padding-top: 0;">
                    <h2 class="section-title" id="trending2-heading">Trending</h2>
                </header>
                <ol class="news-list news-list--numbered">
                    <?php foreach ($popular as $p): ?>
                    <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                        <div class="news-body">
                            <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                            <h3 class="news-title"><?= esc($p['title']) ?></h3>
                            <p class="news-meta"><span><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></span></p>
                        </div>
                    </a></li>
                    <?php endforeach ?>
                </ol>
            </section>
            <?php endif ?>

            <?= $this->setData(['position' => 'sidebar_mid'])->include('partials/ad') ?>

            <?php if (!empty($featured)): ?>
            <section aria-labelledby="unggulan2-heading" style="margin-top: 2rem;">
                <header class="section-header" style="padding-top: 0;">
                    <h2 class="section-title" id="unggulan2-heading">Artikel Pilihan</h2>
                </header>
                <ul class="news-list news-list--compact">
                    <?php foreach ($featured as $p): ?>
                    <li><a class="news-item news-item--compact" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                        <figure class="news-thumb news-thumb--sm">
                            <?php if (!empty($p['image'])): ?>
                            <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                            <?php endif ?>
                        </figure>
                        <div class="news-body news-body--compact">
                            <span class="news-eyebrow news-eyebrow--xs"><?= esc($p['category_name'] ?? '') ?></span>
                            <h3 class="news-title news-title--sm"><?= esc($p['title']) ?></h3>
                        </div>
                    </a></li>
                    <?php endforeach ?>
                </ul>
            </section>
            <?php endif ?>

        </aside>
        <?php endif ?>

    </div><!-- /.home-grid -->
</div><!-- /.container-kabar -->
<?php endif ?>

<?= $this->setData(['position' => 'bottom_home'])->include('partials/ad') ?>

<?php if (!empty($foto)):
    $themeColor = $site['site_color'] ?? '#1E5BD9';
    // Convert hex to RGB for tinted background
    [$r, $g, $b] = sscanf(ltrim($themeColor, '#'), '%02x%02x%02x');
    $bgStyle = "background:rgba({$r},{$g},{$b},0.08);border-top:3px solid {$themeColor};";
?>
<section class="foto-strip" aria-labelledby="foto-heading" style="<?= $bgStyle ?>">
    <div class="foto-strip-inner">
        <header class="section-header">
            <h2 class="section-title" id="foto-heading" style="color:<?= esc($themeColor) ?>">Berita Foto</h2>
            <a class="section-link" href="/foto" style="color:<?= esc($themeColor) ?>">Selengkapnya →</a>
        </header>
        <div class="foto-grid">
            <?php foreach ($foto as $p): ?>
            <a class="foto-card" href="/<?= esc(url_title($p['category_name'] ?? 'foto', '-', true)) ?>/<?= esc($p['slug']) ?>">
                <figure class="foto-card-thumb">
                    <?php if (!empty($p['image'])): ?>
                    <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                    <?php else: ?>
                    <div class="foto-card-placeholder"></div>
                    <?php endif ?>
                    <span class="foto-card-badge">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2zM8.5 13.5l2.5 3 3.5-4.5 4.5 6H5l3.5-4.5z"/></svg>
                        Foto
                    </span>
                </figure>
                <div class="foto-card-body">
                    <span class="foto-card-cat"><?= esc($p['category_name'] ?? '') ?></span>
                    <h3 class="foto-card-title"><?= esc($p['title']) ?></h3>
                    <p class="foto-card-meta"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></p>
                </div>
            </a>
            <?php endforeach ?>
        </div>
    </div>
</section>
<?php endif ?>

<?php
// Helper macro: render category strip section
function renderCatStrip(array $posts, string $title, string $catSlug): void {
    if (empty($posts)) return;
    echo '<section class="catstrip-section">';
    echo '<div class="catstrip-inner">';
    echo '<header class="section-header">';
    echo '<h2 class="section-title">' . esc($title) . '</h2>';
    echo '<a class="section-link" href="/' . esc($catSlug) . '">Selengkapnya →</a>';
    echo '</header>';
    echo '<div class="catstrip-grid">';
    foreach ($posts as $p) {
        $href = '/' . esc(url_title($p['category_name'] ?? $catSlug, '-', true)) . '/' . esc($p['slug']);
        echo '<a class="catstrip-card" href="' . $href . '">';
        echo '<figure class="catstrip-thumb">';
        if (!empty($p['image'])) {
            echo '<img src="' . esc(storage_url($p['image'])) . '" alt="' . esc($p['title']) . '" loading="lazy">';
        } else {
            echo '<div class="catstrip-placeholder"></div>';
        }
        echo '</figure>';
        echo '<div class="catstrip-body">';
        echo '<h3 class="catstrip-title">' . esc($p['title']) . '</h3>';
        echo '<p class="catstrip-meta">' . esc(timeAgo($p['published_at'] ?? $p['created_at'])) . '</p>';
        echo '</div>';
        echo '</a>';
    }
    echo '</div>';
    echo '</div>';
    echo '</section>';
}
renderCatStrip($teknologi ?? [], 'Teknologi', 'teknologi');
renderCatStrip($gayahidup ?? [], 'Gaya Hidup', 'gaya-hidup');
?>
