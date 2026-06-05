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
                <a href="/author/<?= (int) $post['author_id'] ?>" class="article-byline-author">
                    <span class="avatar" aria-hidden="true"><?= mb_strtoupper(mb_substr($post['author_name'], 0, 1)) ?></span>
                    <span itemprop="author" itemscope itemtype="https://schema.org/Person">
                        <strong itemprop="name"><?= esc($post['author_name']) ?></strong>
                    </span>
                </a>
                <?php endif ?>
                <?php if (!empty($post['published_at'])): ?>
                <time itemprop="datePublished" datetime="<?= esc($post['published_at']) ?>">
                    <?= esc(timeAgo($post['published_at'])) ?>
                </time>
                <?php endif ?>
                <?php if (!empty($post['editor_name'])): ?>
                <span class="dot" aria-hidden="true">·</span>
                <span>Editor: <?= esc($post['editor_name']) ?></span>
                <?php endif ?>
                <?php if (!empty($site['trakteer_url'])): ?>
                <span class="dot" aria-hidden="true">·</span>
                <a href="<?= esc($site['trakteer_url']) ?>"
                   target="_blank"
                   rel="noopener noreferrer"
                   class="article-byline-trakteer">Dukung Kami</a>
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
            <?php
            // Inject "Baca Juga" after paragraph 4 and 9
            $bacaJuga    = $baca_juga ?? [];
            $insertAfter = [3 => 0, 8 => 1]; // 0-indexed paragraph → baca_juga index
            $adInsert    = [2 => 'in_content_1', 6 => 'in_content_2'];
            $parts       = preg_split('/(<\/p>)/i', $post['content'], -1, PREG_SPLIT_DELIM_CAPTURE);
            $pIdx        = -1;

            for ($i = 0; $i < count($parts); $i++) {
                echo $parts[$i];
                // Every closing </p> is at odd positions after the split
                if (isset($parts[$i]) && strtolower($parts[$i]) === '</p>') {
                    $pIdx++;
                    if (isset($adInsert[$pIdx])) {
                        echo $this->setData(['position' => $adInsert[$pIdx]])->include('partials/ad');
                    }
                    if (isset($insertAfter[$pIdx])) {
                        $article = $bacaJuga[$insertAfter[$pIdx]] ?? null;
                        if ($article):
                            $bjCatSlug = url_title($article['category_name'] ?? 'berita', '-', true);
                        ?>
                        <aside class="baca-juga">
                            <span class="baca-juga-label">Baca Juga</span>
                            <a href="/<?= esc($bjCatSlug) ?>/<?= esc($article['slug']) ?>" class="baca-juga-link">
                                <?php if (!empty($article['image'])): ?>
                                <img src="<?= esc(storage_url($article['image'])) ?>" alt="<?= esc($article['title']) ?>" loading="lazy">
                                <?php endif ?>
                                <span><?= esc($article['title']) ?></span>
                            </a>
                        </aside>
                        <?php endif;
                    }
                }
            }
            ?>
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
        <?= $this->setData(['position' => 'sidebar_top'])->include('partials/ad') ?>

        <?php if (!empty($popular)): ?>
        <section aria-labelledby="trending-single-heading">
            <header class="section-header" style="padding-top: 0;">
                <h2 class="section-title" id="trending-single-heading">Trending</h2>
            </header>
            <ol class="news-list news-list--numbered">
                <?php foreach ($popular as $p): ?>
                <li><a class="news-item" href="/<?= esc(url_title($p['category_name'] ?? 'berita', '-', true)) ?>/<?= esc($p['slug']) ?>">
                    <div class="news-body">
                        <span class="news-eyebrow"><?= esc($p['category_name'] ?? '') ?></span>
                        <h3 class="news-title"><?= esc($p['title']) ?></h3>
                        <p class="news-meta"><span><?= esc(timeAgo($p['published_at'] ?? $p['created_at'])) ?><?= !empty($p['view_count']) ? ' • ' . number_format($p['view_count']) . ' dibaca' : '' ?></span></p>
                    </div>
                </a></li>
                <?php endforeach ?>
            </ol>
        </section>
        <?php endif ?>

        <?= $this->setData(['position' => 'sidebar_mid'])->include('partials/ad') ?>
    </aside>
</div>

