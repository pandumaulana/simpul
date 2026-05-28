<?php
$seo_title = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc  = $post['meta_desc'] ?? $post['excerpt'] ?? '';
$catSlug   = url_title($post['category_name'] ?? 'gallery', '-', true);
?>

<style>
.gallery-page { max-width: 900px; margin-inline: auto; padding: 0 var(--bs-body-padding-x, 1rem) 3rem; }
.gallery-head { padding: 1.5rem 0 1rem; }
.gallery-eyebrow { font-size: .75rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .5px; text-decoration: none; display: inline-block; margin-bottom: .5rem; }
.gallery-title { font-size: clamp(1.4rem, 3vw, 2rem); font-weight: 800; line-height: 1.25; margin: 0 0 .5rem; }
.gallery-meta { font-size: .8rem; color: var(--bs-secondary-color); display: flex; gap: .75rem; align-items: center; flex-wrap: wrap; }
.gallery-desc { font-size: 1rem; color: var(--bs-secondary-color); margin: .75rem 0 1.5rem; }
.gallery-count { display: inline-flex; align-items: center; gap: 5px; font-size: .8rem; background: var(--bs-secondary-bg); padding: 3px 10px; border-radius: 20px; font-weight: 600; }
.gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 10px; }
.gallery-item { position: relative; aspect-ratio: 4/3; overflow: hidden; border-radius: 8px; cursor: zoom-in; background: var(--bs-secondary-bg); }
.gallery-item img { width: 100%; height: 100%; object-fit: cover; transition: transform .3s; display: block; }
.gallery-item:hover img { transform: scale(1.04); }
.gallery-item .g-overlay { position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,.5) 0%, transparent 50%); opacity: 0; transition: opacity .2s; display: flex; align-items: flex-end; padding: 10px; }
.gallery-item:hover .g-overlay { opacity: 1; }
.gallery-item .g-caption { color: #fff; font-size: .75rem; line-height: 1.4; }
/* Lightbox */
.lb-backdrop { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.93); z-index: 9999; align-items: center; justify-content: center; flex-direction: column; }
.lb-backdrop.lb-open { display: flex; }
.lb-img-wrap { position: relative; max-width: 90vw; max-height: 80vh; display: flex; align-items: center; justify-content: center; }
.lb-img-wrap img { max-width: 90vw; max-height: 78vh; object-fit: contain; border-radius: 4px; }
.lb-caption { color: rgba(255,255,255,.8); font-size: .85rem; margin-top: 12px; text-align: center; max-width: 600px; }
.lb-counter { color: rgba(255,255,255,.5); font-size: .75rem; margin-top: 4px; }
.lb-close { position: fixed; top: 20px; right: 24px; background: none; border: none; color: #fff; font-size: 28px; cursor: pointer; line-height: 1; padding: 4px; }
.lb-prev, .lb-next { position: fixed; top: 50%; transform: translateY(-50%); background: rgba(255,255,255,.1); border: none; color: #fff; font-size: 22px; cursor: pointer; padding: 14px 18px; border-radius: 6px; transition: background .15s; }
.lb-prev { left: 12px; }
.lb-next { right: 12px; }
.lb-prev:hover, .lb-next:hover { background: rgba(255,255,255,.2); }
</style>

<div class="gallery-page">
    <div class="gallery-head">
        <?php if (!empty($post['category_name'])): ?>
        <a href="/<?= esc($catSlug) ?>" class="gallery-eyebrow"><?= esc($post['category_name']) ?></a>
        <?php endif ?>
        <h1 class="gallery-title"><?= esc($post['title']) ?></h1>
        <div class="gallery-meta">
            <?php if (!empty($post['author_name'])): ?>
            <span><?= esc($post['author_name']) ?></span>
            <?php endif ?>
            <?php if (!empty($post['published_at'])): ?>
            <time datetime="<?= esc($post['published_at']) ?>"><?= esc(timeAgo($post['published_at'])) ?></time>
            <?php endif ?>
            <?php if (!empty($items)): ?>
            <span class="gallery-count">📷 <?= count($items) ?> foto</span>
            <?php endif ?>
        </div>
        <?php if (!empty($post['excerpt'])): ?>
        <p class="gallery-desc"><?= esc($post['excerpt']) ?></p>
        <?php endif ?>
    </div>

    <?php if (!empty($items)): ?>
    <div class="gallery-grid" id="galleryGrid">
        <?php foreach ($items as $i => $item): ?>
        <div class="gallery-item" data-idx="<?= $i ?>" onclick="lbOpen(<?= $i ?>)">
            <img src="<?= esc(storage_url($item['image'])) ?>"
                 alt="<?= esc($item['caption'] ?? $post['title']) ?>"
                 loading="<?= $i < 4 ? 'eager' : 'lazy' ?>">
            <?php if (!empty($item['caption'])): ?>
            <div class="g-overlay"><span class="g-caption"><?= esc($item['caption']) ?></span></div>
            <?php endif ?>
        </div>
        <?php endforeach ?>
    </div>
    <?php else: ?>
    <p style="color:var(--bs-secondary-color);padding:2rem 0;">Galeri ini belum memiliki foto.</p>
    <?php endif ?>
</div>

<!-- Lightbox -->
<div class="lb-backdrop" id="lightbox" onclick="lbClickOutside(event)">
    <button class="lb-close" onclick="lbClose()" aria-label="Tutup">×</button>
    <button class="lb-prev" onclick="lbNav(-1)" aria-label="Sebelumnya">‹</button>
    <div class="lb-img-wrap">
        <img id="lbImg" src="" alt="">
    </div>
    <div class="lb-caption" id="lbCaption"></div>
    <div class="lb-counter" id="lbCounter"></div>
    <button class="lb-next" onclick="lbNav(1)" aria-label="Berikutnya">›</button>
</div>

<script>
const LB_ITEMS = <?= json_encode(array_map(function($it) {
    return ['src' => storage_url($it['image']), 'caption' => $it['caption'] ?? ''];
}, $items)) ?>;
let lbIdx = 0;
function lbOpen(i) {
    lbIdx = i; lbRender();
    document.getElementById('lightbox').classList.add('lb-open');
    document.body.style.overflow = 'hidden';
}
function lbClose() {
    document.getElementById('lightbox').classList.remove('lb-open');
    document.body.style.overflow = '';
}
function lbNav(dir) { lbIdx = (lbIdx + dir + LB_ITEMS.length) % LB_ITEMS.length; lbRender(); }
function lbRender() {
    const it = LB_ITEMS[lbIdx];
    document.getElementById('lbImg').src = it.src;
    document.getElementById('lbCaption').textContent = it.caption;
    document.getElementById('lbCounter').textContent = (lbIdx+1) + ' / ' + LB_ITEMS.length;
}
function lbClickOutside(e) { if (e.target === document.getElementById('lightbox')) lbClose(); }
document.addEventListener('keydown', function(e) {
    const lb = document.getElementById('lightbox');
    if (!lb.classList.contains('lb-open')) return;
    if (e.key === 'Escape') lbClose();
    if (e.key === 'ArrowLeft') lbNav(-1);
    if (e.key === 'ArrowRight') lbNav(1);
});
</script>
