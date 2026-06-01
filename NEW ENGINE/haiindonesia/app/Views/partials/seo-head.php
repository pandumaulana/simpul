<?php
$pageTitle    = $seo_title    ?? $site['site_title'] ?? $site['site_name'];
$pageDesc     = $seo_desc     ?? $site['site_desc']  ?? '';
$pageKeywords = $seo_keywords ?? null;
$pageUrl      = current_url();
$pageImage    = $seo_image    ?? base_url('assets/img/og-default.jpg');
$siteBase     = 'https://' . $site['site_domain'];
$isHome       = $is_home ?? false;

$postType     = isset($post) ? ($post['type'] ?? 'konten') : null;

// og:type per post type
$ogType = 'website';
if ($postType === 'video')      $ogType = 'video.other';
elseif ($postType !== null)     $ogType = 'article';

// Noindex for paginated pages
$currentPage = $page ?? 1;
$noindex     = ((int)$currentPage > 1);
?>
<title><?= esc($pageTitle) ?></title>
<meta name="description" content="<?= esc($pageDesc) ?>">
<?php if ($noindex): ?>
<meta name="robots" content="noindex, follow">
<?php endif ?>
<?php if ($pageKeywords): ?><meta name="keywords" content="<?= esc($pageKeywords) ?>"><?php endif ?>
<link rel="canonical" href="<?= esc($pageUrl) ?>">
<link rel="alternate" type="application/rss+xml" title="<?= esc($site['site_name']) ?> RSS" href="<?= esc($siteBase . '/rss.xml') ?>">
<?php /* AMP only for regular articles */ ?>
<?php if (isset($post) && $postType === 'konten'): ?><link rel="amphtml" href="<?= esc($siteBase . '/amp/' . $post['slug']) ?>"><?php endif ?>

<meta property="og:locale"       content="id_ID">
<meta property="og:type"         content="<?= esc($ogType) ?>">
<meta property="og:title"        content="<?= esc($pageTitle) ?>">
<meta property="og:description"  content="<?= esc($pageDesc) ?>">
<meta property="og:url"          content="<?= esc($pageUrl) ?>">
<meta property="og:image"        content="<?= esc($pageImage) ?>">
<meta property="og:image:width"  content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt"    content="<?= esc(isset($post) ? $post['title'] : $pageTitle) ?>">
<meta property="og:site_name"    content="<?= esc($site['site_name']) ?>">

<?php /* article:* — only for article-family types, not video */ ?>
<?php if (isset($post) && in_array($postType, ['konten', 'halaman', 'gallery', 'epaper'])): ?>
<meta property="article:published_time" content="<?= esc(date('c', strtotime($post['published_at'] ?? 'now'))) ?>">
<meta property="article:modified_time"  content="<?= esc(date('c', strtotime($post['updated_at'] ?? $post['published_at'] ?? 'now'))) ?>">
<meta property="article:section"        content="<?= esc($post['category_name'] ?? '') ?>">
<?php if ($pageKeywords): ?><meta property="article:tag" content="<?= esc($pageKeywords) ?>"><?php endif ?>
<?php endif ?>

<?php /* og:video — lets Facebook/WA show video player */ ?>
<?php if ($postType === 'video'):
    $rawVid    = trim($post['content'] ?? '');
    $ogVidSrc  = '';
    if (str_contains($rawVid, 'iframe.mediadelivery.net/embed/')) {
        $ogVidSrc = $rawVid;
    } elseif (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $rawVid, $m)) {
        $ogVidSrc = 'https://www.youtube.com/embed/' . $m[1];
    } elseif (preg_match('/vimeo\.com\/(?:video\/)?(\d+)/', $rawVid, $m)) {
        $ogVidSrc = 'https://player.vimeo.com/video/' . $m[1];
    }
    if ($ogVidSrc): ?>
<meta property="og:video"        content="<?= esc($ogVidSrc) ?>">
<meta property="og:video:type"   content="text/html">
<meta property="og:video:width"  content="1280">
<meta property="og:video:height" content="720">
<?php endif; endif ?>

