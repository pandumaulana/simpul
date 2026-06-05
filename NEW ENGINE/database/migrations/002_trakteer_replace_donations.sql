-- =============================================================
-- Migration 002: Replace Midtrans donations with Trakteer URL
-- Version : 1.0
-- Date    : 2026-06-05
-- Run this on existing databases.
-- =============================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. Drop donations table
DROP TABLE IF EXISTS `donations`;

-- 2. Replace donation_enabled column with trakteer_url
ALTER TABLE `sites`
  DROP COLUMN `donation_enabled`,
  ADD COLUMN `trakteer_url` VARCHAR(255) NULL DEFAULT NULL
    COMMENT 'URL Trakteer per site untuk tombol Dukung Kami'
    AFTER `site_adsense_id`;

-- =============================================================
SET FOREIGN_KEY_CHECKS = 1;
-- Migration 002 selesai.
-- =============================================================
