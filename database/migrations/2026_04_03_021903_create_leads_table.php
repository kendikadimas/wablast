<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
{
    Schema::create('leads', function (Blueprint $table) {
        $table->id();
        $table->string('business_name');
        $table->string('phone')->unique();
        $table->string('category')->index();
        $table->text('notes')->nullable();
        $table->enum('status', ['pending', 'sent', 'replied'])->default('pending')->index();
        $table->timestamp('last_contacted_at')->nullable();
        $table->timestamps();

        $table->fullText('business_name');
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
