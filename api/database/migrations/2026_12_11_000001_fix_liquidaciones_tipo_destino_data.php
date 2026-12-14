<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Corregir liquidaciones existentes con tipo_destino inconsistente
        // Si tipo_destino no es 'ambos' y no coincide con tipo, setear tipo_destino = tipo
        DB::statement("
            UPDATE liquidaciones 
            SET tipo_destino = tipo 
            WHERE tipo_destino != 'ambos' 
              AND tipo_destino != tipo
        ");
    }

    public function down(): void
    {
        // No revertible: no sabemos los valores originales
    }
};