<?php if (!empty($author_detail)): ?>
<div class="container-kabar">
    <div class="single-author-bio">
        <a href="/author/<?= (int) $post['author_id'] ?>" class="single-author-bio-link">
            <?php if (!empty($author_detail['profile_picture'])): ?>
            <img
                src="<?= esc(storage_url($author_detail['profile_picture'])) ?>"
                alt="<?= esc($author_detail['full_name'] ?? '') ?>"
                class="single-author-avatar"
                loading="lazy"
            >
            <?php else: ?>
            <span class="single-author-avatar single-author-avatar--placeholder">
                <?= mb_strtoupper(mb_substr($post['author_name'] ?? 'A', 0, 1)) ?>
            </span>
            <?php endif ?>
        </a>
        <div class="single-author-info">
            <p class="single-author-label">Ditulis oleh</p>
            <a href="/author/<?= (int) $post['author_id'] ?>" class="single-author-name">
                <?= esc($author_detail['full_name'] ?: $author_detail['display_name'] ?: $post['author_name']) ?>
            </a>
            <?php if (!empty($author_detail['bio'])): ?>
            <p class="single-author-desc"><?= esc($author_detail['bio']) ?></p>
            <?php endif ?>
            <?php
            $social = $author_detail['social_media'] ?? [];
            $authorSocialBase = ['twitter' => 'https://x.com/', 'instagram' => 'https://instagram.com/', 'facebook' => 'https://facebook.com/'];
            $socialLinks = [];
            foreach (['twitter', 'instagram', 'facebook'] as $pl) {
                $v = trim($social[$pl] ?? '');
                if (!$v) continue;
                if (!str_starts_with($v, 'http://') && !str_starts_with($v, 'https://')) {
                    $v = ($authorSocialBase[$pl] ?? 'https://') . ltrim($v, '@');
                }
                $socialLinks[$pl] = $v;
            }
            ?>
            <?php if (!empty($socialLinks)): ?>
            <div class="single-author-social">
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
</div>
<?php endif ?>

<?php if (!empty($related)): ?>
<section class="container-kabar" aria-labelledby="related-heading" style="padding-bottom: 3rem;">
    <header class="section-header">
        <h2 class="section-title" id="related-heading">Berita Terkait</h2>
    </header>
    <ul class="news-list feed-list">
        <?php foreach ($related as $r): ?>
        <li><a class="news-item" href="/<?= esc($catSlug) ?>/<?= esc($r['slug']) ?>">
            <figure class="news-thumb">
                <?php if (!empty($r['image'])): ?>
                <img src="<?= esc(storage_url($r['image'])) ?>" alt="<?= esc($r['title']) ?>" loading="lazy">
                <?php endif ?>
            </figure>
            <div class="news-body">
                <span class="news-eyebrow"><?= esc($r['category_name'] ?? $post['category_name'] ?? '') ?></span>
                <h3 class="news-title"><?= esc($r['title']) ?></h3>
                <p class="news-meta"><time datetime="<?= esc($r['published_at'] ?? '') ?>"><?= esc(timeAgo($r['published_at'] ?? $r['created_at'])) ?></time></p>
            </div>
        </a></li>
        <?php endforeach ?>
    </ul>
</section>
<?php endif ?>

