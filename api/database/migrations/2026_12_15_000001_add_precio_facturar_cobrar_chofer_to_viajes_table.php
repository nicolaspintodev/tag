<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('viajes', function (Blueprint $table) {
            // precio_facturar = lo que se factura al cliente (precio de lista)
            $table->decimal('precio_facturar', 15, 2)->nullable()->after('costo_proveedor');
            // precio_cobrar = lo que se cobra realmente al cliente (con descuentos)
            $table->decimal('precio_cobrar', 15, 2)->nullable()->after('precio_facturar');
            // precio_chofer = 16% de precio_cobrar (base chofer)
            $table->decimal('precio_chofer', 15, 2)->nullable()->after('precio_cobrar');
        });

        // Backfill: precio_facturar = precio_pactado, precio_cobrar = costo_proveedor, precio_chofer = 16% costo_proveedor
        DB::statement('
            UPDATE `viajes` SET
                `precio_facturar` = `precio_pactado`,
                `precio_cobrar` = `costo_proveedor`,
                `precio_chofer` = ROUND(`costo_proveedor` * 0.16, 2)
            WHERE `precio_facturar` IS NULL
        ');
    }

    public function down(): void
    {
        Schema::table('viajes', function (Blueprint $table) {
            $table->dropColumn(['precio_facturar', 'precio_cobrar', 'precio_chofer']);
        });
    }
};