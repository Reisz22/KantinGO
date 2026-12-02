<?php

namespace App\Listeners;

use App\Events\PaymentPaid;
use App\Models\Notification;
use App\Models\Order;
use App\Models\Warung;

class SendPaymentNotifications
{
    public function handle(PaymentPaid $event): void
    {
        $payment = $event->payment;

        $orders = $payment->checkout_group_id
            ? Order::where('checkout_group_id', $payment->checkout_group_id)->orderBy('id')->get()
            : Order::where('id', $payment->order_id)->get();

        if ($orders->isEmpty()) {
            return;
        }

        $firstOrder = $orders->first();
        $orderCount = $orders->count();

        Notification::create([
            'user_id' => $firstOrder->user_id,
            'type' => 'payment_paid',
            'title' => 'Pembayaran Berhasil',
            'message' => $orderCount > 1
                ? "Pembayaran untuk {$orderCount} pesanan sekaligus telah berhasil."
                : "Pembayaran untuk pesanan {$firstOrder->order_code} telah berhasil.",
            'data' => [
                'order_id' => $firstOrder->id,
                'order_code' => $firstOrder->order_code,
                'order_ids' => $orders->pluck('id')->values()->all(),
                'checkout_group_id' => $payment->checkout_group_id,
            ],
        ]);

        foreach ($orders as $order) {
            $warung = Warung::find($order->warung_id);

            if (! $warung) {
                continue;
            }

            Notification::create([
                'user_id' => $warung->owner_id,
                'type' => 'new_paid_order',
                'title' => 'Pesanan Baru Dibayar',
                'message' => "Pesanan baru {$order->order_code} telah dibayar dan siap diproses.",
                'data' => [
                    'order_id' => $order->id,
                    'order_code' => $order->order_code,
                    'checkout_group_id' => $order->checkout_group_id,
                ],
            ]);
        }
    }
}
