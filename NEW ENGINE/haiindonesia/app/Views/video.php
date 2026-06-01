<?php
$seo_title  = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc   = $post['meta_desc'] ?? $post['excerpt'] ?? '';
$catSlug    = url_title($post['category_name'] ?? 'video', '-', true);
$embedUrl   = trim($post['content'] ?? '');

// Convert watch URL to embed URL
function buildEmbedUrl(string $url): string {
    // Bunny Stream embed — already an embed URL, pass through
    if (str_contains($url, 'iframe.mediadelivery.net/embed/')) {
        return $url;
    }
    // YouTube
    if (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $url, $m)) {
        return 'https://www.youtube.com/embed/' . $m[1] . '?rel=0&autoplay=0';
    }
    // Vimeo
    if (preg_match('/vimeo\.com\/(?:video\/)?(\d+)/', $url, $m)) {
        return 'https://player.vimeo.com/video/' . $m[1];
    }
    return $url;
}
$iframeSrc   = $embedUrl ? buildEmbedUrl($embedUrl) : '';
$isBunny     = str_contains($embedUrl, 'iframe.mediadelivery.net/embed/');
?>

<style>
.video-page { max-width: 800px; margin-inline: auto; padding: 0 var(--bs-body-padding-x, 1rem) 3rem; }
.video-head { padding: 1.5rem 0 1rem; }
.video-eyebrow { font-size: .75rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .5px; text-decoration: none; display: inline-block; margin-bottom: .5rem; }
.video-title { font-size: clamp(1.3rem, 3vw, 1.9rem); font-weight: 800; line-height: 1.25; margin: 0 0 .5rem; }
.video-meta { font-size: .8rem; color: var(--bs-secondary-color); display: flex; gap: .75rem; align-items: center; flex-wrap: wrap; margin-bottom: 1rem; }
.video-embed { position: relative; padding-top: 56.25%; background: #000; border-radius: 10px; overflow: hidden; margin-bottom: 1.25rem; }
.video-embed iframe { position: absolute; inset: 0; width: 100%; height: 100%; border: none; }
.video-no-embed { padding: 3rem; text-align: center; background: var(--bs-secondary-bg); border-radius: 10px; margin-bottom: 1.25rem; }
.video-source { font-size: .8rem; color: var(--bs-secondary-color); margin-bottom: .5rem; }
.video-source a { color: var(--kabar-primary); word-break: break-all; }
.video-desc { font-size: 1rem; color: var(--bs-body-color); line-height: 1.7; margin-bottom: 1.5rem; }
.video-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 2rem; }
.video-tags a { font-size: .75rem; padding: 3px 10px; border-radius: 20px; background: var(--bs-secondary-bg); color: var(--bs-body-color); text-decoration: none; border: 1px solid var(--bs-border-color); }
</style>

<div class="video-page">
    <div class="video-head">
        <?php if (!empty($post['category_name'])): ?>
        <a href="/<?= esc($catSlug) ?>" class="video-eyebrow"><?= esc($post['category_name']) ?></a>
        <?php endif ?>
        <h1 class="video-title"><?= esc($post['title']) ?></h1>
        <div class="video-meta">
            <?php if (!empty($post['author_name'])): ?>
            <span><?= esc($post['author_name']) ?></span>
            <?php endif ?>
            <?php if (!empty($post['published_at'])): ?>
            <time datetime="<?= esc($post['published_at']) ?>"><?= esc(timeAgo($post['published_at'])) ?></time>
            <?php endif ?>
        </div>
    </div>

    <?php if ($iframeSrc): ?>
    <div class="video-embed">
        <iframe src="<?= esc($iframeSrc) ?>"
                title="<?= esc($post['title']) ?>"
                allowfullscreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture">
        </iframe>
    </div>
    <?php else: ?>
    <div class="video-no-embed">
        <div style="font-size:3rem;margin-bottom:1rem;">🎬</div>
        <p style="color:var(--bs-secondary-color);">Video tidak tersedia</p>
    </div>
    <?php endif ?>

    <?php if (!empty($embedUrl) && !$isBunny): ?>
    <p class="video-source">Sumber: <a href="<?= esc($embedUrl) ?>" target="_blank" rel="noopener noreferrer"><?= esc($embedUrl) ?></a></p>
    <?php endif ?>

    <?php if (!empty($post['excerpt'])): ?>
    <div class="video-desc"><?= nl2br(esc($post['excerpt'])) ?></div>
    <?php endif ?>

    <?php if (!empty($post['tag_list'])): ?>
    <div class="video-tags">
        <?php foreach (explode(',', $post['tag_list']) as $tag): $tag = trim($tag); if ($tag): ?>
        <a href="/tag/<?= esc(url_title($tag, '-', true)) ?>"><?= esc($tag) ?></a>
        <?php endif; endforeach ?>
    </div>
    <?php endif ?>
</div>

<?php if (!empty($popular)): ?>
<section class="container-kabar" style="padding-bottom:3rem;">
    <div class="section-header"><h2 class="section-title">Video Terpopuler</h2></div>
    <ol class="popular-list" style="max-width:640px;">
        <?php foreach ($popular as $i => $p): ?>
        <li>
            <span class="popular-num"><?= $i + 1 ?></span>
            <a href="/<?= esc(url_title($p['category_name'] ?? 'video', '-', true)) ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
        </li>
        <?php endforeach ?>
    </ol>
</section>
<?php endif ?>
