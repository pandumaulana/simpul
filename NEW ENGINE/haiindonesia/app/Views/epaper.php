<?php
$seo_title = ($post['meta_title'] ?? $post['title']) . ' — ' . $site['site_name'];
$seo_desc  = $post['meta_desc'] ?? $post['excerpt'] ?? '';
$pdfPath   = trim($post['content'] ?? '');
$pdfUrl    = $pdfPath ? storage_url($pdfPath) : '';
$coverUrl  = !empty($post['image']) ? storage_url($post['image']) : '';
?>

<style>
.epaper-page { max-width: 760px; margin-inline: auto; padding: 0 var(--bs-body-padding-x, 1rem) 4rem; }
.epaper-head { padding: 1.5rem 0 1.5rem; }
.epaper-label { font-size: .7rem; font-weight: 700; color: var(--kabar-primary); text-transform: uppercase; letter-spacing: .8px; display: inline-block; margin-bottom: .5rem; }
.epaper-title { font-size: clamp(1.4rem, 3vw, 2rem); font-weight: 800; line-height: 1.25; margin: 0 0 .5rem; }
.epaper-meta { font-size: .8rem; color: var(--bs-secondary-color); display: flex; gap: .75rem; flex-wrap: wrap; margin-bottom: 1rem; }
.epaper-card { display: flex; gap: 2rem; align-items: flex-start; padding: 1.5rem; background: var(--bs-secondary-bg); border-radius: 12px; border: 1px solid var(--bs-border-color); margin-bottom: 1.5rem; }
.epaper-cover { width: 130px; flex-shrink: 0; aspect-ratio: 3/4; object-fit: cover; border-radius: 6px; box-shadow: 0 4px 16px rgba(0,0,0,.15); border: 1px solid var(--bs-border-color); }
.epaper-cover-placeholder { width: 130px; flex-shrink: 0; aspect-ratio: 3/4; background: linear-gradient(135deg, #e2e8f0, #cbd5e1); border-radius: 6px; display: flex; align-items: center; justify-content: center; font-size: 2.5rem; }
.epaper-actions { flex: 1; display: flex; flex-direction: column; gap: .75rem; justify-content: center; }
.epaper-actions h2 { font-size: 1rem; font-weight: 700; margin: 0 0 .25rem; }
.epaper-actions p { font-size: .875rem; color: var(--bs-secondary-color); margin: 0 0 1rem; }
.btn-download { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; background: var(--kabar-primary); color: #fff; border-radius: 8px; text-decoration: none; font-weight: 700; font-size: .875rem; border: none; cursor: pointer; transition: opacity .15s; }
.btn-download:hover { opacity: .88; color: #fff; }
.btn-read { display: inline-flex; align-items: center; gap: 8px; padding: 10px 20px; background: transparent; color: var(--bs-body-color); border: 1.5px solid var(--bs-border-color); border-radius: 8px; text-decoration: none; font-weight: 600; font-size: .875rem; cursor: pointer; transition: background .15s; }
.btn-read:hover { background: var(--bs-body-bg); }
.epaper-viewer { width: 100%; height: 70vh; border: 1px solid var(--bs-border-color); border-radius: 10px; overflow: hidden; margin-bottom: 2rem; }
.epaper-viewer iframe { width: 100%; height: 100%; border: none; }
.epaper-desc { font-size: .975rem; color: var(--bs-body-color); line-height: 1.75; margin-bottom: 1.5rem; }
@media (max-width: 560px) {
    .epaper-card { flex-direction: column; align-items: center; }
    .epaper-cover, .epaper-cover-placeholder { width: 100%; max-width: 180px; }
    .epaper-viewer { height: 50vh; }
}
</style>

<div class="epaper-page">
    <div class="epaper-head">
        <span class="epaper-label">E-paper</span>
        <h1 class="epaper-title"><?= esc($post['title']) ?></h1>
        <div class="epaper-meta">
            <?php if (!empty($post['author_name'])): ?>
            <span><?= esc($post['author_name']) ?></span>
            <?php endif ?>
            <?php if (!empty($post['published_at'])): ?>
            <time datetime="<?= esc($post['published_at']) ?>"><?= esc(date('d M Y', strtotime($post['published_at']))) ?></time>
            <?php endif ?>
        </div>
    </div>

    <div class="epaper-card">
        <?php if ($coverUrl): ?>
        <img src="<?= esc($coverUrl) ?>" alt="Cover <?= esc($post['title']) ?>" class="epaper-cover">
        <?php else: ?>
        <div class="epaper-cover-placeholder">📰</div>
        <?php endif ?>

        <div class="epaper-actions">
            <h2><?= esc($post['title']) ?></h2>
            <?php if (!empty($post['excerpt'])): ?>
            <p><?= esc($post['excerpt']) ?></p>
            <?php endif ?>
            <?php if ($pdfUrl): ?>
            <a href="<?= esc($pdfUrl) ?>" download class="btn-download">
                ⬇ Unduh PDF
            </a>
            <button class="btn-read" onclick="toggleViewer()" id="btnRead">
                📖 Baca Online
            </button>
            <?php else: ?>
            <p style="color:var(--bs-secondary-color);font-style:italic;">PDF belum tersedia</p>
            <?php endif ?>
        </div>
    </div>

    <?php if ($pdfUrl): ?>
    <div class="epaper-viewer" id="pdfViewer" style="display:none;">
        <iframe src="<?= esc($pdfUrl) ?>#view=FitH" title="<?= esc($post['title']) ?>"></iframe>
    </div>
    <?php endif ?>

    <?php if (!empty($post['content']) && strlen($post['excerpt'] ?? '') < strlen($post['content'] ?? '')): ?>
    <!-- If there's additional description in content field beyond the PDF path -->
    <?php endif ?>
</div>

<?php if ($pdfUrl): ?>
<script>
let viewerOpen = false;
function toggleViewer() {
    viewerOpen = !viewerOpen;
    document.getElementById('pdfViewer').style.display = viewerOpen ? 'block' : 'none';
    document.getElementById('btnRead').textContent = viewerOpen ? '✕ Tutup Viewer' : '📖 Baca Online';
    if (viewerOpen) document.getElementById('pdfViewer').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
</script>
<?php endif ?>
