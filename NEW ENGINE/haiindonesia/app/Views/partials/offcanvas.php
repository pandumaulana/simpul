<div class="offcanvas-backdrop" data-offcanvas-backdrop aria-hidden="true"></div>

<aside class="offcanvas-kabar" data-offcanvas aria-hidden="true" aria-label="Menu navigasi">
    <div class="offcanvas-head">
        <span style="font-size:18px;font-weight:800;color:var(--bs-primary);"><?= esc($site['site_name']) ?></span>
        <button class="icon-btn" type="button" data-offcanvas-close aria-label="Tutup menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
    </div>

    <nav style="flex:1;overflow-y:auto;padding:.5rem 0;">
        <!-- Beranda full-width -->
        <a href="/" class="offcanvas-home-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
            Beranda
        </a>

        <!-- Kategori grid 2x2 -->
        <div class="offcanvas-grid">
            <?php foreach ($categories as $cat): ?>
            <a href="/<?= esc($cat['slug']) ?>" class="offcanvas-grid-item">
                <?= esc($cat['name']) ?>
            </a>
            <?php endforeach ?>
        </div>
    </nav>

    <!-- Jaringan -->
    <?php if (!empty($jaringan)): ?>
    <?php $jaringanFirst = array_slice($jaringan, 0, 10); $jaringanRest = array_slice($jaringan, 10); ?>
    <div class="offcanvas-section-label">Jaringan</div>
    <div class="offcanvas-grid offcanvas-jaringan-grid" id="jaringan-grid">
        <?php foreach ($jaringanFirst as $j): ?>
        <a href="//<?= esc($j['site_domain']) ?>" target="_blank" rel="noopener noreferrer" class="offcanvas-grid-item offcanvas-jaringan-item">
            <?= esc($j['site_name']) ?>
        </a>
        <?php endforeach ?>
    </div>
    <?php if (!empty($jaringanRest)): ?>
    <div class="offcanvas-grid offcanvas-jaringan-grid" id="jaringan-more" style="display:none;">
        <?php foreach ($jaringanRest as $j): ?>
        <a href="//<?= esc($j['site_domain']) ?>" target="_blank" rel="noopener noreferrer" class="offcanvas-grid-item offcanvas-jaringan-item">
            <?= esc($j['site_name']) ?>
        </a>
        <?php endforeach ?>
    </div>
    <button type="button" class="offcanvas-more-btn" id="jaringan-toggle" onclick="
        var more=document.getElementById('jaringan-more');
        var open=more.style.display!=='none'&&more.style.display!=='';
        more.style.display=open?'none':'grid';
        this.textContent=open?'Selengkapnya ↓':'Lebih sedikit ↑';
    ">Selengkapnya ↓</button>
    <?php endif ?>
    <?php endif ?>

    <!-- Sosial media -->
    <?php $social = $site['social_links'] ?? []; ?>
    <?php if (!empty(array_filter($social))): ?>
    <div class="offcanvas-social">
        <p class="offcanvas-social-label">Ikuti Kami</p>
        <div class="offcanvas-social-icons">
            <?php if (!empty($social['facebook'])): ?>
            <a href="<?= esc($social['facebook']) ?>" target="_blank" rel="noopener noreferrer" aria-label="Facebook" class="offcanvas-social-btn">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
            </a>
            <?php endif ?>
            <?php if (!empty($social['instagram'])): ?>
            <a href="<?= esc($social['instagram']) ?>" target="_blank" rel="noopener noreferrer" aria-label="Instagram" class="offcanvas-social-btn">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
            </a>
            <?php endif ?>
            <?php if (!empty($social['twitter'])): ?>
            <a href="<?= esc($social['twitter']) ?>" target="_blank" rel="noopener noreferrer" aria-label="X / Twitter" class="offcanvas-social-btn">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <?php endif ?>
            <?php if (!empty($social['youtube'])): ?>
            <a href="<?= esc($social['youtube']) ?>" target="_blank" rel="noopener noreferrer" aria-label="YouTube" class="offcanvas-social-btn">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.96-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"/><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="white"/></svg>
            </a>
            <?php endif ?>
            <?php if (!empty($social['tiktok'])): ?>
            <a href="<?= esc($social['tiktok']) ?>" target="_blank" rel="noopener noreferrer" aria-label="TikTok" class="offcanvas-social-btn">
                <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.27 6.27 0 0 0-.79-.05 6.34 6.34 0 0 0-6.34 6.34 6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.33-6.34V8.69a8.18 8.18 0 0 0 4.78 1.52V6.75a4.85 4.85 0 0 1-1.01-.06z"/></svg>
            </a>
            <?php endif ?>
        </div>
    </div>
    <?php endif ?>
</aside>
