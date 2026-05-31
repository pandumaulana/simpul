<?php
/**
 * WordPress → Custom CMS Migration Script
 *
 * Usage:
 *   php migrate-from-wordpress.php [--dry-run] [--step=all|categories|tags|users|media|posts|relations]
 *
 * Requirements:
 *   - PHP 8.0+
 *   - PDO MySQL extension
 *   - Both databases accessible from this machine
 */

declare(strict_types=1);

// ============================================================
// KONFIGURASI — sesuaikan sebelum menjalankan
// ============================================================

// Database WordPress (sumber)
define('WP_DB_HOST', '127.0.0.1');
define('WP_DB_PORT', '3306');
define('WP_DB_NAME', 'wordpress_db');     // ganti sesuai nama DB WP
define('WP_DB_USER', 'root');
define('WP_DB_PASS', '');
define('WP_TABLE_PREFIX', 'wp_');         // prefix tabel WP

// Database CMS baru (tujuan)
define('CMS_DB_HOST', '127.0.0.1');
define('CMS_DB_PORT', '3306');
define('CMS_DB_NAME', 'ans_db');
define('CMS_DB_USER', 'root');
define('CMS_DB_PASS', '');

// Konfigurasi migrasi
define('TARGET_SITE_ID', 1);              // site_id tujuan di CMS
define('DEFAULT_AUTHOR_ID', 1);          // fallback jika author WP tidak ditemukan
define('WP_UPLOADS_PATH', '/var/www/wordpress/wp-content/uploads'); // path uploads WP
define('CMS_STORAGE_PATH', '/Users/panduarc/NEW ENGINE/haiindonesia/public/storage'); // path storage CMS

// ============================================================

$isDryRun = in_array('--dry-run', $argv ?? []);
$step     = 'all';
foreach ($argv ?? [] as $arg) {
    if (str_starts_with($arg, '--step=')) {
        $step = substr($arg, 7);
    }
}

$migrator = new WpMigrator($isDryRun);

echo "\n";
echo "╔══════════════════════════════════════════════╗\n";
echo "║   WordPress → Custom CMS Migration Tool      ║\n";
echo "╚══════════════════════════════════════════════╝\n";
if ($isDryRun) {
    echo "  [DRY RUN — tidak ada data yang ditulis]\n";
}
echo "\n";

try {
    $migrator->connect();

    match ($step) {
        'categories' => $migrator->migrateCategories(),
        'tags'       => $migrator->migrateTags(),
        'users'      => $migrator->migrateUsers(),
        'media'      => $migrator->migrateMedia(),
        'posts'      => $migrator->migratePosts(),
        'relations'  => $migrator->migrateRelations(),
        default      => $migrator->runAll(),
    };

    echo "\n✅ Migrasi selesai.\n\n";
} catch (Throwable $e) {
    echo "\n❌ Error: " . $e->getMessage() . "\n";
    echo "   " . $e->getFile() . ':' . $e->getLine() . "\n\n";
    exit(1);
}

// ============================================================

class WpMigrator
{
    private PDO $wp;
    private PDO $cms;
    private bool $dry;

    // Cache map: wp_user_id → cms_user_id
    private array $userMap     = [];
    // Cache map: wp_term_id (category) → cms_category_id
    private array $categoryMap = [];
    // Cache map: wp_term_id (tag) → cms_tag_id
    private array $tagMap      = [];
    // Cache map: wp_post_id → cms_post_id
    private array $postMap     = [];

    public function __construct(bool $dry)
    {
        $this->dry = $dry;
    }

