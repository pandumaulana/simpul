<?php
$pageTitle    = $seo_title    ?? $site['site_title'] ?? $site['site_name'];
$pageDesc     = $seo_desc     ?? $site['site_desc']  ?? '';
$pageKeywords = $seo_keywords ?? null;
$pageUrl      = current_url();
$pageImage    = $seo_image    ?? base_url('assets/img/og-default.jpg');
$siteBase     = 'https://' . $site['site_domain'];
$isHome       = $is_home ?? false;

// Noindex for paginated pages
$currentPage  = $page ?? 1;
$noindex      = ((int)$currentPage > 1);
?>
<title><?= esc($pageTitle) ?></title>
<meta name="description" content="<?= esc($pageDesc) ?>">
<?php if ($noindex): ?>
<meta name="robots" content="noindex, follow">
<?php endif ?>
<?php if ($pageKeywords): ?><meta name="keywords" content="<?= esc($pageKeywords) ?>"><?php endif ?>
<link rel="canonical" href="<?= esc($pageUrl) ?>">
<link rel="alternate" type="application/rss+xml" title="<?= esc($site['site_name']) ?> RSS" href="<?= esc($siteBase . '/rss.xml') ?>">
<?php if (isset($post)): ?><link rel="amphtml" href="<?= esc($siteBase . '/amp/' . $post['slug']) ?>"><?php endif ?>

<meta property="og:locale"       content="id_ID">
<meta property="og:type"         content="<?= isset($post) ? 'article' : 'website' ?>">
<meta property="og:title"        content="<?= esc($pageTitle) ?>">
<meta property="og:description"  content="<?= esc($pageDesc) ?>">
<meta property="og:url"          content="<?= esc($pageUrl) ?>">
<meta property="og:image"        content="<?= esc($pageImage) ?>">
<meta property="og:image:width"  content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt"    content="<?= esc(isset($post) ? $post['title'] : $pageTitle) ?>">
<meta property="og:site_name"    content="<?= esc($site['site_name']) ?>">
<?php if (isset($post) && ($post['type'] ?? 'konten') !== 'halaman'): ?>
<meta property="article:published_time" content="<?= esc(date('c', strtotime($post['published_at'] ?? 'now'))) ?>">
<meta property="article:modified_time"  content="<?= esc(date('c', strtotime($post['updated_at'] ?? $post['published_at'] ?? 'now'))) ?>">
<meta property="article:section"        content="<?= esc($post['category_name'] ?? '') ?>">
<?php if ($pageKeywords): ?><meta property="article:tag" content="<?= esc($pageKeywords) ?>"><?php endif ?>
<?php endif ?>

<?php
$authorDet  = $author_detail ?? null;
$twitterHandle = $authorDet['social_media']['twitter'] ?? '';
$siteSocial    = $site['social_links'] ?? [];
$siteTwitter   = $siteSocial['twitter'] ?? '';
?>
<meta name="twitter:card"        content="summary_large_image">
<meta name="twitter:title"       content="<?= esc($pageTitle) ?>">
<meta name="twitter:description" content="<?= esc($pageDesc) ?>">
<meta name="twitter:image"       content="<?= esc($pageImage) ?>">
<?php if ($siteTwitter): ?><meta name="twitter:site"    content="<?= esc($siteTwitter) ?>"><?php endif ?>
<?php if ($twitterHandle): ?><meta name="twitter:creator" content="<?= esc($twitterHandle) ?>"><?php endif ?>

