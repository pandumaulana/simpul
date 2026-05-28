<div class="offcanvas-backdrop" data-offcanvas-backdrop aria-hidden="true"></div>

<aside class="offcanvas-kabar" data-offcanvas aria-hidden="true" aria-label="Menu navigasi">
    <div class="offcanvas-head">
        <span style="font-size:18px;font-weight:800;color:var(--bs-primary);"><?= esc($site['site_name']) ?></span>
        <button class="icon-btn" type="button" data-offcanvas-close aria-label="Tutup menu">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
        </button>
    </div>

    <nav>
        <ul style="list-style:none;padding:0;margin:0;">
            <li><a href="/" style="display:block;padding:.75rem 1rem;font-weight:600;color:var(--bs-body-color);text-decoration:none;">Beranda</a></li>
            <?php foreach ($categories as $cat): ?>
            <li><a href="/<?= esc($cat['slug']) ?>" style="display:block;padding:.75rem 1rem;font-weight:600;color:var(--bs-body-color);text-decoration:none;"><?= esc($cat['name']) ?></a></li>
            <?php endforeach ?>
        </ul>
    </nav>
</aside>
