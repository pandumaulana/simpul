<?php
$pageTitle    = $seo_title    ?? $site['site_title'] ?? $site['site_name'];
$pageDesc     = $seo_desc     ?? $site['site_desc']  ?? '';
$pageKeywords = $seo_keywords ?? null;
$pageUrl      = current_url();
$pageImage    = $seo_image    ?? base_url('assets/img/og-default.jpg');
?>
<title><?= esc($pageTitle) ?></title>
<meta name="description" content="<?= esc($pageDesc) ?>">
<?php if ($pageKeywords): ?><meta name="keywords" content="<?= esc($pageKeywords) ?>"><?php endif ?>
<link rel="canonical" href="<?= esc($pageUrl) ?>">
<?php if (isset($post)): ?><link rel="amphtml" href="<?= esc('https://' . $site['site_domain'] . '/amp/' . $post['slug']) ?>"><?php endif ?>

<meta property="og:type"        content="<?= isset($post) ? 'article' : 'website' ?>">
<meta property="og:title"       content="<?= esc($pageTitle) ?>">
<meta property="og:description" content="<?= esc($pageDesc) ?>">
<meta property="og:url"         content="<?= esc($pageUrl) ?>">
<meta property="og:image"       content="<?= esc($pageImage) ?>">
<meta property="og:site_name"   content="<?= esc($site['site_name']) ?>">

<meta name="twitter:card"        content="summary_large_image">
<meta name="twitter:title"       content="<?= esc($pageTitle) ?>">
<meta name="twitter:description" content="<?= esc($pageDesc) ?>">
<meta name="twitter:image"       content="<?= esc($pageImage) ?>">

<?php if (isset($post)): ?>
<script type="application/ld+json">
{
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": <?= json_encode($post['title']) ?>,
    "description": <?= json_encode($post['excerpt'] ?? '') ?>,
    "datePublished": <?= json_encode($post['published_at'] ?? '') ?>,
    "dateModified": <?= json_encode($post['updated_at'] ?? $post['published_at'] ?? '') ?>,
    "author": {"@type": "Person", "name": <?= json_encode($post['author_name'] ?? '') ?>},
    "publisher": {
        "@type": "NewsMediaOrganization",
        "name": <?= json_encode($site['site_name']) ?>,
        "url": <?= json_encode('https://' . $site['site_domain']) ?>
    },
    "image": <?= json_encode($post['image'] ? base_url($post['image']) : $pageImage) ?>
}
</script>
<?php else: ?>
<script type="application/ld+json">
{
    "@context": "https://schema.org",
    "@type": "NewsMediaOrganization",
    "name": <?= json_encode($site['site_name']) ?>,
    "url": <?= json_encode('https://' . $site['site_domain']) ?>
}
</script>
<?php endif ?>
