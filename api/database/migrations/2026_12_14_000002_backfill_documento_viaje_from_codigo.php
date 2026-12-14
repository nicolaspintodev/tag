<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // Backfill existing viajes: create 1 documento_viaje per viaje using computed codigo_viaje as numero
        // codigo_viaje = (proveedor_id ? 'T' : 'P') . '-' . str_pad(id, 5, '0', STR_PAD_LEFT)
        DB::statement("
            INSERT INTO documento_viaje (viaje_id, nombre, numero, orden, created_at, updated_at)
            SELECT 
                id,
                'Documento principal',
                CASE 
                    WHEN proveedor_id IS NOT NULL THEN 'T-' || printf('%05d', id)
                    ELSE 'P-' || printf('%05d', id)
                END,
                0,
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            FROM viajes
            WHERE id IS NOT NULL
        ");
    }

    public function down(): void
    {
        DB::statement("DELETE FROM documento_viaje WHERE nombre = 'Documento principal'");
    }
};