    public function connect(): void
    {
        $this->log("Menghubungkan ke database...");

        $this->wp = new PDO(
            sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', WP_DB_HOST, WP_DB_PORT, WP_DB_NAME),
            WP_DB_USER, WP_DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );

        $this->cms = new PDO(
            sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', CMS_DB_HOST, CMS_DB_PORT, CMS_DB_NAME),
            CMS_DB_USER, CMS_DB_PASS,
            [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
        );

        $this->log("Terhubung ke kedua database.\n");
    }

    public function runAll(): void
    {
        $this->migrateCategories();
        $this->migrateTags();
        $this->migrateUsers();
        $this->migrateMedia();
        $this->migratePosts();
        $this->migrateRelations();
    }

    // --------------------------------------------------------
    // STEP 1: CATEGORIES
    // --------------------------------------------------------
    public function migrateCategories(): void
    {
        $this->section("STEP 1 — Kategori");

        $p = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT t.term_id, t.name, t.slug, tt.count
            FROM {$p}terms t
            JOIN {$p}term_taxonomy tt ON tt.term_id = t.term_id
            WHERE tt.taxonomy = 'category'
              AND t.slug != 'uncategorized'
            ORDER BY t.name
        ")->fetchAll();

        $this->log("Ditemukan " . count($rows) . " kategori.");

        $sort = 1;
        foreach ($rows as $row) {
            // Skip jika sudah ada di CMS
            $existing = $this->cms->prepare("SELECT category_id FROM categories WHERE site_id=? AND slug=?");
            $existing->execute([TARGET_SITE_ID, $row['slug']]);
            $found = $existing->fetchColumn();

            if ($found) {
                $this->categoryMap[$row['term_id']] = (int) $found;
                $this->log("  [skip] {$row['name']} (sudah ada, id={$found})");
                continue;
            }

            if (!$this->dry) {
                $stmt = $this->cms->prepare("
                    INSERT INTO categories (site_id, name, slug, status, sort_order, created_at, updated_at)
                    VALUES (?, ?, ?, 'active', ?, NOW(), NOW())
                ");
                $stmt->execute([TARGET_SITE_ID, $row['name'], $row['slug'], $sort]);
                $newId = (int) $this->cms->lastInsertId();
                $this->categoryMap[$row['term_id']] = $newId;
                $this->log("  [OK] {$row['name']} → id={$newId}");
            } else {
                $this->log("  [dry] {$row['name']} ({$row['slug']})");
            }
            $sort++;
        }

        $this->log("Kategori: selesai.\n");
    }

    // --------------------------------------------------------
    // STEP 2: TAGS
    // --------------------------------------------------------
    public function migrateTags(): void
    {
        $this->section("STEP 2 — Tags");

        $p = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT t.term_id, t.name, t.slug
            FROM {$p}terms t
            JOIN {$p}term_taxonomy tt ON tt.term_id = t.term_id
            WHERE tt.taxonomy = 'post_tag'
            ORDER BY t.name
        ")->fetchAll();

        $this->log("Ditemukan " . count($rows) . " tag.");

        foreach ($rows as $row) {
            $existing = $this->cms->prepare("SELECT tag_id FROM tags WHERE site_id=? AND slug=?");
            $existing->execute([TARGET_SITE_ID, $row['slug']]);
            $found = $existing->fetchColumn();

            if ($found) {
                $this->tagMap[$row['term_id']] = (int) $found;
                $this->log("  [skip] {$row['name']} (sudah ada)");
                continue;
            }

            if (!$this->dry) {
                $stmt = $this->cms->prepare("
                    INSERT INTO tags (site_id, name, slug, created_at, updated_at)
                    VALUES (?, ?, ?, NOW(), NOW())
                ");
                $stmt->execute([TARGET_SITE_ID, $row['name'], $row['slug']]);
                $newId = (int) $this->cms->lastInsertId();
                $this->tagMap[$row['term_id']] = $newId;
                $this->log("  [OK] {$row['name']} → id={$newId}");
            } else {
                $this->log("  [dry] {$row['name']}");
            }
        }

        $this->log("Tags: selesai.\n");
    }

    // --------------------------------------------------------
    // STEP 3: USERS
    // --------------------------------------------------------
    public function migrateUsers(): void
    {
        $this->section("STEP 3 — Users");

        $p = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT u.ID, u.user_email, u.display_name, u.user_login,
                   u.user_registered, um.meta_value AS capabilities
            FROM {$p}users u
            LEFT JOIN {$p}usermeta um ON um.user_id = u.ID
              AND um.meta_key = '{$p}capabilities'
        ")->fetchAll();

        $this->log("Ditemukan " . count($rows) . " user.");
        $this->log("⚠  Password WordPress (phpass) tidak kompatibel — user perlu reset password.\n");

        foreach ($rows as $row) {
            $existing = $this->cms->prepare("SELECT user_id FROM users WHERE email=?");
            $existing->execute([$row['user_email']]);
            $found = $existing->fetchColumn();

            if ($found) {
                $this->userMap[$row['ID']] = (int) $found;
                $this->log("  [skip] {$row['user_email']} (sudah ada)");
                continue;
            }

            $role = $this->mapWpRole($row['capabilities'] ?? '');
            // Generate temp password — user wajib ganti
            $tempHash = password_hash('GantiPassword123!', PASSWORD_BCRYPT, ['cost' => 12]);

            if (!$this->dry) {
                $stmt = $this->cms->prepare("
                    INSERT INTO users (email, password, role, is_active, created_at, updated_at)
                    VALUES (?, ?, ?, 1, ?, NOW())
                ");
                $stmt->execute([
                    $row['user_email'],
                    $tempHash,
                    $role,
                    $row['user_registered'],
                ]);
                $newId = (int) $this->cms->lastInsertId();
                $this->userMap[$row['ID']] = $newId;

                // user_profiles
                $this->cms->prepare("
                    INSERT IGNORE INTO user_profiles (user_id, full_name, display_name)
                    VALUES (?, ?, ?)
                ")->execute([$newId, $row['display_name'], $row['user_login']]);

                // user_sites
                $this->cms->prepare("
                    INSERT IGNORE INTO user_sites (user_id, site_id)
                    VALUES (?, ?)
                ")->execute([$newId, TARGET_SITE_ID]);

                $this->log("  [OK] {$row['user_email']} → role={$role}, id={$newId} [pass: GantiPassword123!]");
            } else {
                $this->log("  [dry] {$row['user_email']} → role={$role}");
            }
        }

        $this->log("Users: selesai.\n");
    }

    // --------------------------------------------------------
    // STEP 4: MEDIA
    // --------------------------------------------------------
    public function migrateMedia(): void
    {
        $this->section("STEP 4 — Media");

        $p = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT p.ID, p.post_author, p.post_date, p.post_title,
                   pm.meta_value AS filepath,
                   pm2.meta_value AS alt_text
            FROM {$p}posts p
            JOIN {$p}postmeta pm ON pm.post_id = p.ID AND pm.meta_key = '_wp_attached_file'
            LEFT JOIN {$p}postmeta pm2 ON pm2.post_id = p.ID AND pm2.meta_key = '_wp_attachment_image_alt'
            WHERE p.post_type = 'attachment'
              AND pm.meta_value IS NOT NULL
            ORDER BY p.post_date
        ")->fetchAll();

        $this->log("Ditemukan " . count($rows) . " file media.");

        $copied  = 0;
        $skipped = 0;
        $errors  = 0;

        foreach ($rows as $row) {
            $wpFile  = WP_UPLOADS_PATH . '/' . $row['filepath'];
            $cmsFile = CMS_STORAGE_PATH . '/' . $row['filepath'];

            // Copy file jika ada
            if (!$this->dry && file_exists($wpFile)) {
                $dir = dirname($cmsFile);
                if (!is_dir($dir)) {
                    mkdir($dir, 0755, true);
                }
                if (!file_exists($cmsFile)) {
                    copy($wpFile, $cmsFile);
                    $copied++;
                } else {
                    $skipped++;
                }
            } elseif (!file_exists($wpFile)) {
                $this->log("  [warn] File tidak ditemukan: {$wpFile}");
                $errors++;
            }

            // Insert ke tabel media
            $existingMedia = $this->cms->prepare(
                "SELECT media_id FROM media WHERE site_id=? AND filepath=?"
            );
            $existingMedia->execute([TARGET_SITE_ID, $row['filepath']]);
            if ($existingMedia->fetchColumn()) {
                continue;
            }

            $ext      = strtolower(pathinfo($row['filepath'], PATHINFO_EXTENSION));
            $mimeMap  = ['jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'gif' => 'image/gif', 'webp' => 'image/webp', 'pdf' => 'application/pdf'];
            $mimeType = $mimeMap[$ext] ?? 'application/octet-stream';
            $fileSize = file_exists($wpFile) ? filesize($wpFile) : 0;
            $authorId = $this->userMap[$row['post_author']] ?? DEFAULT_AUTHOR_ID;

            if (!$this->dry) {
                $this->cms->prepare("
                    INSERT INTO media (site_id, user_id, filename, filepath, mime_type, file_size, alt_text, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
                ")->execute([
                    TARGET_SITE_ID,
                    $authorId,
                    basename($row['filepath']),
                    $row['filepath'],
                    $mimeType,
                    $fileSize,
                    $row['alt_text'] ?? $row['post_title'],
                    $row['post_date'],
                ]);
            }
        }

        $this->log("  File disalin: {$copied}, sudah ada: {$skipped}, tidak ditemukan: {$errors}");
        $this->log("Media: selesai.\n");
    }

    // --------------------------------------------------------
    // STEP 5: POSTS
    // --------------------------------------------------------
    public function migratePosts(): void
    {
        $this->section("STEP 5 — Artikel");

        $p    = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT
                p.ID,
                p.post_author,
                p.post_date,
                p.post_modified,
                p.post_content,
                p.post_title,
                p.post_excerpt,
                p.post_name    AS slug,
                p.post_status,
                COALESCE(yoast_t.meta_value, rank_t.meta_value) AS meta_title,
                COALESCE(yoast_d.meta_value, rank_d.meta_value) AS meta_desc,
                COALESCE(yoast_k.meta_value, rank_k.meta_value) AS meta_keyword,
                thumb.meta_value AS thumbnail_id
            FROM {$p}posts p
            LEFT JOIN {$p}postmeta yoast_t ON yoast_t.post_id = p.ID AND yoast_t.meta_key = '_yoast_wpseo_title'
            LEFT JOIN {$p}postmeta yoast_d ON yoast_d.post_id = p.ID AND yoast_d.meta_key = '_yoast_wpseo_metadesc'
            LEFT JOIN {$p}postmeta yoast_k ON yoast_k.post_id = p.ID AND yoast_k.meta_key = '_yoast_wpseo_focuskw'
            LEFT JOIN {$p}postmeta rank_t  ON rank_t.post_id  = p.ID AND rank_t.meta_key  = 'rank_math_title'
            LEFT JOIN {$p}postmeta rank_d  ON rank_d.post_id  = p.ID AND rank_d.meta_key  = 'rank_math_description'
            LEFT JOIN {$p}postmeta rank_k  ON rank_k.post_id  = p.ID AND rank_k.meta_key  = 'rank_math_focus_keyword'
            LEFT JOIN {$p}postmeta thumb   ON thumb.post_id   = p.ID AND thumb.meta_key   = '_thumbnail_id'
            WHERE p.post_type = 'post'
              AND p.post_status IN ('publish', 'draft', 'private')
            ORDER BY p.post_date ASC
        ")->fetchAll();

        $this->log("Ditemukan " . count($rows) . " artikel.");

        $ok = 0; $skip = 0;

        foreach ($rows as $row) {
            // Skip jika slug sudah ada
            $existPost = $this->cms->prepare(
                "SELECT post_id FROM posts WHERE site_id=? AND slug=?"
            );
            $existPost->execute([TARGET_SITE_ID, $row['slug']]);
            $existingId = $existPost->fetchColumn();
            if ($existingId) {
                $this->postMap[$row['ID']] = (int) $existingId;
                $skip++;
                continue;
            }

            // Resolve category
            [$catId, $catName] = $this->resolvePostCategory($row['ID']);

            // Resolve author
            $authorId   = $this->userMap[$row['post_author']] ?? DEFAULT_AUTHOR_ID;
            $authorName = $this->getAuthorName($authorId);

            // Resolve featured image
            $image = $this->resolveImage((int) $row['thumbnail_id']);

            // Clean WP shortcodes dari content
            $content = $this->cleanContent($row['post_content']);

            // Map status
            $status = match ($row['post_status']) {
                'publish' => 'publish',
                'draft'   => 'draft',
                default   => 'draft',
            };

            $publishedAt = $status === 'publish' ? $row['post_date'] : null;

            if (!$this->dry) {
                $stmt = $this->cms->prepare("
                    INSERT INTO posts (
                        site_id, author_id, author_name,
                        category_id, category_name,
                        title, slug, content, excerpt, image,
                        meta_title, meta_desc, meta_keyword,
                        type, status, published_at,
                        created_at, updated_at
                    ) VALUES (
                        ?, ?, ?,
                        ?, ?,
                        ?, ?, ?, ?, ?,
                        ?, ?, ?,
                        'konten', ?, ?,
                        ?, ?
                    )
                ");
                $stmt->execute([
                    TARGET_SITE_ID,
                    $authorId,
                    $authorName,
                    $catId,
                    $catName,
                    $row['post_title'],
                    $this->uniqueSlug($row['slug']),
                    $content,
                    $row['post_excerpt'] ?: null,
                    $image,
                    $row['meta_title'] ?: null,
                    $row['meta_desc']  ?: null,
                    $row['meta_keyword'] ?: null,
                    $status,
                    $publishedAt,
                    $row['post_date'],
                    $row['post_modified'],
                ]);
                $newId = (int) $this->cms->lastInsertId();
                $this->postMap[$row['ID']] = $newId;
                $ok++;

                if ($ok % 50 === 0) {
                    $this->log("  {$ok} artikel dimigrasi...");
                }
            } else {
                $this->log("  [dry] {$row['post_title']} ({$row['slug']}) → status={$status}, cat={$catName}");
                $ok++;
            }
        }

        $this->log("  Berhasil: {$ok}, Dilewati (sudah ada): {$skip}");
        $this->log("Artikel: selesai.\n");
    }

    // --------------------------------------------------------
    // STEP 6: POST-TAG RELATIONS
    // --------------------------------------------------------
    public function migrateRelations(): void
    {
        $this->section("STEP 6 — Relasi Post–Tag");

        // Reload postMap jika step ini dijalankan sendiri
        if (empty($this->postMap)) {
            $this->loadPostMap();
        }
        if (empty($this->tagMap)) {
            $this->loadTagMap();
        }

        $p    = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT tr.object_id AS wp_post_id, t.term_id AS wp_tag_id
            FROM {$p}term_relationships tr
            JOIN {$p}term_taxonomy tt ON tt.term_taxonomy_id = tr.term_taxonomy_id
              AND tt.taxonomy = 'post_tag'
            JOIN {$p}terms t ON t.term_id = tt.term_id
            ORDER BY tr.object_id
        ")->fetchAll();

        $this->log("Ditemukan " . count($rows) . " relasi post–tag.");

        $ok = 0; $skip = 0;

        foreach ($rows as $row) {
            $postId = $this->postMap[$row['wp_post_id']] ?? null;
            $tagId  = $this->tagMap[$row['wp_tag_id']]  ?? null;

            if (!$postId || !$tagId) {
                $skip++;
                continue;
            }

            if (!$this->dry) {
                $this->cms->prepare("
                    INSERT IGNORE INTO post_tags (post_id, tag_id) VALUES (?, ?)
                ")->execute([$postId, $tagId]);
            }
            $ok++;
        }

        // Update tag_list di setiap post
        if (!$this->dry) {
            $this->log("  Mengupdate tag_list di setiap artikel...");
            $posts = $this->cms->query(
                "SELECT DISTINCT post_id FROM post_tags"
            )->fetchAll();

            foreach ($posts as $pt) {
                $tags = $this->cms->prepare("
                    SELECT t.name FROM tags t
                    JOIN post_tags pt ON pt.tag_id = t.tag_id
                    WHERE pt.post_id = ?
                ");
                $tags->execute([$pt['post_id']]);
                $tagList = implode(', ', array_column($tags->fetchAll(), 'name'));

                $this->cms->prepare(
                    "UPDATE posts SET tag_list=? WHERE post_id=?"
                )->execute([$tagList, $pt['post_id']]);
            }
        }

        $this->log("  Relasi dimigrasi: {$ok}, dilewati (post/tag tidak ditemukan): {$skip}");
        $this->log("Relasi Post–Tag: selesai.\n");
    }

    // --------------------------------------------------------
    // HELPERS
    // --------------------------------------------------------

    private function resolvePostCategory(int $wpPostId): array
    {
        $p    = WP_TABLE_PREFIX;
        $stmt = $this->wp->prepare("
            SELECT t.term_id, t.name
            FROM {$p}terms t
            JOIN {$p}term_taxonomy tt ON tt.term_id = t.term_id
            JOIN {$p}term_relationships tr ON tr.term_taxonomy_id = tt.term_taxonomy_id
            WHERE tt.taxonomy = 'category'
              AND tr.object_id = ?
              AND t.slug != 'uncategorized'
            LIMIT 1
        ");
        $stmt->execute([$wpPostId]);
        $cat = $stmt->fetch();

        if (!$cat) {
            return [null, null];
        }

        // Cari di map dulu
        if (isset($this->categoryMap[$cat['term_id']])) {
            return [$this->categoryMap[$cat['term_id']], $cat['name']];
        }

        // Cari langsung di CMS berdasarkan nama
        $find = $this->cms->prepare(
            "SELECT category_id, name FROM categories WHERE site_id=? AND name=? LIMIT 1"
        );
        $find->execute([TARGET_SITE_ID, $cat['name']]);
        $found = $find->fetch();

        if ($found) {
            $this->categoryMap[$cat['term_id']] = $found['category_id'];
            return [(int) $found['category_id'], $found['name']];
        }

        return [null, $cat['name']];
    }

    private function resolveImage(?int $wpAttachmentId): ?string
    {
        if (!$wpAttachmentId) return null;

        $p    = WP_TABLE_PREFIX;
        $stmt = $this->wp->prepare("
            SELECT meta_value FROM {$p}postmeta
            WHERE post_id=? AND meta_key='_wp_attached_file'
            LIMIT 1
        ");
        $stmt->execute([$wpAttachmentId]);
        return $stmt->fetchColumn() ?: null;
    }

    private function getAuthorName(int $cmsUserId): string
    {
        $stmt = $this->cms->prepare(
            "SELECT COALESCE(p.full_name, u.email) FROM users u
             LEFT JOIN user_profiles p ON p.user_id = u.user_id
             WHERE u.user_id = ?"
        );
        $stmt->execute([$cmsUserId]);
        return $stmt->fetchColumn() ?: 'Admin';
    }

    private function uniqueSlug(string $slug): string
    {
        $original = $slug;
        $i = 1;
        while (true) {
            $check = $this->cms->prepare(
                "SELECT COUNT(*) FROM posts WHERE site_id=? AND slug=?"
            );
            $check->execute([TARGET_SITE_ID, $slug]);
            if ($check->fetchColumn() == 0) break;
            $slug = $original . '-' . $i++;
        }
        return $slug;
    }

    private function cleanContent(string $content): string
    {
        // Hapus shortcode WP yang umum
        $content = preg_replace('/\[caption[^\]]*\](.*?)\[\/caption\]/is', '$1', $content);
        $content = preg_replace('/\[gallery[^\]]*\]/i', '', $content);
        $content = preg_replace('/\[embed\](.*?)\[\/embed\]/is', '$1', $content);
        $content = preg_replace('/\[/?vc_[^\]]*\]/i', '', $content);      // Visual Composer
        $content = preg_replace('/\[/?et_[^\]]*\]/i', '', $content);      // Divi
        $content = preg_replace('/\[[^\]]+\]/i', '', $content);           // sisa shortcode
        // Hapus block comment Gutenberg
        $content = preg_replace('/<!--\s*wp:[^-]*-->/i', '', $content);
        $content = preg_replace('/<!--\s*\/wp:[^-]*-->/i', '', $content);
        return trim($content);
    }

    private function mapWpRole(string $caps): string
    {
        if (str_contains($caps, '"administrator"')) return 'admin';
        if (str_contains($caps, '"editor"'))        return 'editor';
        if (str_contains($caps, '"author"'))        return 'author';
        if (str_contains($caps, '"contributor"'))   return 'author';
        return 'viewer';
    }

    private function loadPostMap(): void
    {
        $p    = WP_TABLE_PREFIX;
        $rows = $this->wp->query(
            "SELECT ID, post_name FROM {$p}posts WHERE post_type='post'"
        )->fetchAll();

        foreach ($rows as $row) {
            $find = $this->cms->prepare(
                "SELECT post_id FROM posts WHERE site_id=? AND slug=? LIMIT 1"
            );
            $find->execute([TARGET_SITE_ID, $row['post_name']]);
            $id = $find->fetchColumn();
            if ($id) {
                $this->postMap[$row['ID']] = (int) $id;
            }
        }
    }

    private function loadTagMap(): void
    {
        $p    = WP_TABLE_PREFIX;
        $rows = $this->wp->query("
            SELECT t.term_id, t.slug FROM {$p}terms t
            JOIN {$p}term_taxonomy tt ON tt.term_id = t.term_id
            WHERE tt.taxonomy = 'post_tag'
        ")->fetchAll();

        foreach ($rows as $row) {
            $find = $this->cms->prepare(
                "SELECT tag_id FROM tags WHERE site_id=? AND slug=? LIMIT 1"
            );
            $find->execute([TARGET_SITE_ID, $row['slug']]);
            $id = $find->fetchColumn();
            if ($id) {
                $this->tagMap[$row['term_id']] = (int) $id;
            }
        }
    }

    private function section(string $title): void
    {
        echo "\n── {$title} " . str_repeat('─', max(0, 45 - strlen($title))) . "\n";
    }

    private function log(string $msg): void
    {
        echo "  {$msg}\n";
    }
}