<?php
$authorDet     = $author_detail ?? null;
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
$orgSameAs = [];
foreach ($siteSocial as $url) {
    if (filter_var($url, FILTER_VALIDATE_URL)) $orgSameAs[] = $url;
}
$orgSchema = [
    '@context' => 'https://schema.org',
    '@type'    => 'Organization',
    'name'     => $site['site_name'],
    'url'      => $siteBase,
];
if (!empty($site['site_logo']))  $orgSchema['logo']   = base_url('storage/' . $site['site_logo']);
if (!empty($orgSameAs))          $orgSchema['sameAs'] = array_values($orgSameAs);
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

<?php if (isset($post)):
$catName    = $post['category_name'] ?? '';
$catSlugSeo = $category_slug ?? url_title($catName, '-', true);
$authorName = $authorDet['display_name'] ?? ($authorDet['full_name'] ?? ($post['author_name'] ?? ''));
$authorObj  = [
    '@type' => 'Person',
    'name'  => $authorName,
    'url'   => $siteBase . '/author/' . (int)($post['author_id'] ?? 0),
];
if (!empty($authorDet['profile_picture'])) $authorObj['image']  = base_url('storage/' . $authorDet['profile_picture']);
if ($twitterHandle)                        $authorObj['sameAs'] = [$twitterHandle];
?>

