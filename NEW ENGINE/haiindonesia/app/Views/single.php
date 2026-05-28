<?php
$seo_title = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc  = $post['meta_desc'] ?? $post['excerpt'] ?? '';
$seo_image = !empty($post['image']) ? storage_url($post['image']) : null;
$catSlug   = url_title($post['category_name'] ?? 'berita', '-', true);
?>

<div class="container-kabar layout-main">
    <!-- Article -->
    <article itemscope itemtype="https://schema.org/NewsArticle">

        <div class="article-head" style="padding-inline: var(--bs-body-padding-x);">
            <?php if (!empty($post['category_name'])): ?>
            <a href="/<?= esc($catSlug) ?>" class="article-eyebrow" itemprop="articleSection"><?= esc($post['category_name']) ?></a>
            <?php endif ?>
            <h1 class="article-title" itemprop="headline"><?= esc($post['title']) ?></h1>
            <?php if (!empty($post['excerpt'])): ?>
            <p class="article-deck" itemprop="description"><?= esc($post['excerpt']) ?></p>
            <?php endif ?>
            <div class="article-byline">
                <?php if (!empty($post['author_name'])): ?>
                <span class="avatar" aria-hidden="true"><?= mb_strtoupper(mb_substr($post['author_name'], 0, 1)) ?></span>
                <span itemprop="author" itemscope itemtype="https://schema.org/Person">
                    <strong itemprop="name"><?= esc($post['author_name']) ?></strong>
                </span>
                <?php endif ?>
                <?php if (!empty($post['published_at'])): ?>
                <time itemprop="datePublished" datetime="<?= esc($post['published_at']) ?>">
                    <?= esc(timeAgo($post['published_at'])) ?>
                </time>
                <?php endif ?>
                <?php if (!empty($post['editor_name'])): ?>
                <span class="dot" aria-hidden="true">·</span>
                <span>Ed: <?= esc($post['editor_name']) ?></span>
                <?php endif ?>
            </div>
        </div>

        <?php if (!empty($post['image'])): ?>
        <figure class="article-hero" itemprop="image" itemscope itemtype="https://schema.org/ImageObject">
            <img src="<?= esc(storage_url($post['image'])) ?>"
                 alt="<?= esc($post['image_caption'] ?? $post['title']) ?>"
                 itemprop="url"
                 loading="eager">
            <?php if (!empty($post['image_caption'])): ?>
            <figcaption>
                <?= esc($post['image_caption']) ?>
                <?= !empty($post['image_credit']) ? ' <span style="opacity:.7">(Foto: ' . esc($post['image_credit']) . ')</span>' : '' ?>
            </figcaption>
            <?php endif ?>
        </figure>
        <?php endif ?>

        <div class="article-body" itemprop="articleBody">
            <?= $post['content'] ?>
        </div>

        <?php if (!empty($post['tag_list'])): ?>
        <div class="tag-row" style="padding-inline: var(--bs-body-padding-x); max-width: 680px; margin-inline: auto;">
            <?php foreach (explode(',', $post['tag_list']) as $tag): ?>
            <?php $tag = trim($tag); if ($tag): ?>
            <a href="/tag/<?= esc(url_title($tag, '-', true)) ?>" class="tag"><?= esc($tag) ?></a>
            <?php endif ?>
            <?php endforeach ?>
        </div>
        <?php endif ?>

    </article>

    <!-- Sidebar -->
    <aside class="sidebar d-none d-lg-block" aria-label="Sidebar">
        <?= $this->include('partials/ad', ['position' => 'sidebar_top']) ?>

        <?php if (!empty($popular)): ?>
        <div class="sidebar-widget">
            <h3 class="widget-title">Terpopuler</h3>
            <ol class="popular-list">
                <?php foreach ($popular as $i => $p): ?>
                <li>
                    <span class="popular-num"><?= $i + 1 ?></span>
                    <a href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>"><?= esc($p['title']) ?></a>
                </li>
                <?php endforeach ?>
            </ol>
        </div>
        <?php endif ?>
    </aside>
</div>

<?php if (!empty($related)): ?>
<section class="container-kabar" aria-labelledby="related-heading" style="padding-bottom: 3rem;">
    <div class="section-header">
        <h2 class="section-title" id="related-heading">Berita Terkait</h2>
    </div>
    <ul class="news-list">
        <?php foreach ($related as $r): ?>
        <li>
            <div class="news-item">
                <?php if (!empty($r['image'])): ?>
                <a href="/<?= esc($catSlug) ?>/<?= esc($r['slug']) ?>" class="news-thumb">
                    <img src="<?= esc(storage_url($r['image'])) ?>" alt="<?= esc($r['title']) ?>" loading="lazy">
                </a>
                <?php else: ?>
                <div class="news-thumb"></div>
                <?php endif ?>
                <div class="news-body">
                    <h3 class="news-title">
                        <a href="/<?= esc($catSlug) ?>/<?= esc($r['slug']) ?>"><?= esc($r['title']) ?></a>
                    </h3>
                    <div class="news-meta">
                        <time datetime="<?= esc($r['published_at'] ?? '') ?>"><?= esc(timeAgo($r['published_at'] ?? $r['created_at'])) ?></time>
                    </div>
                </div>
            </div>
        </li>
        <?php endforeach ?>
    </ul>
</section>
<?php endif ?>

<!-- Sticky share bar -->
<div class="share-bar" role="toolbar" aria-label="Bagikan artikel">
    <button type="button" data-share>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
        <span>Bagikan</span>
    </button>
    <a href="https://wa.me/?text=<?= urlencode($post['title'] . ' ' . current_url()) ?>" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        <span>WhatsApp</span>
    </a>
</div>
