<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\CategoryResource;
use App\Http\Resources\MenuResource;
use App\Models\Category;
use App\Models\Menu;
use App\Models\Notification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $limit = min(max((int) $request->input('per_page', 10), 1), 20);

        $categories = Category::select(['id', 'name', 'slug', 'icon', 'sort_order'])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        $popularMenus = Menu::select([
            'id',
            'warung_id',
            'category_id',
            'name',
            'description',
            'price',
            'image_path',
            'is_available',
            'rating_avg',
            'sold_count',
        ])
            ->with([
                'warung:id,canteen_id,name,slug,location,opening_hours,logo_path,estimated_minutes,rating_avg,review_count,is_open,status',
                'category:id,name,slug,icon,sort_order',
            ])
            ->where('is_available', true)
            ->whereHas('warung', fn ($q) => $q->where('status', 'approved'))
            ->orderByDesc('sold_count')
            ->limit($limit)
            ->get();

        $user = $request->user('sanctum');
        $userSummary = null;

        if ($user) {
            $unreadCount = Notification::where('user_id', $user->id)
                ->whereNull('read_at')
                ->count();

            $userSummary = [
                'id' => $user->id,
                'name' => $user->name,
                'points' => (int) $user->points,
                'unread_notifications_count' => $unreadCount,
            ];
        }

        return response()->json([
            'success' => true,
            'data' => [
                'popular_menus' => MenuResource::collection($popularMenus),
                'categories' => CategoryResource::collection($categories),
                'user' => $userSummary,
            ],
        ]);
    }
}
