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
        Schema::create('invitations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('slug')->unique();
            $table->string('title');
            $table->string('type')->default('pernikahan'); // pernikahan|khitanan|ultah|wisuda|lainnya
            $table->json('data')->nullable();    // semua konten editor
            $table->json('theme')->nullable();   // palette, font, radius, density
            $table->json('blocks')->nullable();  // urutan & visibilitas section
            $table->string('status')->default('draft'); // draft|active|archived
            $table->string('music_url', 500)->nullable();
            $table->text('cover_text')->nullable();
            $table->index(['user_id', 'status']);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('invitations');
    }
};
