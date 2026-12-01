<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement(
                "CREATE UNIQUE INDEX payments_one_pending_per_order_unique ON payments (order_id) WHERE status = 'pending'"
            );
        } else {
            DB::statement(
                "ALTER TABLE payments ADD COLUMN pending_order_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'pending' THEN order_id ELSE NULL END) VIRTUAL"
            );
            DB::statement(
                'CREATE UNIQUE INDEX payments_one_pending_per_order_unique ON payments (pending_order_id)'
            );
        }
    }

    public function down(): void
    {
        $driver = DB::getDriverName();

        if (in_array($driver, ['pgsql', 'sqlite'], true)) {
            DB::statement('DROP INDEX IF EXISTS payments_one_pending_per_order_unique');
        } else {
            DB::statement('DROP INDEX payments_one_pending_per_order_unique ON payments');
            DB::statement('ALTER TABLE payments DROP COLUMN pending_order_id');
        }
    }
};
