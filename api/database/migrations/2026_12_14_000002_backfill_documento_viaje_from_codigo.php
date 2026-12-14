<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::statement("
            INSERT INTO documento_viaje (viaje_id, nombre, numero, orden, created_at, updated_at)
            SELECT 
                id,
                'Documento principal',
                CASE 
                    WHEN proveedor_id IS NOT NULL THEN CONCAT('T-', LPAD(id, 5, '0'))
                    ELSE CONCAT('P-', LPAD(id, 5, '0'))
                END,
                0,
                CURRENT_TIMESTAMP,
                CURRENT_TIMESTAMP
            FROM viajes
            WHERE id IS NOT NULL
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::statement("DELETE FROM documento_viaje WHERE nombre = 'Documento principal'");
    }
};
