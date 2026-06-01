<!DOCTYPE html>
<html lang="id" data-bs-theme="light">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="<?= esc($site['site_color'] ?? '#1E5BD9') ?>">
<?= $this->include('partials/seo-head') ?>
<link rel="stylesheet" href="/assets/css/style.css">
<style>
:root { --kabar-primary: <?= esc($site['site_color'] ?? '#1E5BD9') ?>; }
[data-bs-theme="light"] { --bs-primary: <?= esc($site['site_color'] ?? '#1E5BD9') ?>; }
/* Network switcher */
.network-wrap { flex-shrink: 0; }
.network-btn {
    height: 34px; padding: 0 12px; border-radius: 8px;
    border: 1.5px solid var(--bs-border-color); background: var(--bs-body-bg);
    cursor: pointer; display: flex; align-items: center; gap: 5px;
    font-family: inherit; font-size: 12px; font-weight: 700;
    color: var(--bs-primary); transition: background .15s, border-color .15s; white-space: nowrap;
}
.network-btn:hover { background: var(--bs-secondary-bg); border-color: var(--bs-primary); }
.network-btn.is-open { background: var(--bs-primary); color: #fff; border-color: var(--bs-primary); }
.network-btn svg { width: 13px; height: 13px; transition: transform .2s; }
.network-btn.is-open svg { transform: rotate(180deg); }
.network-popup {
    display: none; position: absolute; top: calc(100% + 4px); left: 50%; transform: translateX(-50%);
    background: var(--bs-body-bg); border: 1px solid var(--bs-border-color);
    border-radius: 12px; padding: 10px; z-index: 500;
    box-shadow: 0 8px 32px rgba(15,23,42,.12), 0 2px 8px rgba(15,23,42,.06); width: max-content;
}
.network-popup.is-visible { display: block; }
.network-popup-title {
    font-size: 10px; font-weight: 700; color: var(--bs-secondary-color);
    text-transform: uppercase; letter-spacing: .7px;
    padding: 0 2px 8px; border-bottom: 1px solid var(--bs-border-color); margin-bottom: 8px;
}
.network-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; }
.network-item {
    display: flex; align-items: center; justify-content: center;
    padding: 7px 10px; border-radius: 7px; text-decoration: none;
    color: var(--bs-body-color); font-size: 12px; font-weight: 600;
    border: 1.5px solid transparent; white-space: nowrap; text-align: center; transition: background .1s;
}
.network-item:hover { background: var(--bs-secondary-bg); border-color: var(--bs-border-color); }
.network-item.current { background: color-mix(in srgb, var(--bs-primary) 10%, transparent); color: var(--bs-primary); border-color: color-mix(in srgb, var(--bs-primary) 30%, transparent); }
/* Flying ads */
.ad-flying { position: fixed; top: 50%; transform: translateY(-50%); z-index: 400; display: none; }
.ad-flying:not(:empty) { display: block; }
.ad-flying--left { left: 0; }
.ad-flying--right { right: 0; }
@media (min-width: 1400px) { .ad-flying { display: block; } }
/* Header banner */
.ad-banner--header { text-align: center; background: var(--bs-secondary-bg); border-bottom: 1px solid var(--bs-border-color); padding: 6px 0; }
.ad-banner--header:empty { display: none; }
</style>
</head>
<body>
<a class="skip-link" href="#main">Lewati ke konten utama</a>

<?= $this->include('partials/appbar') ?>

<div class="ad-banner--header"><?= $this->setData(['position' => 'header_banner'])->include('partials/ad') ?></div>

<main id="main">
<?= $this->include($_content_view) ?>
</main>

<?= $this->include('partials/footer') ?>

<?= $this->include('partials/offcanvas') ?>

<!-- Search overlay (mobile + keyboard shortcut) -->
<div class="search-overlay" data-search-overlay aria-hidden="true" role="search">
    <div class="search-overlay-head">
        <div class="search-inline" style="flex:1;">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" id="searchOverlayInput" placeholder="Cari berita…" aria-label="Cari">
        </div>
        <button class="icon-btn" type="button" data-search-close aria-label="Tutup pencarian">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
    </div>
    <div class="search-overlay-body">
        <p class="search-suggest" style="color:var(--bs-secondary-color);font-size:.875rem;">Ketik kata kunci dan tekan Enter untuk mencari</p>
    </div>
</div>

<div class="ad-flying ad-flying--left"><?= $this->setData(['position' => 'flying_left'])->include('partials/ad') ?></div>
<div class="ad-flying ad-flying--right"><?= $this->setData(['position' => 'flying_right'])->include('partials/ad') ?></div>

<script src="/assets/js/main.js" defer></script>
<script>
// Network switcher
function toggleNetwork() {
    const btn   = document.getElementById('networkBtn');
    const popup = document.getElementById('networkPopup');
    const open  = btn.classList.contains('is-open');
    btn.classList.toggle('is-open', !open);
    popup.classList.toggle('is-visible', !open);
}
document.addEventListener('click', function(e) {
    const wrap = document.querySelector('.network-wrap');
    if (wrap && !wrap.contains(e.target)) {
        document.getElementById('networkBtn')?.classList.remove('is-open');
        document.getElementById('networkPopup')?.classList.remove('is-visible');
    }
});
</script>
</body>
</html>
