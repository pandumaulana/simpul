<?php

use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\DigitalEnvelopeController;
use App\Http\Controllers\GuestController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\PaymentController;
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

// Public RSVP submit (no auth required)
Route::post('/i/{slug}/rsvp', [GuestController::class, 'rsvp']);

// Protected routes
Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('invitations', InvitationController::class);
    Route::get('/invitations/{invitation}/guests', [GuestController::class, 'index']);
    Route::post('/media', [MediaController::class, 'store']);

    Route::get('/invitations/{invitation}/envelopes',  [DigitalEnvelopeController::class, 'index']);
    Route::post('/invitations/{invitation}/envelopes', [DigitalEnvelopeController::class, 'store']);
    Route::delete('/envelopes/{envelope}',             [DigitalEnvelopeController::class, 'destroy']);

    Route::get('/payments',  [PaymentController::class, 'index']);
    Route::post('/payments', [PaymentController::class, 'store']);
});
