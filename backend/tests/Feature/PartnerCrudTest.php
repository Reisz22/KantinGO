<?php

namespace Tests\Feature;

use App\Models\Canteen;
use App\Models\Category;
use App\Models\Media;
use App\Models\Menu;
use App\Models\MenuAddon;
use App\Models\Order;
use App\Models\User;
use App\Models\Wallet;
use App\Models\Warung;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PartnerCrudTest extends TestCase
{
    use RefreshDatabase;

    private function createPartner(string $status = 'approved'): array
    {
        $canteen = Canteen::factory()->create();
        $owner = User::factory()->warungOwner()->create();
        $warung = Warung::factory()->create([
            'owner_id' => $owner->id,
            'canteen_id' => $canteen->id,
            'status' => $status,
            'is_open' => true,
        ]);

        return [$owner, $warung];
    }

    public function test_partner_full_crud_including_db_media_addons_orders_and_wallet(): void
    {
        [$owner, $warung] = $this->createPartner('approved');
        $category = Category::factory()->create();
        Wallet::create([
            'user_id' => $owner->id,
            'type' => Wallet::TYPE_PARTNER,
            'pending_balance' => 15000,
            'available_balance' => 50000,
        ]);

        Sanctum::actingAs($owner);

        // Warung profile + open toggle + stats
        $this->getJson('/api/v1/partner/warung')->assertStatus(200);
        $this->putJson('/api/v1/partner/warung', [
            'name' => 'Warung Updated',
            'description' => 'Deskripsi baru',
            'estimated_minutes' => 12,
        ])->assertStatus(200)->assertJsonPath('data.name', 'Warung Updated');
        $this->patchJson('/api/v1/partner/warung/open', ['is_open' => false])
            ->assertStatus(200)
            ->assertJsonPath('data.is_open', false);
        $this->getJson('/api/v1/partner/stats')->assertStatus(200);

        // Menu create with oversized image -> resized <= 600px, <= 200KB, stored in media table
        $image = UploadedFile::fake()->image('menu.png', 1000, 800);
        $createRes = $this->post('/api/v1/partner/menus', [
            'category_id' => $category->id,
            'name' => 'Nasi Goreng Uji',
            'description' => 'Enak',
            'price' => 18000,
            'is_available' => '1',
            'image' => $image,
        ], ['Accept' => 'application/json'])->assertStatus(201);

        $menuId = $createRes->json('data.id');
        $imagePath = $createRes->json('data.image_path');
        $this->assertStringStartsWith('/api/v1/media/', $imagePath);
        $this->assertDatabaseCount('media', 1);

        $media = Media::firstOrFail();
        $this->assertLessThanOrEqual(600, max($media->width, $media->height));
        $this->assertLessThanOrEqual(204800, $media->size_bytes);

        // Public cached media endpoint + ETag 304
        $mediaRes = $this->get($imagePath)->assertStatus(200);
        $etag = $mediaRes->headers->get('ETag');
        $this->assertNotEmpty($etag);
        $this->get($imagePath, ['If-None-Match' => $etag])->assertStatus(304);

        // Update menu with new image replaces old media
        $newImage = UploadedFile::fake()->image('menu2.jpg', 400, 400);
        $updateRes = $this->post("/api/v1/partner/menus/{$menuId}", [
            '_method' => 'PATCH',
            'name' => 'Nasi Goreng Spesial',
            'is_available' => '0',
            'image' => $newImage,
        ], ['Accept' => 'application/json'])
            ->assertStatus(200)
            ->assertJsonPath('data.name', 'Nasi Goreng Spesial')
            ->assertJsonPath('data.is_available', false);

        $this->assertDatabaseCount('media', 1);
        $this->assertNotEquals($imagePath, $updateRes->json('data.image_path'));

        // Addons CRUD
        $addonRes = $this->postJson("/api/v1/partner/menus/{$menuId}/addons", [
            'group_key' => 'pedas',
            'group_title' => 'Level Pedas',
            'selection_type' => 'single',
            'option_name' => 'Sedang',
            'additional_price' => 0,
        ])->assertStatus(201);
        $addonId = $addonRes->json('data.id');

        $this->getJson("/api/v1/partner/menus/{$menuId}/addons")->assertStatus(200);
        $this->putJson("/api/v1/partner/menus/{$menuId}/addons/{$addonId}", [
            'option_name' => 'Pedas Banget',
            'additional_price' => 2000,
        ])->assertStatus(200)->assertJsonPath('data.option_name', 'Pedas Banget');
        $this->deleteJson("/api/v1/partner/menus/{$menuId}/addons/{$addonId}")->assertStatus(200);

        // Delete menu also deletes media row
        $this->deleteJson("/api/v1/partner/menus/{$menuId}")->assertStatus(200);
        $this->assertDatabaseCount('media', 0);

        // Orders list & status transition
        $customer = User::factory()->create();
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'warung_id' => $warung->id,
            'status' => Order::STATUS_DIPROSES,
        ]);
        $this->getJson('/api/v1/partner/orders?status=diproses')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');
        $this->patchJson("/api/v1/partner/orders/{$order->id}/status", [
            'status' => Order::STATUS_SIAP,
        ])->assertStatus(200)->assertJsonPath('data.status', Order::STATUS_SIAP);

        // Wallet, bank account, withdrawal
        $this->getJson('/api/v1/partner/wallet')->assertStatus(200);
        $this->putJson('/api/v1/partner/bank-account', [
            'bank_name' => 'BCA',
            'account_holder' => 'Bu Siti',
            'account_number' => '1234567890',
        ])->assertStatus(200);
        $this->postJson('/api/v1/partner/withdrawals', ['amount' => 20000])
            ->assertStatus(201);
        $this->getJson('/api/v1/partner/withdrawals')
            ->assertStatus(200)
            ->assertJsonCount(1, 'data');
    }

    public function test_partner_cannot_modify_other_partner_resources_and_pending_partner_is_blocked(): void
    {
        [$ownerA] = $this->createPartner('approved');
        [$ownerB, $warungB] = $this->createPartner('approved');
        [$pendingOwner] = $this->createPartner('pending');

        $category = Category::factory()->create();
        $menuB = Menu::factory()->create([
            'warung_id' => $warungB->id,
            'category_id' => $category->id,
        ]);
        $addonB = MenuAddon::create([
            'menu_id' => $menuB->id,
            'group_key' => 'topping',
            'group_title' => 'Topping',
            'selection_type' => 'multiple',
            'option_name' => 'Keju',
            'additional_price' => 3000,
        ]);

        Sanctum::actingAs($ownerA);
        $this->putJson("/api/v1/partner/menus/{$menuB->id}", ['name' => 'Hack'])->assertStatus(403);
        $this->deleteJson("/api/v1/partner/menus/{$menuB->id}")->assertStatus(403);
        $this->putJson("/api/v1/partner/menus/{$menuB->id}/addons/{$addonB->id}", ['option_name' => 'Hack'])->assertStatus(403);
        $this->deleteJson("/api/v1/partner/menus/{$menuB->id}/addons/{$addonB->id}")->assertStatus(403);

        Sanctum::actingAs($pendingOwner);
        $this->postJson('/api/v1/partner/menus', [
            'category_id' => $category->id,
            'name' => 'Pending Menu',
            'price' => 10000,
        ])->assertStatus(403);
        $this->getJson('/api/v1/partner/wallet')->assertStatus(403);
    }
}
