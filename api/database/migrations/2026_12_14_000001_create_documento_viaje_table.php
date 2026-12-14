<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('documento_viaje', function (Blueprint $table) {
            $table->id();
            $table->foreignId('viaje_id')->constrained()->onDelete('cascade');
            $table->string('nombre', 255);
            $table->string('numero', 100);
            $table->unsignedInteger('orden')->default(0);
            $table->timestamps();

            $table->index(['viaje_id', 'orden']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('documento_viaje');
    }
};
