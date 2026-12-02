<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->string('checkout_group_id', 36)->nullable()->index();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->string('checkout_group_id', 36)->nullable()->index();
        });

        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                "CREATE UNIQUE INDEX payments_one_pending_per_checkout_group_unique ON payments (checkout_group_id) WHERE status = 'pending' AND checkout_group_id IS NOT NULL"
            );
        } else {
            DB::statement(
                "ALTER TABLE payments ADD COLUMN pending_checkout_group_id VARCHAR(36) GENERATED ALWAYS AS (CASE WHEN status = 'pending' THEN checkout_group_id ELSE NULL END) VIRTUAL"
            );
            DB::statement(
                'CREATE UNIQUE INDEX payments_one_pending_per_checkout_group_unique ON payments (pending_checkout_group_id)'
            );
        }
    }

    public function down(): void
    {
        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement('DROP INDEX IF EXISTS payments_one_pending_per_checkout_group_unique');
        } else {
            DB::statement('DROP INDEX payments_one_pending_per_checkout_group_unique ON payments');
            DB::statement('ALTER TABLE payments DROP COLUMN pending_checkout_group_id');
        }

        Schema::table('payments', function (Blueprint $table) {
            $table->dropIndex(['checkout_group_id']);
            $table->dropColumn('checkout_group_id');
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->dropIndex(['checkout_group_id']);
            $table->dropColumn('checkout_group_id');
        });
    }
};
