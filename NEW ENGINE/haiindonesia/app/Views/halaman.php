<?php
$seo_title = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc  = $post['meta_desc'] ?? $post['excerpt'] ?? '';
?>

<style>
.static-page { max-width: 720px; margin-inline: auto; padding: 2rem var(--bs-body-padding-x, 1rem) 4rem; }
.static-title { font-size: clamp(1.6rem, 4vw, 2.4rem); font-weight: 800; line-height: 1.2; margin: 0 0 .75rem; color: var(--bs-body-color); }
.static-divider { width: 48px; height: 3px; background: var(--kabar-primary); border: none; margin: 0 0 1.75rem; border-radius: 2px; }
.static-body { font-size: 1rem; line-height: 1.85; color: var(--bs-body-color); }
.static-body h2 { font-size: 1.35rem; font-weight: 700; margin: 2rem 0 .75rem; }
.static-body h3 { font-size: 1.1rem; font-weight: 700; margin: 1.5rem 0 .5rem; }
.static-body p { margin: 0 0 1rem; }
.static-body ul, .static-body ol { padding-left: 1.5rem; margin-bottom: 1rem; }
.static-body li { margin-bottom: .3rem; }
.static-body a { color: var(--kabar-primary); }
.static-body blockquote { border-left: 3px solid var(--kabar-primary); padding: .5rem 1rem; margin: 1.25rem 0; color: var(--bs-secondary-color); font-style: italic; }
.static-body table { width: 100%; border-collapse: collapse; margin-bottom: 1rem; font-size: .9rem; }
.static-body th, .static-body td { border: 1px solid var(--bs-border-color); padding: 8px 12px; text-align: left; }
.static-body th { background: var(--bs-secondary-bg); font-weight: 600; }
.static-meta { font-size: .8rem; color: var(--bs-secondary-color); margin-bottom: 1.5rem; }
</style>

<div class="static-page">
    <h1 class="static-title"><?= esc($post['title']) ?></h1>
    <hr class="static-divider">

    <?php if (!empty($post['updated_at'])): ?>
    <p class="static-meta">Terakhir diperbarui: <time datetime="<?= esc($post['updated_at']) ?>"><?= esc(date('d M Y', strtotime($post['updated_at']))) ?></time></p>
    <?php endif ?>

    <div class="static-body">
        <?= $post['content'] ?>
    </div>
</div>
