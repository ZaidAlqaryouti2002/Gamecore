<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('auctions', function (Blueprint $table) {
            $table->foreignId('winning_bid_id')->nullable()->constrained('bids')->restrictOnDelete();
            $table->dateTime('payment_due_at')->nullable();
            $table->dateTime('payment_expired_at')->nullable();
        });

        Schema::table('orders', function (Blueprint $table) {
            $table->foreignId('auction_id')->nullable()->unique()->constrained()->restrictOnDelete();
            $table->string('stripe_checkout_session_id')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropConstrainedForeignId('auction_id');
            $table->dropColumn('stripe_checkout_session_id');
        });

        Schema::table('auctions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('winning_bid_id');
            $table->dropColumn(['payment_due_at', 'payment_expired_at']);
        });
    }
};
