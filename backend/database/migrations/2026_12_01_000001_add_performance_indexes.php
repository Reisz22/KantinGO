<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('menus', function (Blueprint $table) {
            $table->index('sold_count');
            $table->index(['warung_id', 'is_available']);
            $table->index(['is_available', 'sold_count']);
        });

        Schema::table('warungs', function (Blueprint $table) {
            $table->index(['status', 'rating_avg']);
            $table->index(['status', 'canteen_id']);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->index('sort_order');
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->index(['user_id', 'read_at']);
        });
    }

    public function down(): void
    {
        Schema::table('menus', function (Blueprint $table) {
            $table->dropIndex(['sold_count']);
            $table->dropIndex(['warung_id', 'is_available']);
            $table->dropIndex(['is_available', 'sold_count']);
        });

        Schema::table('warungs', function (Blueprint $table) {
            $table->dropIndex(['status', 'rating_avg']);
            $table->dropIndex(['status', 'canteen_id']);
        });

        Schema::table('categories', function (Blueprint $table) {
            $table->dropIndex(['sort_order']);
        });

        Schema::table('notifications', function (Blueprint $table) {
            $table->dropIndex(['user_id', 'read_at']);
        });
    }
};
