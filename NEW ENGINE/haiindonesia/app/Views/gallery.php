<?php
$seo_title = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc  = $post['meta_desc'] ?? $post['excerpt'] ?? '';
$catSlug   = url_title($post['category_name'] ?? 'gallery', '-', true);
$total     = count($items);
?>

<style>
.gp-wrap { max-width: 900px; margin-inline: auto; padding: 0 var(--bs-body-padding-x, 1rem) 3rem; }
.gp-head { padding: 1.5rem 0 1.25rem; }
.gp-eyebrow { font-size: .75rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .5px; text-decoration: none; display: inline-block; margin-bottom: .5rem; }
.gp-title { font-size: clamp(1.4rem, 3vw, 2rem); font-weight: 800; line-height: 1.25; margin: 0 0 .5rem; }
.gp-meta { font-size: .8rem; color: var(--bs-secondary-color); display: flex; gap: .75rem; align-items: center; flex-wrap: wrap; }
.gp-desc { font-size: 1rem; color: var(--bs-secondary-color); margin: .75rem 0 0; }
.gp-count-badge { display: inline-flex; align-items: center; gap: 5px; font-size: .8rem; background: var(--bs-secondary-bg); padding: 3px 10px; border-radius: 20px; font-weight: 600; }

/* ── Carousel ── */
.gc-stage { position: relative; background: #111; border-radius: 12px; overflow: hidden; aspect-ratio: 16/10; user-select: none; }
.gc-slide { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; opacity: 0; transition: opacity .35s ease; pointer-events: none; }
.gc-slide.gc-active { opacity: 1; pointer-events: auto; }
.gc-slide img { max-width: 100%; max-height: 100%; object-fit: contain; display: block; cursor: zoom-in; }
.gc-arrow { position: absolute; top: 50%; transform: translateY(-50%); background: rgba(0,0,0,.5); border: none; color: #fff; font-size: 22px; line-height: 1; padding: 14px 18px; cursor: pointer; border-radius: 6px; transition: background .15s; z-index: 2; }
.gc-arrow:hover { background: rgba(0,0,0,.75); }
.gc-prev { left: 12px; }
.gc-next { right: 12px; }
.gc-counter { position: absolute; bottom: 12px; right: 14px; background: rgba(0,0,0,.55); color: #fff; font-size: .72rem; font-weight: 700; padding: 3px 9px; border-radius: 20px; z-index: 2; }

/* Caption */
.gc-caption-row { min-height: 38px; display: flex; align-items: center; justify-content: center; padding: .5rem 1rem; }
.gc-caption-text { font-size: .875rem; color: var(--bs-secondary-color); text-align: center; }

/* Thumbnails */
.gc-thumbs { display: flex; gap: 6px; overflow-x: auto; padding: 4px 2px 8px; scrollbar-width: thin; scroll-behavior: smooth; }
.gc-thumbs::-webkit-scrollbar { height: 4px; }
.gc-thumbs::-webkit-scrollbar-thumb { background: var(--bs-border-color); border-radius: 2px; }
.gc-thumb { flex-shrink: 0; width: 72px; height: 52px; border-radius: 6px; overflow: hidden; cursor: pointer; border: 2px solid transparent; transition: border-color .15s, opacity .15s; opacity: .6; }
.gc-thumb.gc-thumb-active { border-color: var(--kabar-primary); opacity: 1; }
.gc-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }

/* Lightbox */
.lb-backdrop { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.95); z-index: 9999; align-items: center; justify-content: center; flex-direction: column; }
.lb-backdrop.lb-open { display: flex; }
.lb-img-wrap { max-width: 92vw; max-height: 85vh; display: flex; align-items: center; justify-content: center; }
.lb-img-wrap img { max-width: 92vw; max-height: 83vh; object-fit: contain; border-radius: 4px; }
.lb-caption { color: rgba(255,255,255,.75); font-size: .85rem; margin-top: 10px; text-align: center; max-width: 600px; }
.lb-close { position: fixed; top: 18px; right: 22px; background: none; border: none; color: #fff; font-size: 30px; cursor: pointer; padding: 4px; line-height: 1; }
.lb-prev, .lb-next { position: fixed; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,.1); border: none; color: #fff; font-size: 24px; cursor: pointer; padding: 14px 18px; border-radius: 6px; transition: background .15s; }
.lb-prev { left: 10px; }
.lb-next { right: 10px; }
.lb-prev:hover, .lb-next:hover { background: rgba(255,255,255,.2); }
</style>

<div class="gp-wrap">
    <div class="gp-head">
        <?php if (!empty($post['category_name'])): ?>
        <a href="/<?= esc($catSlug) ?>" class="gp-eyebrow"><?= esc($post['category_name']) ?></a>
        <?php endif ?>
        <h1 class="gp-title"><?= esc($post['title']) ?></h1>
        <div class="gp-meta">
            <?php if (!empty($post['author_name'])): ?>
            <span><?= esc($post['author_name']) ?></span>
            <?php endif ?>
            <?php if (!empty($post['published_at'])): ?>
            <time datetime="<?= esc($post['published_at']) ?>"><?= esc(timeAgo($post['published_at'])) ?></time>
            <?php endif ?>
            <?php if ($total): ?>
            <span class="gp-count-badge">📷 <?= $total ?> foto</span>
            <?php endif ?>
        </div>
        <?php if (!empty($post['excerpt'])): ?>
        <p class="gp-desc"><?= esc($post['excerpt']) ?></p>
        <?php endif ?>
    </div>

    <?php if (!empty($items)): ?>

    <!-- Main stage -->
    <div class="gc-stage" id="gcStage">
        <?php foreach ($items as $i => $item): ?>
        <div class="gc-slide<?= $i === 0 ? ' gc-active' : '' ?>" data-idx="<?= $i ?>">
            <img src="<?= esc(storage_url($item['image'])) ?>"
                 alt="<?= esc($item['caption'] ?? $post['title']) ?>"
                 loading="<?= $i < 2 ? 'eager' : 'lazy' ?>"
                 onclick="lbOpen(<?= $i ?>)">
        </div>
        <?php endforeach ?>

        <?php if ($total > 1): ?>
        <button class="gc-arrow gc-prev" onclick="gcNav(-1)" aria-label="Sebelumnya">&#8249;</button>
        <button class="gc-arrow gc-next" onclick="gcNav(1)"  aria-label="Berikutnya">&#8250;</button>
        <?php endif ?>
        <span class="gc-counter" id="gcCounter">1 / <?= $total ?></span>
    </div>

    <!-- Caption -->
    <div class="gc-caption-row">
        <span class="gc-caption-text" id="gcCaptionMain"><?= esc($items[0]['caption'] ?? '') ?></span>
    </div>

    <!-- Thumbnails -->
    <?php if ($total > 1): ?>
    <div class="gc-thumbs" id="gcThumbs">
        <?php foreach ($items as $i => $item): ?>
        <div class="gc-thumb<?= $i === 0 ? ' gc-thumb-active' : '' ?>" data-idx="<?= $i ?>" onclick="gcGoTo(<?= $i ?>)">
            <img src="<?= esc(storage_url($item['image'])) ?>"
                 alt="<?= esc($item['caption'] ?? '') ?>"
                 loading="lazy">
        </div>
        <?php endforeach ?>
    </div>
    <?php endif ?>

    <?php else: ?>
    <p style="color:var(--bs-secondary-color);padding:2rem 0;">Galeri ini belum memiliki foto.</p>
    <?php endif ?>
</div>

<!-- Lightbox -->
<div class="lb-backdrop" id="lightbox" onclick="lbClickOutside(event)">
    <button class="lb-close" onclick="lbClose()" aria-label="Tutup">×</button>
    <button class="lb-prev" onclick="lbNav(-1)" aria-label="Sebelumnya">&#8249;</button>
    <div class="lb-img-wrap"><img id="lbImg" src="" alt=""></div>
    <div class="lb-caption" id="lbCaption"></div>
    <button class="lb-next" onclick="lbNav(1)" aria-label="Berikutnya">&#8250;</button>
</div>

<script>
(function () {
    const ITEMS = <?= json_encode(array_map(function($it) {
        return ['src' => storage_url($it['image']), 'caption' => $it['caption'] ?? ''];
    }, $items)) ?>;
    const total = ITEMS.length;
    let cur = 0;

    // ── Carousel ──
    function gcGoTo(i) {
        if (i === cur || !total) return;
        document.querySelectorAll('.gc-slide')[cur].classList.remove('gc-active');
        document.querySelectorAll('.gc-thumb')[cur]?.classList.remove('gc-thumb-active');
        cur = (i + total) % total;
        document.querySelectorAll('.gc-slide')[cur].classList.add('gc-active');
        const thumb = document.querySelectorAll('.gc-thumb')[cur];
        if (thumb) {
            thumb.classList.add('gc-thumb-active');
            thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
        document.getElementById('gcCounter').textContent = (cur + 1) + ' / ' + total;
        document.getElementById('gcCaptionMain').textContent = ITEMS[cur].caption;
    }
    window.gcNav   = (dir) => gcGoTo(cur + dir);
    window.gcGoTo  = gcGoTo;

    // Touch swipe on stage
    let touchX = null;
    const stage = document.getElementById('gcStage');
    if (stage) {
        stage.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
        stage.addEventListener('touchend', (e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 40) gcNav(dx < 0 ? 1 : -1);
            touchX = null;
        }, { passive: true });
    }

    // Keyboard
    document.addEventListener('keydown', function(e) {
        if (document.getElementById('lightbox').classList.contains('lb-open')) return;
        if (e.key === 'ArrowLeft')  gcNav(-1);
        if (e.key === 'ArrowRight') gcNav(1);
    });

    // ── Lightbox ──
    let lbIdx = 0;
    window.lbOpen = function(i) {
        lbIdx = i; lbRender();
        document.getElementById('lightbox').classList.add('lb-open');
        document.body.style.overflow = 'hidden';
    };
    window.lbClose = function() {
        document.getElementById('lightbox').classList.remove('lb-open');
        document.body.style.overflow = '';
    };
    window.lbNav = function(dir) { lbIdx = (lbIdx + dir + total) % total; lbRender(); };
    window.lbClickOutside = function(e) { if (e.target === document.getElementById('lightbox')) lbClose(); };
    function lbRender() {
        document.getElementById('lbImg').src = ITEMS[lbIdx].src;
        document.getElementById('lbCaption').textContent = ITEMS[lbIdx].caption;
    }
    document.addEventListener('keydown', function(e) {
        if (!document.getElementById('lightbox').classList.contains('lb-open')) return;
        if (e.key === 'Escape')      lbClose();
        if (e.key === 'ArrowLeft')   lbNav(-1);
        if (e.key === 'ArrowRight')  lbNav(1);
    });
})();
</script>
