<?php
use App\Libraries\FlatCache;
$networkCache = new FlatCache();
$network      = $networkCache->readNetwork() ?? [];
$currentDomain = $site['site_domain'];
$socialLinks   = $site['social_links'] ?? [];
?>
<header class="appbar" role="banner">
    <div class="appbar-row container-kabar" style="position:relative;">

        <button class="icon-btn" type="button" data-offcanvas-open aria-label="Buka menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>

        <a class="brand" href="/" aria-label="<?= esc($site['site_name']) ?> — beranda">
            <?php if (!empty($site['site_logo'])): ?>
                <img src="<?= esc(base_url('storage/' . $site['site_logo'])) ?>" alt="<?= esc($site['site_name']) ?>" style="max-height:40px;width:auto;display:block;">
            <?php else: ?>
                <span style="font-size:20px;font-weight:800;color:var(--bs-primary);line-height:1;"><?= esc($site['site_name']) ?></span>
            <?php endif ?>
        </a>

        <form class="search-inline d-none d-md-block" action="/search" method="get" role="search" style="width:240px;flex-shrink:0;">
            <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="search" name="q" placeholder="Cari berita…" aria-label="Cari">
        </form>

        <button class="icon-btn d-md-none" type="button" data-search-open aria-label="Cari">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg>
        </button>

        <div style="flex:1;min-width:0;"></div>

        <?php if ($network): ?>
        <div class="network-wrap d-none d-md-block">
            <button class="network-btn" id="networkBtn" type="button" onclick="toggleNetwork()" aria-label="Pilih portal jaringan">
                Jaringan
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg>
            </button>
            <div class="network-popup" id="networkPopup">
                <div class="network-popup-title">Pilih Portal</div>
                <div class="network-grid">
                    <?php foreach ($network as $n): ?>
                    <a href="https://<?= esc($n['site_domain']) ?>"
                       class="network-item<?= $n['site_domain'] === $currentDomain ? ' current' : '' ?>">
                        <?= esc($n['site_name']) ?>
                    </a>
                    <?php endforeach ?>
                </div>
            </div>
        </div>
        <?php endif ?>

        <?php if ($socialLinks): ?>
        <div class="d-none d-lg-flex" style="align-items:center;">
            <ul class="social-row" aria-label="Media sosial">
                <?php if (!empty($socialLinks['facebook'])): ?><li><a href="<?= esc($socialLinks['facebook']) ?>" aria-label="Facebook" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M9.5 22v-8H6.5v-4h3V7.5C9.5 5 11 3.5 13.5 3.5c1.2 0 2.4.2 2.4.2v3h-1.4c-1.3 0-1.7.8-1.7 1.7V10h3l-.5 4h-2.5v8h-3z"/></svg></a></li><?php endif ?>
                <?php if (!empty($socialLinks['twitter'])): ?><li><a href="<?= esc($socialLinks['twitter']) ?>" aria-label="X / Twitter" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg></a></li><?php endif ?>
                <?php if (!empty($socialLinks['instagram'])): ?><li><a href="<?= esc($socialLinks['instagram']) ?>" aria-label="Instagram" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg></a></li><?php endif ?>
                <?php if (!empty($socialLinks['youtube'])): ?><li><a href="<?= esc($socialLinks['youtube']) ?>" aria-label="YouTube" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 12s0-3.6-.5-5.3a2.7 2.7 0 0 0-1.9-1.9C18.9 4.3 12 4.3 12 4.3s-6.9 0-8.6.5A2.7 2.7 0 0 0 1.5 6.7C1 8.4 1 12 1 12s0 3.6.5 5.3a2.7 2.7 0 0 0 1.9 1.9c1.7.5 8.6.5 8.6.5s6.9 0 8.6-.5a2.7 2.7 0 0 0 1.9-1.9C23 15.6 23 12 23 12zM9.8 15.3V8.7l5.7 3.3-5.7 3.3z"/></svg></a></li><?php endif ?>
                <?php if (!empty($socialLinks['tiktok'])): ?><li><a href="<?= esc($socialLinks['tiktok']) ?>" aria-label="TikTok" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.6 6.7a4.8 4.8 0 0 1-3.5-2.7V3.5h-3v12.4a2.4 2.4 0 0 1-2.4 2.4 2.4 2.4 0 0 1-2.4-2.4 2.4 2.4 0 0 1 2.4-2.4c.3 0 .5 0 .8.1V10.6a5.5 5.5 0 0 0-.8-.1 5.5 5.5 0 0 0-5.5 5.5 5.5 5.5 0 0 0 5.5 5.5 5.5 5.5 0 0 0 5.5-5.5V9.4a7.9 7.9 0 0 0 4.4 1.4V7.8a4.7 4.7 0 0 1-1-1.1z"/></svg></a></li><?php endif ?>
            </ul>
        </div>
        <?php endif ?>

        <button class="icon-btn" type="button" data-theme-toggle aria-pressed="false" aria-label="Mode gelap">
            <svg data-icon="moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
            <svg data-icon="sun" style="display:none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>
        </button>

    </div>

    <nav aria-label="Kategori berita">
        <ul class="pill-scroller container-kabar" data-pill-group>
            <li><a class="pill<?= uri_string() === '' ? ' is-active' : '' ?>" href="/">Beranda</a></li>
            <?php foreach ($categories as $cat): ?>
            <li><a class="pill<?= uri_string() === $cat['slug'] ? ' is-active' : '' ?>" href="/<?= esc($cat['slug']) ?>"><?= esc($cat['name']) ?></a></li>
            <?php endforeach ?>
        </ul>
    </nav>
</header>
