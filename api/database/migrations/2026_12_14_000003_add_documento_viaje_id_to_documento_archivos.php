<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('documento_archivos', function (Blueprint $table) {
            $table->foreignId('documento_viaje_id')->nullable()->constrained('documento_viaje')->onDelete('cascade')->after('documento_id');
        });
    }

    public function down(): void
    {
        Schema::table('documento_archivos', function (Blueprint $table) {
            $table->dropForeign(['documento_viaje_id']);
            $table->dropColumn('documento_viaje_id');
        });
    }
};
