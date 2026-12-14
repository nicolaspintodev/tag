<?php

use App\Models\DocumentoViaje;
use App\Models\Viaje;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Viaje::whereNotNull('id')->chunkById(200, function ($viajes) {
            foreach ($viajes as $viaje) {
                $prefix = $viaje->proveedor_id ? 'T-' : 'P-';
                $numero = $prefix . str_pad($viaje->id, 5, '0', 0);
                $timestamp = date('Y-m-d H:i:s');

                DocumentoViaje::create([
                    'viaje_id' => $viaje->id,
                    'nombre' => 'Documento principal',
                    'numero' => $numero,
                    'orden' => 0,
                    'created_at' => $timestamp,
                    'updated_at' => $timestamp,
                ]);
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DocumentoViaje::where('nombre', 'Documento principal')->delete();
    }
};
