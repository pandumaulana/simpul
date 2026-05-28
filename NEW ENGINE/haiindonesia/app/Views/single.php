<?php
$seo_title = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc  = $post['meta_desc'] ?? $post['excerpt'] ?? '';
$seo_image = !empty($post['image']) ? storage_url($post['image']) : null;
$catSlug   = url_title($post['category_name'] ?? 'berita', '-', true);
?>
<div class="container-kabar layout-single">

    <article class="article-wrap" itemscope itemtype="https://schema.org/NewsArticle">
        <header class="article-header">
            <a href="/<?= esc($catSlug) ?>" class="news-cat"><?= esc($post['category_name'] ?? '') ?></a>
            <h1 class="article-title" itemprop="headline"><?= esc($post['title']) ?></h1>
            <?php if (!empty($post['excerpt'])): ?>
            <p class="article-excerpt"><?= esc($post['excerpt']) ?></p>
            <?php endif ?>
            <div class="article-meta">
                <?php if (!empty($post['author_name'])): ?>
                <span itemprop="author" itemscope itemtype="https://schema.org/Person">
                    <span itemprop="name"><?= esc($post['author_name']) ?></span>
                </span>
                <?php endif ?>
                <time itemprop="datePublished" datetime="<?= esc($post['published_at'] ?? '') ?>">
                    <?= esc(timeAgo($post['published_at'] ?? $post['created_at'])) ?>
                </time>
                <?php if (!empty($post['updated_at']) && $post['updated_at'] !== $post['published_at']): ?>
                <time itemprop="dateModified" datetime="<?= esc($post['updated_at']) ?>">
                    Diperbarui: <?= esc(timeAgo($post['updated_at'])) ?>
                </time>
                <?php endif ?>
            </div>
        </header>

        <?php if (!empty($post['image'])): ?>
        <figure class="article-figure">
            <img src="<?= esc(storage_url($post['image'])) ?>" alt="<?= esc($post['image_caption'] ?? $post['title']) ?>" itemprop="image" loading="eager">
            <?php if (!empty($post['image_caption'])): ?>
            <figcaption><?= esc($post['image_caption']) ?><?= !empty($post['image_credit']) ? ' (Foto: ' . esc($post['image_credit']) . ')' : '' ?></figcaption>
            <?php endif ?>
        </figure>
        <?php endif ?>

        <div class="article-body" itemprop="articleBody">
            <?= $post['content'] ?>
        </div>

        <?php if (!empty($post['tag_list'])): ?>
        <div class="article-tags">
            <?php foreach (explode(',', $post['tag_list']) as $tag): ?>
            <?php $tag = trim($tag); if ($tag): ?>
            <a href="/tag/<?= esc(url_title($tag, '-', true)) ?>" class="tag-pill"><?= esc($tag) ?></a>
            <?php endif ?>
            <?php endforeach ?>
        </div>
        <?php endif ?>

        <div class="article-share">
            <button type="button" data-share class="btn-share">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.59 13.51 6.83 3.98M15.41 6.51l-6.82 3.98"/></svg>
                <span>Bagikan</span>
            </button>
        </div>
    </article>

    <?php if (!empty($related)): ?>
    <section class="related-section" aria-labelledby="related-heading">
        <h2 class="section-title" id="related-heading">Berita Terkait</h2>
        <div class="news-grid">
            <?php foreach ($related as $r): ?>
            <article class="news-item">
                <?php if (!empty($r['image'])): ?>
                <a href="/<?= esc($catSlug) ?>/<?= esc($r['slug']) ?>" class="news-thumb">
                    <img src="<?= esc(storage_url($r['image'])) ?>" alt="<?= esc($r['title']) ?>" loading="lazy">
                </a>
                <?php endif ?>
                <div class="news-body">
                    <h3 class="news-title">
                        <a href="/<?= esc($catSlug) ?>/<?= esc($r['slug']) ?>"><?= esc($r['title']) ?></a>
                    </h3>
                    <time class="news-time" datetime="<?= esc($r['published_at'] ?? '') ?>"><?= esc(timeAgo($r['published_at'] ?? $r['created_at'])) ?></time>
                </div>
            </article>
            <?php endforeach ?>
        </div>
    </section>
    <?php endif ?>

</div>
