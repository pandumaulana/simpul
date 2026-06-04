-- =============================================================
-- Agentic News Stack — Database Migration
-- Version : 1.0
-- Date    : 2026-05-25
-- Charset : utf8mb4_unicode_ci
-- =============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- -------------------------------------------------------------
-- 1. sites
-- -------------------------------------------------------------
CREATE TABLE `sites` (
  `site_id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_name`       VARCHAR(100) NOT NULL,
  `site_domain`     VARCHAR(150) NOT NULL UNIQUE,
  `site_title`      VARCHAR(200) NOT NULL,
  `site_tagline`    VARCHAR(200) DEFAULT NULL,
  `site_desc`       TEXT DEFAULT NULL,
  `site_keyword`    TEXT DEFAULT NULL,
  `site_logo`       VARCHAR(255) DEFAULT NULL,
  `site_favicon`    VARCHAR(255) DEFAULT NULL,
  `site_color`      VARCHAR(7) NOT NULL DEFAULT '#000000' COMMENT 'Hex color utama',
  `site_company`    VARCHAR(200) DEFAULT NULL,
  `site_address`    TEXT DEFAULT NULL,
  `site_workshop`   TEXT DEFAULT NULL,
  `site_email`      VARCHAR(150) DEFAULT NULL,
  `site_phone`      VARCHAR(30) DEFAULT NULL,
  `site_social`     JSON DEFAULT NULL COMMENT '{"twitter":"...","ig":"...","fb":"...","yt":"..."}',
  `site_ga_id`      VARCHAR(50) DEFAULT NULL COMMENT 'Google Analytics ID (G-XXXXXXXXXX)',
  `site_adsense_id`  VARCHAR(50) DEFAULT NULL COMMENT 'AdSense ca-pub-XXXXXXXXXX',
  `donation_enabled` TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Toggle fitur Dukung Kami per website',
  `site_status`      ENUM('active','maintenance','inactive') NOT NULL DEFAULT 'active',
  `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at`      DATETIME DEFAULT NULL,
  PRIMARY KEY (`site_id`),
  INDEX `idx_domain` (`site_domain`),
  INDEX `idx_status` (`site_status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 2. users
-- -------------------------------------------------------------
CREATE TABLE `users` (
  `user_id`    INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email`      VARCHAR(150) NOT NULL,
  `password`   VARCHAR(255) NOT NULL COMMENT 'bcrypt hash, cost >= 12',
  `role`       ENUM('superadmin','admin','editor','author','viewer') NOT NULL DEFAULT 'author',
  `is_active`  TINYINT(1) NOT NULL DEFAULT 1,
  `last_login` DATETIME DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`user_id`),
  UNIQUE INDEX `uidx_email` (`email`),
  INDEX `idx_role` (`role`),
  INDEX `idx_active` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 3. user_details
-- -------------------------------------------------------------
CREATE TABLE `user_details` (
  `id`              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`         INT UNSIGNED NOT NULL,
  `full_name`       VARCHAR(150) NOT NULL,
  `display_name`    VARCHAR(100) DEFAULT NULL,
  `gender`          ENUM('L','P') DEFAULT NULL,
  `birth_place`     VARCHAR(100) DEFAULT NULL,
  `birth_date`      DATE DEFAULT NULL,
  `phone`           VARCHAR(30) DEFAULT NULL,
  `address`         TEXT DEFAULT NULL,
  `city`            VARCHAR(100) DEFAULT NULL,
  `province`        VARCHAR(100) DEFAULT NULL,
  `profile_picture` VARCHAR(255) DEFAULT NULL,
  `bio`             TEXT DEFAULT NULL COMMENT 'Profil singkat penulis',
  `social_media`    JSON DEFAULT NULL COMMENT '{"twitter":"...","ig":"...","fb":"..."}',
  `created_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uidx_user_id` (`user_id`),
  CONSTRAINT `fk_ud_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 4. user_sites  (pivot: user ↔ site)
-- -------------------------------------------------------------
CREATE TABLE `user_sites` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`    INT UNSIGNED NOT NULL,
  `site_id`    INT UNSIGNED NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uidx_user_site` (`user_id`, `site_id`),
  INDEX `idx_site_id` (`site_id`),
  CONSTRAINT `fk_us_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_us_site` FOREIGN KEY (`site_id`) REFERENCES `sites` (`site_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 5. categories
-- -------------------------------------------------------------
CREATE TABLE `categories` (
  `category_id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`     INT UNSIGNED NOT NULL,
  `parent_id`   INT UNSIGNED DEFAULT NULL COMMENT 'NULL = kategori root',
  `name`        VARCHAR(150) NOT NULL,
  `slug`        VARCHAR(150) NOT NULL,
  `title`       VARCHAR(200) DEFAULT NULL COMMENT 'Meta title halaman kategori',
  `description` TEXT DEFAULT NULL,
  `keyword`     TEXT DEFAULT NULL,
  `type`        ENUM('kategori','rubrik') NOT NULL DEFAULT 'kategori',
  `sort_order`  INT NOT NULL DEFAULT 0,
  `status`      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `post_count`  INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at`  DATETIME DEFAULT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE INDEX `uidx_site_slug` (`site_id`, `slug`),
  INDEX `idx_parent` (`parent_id`),
  INDEX `idx_site_status` (`site_id`, `status`),
  CONSTRAINT `fk_cat_site`   FOREIGN KEY (`site_id`)   REFERENCES `sites`      (`site_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cat_parent` FOREIGN KEY (`parent_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 6. tags
-- -------------------------------------------------------------
CREATE TABLE `tags` (
  `tag_id`     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`    INT UNSIGNED NOT NULL,
  `name`       VARCHAR(150) NOT NULL,
  `slug`       VARCHAR(150) NOT NULL,
  `count`      INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`tag_id`),
  UNIQUE INDEX `uidx_site_slug` (`site_id`, `slug`),
  INDEX `idx_site_count` (`site_id`, `count`),
  CONSTRAINT `fk_tag_site` FOREIGN KEY (`site_id`) REFERENCES `sites` (`site_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 7. posts
-- -------------------------------------------------------------
CREATE TABLE `posts` (
  `post_id`       BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`       INT UNSIGNED NOT NULL,
  `author_id`     INT UNSIGNED NOT NULL,
  `editor_id`     INT UNSIGNED DEFAULT NULL,
  `category_id`   INT UNSIGNED DEFAULT NULL,

  -- Konten
  `title`         VARCHAR(500) NOT NULL,
  `slug`          VARCHAR(500) NOT NULL,
  `content`       LONGTEXT DEFAULT NULL,
  `excerpt`       TEXT DEFAULT NULL,
  `image`         VARCHAR(255) DEFAULT NULL COMMENT 'Path gambar utama',
  `image_caption` VARCHAR(500) DEFAULT NULL,
  `image_credit`  VARCHAR(200) DEFAULT NULL,

  -- Denormalisasi (performa — hindari JOIN di query listing)
  `author_name`   VARCHAR(150) NOT NULL,
  `editor_name`   VARCHAR(150) DEFAULT NULL,
  `category_name` VARCHAR(150) DEFAULT NULL,
  `tag_list`      TEXT DEFAULT NULL COMMENT 'Comma-separated tag names untuk display cepat',

  -- Tipe & Status
  `type`          ENUM('konten','gallery','video','epaper','halaman','image') NOT NULL DEFAULT 'konten',
  `status`        ENUM('draft','pending','publish','archive') NOT NULL DEFAULT 'draft',
  `published_at`  DATETIME DEFAULT NULL COMMENT 'Waktu publish aktual',
  `scheduled_at`  DATETIME DEFAULT NULL COMMENT 'Dijadwalkan publish otomatis',
  `expired_at`    DATETIME DEFAULT NULL COMMENT 'Auto-archive setelah tanggal ini',

  -- Flag konten
  `is_headline`   TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Tampil di slider utama',
  `is_featured`   TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Tampil di bagian unggulan',
  `is_indepth`    TINYINT(1) NOT NULL DEFAULT 0 COMMENT 'Artikel panjang/investigasi',

  -- Statistik
  `view_count`    INT UNSIGNED NOT NULL DEFAULT 0,
  `comment_count` INT UNSIGNED NOT NULL DEFAULT 0,

  -- SEO
  `meta_title`    VARCHAR(200) DEFAULT NULL,
  `meta_desc`     TEXT DEFAULT NULL,
  `meta_keyword`  TEXT DEFAULT NULL,

  -- Data tambahan fleksibel (embed URL, PDF path, dll)
  `attribute`     JSON DEFAULT NULL,

  -- Geolokasi (opsional)
  `latitude`      DECIMAL(10,8) DEFAULT NULL,
  `longitude`     DECIMAL(11,8) DEFAULT NULL,
  `location_name` VARCHAR(200) DEFAULT NULL,

  -- Mime type (untuk gallery/video)
  `mime_type`     VARCHAR(100) DEFAULT NULL,

  -- Timestamps
  `created_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at`    DATETIME DEFAULT NULL,

  PRIMARY KEY (`post_id`),
  INDEX `idx_site_status_date`  (`site_id`, `status`, `published_at`),
  INDEX `idx_site_category`     (`site_id`, `category_id`),
  INDEX `idx_site_headline`     (`site_id`, `is_headline`, `status`),
  INDEX `idx_site_featured`     (`site_id`, `is_featured`, `status`),
  INDEX `idx_author`            (`author_id`),
  INDEX `idx_editor`            (`editor_id`),
  INDEX `idx_slug`              (`slug`(100)),
  INDEX `idx_scheduled`         (`scheduled_at`, `status`),
  INDEX `idx_view_count`        (`site_id`, `view_count`),
  CONSTRAINT `fk_post_site`     FOREIGN KEY (`site_id`)     REFERENCES `sites`      (`site_id`),
  CONSTRAINT `fk_post_author`   FOREIGN KEY (`author_id`)   REFERENCES `users`      (`user_id`),
  CONSTRAINT `fk_post_editor`   FOREIGN KEY (`editor_id`)   REFERENCES `users`      (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_post_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`category_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 8. post_tags  (pivot: post ↔ tag)
-- -------------------------------------------------------------
CREATE TABLE `post_tags` (
  `id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id` BIGINT UNSIGNED NOT NULL,
  `tag_id`  INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uidx_post_tag` (`post_id`, `tag_id`),
  INDEX `idx_tag_id` (`tag_id`),
  CONSTRAINT `fk_pt_post` FOREIGN KEY (`post_id`) REFERENCES `posts` (`post_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_pt_tag`  FOREIGN KEY (`tag_id`)  REFERENCES `tags`  (`tag_id`)  ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 9. post_revisions
-- -------------------------------------------------------------
CREATE TABLE `post_revisions` (
  `revision_id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id`     BIGINT UNSIGNED NOT NULL,
  `user_id`     INT UNSIGNED NOT NULL,
  `title`       VARCHAR(500) NOT NULL,
  `content`     LONGTEXT DEFAULT NULL,
  `excerpt`     TEXT DEFAULT NULL,
  `note`        VARCHAR(500) DEFAULT NULL COMMENT 'Catatan perubahan (opsional)',
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`revision_id`),
  INDEX `idx_post_id`  (`post_id`),
  INDEX `idx_user_id`  (`user_id`),
  CONSTRAINT `fk_rev_post` FOREIGN KEY (`post_id`) REFERENCES `posts`  (`post_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_user` FOREIGN KEY (`user_id`) REFERENCES `users`  (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 10. media
-- -------------------------------------------------------------
CREATE TABLE `media` (
  `media_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`    INT UNSIGNED NOT NULL,
  `user_id`    INT UNSIGNED NOT NULL,
  `filename`   VARCHAR(255) NOT NULL,
  `filepath`   VARCHAR(500) NOT NULL COMMENT 'Path relatif dari root storage',
  `mime_type`  VARCHAR(100) NOT NULL,
  `file_size`  INT UNSIGNED NOT NULL COMMENT 'Ukuran dalam bytes',
  `width`      INT UNSIGNED DEFAULT NULL,
  `height`     INT UNSIGNED DEFAULT NULL,
  `alt_text`   VARCHAR(300) DEFAULT NULL,
  `caption`    TEXT DEFAULT NULL,
  `credit`     VARCHAR(200) DEFAULT NULL COMMENT 'Fotografer / sumber',
  `sizes`      JSON DEFAULT NULL COMMENT '{"thumb":"path","medium":"path","large":"path","original":"path"}',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`media_id`),
  INDEX `idx_site_created` (`site_id`, `created_at`),
  INDEX `idx_user_id`      (`user_id`),
  CONSTRAINT `fk_media_site` FOREIGN KEY (`site_id`) REFERENCES `sites` (`site_id`),
  CONSTRAINT `fk_media_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 11. ads
-- -------------------------------------------------------------
CREATE TABLE `ads` (
  `ads_id`      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`     INT UNSIGNED NOT NULL,
  `user_id`     INT UNSIGNED NOT NULL COMMENT 'User yang membuat iklan',
  `title`       VARCHAR(200) NOT NULL,
  `position`    VARCHAR(100) NOT NULL COMMENT 'header_banner | sidebar_top | sidebar_mid | in_content_1 | in_content_2 | bottom_home | flying_left | flying_right | footer_banner',
  `type`        ENUM('image','script') NOT NULL DEFAULT 'image',
  `image`       VARCHAR(255) DEFAULT NULL,
  `link`        VARCHAR(500) DEFAULT NULL,
  `script`      TEXT DEFAULT NULL COMMENT 'Custom HTML/JS (AdSense, dll)',
  `start_date`  DATE DEFAULT NULL,
  `end_date`    DATE DEFAULT NULL,
  `status`      ENUM('active','inactive') NOT NULL DEFAULT 'active',
  `view_count`  INT UNSIGNED NOT NULL DEFAULT 0,
  `click_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at`  DATETIME DEFAULT NULL,
  PRIMARY KEY (`ads_id`),
  INDEX `idx_site_position_status` (`site_id`, `position`, `status`),
  INDEX `idx_site_date`            (`site_id`, `start_date`, `end_date`),
  CONSTRAINT `fk_ads_site` FOREIGN KEY (`site_id`) REFERENCES `sites` (`site_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ads_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 12. comments
-- -------------------------------------------------------------
CREATE TABLE `comments` (
  `comment_id`   BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `post_id`      BIGINT UNSIGNED NOT NULL,
  `parent_id`    BIGINT UNSIGNED DEFAULT NULL COMMENT 'Untuk reply komentar (nested)',
  `author_name`  VARCHAR(150) NOT NULL,
  `author_email` VARCHAR(150) DEFAULT NULL,
  `author_url`   VARCHAR(300) DEFAULT NULL,
  `author_ip`    VARCHAR(45) DEFAULT NULL,
  `content`      TEXT NOT NULL,
  `status`       ENUM('pending','approved','spam','trash') NOT NULL DEFAULT 'pending',
  `user_agent`   VARCHAR(500) DEFAULT NULL,
  `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at`   DATETIME DEFAULT NULL,
  PRIMARY KEY (`comment_id`),
  INDEX `idx_post_status` (`post_id`, `status`),
  INDEX `idx_parent_id`   (`parent_id`),
  CONSTRAINT `fk_cmt_post`   FOREIGN KEY (`post_id`)   REFERENCES `posts`    (`post_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_cmt_parent` FOREIGN KEY (`parent_id`) REFERENCES `comments` (`comment_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 13. activity_logs  (Audit Trail)
-- -------------------------------------------------------------
CREATE TABLE `activity_logs` (
  `log_id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id`     INT UNSIGNED DEFAULT NULL COMMENT 'NULL = system / anonymous',
  `site_id`     INT UNSIGNED DEFAULT NULL,
  `action`      VARCHAR(100) NOT NULL COMMENT 'post.publish | post.delete | user.create | ads.deactivate | login.success | login.failed | ...',
  `entity_type` VARCHAR(50) DEFAULT NULL COMMENT 'post | user | ads | category | tag | media | site',
  `entity_id`   BIGINT UNSIGNED DEFAULT NULL,
  `description` TEXT DEFAULT NULL COMMENT 'Detail aksi dalam bahasa manusia',
  `old_value`   JSON DEFAULT NULL COMMENT 'State sebelum perubahan',
  `new_value`   JSON DEFAULT NULL COMMENT 'State setelah perubahan',
  `ip_address`  VARCHAR(45) DEFAULT NULL,
  `user_agent`  VARCHAR(500) DEFAULT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  INDEX `idx_user`        (`user_id`),
  INDEX `idx_site`        (`site_id`),
  INDEX `idx_entity`      (`entity_type`, `entity_id`),
  INDEX `idx_action_date` (`action`, `created_at`),
  CONSTRAINT `fk_log_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_log_site` FOREIGN KEY (`site_id`) REFERENCES `sites` (`site_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 14. jobs  (Async Queue)
-- -------------------------------------------------------------
CREATE TABLE `jobs` (
  `job_id`      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `type`        VARCHAR(100) NOT NULL COMMENT 'regenerate_json | notify_google | resize_image',
  `payload`     JSON NOT NULL,
  `status`      ENUM('pending','running','done','failed') NOT NULL DEFAULT 'pending',
  `attempts`    TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `error`       TEXT DEFAULT NULL,
  `run_at`      DATETIME DEFAULT NULL COMMENT 'NULL = segera diproses',
  `started_at`  DATETIME DEFAULT NULL,
  `finished_at` DATETIME DEFAULT NULL,
  `created_at`  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`job_id`),
  INDEX `idx_status_run` (`status`, `run_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 15. options  (Key-Value Settings)
-- -------------------------------------------------------------
CREATE TABLE `options` (
  `option_id`  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`    INT UNSIGNED DEFAULT NULL COMMENT 'NULL = setting global',
  `key`        VARCHAR(200) NOT NULL,
  `value`      LONGTEXT DEFAULT NULL,
  `autoload`   TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = load saat bootstrap',
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`option_id`),
  UNIQUE INDEX `uidx_site_key` (`site_id`, `key`),
  CONSTRAINT `fk_opt_site` FOREIGN KEY (`site_id`) REFERENCES `sites` (`site_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -------------------------------------------------------------
-- 16. donations
-- -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `donations` (
  `id`           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `site_id`      INT UNSIGNED NOT NULL,
  `article_id`   INT UNSIGNED NULL,
  `order_id`     VARCHAR(100) NOT NULL,
  `donor_name`   VARCHAR(150) NULL,
  `donor_email`  VARCHAR(200) NULL,
  `amount`       INT UNSIGNED NOT NULL,
  `message`      TEXT NULL,
  `status`       ENUM('pending','settlement','expire','cancel','deny') NOT NULL DEFAULT 'pending',
  `snap_token`   VARCHAR(255) NULL,
  `payment_type` VARCHAR(50) NULL,
  `paid_at`      DATETIME NULL,
  `created_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `uidx_order_id` (`order_id`),
  INDEX `idx_site_id` (`site_id`),
  INDEX `idx_status` (`status`),
  INDEX `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =============================================================
SET FOREIGN_KEY_CHECKS = 1;
-- Migration selesai. 16 tabel berhasil dibuat.
-- =============================================================
