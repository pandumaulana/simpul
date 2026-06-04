<?php

use CodeIgniter\Router\RouteCollection;

/** @var RouteCollection $routes */

$routes->options('api/(:any)', static function () { return ''; });

$routes->group('api', static function ($routes) {

$routes->group('auth', static function ($routes) {
    $routes->post('login',   'Api\AuthController::login');
    $routes->post('logout',  'Api\AuthController::logout');
    $routes->post('refresh', 'Api\AuthController::refresh');
});

$routes->group('admin', ['filter' => 'jwt'], static function ($routes) {
    // Category
    $routes->get('category',           'Api\Admin\CategoryController::index');
    $routes->post('category',          'Api\Admin\CategoryController::create');
    $routes->put('category/(:num)',    'Api\Admin\CategoryController::update/$1');
    $routes->delete('category/(:num)', 'Api\Admin\CategoryController::delete/$1');

    // Tag
    $routes->get('tag',           'Api\Admin\TagController::index');
    $routes->post('tag',          'Api\Admin\TagController::create');
    $routes->delete('tag/(:num)', 'Api\Admin\TagController::delete/$1');

    // Content
    $routes->get('content',                    'Api\Admin\ContentController::index');
    $routes->post('content',                   'Api\Admin\ContentController::create');
    $routes->get('content/pending-count',      'Api\Admin\ContentController::pendingCount');
    $routes->get('content/(:num)',             'Api\Admin\ContentController::show/$1');
    $routes->put('content/(:num)',             'Api\Admin\ContentController::update/$1');
    $routes->delete('content/(:num)',          'Api\Admin\ContentController::delete/$1');
    $routes->patch('content/(:num)/status',              'Api\Admin\ContentController::changeStatus/$1');
    $routes->get('content/(:num)/revisions',            'Api\Admin\ContentController::revisions/$1');
    $routes->post('content/(:num)/revisions/(:num)/restore', 'Api\Admin\ContentController::restoreRevision/$1/$2');
    $routes->post('content/(:num)/clone',               'Api\Admin\ContentController::clone/$1');
    $routes->post('content/bulk',                       'Api\Admin\ContentController::bulk');
    $routes->post('content/upload-pdf',                 'Api\Admin\ContentController::uploadPdf');

    // Media
    $routes->get('media',           'Api\Admin\MediaController::index');
    $routes->post('media',          'Api\Admin\MediaController::upload');
    $routes->put('media/(:num)',    'Api\Admin\MediaController::update/$1');
    $routes->delete('media/(:num)', 'Api\Admin\MediaController::delete/$1');

    // Users (superadmin only)
    $routes->get('users',                        'Api\Admin\UserController::index');
    $routes->post('users',                       'Api\Admin\UserController::create');
    $routes->get('users/(:num)',                 'Api\Admin\UserController::show/$1');
    $routes->put('users/(:num)',                 'Api\Admin\UserController::update/$1');
    $routes->delete('users/(:num)',              'Api\Admin\UserController::delete/$1');
    $routes->post('users/(:num)/reset-password', 'Api\Admin\UserController::resetPassword/$1');

    // Reports
    $routes->get('reports/by-site',     'Api\Admin\ReportsController::bySite');
    $routes->get('reports/by-author',   'Api\Admin\ReportsController::byAuthor');
    $routes->get('reports/by-editor',   'Api\Admin\ReportsController::byEditor');
    $routes->get('reports/by-content',  'Api\Admin\ReportsController::byContent');
    $routes->get('reports/by-category', 'Api\Admin\ReportsController::byCategory');
    $routes->get('reports/export',      'Api\Admin\ReportsController::export');

    // Ads
    $routes->get('ads',                    'Api\Admin\AdsController::index');
    $routes->post('ads',                   'Api\Admin\AdsController::create');
    $routes->get('ads/(:num)',             'Api\Admin\AdsController::show/$1');
    $routes->post('ads/(:num)',            'Api\Admin\AdsController::update/$1');
    $routes->put('ads/(:num)',             'Api\Admin\AdsController::update/$1');
    $routes->delete('ads/(:num)',          'Api\Admin\AdsController::delete/$1');
    $routes->patch('ads/(:num)/toggle',    'Api\Admin\AdsController::toggleStatus/$1');

    // Sites (CRUD — superadmin full, admin own site)
    $routes->get('sites',              'Api\Admin\SitesController::index');
    $routes->post('sites',             'Api\Admin\SitesController::create');
    $routes->get('sites/(:num)',       'Api\Admin\SitesController::show/$1');
    $routes->put('sites/(:num)',       'Api\Admin\SitesController::update/$1');
    $routes->delete('sites/(:num)',    'Api\Admin\SitesController::delete/$1');
    $routes->post('sites/upload-logo', 'Api\Admin\SitesController::uploadLogo');

    // Activity Log
    $routes->get('activity-log', 'Api\Admin\ActivityLogController::index');

    // Comments moderation
    $routes->get('comments',               'Api\Admin\CommentsController::index');
    $routes->patch('comments/(:num)/status', 'Api\Admin\CommentsController::status/$1');
    $routes->delete('comments/(:num)',     'Api\Admin\CommentsController::delete/$1');
    $routes->post('comments/bulk',         'Api\Admin\CommentsController::bulk');

    // AI Assist
    $routes->post('ai/assist', 'Api\Admin\AiAssistController::generate');

    // Bunny Stream video
    $routes->post('bunny/video/create',         'Api\Admin\BunnyVideoController::createVideo');
    $routes->delete('bunny/video/(:segment)',    'Api\Admin\BunnyVideoController::deleteVideo/$1');

    // User & Dashboard
    $routes->get('me',                  'Api\Admin\MeController::show');
    $routes->put('me',                  'Api\Admin\MeController::update');
    $routes->post('me/change-password', 'Api\Admin\MeController::changePassword');
    $routes->post('me/upload-photo',    'Api\Admin\MeController::uploadPhoto');
    $routes->get('dashboard', 'Api\Admin\DashboardController::index');

    // Donations
    $routes->get('donations', 'Api\DonationController::index');
});

}); // end api group

