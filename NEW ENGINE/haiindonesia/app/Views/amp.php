<!doctype html>
<html ⚡ lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,minimum-scale=1,initial-scale=1">
<title><?= esc(($post['meta_title'] ?: $post['title']) . ' — ' . $site['site_name']) ?></title>

<link rel="canonical" href="<?= esc($canonical) ?>">

<style amp-boilerplate>body{-webkit-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-moz-animation:-amp-start 8s steps(1,end) 0s 1 normal both;-ms-animation:-amp-start 8s steps(1,end) 0s 1 normal both;animation:-amp-start 8s steps(1,end) 0s 1 normal both}@-webkit-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-moz-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@-ms-keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}@keyframes -amp-start{from{visibility:hidden}to{visibility:visible}}</style>
<noscript><style amp-boilerplate>body{-webkit-animation:none;-moz-animation:none;-ms-animation:none;animation:none}</style></noscript>

<script async src="https://cdn.ampproject.org/v0.js"></script>

<style amp-custom>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:16px;line-height:1.65;color:#1a1a1a;background:#fff}
a{color:<?= esc($site['site_color'] ?? '#1E5BD9') ?>;text-decoration:none}
a:hover{text-decoration:underline}

/* Header */
.amp-header{background:<?= esc($site['site_color'] ?? '#1E5BD9') ?>;padding:12px 16px;display:flex;align-items:center;gap:12px}
.amp-header a{color:#fff;font-size:17px;font-weight:800;letter-spacing:-.3px}
.amp-header .amp-badge{background:rgba(255,255,255,.2);color:#fff;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;letter-spacing:.5px;text-transform:uppercase}

/* Container */
.amp-wrap{max-width:680px;margin:0 auto;padding:20px 16px 40px}

/* Category chip */
.amp-cat{display:inline-block;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.7px;color:<?= esc($site['site_color'] ?? '#1E5BD9') ?>;margin-bottom:10px}

/* Headline */
h1.amp-title{font-size:1.55rem;font-weight:800;line-height:1.25;color:#111;margin-bottom:10px}

/* Excerpt */
.amp-excerpt{font-size:1.05rem;color:#444;line-height:1.55;margin-bottom:14px;font-style:italic}

/* Meta */
.amp-meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:#666;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid #e5e7eb}
.amp-meta strong{color:#333}

/* Featured image */
.amp-figure{margin:0 0 20px}
.amp-figure figcaption{font-size:11px;color:#666;margin-top:6px;line-height:1.4}

/* Article body */
.amp-body{font-size:1.0rem;line-height:1.75;color:#1a1a1a}
.amp-body p{margin-bottom:1em}
.amp-body h2{font-size:1.2rem;font-weight:700;margin:1.5em 0 .5em;color:#111}
.amp-body h3{font-size:1.05rem;font-weight:700;margin:1.3em 0 .4em;color:#111}
.amp-body h4{font-size:1rem;font-weight:700;margin:1.2em 0 .4em}
.amp-body ul,.amp-body ol{padding-left:1.4em;margin-bottom:1em}
.amp-body li{margin-bottom:.3em}
.amp-body blockquote{border-left:3px solid <?= esc($site['site_color'] ?? '#1E5BD9') ?>;padding-left:14px;margin:1em 0;color:#555;font-style:italic}
.amp-body amp-img{border-radius:6px;margin:1em 0}
.amp-body table{width:100%;border-collapse:collapse;margin:1em 0;font-size:.9rem}
.amp-body th,.amp-body td{border:1px solid #e5e7eb;padding:8px 10px;text-align:left}
.amp-body th{background:#f9fafb;font-weight:600}

/* Tags */
.amp-tags{margin-top:24px;padding-top:16px;border-top:1px solid #e5e7eb;display:flex;flex-wrap:wrap;gap:6px}
.amp-tag{font-size:11px;padding:3px 10px;border:1px solid #e5e7eb;border-radius:20px;color:#555}

/* Footer */
.amp-footer{background:#f9fafb;border-top:1px solid #e5e7eb;padding:16px;text-align:center;font-size:12px;color:#888;margin-top:32px}
.amp-footer a{color:<?= esc($site['site_color'] ?? '#1E5BD9') ?>}
</style>

<!-- Structured data -->
<script type="application/ld+json">
{
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": <?= json_encode($post['title']) ?>,
    "description": <?= json_encode($post['excerpt'] ?? '') ?>,
    "datePublished": <?= json_encode($post['published_at'] ?? '') ?>,
    "dateModified": <?= json_encode($post['updated_at'] ?? $post['published_at'] ?? '') ?>,
    "mainEntityOfPage": {
        "@type": "WebPage",
        "@id": <?= json_encode($canonical) ?>
    },
    "author": {
        "@type": "Person",
        "name": <?= json_encode($post['author_name'] ?? '') ?>
    },
    "publisher": {
        "@type": "NewsMediaOrganization",
        "name": <?= json_encode($site['site_name']) ?>,
        "url": <?= json_encode('https://' . $site['site_domain']) ?>
        <?php if (!empty($site['site_logo'])): ?>,
        "logo": {
            "@type": "ImageObject",
            "url": <?= json_encode(base_url('storage/' . $site['site_logo'])) ?>
        }
        <?php endif ?>
    }
    <?php if (!empty($post['image'])): ?>,
    "image": {
        "@type": "ImageObject",
        "url": <?= json_encode(base_url('storage/' . $post['image'])) ?>,
        "width": 1200,
        "height": 630
    }
    <?php endif ?>
}
</script>
</head>
<body>

<header class="amp-header">
    <a href="https://<?= esc($site['site_domain']) ?>"><?= esc($site['site_name']) ?></a>
    <span class="amp-badge">AMP</span>
</header>

<div class="amp-wrap">

    <?php if (!empty($post['category_name'])): ?>
    <a href="https://<?= esc($site['site_domain']) ?>/<?= esc(url_title($post['category_name'], '-', true)) ?>" class="amp-cat">
        <?= esc($post['category_name']) ?>
    </a>
    <?php endif ?>

    <h1 class="amp-title"><?= esc($post['title']) ?></h1>

    <?php if (!empty($post['excerpt'])): ?>
    <p class="amp-excerpt"><?= esc($post['excerpt']) ?></p>
    <?php endif ?>

    <div class="amp-meta">
        <?php if (!empty($post['author_name'])): ?>
        <span>Oleh <strong><?= esc($post['author_name']) ?></strong></span>
        <?php endif ?>
        <?php if (!empty($post['published_at'])): ?>
        <time datetime="<?= esc($post['published_at']) ?>">
            <?= esc(date('d F Y', strtotime($post['published_at']))) ?>
        </time>
        <?php endif ?>
        <?php if (!empty($post['editor_name'])): ?>
        <span>Editor: <strong><?= esc($post['editor_name']) ?></strong></span>
        <?php endif ?>
    </div>

    <?php if (!empty($post['image'])): ?>
    <figure class="amp-figure">
        <amp-img
            src="<?= esc(base_url('storage/' . $post['image'])) ?>"
            alt="<?= esc($post['image_caption'] ?? $post['title']) ?>"
            width="1200"
            height="630"
            layout="responsive">
        </amp-img>
        <?php if (!empty($post['image_caption'])): ?>
        <figcaption>
            <?= esc($post['image_caption']) ?>
            <?php if (!empty($post['image_credit'])): ?>
            (Foto: <?= esc($post['image_credit']) ?>)
            <?php endif ?>
        </figcaption>
        <?php endif ?>
    </figure>
    <?php endif ?>

    <div class="amp-body">
        <?= $post['content_amp'] ?>
    </div>

    <?php if (!empty($post['tag_list'])): ?>
    <div class="amp-tags">
        <?php foreach (explode(',', $post['tag_list']) as $tag): ?>
        <?php $tag = trim($tag); if ($tag): ?>
        <a href="https://<?= esc($site['site_domain']) ?>/tag/<?= esc(url_title($tag, '-', true)) ?>" class="amp-tag">
            <?= esc($tag) ?>
        </a>
        <?php endif ?>
        <?php endforeach ?>
    </div>
    <?php endif ?>

</div>

<footer class="amp-footer">
    <p>&copy; <?= date('Y') ?> <a href="https://<?= esc($site['site_domain']) ?>"><?= esc($site['site_name']) ?></a>
    &nbsp;·&nbsp; <a href="<?= esc($canonical) ?>">Lihat versi lengkap</a></p>
</footer>

</body>
</html>