<!-- Comments section -->
<section class="container-kabar comment-section" id="komentar" aria-labelledby="comment-heading">
    <h2 class="section-title" id="comment-heading" style="margin-bottom:1.5rem;">
        Komentar <?php if ($comment_count > 0): ?><span class="comment-count"><?= $comment_count ?></span><?php endif ?>
    </h2>

    <?php if (!empty($comments)): ?>
    <div class="comment-list" id="commentList">
        <?php foreach ($comments as $c): ?>
        <div class="comment-item" id="comment-<?= (int) $c['comment_id'] ?>">
            <div class="comment-avatar"><?= mb_strtoupper(mb_substr($c['author_name'], 0, 1)) ?></div>
            <div class="comment-body">
                <div class="comment-meta">
                    <strong class="comment-author"><?= esc($c['author_name']) ?></strong>
                    <time class="comment-time"><?= esc(timeAgo($c['created_at'])) ?></time>
                </div>
                <p class="comment-text"><?= nl2br(esc($c['content'])) ?></p>
                <button class="comment-reply-btn" type="button" data-reply-to="<?= (int) $c['comment_id'] ?>" data-reply-name="<?= esc($c['author_name']) ?>">Balas</button>

                <?php if (!empty($c['replies'])): ?>
                <div class="comment-replies">
                    <?php foreach ($c['replies'] as $r): ?>
                    <div class="comment-item reply" id="comment-<?= (int) $r['comment_id'] ?>">
                        <div class="comment-avatar comment-avatar--sm"><?= mb_strtoupper(mb_substr($r['author_name'], 0, 1)) ?></div>
                        <div class="comment-body">
                            <div class="comment-meta">
                                <strong class="comment-author"><?= esc($r['author_name']) ?></strong>
                                <time class="comment-time"><?= esc(timeAgo($r['created_at'])) ?></time>
                            </div>
                            <p class="comment-text"><?= nl2br(esc($r['content'])) ?></p>
                        </div>
                    </div>
                    <?php endforeach ?>
                </div>
                <?php endif ?>
            </div>
        </div>
        <?php endforeach ?>
    </div>
    <?php endif ?>

    <!-- Comment form -->
    <div class="comment-form-wrap" id="commentFormWrap">
        <h3 class="comment-form-title">Tinggalkan Komentar</h3>
        <div id="commentReplyTo" style="display:none;" class="comment-replying-to">
            Membalas <strong id="commentReplyName"></strong>
            <button type="button" id="cancelReply" style="margin-left:8px;background:none;border:none;cursor:pointer;color:var(--bs-secondary-color);font-size:13px;">✕ Batal</button>
        </div>
        <form id="commentForm" novalidate>
            <input type="hidden" name="post_id" value="<?= (int) $post['post_id'] ?>">
            <input type="hidden" id="commentParentId" name="parent_id" value="">
            <div class="comment-form-row">
                <div class="comment-form-field">
                    <label for="cName">Nama *</label>
                    <input type="text" id="cName" name="author_name" required maxlength="100" placeholder="Nama Anda">
                </div>
                <div class="comment-form-field">
                    <label for="cEmail">Email <span style="opacity:.6">(tidak ditampilkan)</span></label>
                    <input type="email" id="cEmail" name="author_email" maxlength="150" placeholder="email@anda.com">
                </div>
            </div>
            <div class="comment-form-field">
                <label for="cContent">Komentar *</label>
                <textarea id="cContent" name="content" required maxlength="2000" rows="4" placeholder="Tulis komentar…"></textarea>
            </div>
            <div id="commentError" style="display:none;" class="comment-error"></div>
            <div id="commentSuccess" style="display:none;" class="comment-success">
                Komentar dikirim dan menunggu moderasi. Terima kasih!
            </div>
            <button type="submit" id="commentSubmit" class="btn-primary" style="margin-top:12px;">Kirim Komentar</button>
        </form>
    </div>
</section>
<script>
(function () {
    'use strict';
    const form      = document.getElementById('commentForm');
    const parentInput = document.getElementById('commentParentId');
    const replyTo   = document.getElementById('commentReplyTo');
    const replyName = document.getElementById('commentReplyName');
    const cancelBtn = document.getElementById('cancelReply');
    const errEl     = document.getElementById('commentError');
    const successEl = document.getElementById('commentSuccess');
    const submitBtn = document.getElementById('commentSubmit');

    // Reply buttons
    document.querySelectorAll('.comment-reply-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            parentInput.value = btn.dataset.replyTo;
            replyName.textContent = btn.dataset.replyName;
            replyTo.style.display = '';
            document.getElementById('commentFormWrap').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            document.getElementById('cContent').focus();
        });
    });
    cancelBtn?.addEventListener('click', () => {
        parentInput.value = '';
        replyTo.style.display = 'none';
    });

    form?.addEventListener('submit', async (e) => {
        e.preventDefault();
        errEl.style.display = 'none';
        successEl.style.display = 'none';
        submitBtn.disabled = true;
        submitBtn.textContent = 'Mengirim…';

        const payload = {
            post_id:      parseInt(form.post_id.value),
            author_name:  form.author_name.value.trim(),
            author_email: form.author_email?.value.trim() || undefined,
            content:      form.content.value.trim(),
            parent_id:    parentInput.value ? parseInt(parentInput.value) : undefined,
        };

        try {
            const res = await fetch('/api/v1/comments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();
            if (res.ok) {
                form.reset();
                parentInput.value = '';
                replyTo.style.display = 'none';
                successEl.style.display = '';
            } else {
                const msgs = data.errors ? Object.values(data.errors).join(' ') : (data.error || 'Gagal mengirim komentar');
                errEl.textContent = msgs;
                errEl.style.display = '';
            }
        } catch {
            errEl.textContent = 'Gagal mengirim. Periksa koneksi internet Anda.';
            errEl.style.display = '';
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'Kirim Komentar';
        }
    });
})();
</script>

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
