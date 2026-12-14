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
        $viajes = DB::table('viajes')->whereNotNull('id')->get(['id', 'proveedor_id']);

        foreach ($viajes as $viaje) {
            $prefix = $viaje->proveedor_id ? 'T-' : 'P-';
            $numero = $prefix . str_pad($viaje->id, 5, '0', 0);
            $timestamp = date('Y-m-d H:i:s');

            $data = [
                'viaje_id' => $viaje->id,
                'nombre' => 'Documento principal',
                'numero' => $numero,
                'orden' => 0,
                'created_at' => $timestamp,
                'updated_at' => $timestamp,
            ];

            DB::table('documento_viaje')->insert($data);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('documento_viaje')->where('nombre', 'Documento principal')->delete();
    }
};