<?php
/* ── Organization schema (all pages) ── */
$orgSameAs   = [];
foreach ($siteSocial as $url) {
    if (filter_var($url, FILTER_VALIDATE_URL)) $orgSameAs[] = $url;
}
$orgSchema = [
    '@context' => 'https://schema.org',
    '@type'    => 'Organization',
    'name'     => $site['site_name'],
    'url'      => $siteBase,
];
if (!empty($site['site_logo'])) {
    $orgSchema['logo'] = base_url('storage/' . $site['site_logo']);
}
if (!empty($orgSameAs)) {
    $orgSchema['sameAs'] = array_values($orgSameAs);
}
?>
<script type="application/ld+json"><?= json_encode($orgSchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>

<?php if ($isHome): ?>
<script type="application/ld+json"><?= json_encode([
    '@context'        => 'https://schema.org',
    '@type'           => 'WebSite',
    'name'            => $site['site_name'],
    'url'             => $siteBase,
    'potentialAction' => [
        '@type'       => 'SearchAction',
        'target'      => ['@type' => 'EntryPoint', 'urlTemplate' => $siteBase . '/search?q={search_term_string}'],
        'query-input' => 'required name=search_term_string',
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php if (isset($post)): ?>
<?php
$postType  = $post['type'] ?? 'konten';
$catName   = $post['category_name'] ?? '';
$catSlug   = $category_slug ?? '';
$wordCount = (int) str_word_count(strip_tags($post['content'] ?? ''));
$authorName = $authorDet['display_name'] ?? ($authorDet['full_name'] ?? ($post['author_name'] ?? ''));
$authorObj  = ['@type' => 'Person', 'name' => $authorName, 'url' => $siteBase . '/author/' . (int)($post['author_id'] ?? 0)];
if (!empty($authorDet['profile_picture'])) {
    $authorObj['image'] = base_url('storage/' . $authorDet['profile_picture']);
}
if ($twitterHandle) {
    $authorObj['sameAs'] = [$twitterHandle];
}
$articleJson = [
    '@context'            => 'https://schema.org',
    '@type'               => 'NewsArticle',
    'headline'            => $post['title'],
    'description'         => $post['excerpt'] ?? '',
    'datePublished'       => $post['published_at'] ?? '',
    'dateModified'        => $post['updated_at'] ?? $post['published_at'] ?? '',
    'author'              => $authorObj,
    'publisher'           => ['@type' => 'NewsMediaOrganization', 'name' => $site['site_name'], 'url' => $siteBase],
    'image'               => $post['image'] ? base_url($post['image']) : $pageImage,
    'articleSection'      => $catName,
    'inLanguage'          => 'id-ID',
    'isAccessibleForFree' => true,
    'wordCount'           => $wordCount,
    'speakable'           => ['@type' => 'SpeakableSpecification', 'cssSelector' => ['.article-title', '.article-deck', '.article-body']],
];
if ($pageKeywords) {
    $articleJson['keywords'] = $pageKeywords;
}
?>
<script type="application/ld+json"><?= json_encode($articleJson, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) ?></script>
<?php if ($postType !== 'halaman'): ?>
<script type="application/ld+json"><?= json_encode([
    '@context'        => 'https://schema.org',
    '@type'           => 'BreadcrumbList',
    'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Beranda',       'item' => $siteBase . '/'],
        ['@type' => 'ListItem', 'position' => 2, 'name' => $catName,        'item' => $siteBase . '/' . $catSlug],
        ['@type' => 'ListItem', 'position' => 3, 'name' => $post['title'],  'item' => $pageUrl],
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php if ($postType === 'video'): ?>
<?php
$rawVideoUrl = trim($post['content'] ?? '');
$embedUrl    = '';
$videoId     = '';
if (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $rawVideoUrl, $m)) {
    $videoId  = $m[1];
    $embedUrl = 'https://www.youtube.com/embed/' . $videoId;
} elseif (preg_match('/vimeo\.com\/(?:video\/)?(\d+)/', $rawVideoUrl, $m)) {
    $embedUrl = 'https://player.vimeo.com/video/' . $m[1];
}
$videoSchema = [
    '@context'     => 'https://schema.org',
    '@type'        => 'VideoObject',
    'name'         => $post['title'],
    'description'  => $post['excerpt'] ?? '',
    'thumbnailUrl' => $post['image'] ? base_url($post['image']) : $pageImage,
    'uploadDate'   => $post['published_at'] ?? '',
    'inLanguage'   => 'id-ID',
];
if ($embedUrl)    $videoSchema['embedUrl']    = $embedUrl;
if ($rawVideoUrl) $videoSchema['contentUrl']  = $rawVideoUrl;
if ($videoId)     $videoSchema['thumbnailUrl'] = "https://img.youtube.com/vi/{$videoId}/maxresdefault.jpg";
?>
<script type="application/ld+json"><?= json_encode($videoSchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php if ($postType === 'gallery'): ?>
<?php
$galleryItems = [];
try { $galleryItems = json_decode($post['content'] ?? '[]', true) ?: []; } catch (\Throwable $e) {}
$galleryImages = [];
foreach ($galleryItems as $item) {
    if (!empty($item['image'])) {
        $imgObj = ['@type' => 'ImageObject', 'url' => base_url('storage/' . $item['image'])];
        if (!empty($item['caption'])) $imgObj['caption'] = $item['caption'];
        $galleryImages[] = $imgObj;
    }
}
$gallerySchema = [
    '@context'    => 'https://schema.org',
    '@type'       => 'ImageGallery',
    'name'        => $post['title'],
    'description' => $post['excerpt'] ?? '',
    'url'         => $pageUrl,
    'inLanguage'  => 'id-ID',
];
if (!empty($galleryImages)) $gallerySchema['image'] = $galleryImages;
?>
<script type="application/ld+json"><?= json_encode($gallerySchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php elseif (isset($category)): ?>
<script type="application/ld+json"><?= json_encode([
    '@context'    => 'https://schema.org',
    '@type'       => 'CollectionPage',
    'name'        => $category['name'],
    'description' => strip_tags($category['description'] ?? ''),
    'url'         => $pageUrl,
    'inLanguage'  => 'id-ID',
    'isPartOf'    => ['@type' => 'WebSite', 'name' => $site['site_name'], 'url' => $siteBase],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<script type="application/ld+json"><?= json_encode([
    '@context'        => 'https://schema.org',
    '@type'           => 'BreadcrumbList',
    'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Beranda',         'item' => $siteBase . '/'],
        ['@type' => 'ListItem', 'position' => 2, 'name' => $category['name'], 'item' => $pageUrl],
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>
