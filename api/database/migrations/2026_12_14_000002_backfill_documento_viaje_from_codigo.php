<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration {
    public function up(): void
    {
        $viajes = DB::table('viajes')->whereNotNull('id')->get(['id', 'proveedor_id']);

        foreach ($viajes as $viaje) {
            $prefix = $viaje->proveedor_id ? 'T-' : 'P-';
            $numero = $prefix . str_pad($viaje->id, 5, '0', STR_PAD_LEFT);

            DB::table('documento_viaje')->insert([
                'viaje_id' => $viaje->id,
                'nombre' => 'Documento principal',
                'numero' => $numero,
                'orden' => 0,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        DB::table('documento_viaje')->where('nombre', 'Documento principal')->delete();
    }
};
