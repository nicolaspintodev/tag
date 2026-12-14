<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Backfill existing viajes: create 1 documento_viaje per viaje using codigo_viaje as numero
        DB::statement("
            INSERT INTO documento_viaje (viaje_id, nombre, numero, orden, created_at, updated_at)
            SELECT id, 'Documento principal', codigo_viaje, 0, NOW(), NOW()
            FROM viajes
            WHERE codigo_viaje IS NOT NULL AND codigo_viaje != ''
        ");
    }

    public function down(): void
    {
        DB::statement("DELETE FROM documento_viaje WHERE nombre = 'Documento principal'");
    }
};