<?php /* BreadcrumbList — all post types except halaman */ ?>
<?php if ($postType !== 'halaman'): ?>
<script type="application/ld+json"><?= json_encode([
    '@context'        => 'https://schema.org',
    '@type'           => 'BreadcrumbList',
    'itemListElement' => [
        ['@type' => 'ListItem', 'position' => 1, 'name' => 'Beranda',      'item' => $siteBase . '/'],
        ['@type' => 'ListItem', 'position' => 2, 'name' => $catName,       'item' => $siteBase . '/' . $catSlugSeo],
        ['@type' => 'ListItem', 'position' => 3, 'name' => $post['title'], 'item' => $pageUrl],
    ],
], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php /* NewsArticle — only for regular articles and static pages */ ?>
<?php if (in_array($postType, ['konten', 'halaman'])): ?>
<?php
$wordCount   = (int) str_word_count(strip_tags($post['content'] ?? ''));
$articleJson = [
    '@context'            => 'https://schema.org',
    '@type'               => 'NewsArticle',
    'headline'            => $post['title'],
    'description'         => $post['excerpt'] ?? '',
    'datePublished'       => $post['published_at'] ?? '',
    'dateModified'        => $post['updated_at'] ?? $post['published_at'] ?? '',
    'author'              => $authorObj,
    'publisher'           => ['@type' => 'NewsMediaOrganization', 'name' => $site['site_name'], 'url' => $siteBase],
    'image'               => $post['image'] ? storage_url($post['image']) : $pageImage,
    'articleSection'      => $catName,
    'inLanguage'          => 'id-ID',
    'isAccessibleForFree' => true,
    'wordCount'           => $wordCount,
    'speakable'           => ['@type' => 'SpeakableSpecification', 'cssSelector' => ['.article-title', '.article-deck', '.article-body']],
];
if ($pageKeywords) $articleJson['keywords'] = $pageKeywords;
?>
<script type="application/ld+json"><?= json_encode($articleJson, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) ?></script>
<?php endif ?>

<?php /* VideoObject — video posts only */ ?>
<?php if ($postType === 'video'): ?>
<?php
$rawVideoUrl = trim($post['content'] ?? '');
$vidEmbedUrl = '';
$vidYtId     = '';
$isBunnyVid  = str_contains($rawVideoUrl, 'iframe.mediadelivery.net/embed/');

if ($isBunnyVid) {
    $vidEmbedUrl = $rawVideoUrl;
} elseif (preg_match('/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/', $rawVideoUrl, $m)) {
    $vidYtId     = $m[1];
    $vidEmbedUrl = 'https://www.youtube.com/embed/' . $vidYtId;
} elseif (preg_match('/vimeo\.com\/(?:video\/)?(\d+)/', $rawVideoUrl, $m)) {
    $vidEmbedUrl = 'https://player.vimeo.com/video/' . $m[1];
}

// Thumbnail: custom image > YouTube auto-thumb > site OG default
$vidThumb = $post['image']
    ? storage_url($post['image'])
    : ($vidYtId ? "https://img.youtube.com/vi/{$vidYtId}/maxresdefault.jpg" : $pageImage);

$videoSchema = [
    '@context'     => 'https://schema.org',
    '@type'        => 'VideoObject',
    'name'         => $post['title'],
    'description'  => $post['excerpt'] ?: $post['title'],
    'thumbnailUrl' => $vidThumb,
    'uploadDate'   => date('c', strtotime($post['published_at'] ?? 'now')),
    'inLanguage'   => 'id-ID',
    'author'       => $authorObj,
    'publisher'    => ['@type' => 'NewsMediaOrganization', 'name' => $site['site_name'], 'url' => $siteBase],
];
if ($vidEmbedUrl) $videoSchema['embedUrl']   = $vidEmbedUrl;
if ($isBunnyVid)  $videoSchema['contentUrl'] = $vidEmbedUrl; // direct video source only for Bunny
if ($pageKeywords) $videoSchema['keywords']  = $pageKeywords;
?>
<script type="application/ld+json"><?= json_encode($videoSchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php /* ImageGallery — gallery posts only */ ?>
<?php if ($postType === 'gallery'): ?>
<?php
$galleryItems  = [];
try { $galleryItems = json_decode($post['content'] ?? '[]', true) ?: []; } catch (\Throwable $e) {}
$galleryImages = [];
foreach ($galleryItems as $item) {
    if (!empty($item['image'])) {
        $imgObj = ['@type' => 'ImageObject', 'url' => storage_url($item['image']), 'inLanguage' => 'id-ID'];
        if (!empty($item['caption'])) $imgObj['caption'] = $item['caption'];
        $galleryImages[] = $imgObj;
    }
}
$gallerySchema = [
    '@context'      => 'https://schema.org',
    '@type'         => 'ImageGallery',
    'name'          => $post['title'],
    'description'   => $post['excerpt'] ?? '',
    'url'           => $pageUrl,
    'datePublished' => date('c', strtotime($post['published_at'] ?? 'now')),
    'dateModified'  => date('c', strtotime($post['updated_at'] ?? $post['published_at'] ?? 'now')),
    'author'        => $authorObj,
    'publisher'     => ['@type' => 'NewsMediaOrganization', 'name' => $site['site_name'], 'url' => $siteBase],
    'inLanguage'    => 'id-ID',
];
if (!empty($galleryImages)) $gallerySchema['image']    = $galleryImages;
if ($pageKeywords)          $gallerySchema['keywords'] = $pageKeywords;
?>
<script type="application/ld+json"><?= json_encode($gallerySchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
<?php endif ?>

<?php /* Book — epaper posts */ ?>
<?php if ($postType === 'epaper'): ?>
<?php
$epaperSchema = [
    '@context'      => 'https://schema.org',
    '@type'         => 'Book',
    'name'          => $post['title'],
    'description'   => $post['excerpt'] ?? '',
    'url'           => $pageUrl,
    'datePublished' => date('c', strtotime($post['published_at'] ?? 'now')),
    'inLanguage'    => 'id-ID',
    'bookFormat'    => 'https://schema.org/EBook',
    'publisher'     => ['@type' => 'NewsMediaOrganization', 'name' => $site['site_name'], 'url' => $siteBase],
];
if ($post['image']) $epaperSchema['image'] = storage_url($post['image']);
?>
<script type="application/ld+json"><?= json_encode($epaperSchema, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) ?></script>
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
