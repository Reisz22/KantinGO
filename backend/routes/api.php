<?php

use App\Http\Controllers\Api\V1\AdminPartnerController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CanteenController;
use App\Http\Controllers\Api\V1\CategoryController;
use App\Http\Controllers\Api\V1\CronController;
use App\Http\Controllers\Api\V1\HealthController;
use App\Http\Controllers\Api\V1\HomeController;
use App\Http\Controllers\Api\V1\MediaController;
use App\Http\Controllers\Api\V1\MenuController;
use App\Http\Controllers\Api\V1\NotificationController;
use App\Http\Controllers\Api\V1\OrderController;
use App\Http\Controllers\Api\V1\PartnerMenuAddonController;
use App\Http\Controllers\Api\V1\PartnerMenuController;
use App\Http\Controllers\Api\V1\PartnerOrderController;
use App\Http\Controllers\Api\V1\PartnerWalletController;
use App\Http\Controllers\Api\V1\PartnerWarungController;
use App\Http\Controllers\Api\V1\PaymentController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\SearchController;
use App\Http\Controllers\Api\V1\VoucherController;
use App\Http\Controllers\Api\V1\WarungController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);
Route::get('/media/{id}', [MediaController::class, 'show'])->whereUuid('id');
Route::get('/home', HomeController::class)->middleware('cache.public:vary-auth');
Route::get('/cron/cleanup-unverified', [CronController::class, 'cleanupUnverified']);

Route::prefix('auth')->group(function () {
    Route::middleware('throttle:auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/verify-email', [AuthController::class, 'verifyEmail']);
        Route::post('/resend-otp', [AuthController::class, 'resendOtp']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::post('/logout-all', [AuthController::class, 'logoutAll']);
        Route::get('/me', [AuthController::class, 'me']);
        Route::put('/me', [AuthController::class, 'updateProfile']);
        Route::put('/me/password', [AuthController::class, 'updatePassword']);
    });
});

Route::middleware('cache.public')->group(function () {
    Route::get('/canteens', [CanteenController::class, 'index']);
    Route::get('/canteens/{canteen}', [CanteenController::class, 'show']);

    Route::get('/categories', [CategoryController::class, 'index']);

    Route::get('/warungs', [WarungController::class, 'index']);
    Route::get('/warungs/{warung}', [WarungController::class, 'show']);
    Route::get('/warungs/{warung}/menus', [WarungController::class, 'menus']);
    Route::get('/warungs/{warung}/reviews', [WarungController::class, 'reviews']);

    Route::get('/menus/popular', [MenuController::class, 'popular']);
    Route::get('/menus/{menu}', [MenuController::class, 'show']);

    Route::get('/search', SearchController::class);
});

Route::get('/payments/simulate/{code}', [PaymentController::class, 'simulateShow'])
    ->middleware('throttle:payment-simulate-read');
Route::post('/payments/simulate/{code}/pay', [PaymentController::class, 'simulatePay'])
    ->middleware('throttle:payment-simulate-pay');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/orders', [OrderController::class, 'index'])->middleware('etag');
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}', [OrderController::class, 'show'])->middleware('etag');
    Route::post('/orders/{order}/cancel', [OrderController::class, 'cancel']);
    Route::patch('/orders/{order}/status', [OrderController::class, 'updateStatus']);
    Route::post('/orders/{order}/confirm-pickup', [OrderController::class, 'confirmPickup']);
    Route::post('/orders/{order}/pay', [PaymentController::class, 'pay']);
    Route::get('/orders/{order}/payment', [PaymentController::class, 'status'])->middleware('etag');
    Route::post('/orders/{order}/review', [ReviewController::class, 'store']);

    Route::get('/vouchers', [VoucherController::class, 'index']);
    Route::get('/me/vouchers', [VoucherController::class, 'myVouchers']);
    Route::post('/vouchers/redeem', [VoucherController::class, 'redeem']);
    Route::post('/vouchers/{voucher}/claim', [VoucherController::class, 'claim']);

    Route::get('/notifications', [NotificationController::class, 'index'])->middleware('etag');
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
    Route::post('/notifications/read-all', [NotificationController::class, 'markAllAsRead']);

    Route::get('/me/reviews', [ReviewController::class, 'myReviews']);
    Route::delete('/reviews/{review}', [ReviewController::class, 'destroy']);
});

Route::prefix('partner')->middleware(['auth:sanctum', 'approved.partner'])->group(function () {
    Route::get('/warung', [PartnerWarungController::class, 'show']);
    Route::put('/warung', [PartnerWarungController::class, 'update']);
    Route::patch('/warung/open', [PartnerWarungController::class, 'toggleOpen']);
    Route::get('/stats', [PartnerWarungController::class, 'stats'])->middleware('etag');

    Route::get('/menus', [PartnerMenuController::class, 'index']);
    Route::post('/menus', [PartnerMenuController::class, 'store']);
    Route::get('/menus/{menu}', [PartnerMenuController::class, 'show']);
    Route::put('/menus/{menu}', [PartnerMenuController::class, 'update']);
    Route::patch('/menus/{menu}', [PartnerMenuController::class, 'update']);
    Route::delete('/menus/{menu}', [PartnerMenuController::class, 'destroy']);

    Route::get('/menus/{menu}/addons', [PartnerMenuAddonController::class, 'index']);
    Route::post('/menus/{menu}/addons', [PartnerMenuAddonController::class, 'store']);
    Route::put('/menus/{menu}/addons/{addon}', [PartnerMenuAddonController::class, 'update']);
    Route::patch('/menus/{menu}/addons/{addon}', [PartnerMenuAddonController::class, 'update']);
    Route::delete('/menus/{menu}/addons/{addon}', [PartnerMenuAddonController::class, 'destroy']);

    Route::get('/orders', [PartnerOrderController::class, 'index'])->middleware('etag');
    Route::patch('/orders/{order}/status', [PartnerOrderController::class, 'updateStatus']);

    Route::get('/wallet', [PartnerWalletController::class, 'show'])->middleware('etag');
    Route::get('/wallet/monthly-recap', [PartnerWalletController::class, 'monthlyRecap']);
    Route::put('/bank-account', [PartnerWalletController::class, 'updateBankAccount']);
    Route::post('/withdrawals', [PartnerWalletController::class, 'withdraw']);
    Route::get('/withdrawals', [PartnerWalletController::class, 'withdrawals']);
});

Route::prefix('admin')->middleware(['auth:sanctum', 'role:admin'])->group(function () {
    Route::get('/partner-applications', [AdminPartnerController::class, 'index'])->middleware('etag');
    Route::post('/partner-applications/{warung}/approve', [AdminPartnerController::class, 'approve']);
    Route::post('/partner-applications/{warung}/reject', [AdminPartnerController::class, 'reject']);
    Route::get('/wallet/summary', [AdminPartnerController::class, 'walletSummary']);
});
