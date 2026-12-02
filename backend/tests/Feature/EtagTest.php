<?php

namespace Tests\Feature;

use App\Models\Canteen;
use App\Models\Notification;
use App\Models\Order;
use App\Models\Payment;
use App\Models\User;
use App\Models\Warung;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class EtagTest extends TestCase
{
    use RefreshDatabase;

    public function test_orders_and_notifications_support_conditional_get(): void
    {
        $customer = User::factory()->create();
        Order::factory()->create(['user_id' => $customer->id]);
        Notification::factory()->create(['user_id' => $customer->id]);

        Sanctum::actingAs($customer);

        $ordersResponse = $this->getJson('/api/v1/orders?per_page=50');
        $ordersResponse->assertOk();

        $ordersEtag = (string) $ordersResponse->headers->get('ETag');
        $this->assertNotSame('', $ordersEtag);

        $this->withHeaders(['If-None-Match' => $ordersEtag])
            ->getJson('/api/v1/orders?per_page=50')
            ->assertStatus(304);

        $notificationsResponse = $this->getJson('/api/v1/notifications?per_page=50');
        $notificationsResponse->assertOk();

        $notificationsEtag = (string) $notificationsResponse->headers->get('ETag');
        $this->assertNotSame('', $notificationsEtag);

        $this->withHeaders(['If-None-Match' => $notificationsEtag])
            ->getJson('/api/v1/notifications?per_page=50')
            ->assertStatus(304);
    }

    public function test_payment_status_supports_conditional_get(): void
    {
        $customer = User::factory()->create();
        $order = Order::factory()->create([
            'user_id' => $customer->id,
            'status' => Order::STATUS_MENUNGGU_PEMBAYARAN,
        ]);
        Payment::factory()->create(['order_id' => $order->id]);

        Sanctum::actingAs($customer);

        $response = $this->getJson("/api/v1/orders/{$order->id}/payment");
        $response->assertOk();

        $etag = (string) $response->headers->get('ETag');
        $this->assertNotSame('', $etag);

        $this->withHeaders(['If-None-Match' => $etag])
            ->getJson("/api/v1/orders/{$order->id}/payment")
            ->assertStatus(304);
    }

    public function test_partner_orders_support_conditional_get(): void
    {
        $owner = User::factory()->warungOwner()->create();
        $warung = Warung::factory()->create([
            'owner_id' => $owner->id,
            'canteen_id' => Canteen::factory()->create()->id,
            'status' => 'approved',
            'is_open' => true,
        ]);
        Order::factory()->create([
            'warung_id' => $warung->id,
            'status' => Order::STATUS_DIPROSES,
        ]);

        Sanctum::actingAs($owner);

        $response = $this->getJson('/api/v1/partner/orders?status=diproses&per_page=20');
        $response->assertOk();

        $etag = (string) $response->headers->get('ETag');
        $this->assertNotSame('', $etag);

        $this->withHeaders(['If-None-Match' => $etag])
            ->getJson('/api/v1/partner/orders?status=diproses&per_page=20')
            ->assertStatus(304);
    }
}
