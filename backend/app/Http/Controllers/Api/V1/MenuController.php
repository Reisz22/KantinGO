<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\MenuResource;
use App\Models\Menu;
use App\Models\Warung;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MenuController extends Controller
{
    public function popular(Request $request): JsonResponse
    {
        $perPage = min((int) $request->input('per_page', 10), 50);

        $menus = Menu::select([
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
            ->paginate($perPage)
            ->withQueryString();

        return response()->json([
            'success' => true,
            'data' => MenuResource::collection($menus),
            'meta' => [
                'current_page' => $menus->currentPage(),
                'last_page' => $menus->lastPage(),
                'per_page' => $menus->perPage(),
                'total' => $menus->total(),
            ],
        ]);
    }

    public function show(Menu $menu): JsonResponse
    {
        abort_if(! $menu->is_available, 404);

        $menu->load([
            'warung:id,canteen_id,name,slug,location,opening_hours,logo_path,estimated_minutes,rating_avg,review_count,is_open,status',
            'warung.canteen:id,name,slug,location,description,is_active',
            'category:id,name,slug,icon,sort_order',
            'addons',
        ]);

        abort_if(! $menu->warung || $menu->warung->status !== 'approved', 404);

        return response()->json([
            'success' => true,
            'data' => new MenuResource($menu),
        ]);
    }
}
