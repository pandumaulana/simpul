<?php
$authorName = esc($author['full_name'] ?: $author['display_name'] ?: 'Author');
$seo_title  = $seo_title ?? ($authorName . ' — ' . $site['site_name']);
$seo_desc   = $seo_desc  ?? '';
$siteBase   = 'https://' . $site['site_domain'];
$authorUrl  = $siteBase . '/author/' . (int)($author['user_id'] ?? 0);
$social     = $author['social_media'] ?? [];
$sameAs     = array_values(array_filter([
    !empty($social['twitter'])  ? (str_starts_with($social['twitter'],  'http') ? $social['twitter']  : 'https://twitter.com/'  . ltrim($social['twitter'], '@')) : null,
    !empty($social['instagram'])? (str_starts_with($social['instagram'],'http') ? $social['instagram']: 'https://instagram.com/' . ltrim($social['instagram'], '@')) : null,
    !empty($social['facebook']) ? $social['facebook'] : null,
]));
$personSchema = [
    '@context'    => 'https://schema.org',
    '@type'       => 'Person',
    'name'        => $author['display_name'] ?: $author['full_name'] ?: 'Author',
    'url'         => $authorUrl,
];
if ($author['bio'] ?? '') $personSchema['description'] = $author['bio'];
if (!empty($author['profile_picture'])) $personSchema['image'] = base_url('storage/' . $author['profile_picture']);
if (!empty($sameAs)) $personSchema['sameAs'] = $sameAs;
?>
<script type="application/ld+json"><?= json_encode($personSchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<script type="application/ld+json"><?= json_encode([
    '@context'        => 'https://schema.org',
    '@type'           => 'BreadcrumbList',
    'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Beranda', 'item' => $siteBase . '/'],
        ['@type' => 'ListItem', 'position' => 2, 'name' => $author['display_name'] ?: $author['full_name'] ?: 'Author', 'item' => $authorUrl],
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<div class="container-kabar layout-main">
    <div class="content-area">

        <!-- Author card -->
        <div class="author-card">
            <?php if (!empty($author['profile_picture'])): ?>
            <img
                src="<?= esc(storage_url($author['profile_picture'])) ?>"
                alt="<?= $authorName ?>"
                class="author-avatar"
                loading="lazy"
            >
            <?php else: ?>
            <div class="author-avatar author-avatar--placeholder">
                <?= mb_strtoupper(mb_substr($authorName, 0, 1)) ?>
            </div>
            <?php endif ?>

            <div class="author-info">
                <h1 class="author-name"><?= $authorName ?></h1>
                <?php if (!empty($author['role'])): ?>
                <span class="author-role"><?= esc(ucfirst($author['role'])) ?></span>
                <?php endif ?>
                <?php if (!empty($author['bio'])): ?>
                <p class="author-bio"><?= esc($author['bio']) ?></p>
                <?php endif ?>

                <?php
                $social = $author['social_media'] ?? [];
                $socialLinks = array_filter([
                    'twitter'   => $social['twitter']   ?? null,
                    'instagram' => $social['instagram'] ?? null,
                    'facebook'  => $social['facebook']  ?? null,
                ]);
                ?>
                <?php if (!empty($socialLinks)): ?>
                <div class="author-social">
                    <?php foreach ($socialLinks as $platform => $url): ?>
                    <a href="<?= esc($url) ?>" target="_blank" rel="noopener noreferrer" class="author-social-link" aria-label="<?= esc($platform) ?>">
                        <?php if ($platform === 'twitter'): ?>
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                        <?php elseif ($platform === 'instagram'): ?>
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
                        <?php elseif ($platform === 'facebook'): ?>
                        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>
                        <?php endif ?>
                    </a>
                    <?php endforeach ?>
                </div>
                <?php endif ?>
            </div>
        </div>

        <!-- Artikel count -->
        <div class="author-articles-header">
            <h2 class="author-articles-title">
                Artikel oleh <?= $authorName ?>
                <span class="author-articles-count"><?= number_format($total) ?> artikel</span>
            </h2>
        </div>

        <!-- Daftar artikel -->
        <?php if (!empty($posts)): ?>
        <ul class="news-list feed-list">
            <?php foreach ($posts as $p): ?>
            <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                <figure class="news-thumb">
                    <?php if (!empty($p['image'])): ?>
                    <img src="<?= esc(storage_url($p['image'])) ?>" alt="<?= esc($p['title']) ?>" loading="lazy">
                    <?php endif ?>
                </figure>
                <div class="news-body">
                    <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                    <h3 class="news-title"><?= esc($p['title']) ?></h3>
                    <p class="news-meta">
                        <time datetime="<?= esc($p['published_at'] ?? '') ?>"><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?></time>
                    </p>
                </div>
            </a></li>
            <?php endforeach ?>
        </ul>

        <?php
        $totalPages = (int) ceil($total / $perPage);
        if ($totalPages > 1): ?>
        <nav class="pagination" aria-label="Navigasi halaman">
            <?php if ($page > 1): ?>
            <a href="?page=<?= $page - 1 ?>" class="page-btn">&#8249;</a>
            <?php endif ?>
            <span class="page-info">Halaman <?= $page ?> dari <?= $totalPages ?></span>
            <?php if ($page < $totalPages): ?>
            <a href="?page=<?= $page + 1 ?>" class="page-btn">&#8250;</a>
            <?php endif ?>
        </nav>
        <?php endif ?>

        <?php else: ?>
        <p class="empty-state">Belum ada artikel yang dipublikasikan.</p>
        <?php endif ?>

    </div>

    <aside class="sidebar d-none d-lg-block" aria-label="Sidebar"></aside>
</div>
