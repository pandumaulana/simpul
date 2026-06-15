<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\InvitationController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login',    [AuthController::class, 'login']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/me',      [AuthController::class, 'me']);
    });
});

// Public invitation view (no auth required)
Route::get('/i/{slug}', [InvitationController::class, 'showPublic']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('invitations', InvitationController::class);
});
