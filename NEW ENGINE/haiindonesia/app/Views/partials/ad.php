<?php
/**
 * Render the first active ad for a given position.
 * Usage: <?= $this->include('partials/ad', ['position' => 'sidebar_top']) ?>
 *
 * Requires $ads (grouped by position) to be in view data — injected by BaseController.
 */

$position = $position ?? '';
$adList   = $ads[$position] ?? [];

if (empty($adList)) {
    return;
}

$ad = $adList[0];
?>

<div class="ad-slot ad-slot--<?= esc($position) ?>">
    <?php if ($ad['type'] === 'script'): ?>
        <?= $ad['script'] ?>
    <?php elseif ($ad['image']): ?>
        <?php
        $imgSrc = str_starts_with($ad['image'], 'http')
            ? $ad['image']
            : base_url('storage/' . $ad['image']);
        ?>
        <?php if ($ad['link']): ?>
            <a href="<?= esc($ad['link']) ?>" target="_blank" rel="noopener sponsored">
                <img src="<?= esc($imgSrc) ?>" alt="<?= esc($ad['title']) ?>" loading="lazy" style="max-width:100%;display:block;">
            </a>
        <?php else: ?>
            <img src="<?= esc($imgSrc) ?>" alt="<?= esc($ad['title']) ?>" loading="lazy" style="max-width:100%;display:block;">
        <?php endif ?>
    <?php endif ?>
</div>
