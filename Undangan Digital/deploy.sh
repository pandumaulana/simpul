#!/bin/bash
# SIMPUL SaaS - VPS Deployment Script
# Usage: ./deploy.sh
# Prerequisites: Git, PHP 8.1, Composer, Node.js/npm, sudo access for systemctl

set -e

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}[INFO]${NC} Starting SIMPUL SaaS deployment..."

# Navigate to project root
cd /var/www/simpul
echo -e "${BLUE}[STEP]${NC} Navigating to /var/www/simpul"

# Pull latest code from main branch
echo -e "${BLUE}[STEP]${NC} Pulling latest code from Git..."
git pull origin main

# Build React frontend
echo -e "${BLUE}[STEP]${NC} Building React frontend..."
cd web
npm ci
npm run build
cd ..

# Install Laravel dependencies
echo -e "${BLUE}[STEP]${NC} Installing PHP composer dependencies..."
cd api
composer install --no-dev --optimize-autoloader
cd ..

# Run Laravel database migrations
echo -e "${BLUE}[STEP]${NC} Running Laravel migrations..."
cd api
php artisan migrate --force
cd ..

# Cache Laravel configuration, routes, and views for performance
echo -e "${BLUE}[STEP]${NC} Caching Laravel config, routes, and views..."
cd api
php artisan config:cache
php artisan route:cache
php artisan view:cache
cd ..

# Create storage symlink (safe to re-run with --force)
# This creates a symlink from public/storage → storage/app/public
# allowing direct URL access to uploaded files via /storage/* routes
echo -e "${BLUE}[STEP]${NC} Creating storage symlink..."
cd api
php artisan storage:link --force
cd ..

# Fix file permissions for Laravel storage and cache directories
echo -e "${BLUE}[STEP]${NC} Fixing file permissions..."
sudo chown -R www-data:www-data /var/www/simpul/api/storage /var/www/simpul/api/bootstrap/cache

# Restart PHP-FPM
echo -e "${BLUE}[STEP]${NC} Restarting PHP-FPM..."
sudo systemctl restart php8.1-fpm

# Reload Nginx
echo -e "${BLUE}[STEP]${NC} Reloading Nginx..."
sudo nginx -s reload

echo -e "${GREEN}✓ Deploy selesai!${NC}"
echo -e "${GREEN}[SUCCESS]${NC} SIMPUL SaaS is now live at https://simpul.id"