$routes->get('queue/process',             'Api\Queue\ProcessController::run');
$routes->get('cron/publish-scheduled',   'Api\Cron\PublishController::run');
$routes->get('cron/force-generate',      'Api\Cron\RegenerateController::run');
$routes->get('cron/cleanup-logs',        'Api\Cron\CleanupController::run');

// ── Public API v1 (no auth, CORS-enabled) ────────────────────────────────
$routes->options('api/v1/(:any)', static function () { return ''; });
$routes->group('api/v1', ['filter' => \App\Filters\PublicApiRateLimit::class], static function ($routes) {
    $routes->get('posts',            'Api\Public\PostsController::index');
    $routes->get('posts/(:segment)', 'Api\Public\PostsController::show/$1');
    $routes->get('categories',       'Api\Public\TaxonomyController::categories');
    $routes->get('tags',             'Api\Public\TaxonomyController::tags');
    $routes->get('search',           'Api\Public\TaxonomyController::search');
    $routes->get('comments',         'Api\Public\CommentsController::index');
    $routes->post('comments',        'Api\Public\CommentsController::create');
    $routes->post('donations/create', 'Api\DonationController::create');
    $routes->post('donations/notify', 'Api\DonationController::notify');
});

// ── Site Frontend ─────────────────────────────────────────────
$routes->get('/',            'Home::index');
$routes->get('robots\.txt',  'RobotsTxt::index');
$routes->get('llms\.txt',    'LlmsTxt::index');
$routes->get('ai\.txt',      'AiTxt::index');
$routes->get('search',       'Search::index');
$routes->get('tag/(:segment)',  'Tag::index/$1');
$routes->get('author/(:num)',   'Author::index/$1');

// Sitemap
$routes->get('sitemap\.xml',              'Sitemap::index');
$routes->get('sitemap/news\.xml',         'Sitemap::news');
$routes->get('sitemap/posts\.xml',        'Sitemap::posts');
$routes->get('sitemap/(:segment)\.xml',   'Sitemap::category/$1');

// RSS
$routes->get('rss\.xml',                  'Rss::index');
$routes->get('rss/(:segment)\.xml',       'Rss::category/$1');

// AMP — must be before catch-all (:segment) routes
$routes->get('amp/(:segment)',           'Amp::index/$1');

$routes->get('video',   'Video::index');
$routes->get('gallery', 'Gallery::index');
$routes->get('foto',    'Gallery::index');
$routes->get('epaper',  'Epaper::index');

$routes->get('(:segment)',               'Category::index/$1');
$routes->get('(:segment)/(:segment)',    'Single::index/$1/$2');
