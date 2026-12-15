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
            $table->decimal('precio_facturar', 15, 2)->nullable()->after('costo_proveedor');
            $table->decimal('precio_cobrar', 15, 2)->nullable()->after('precio_facturar');
            $table->decimal('precio_chofer', 15, 2)->nullable()->after('precio_cobrar');
        });

        DB::statement(
            'UPDATE `viajes` SET '
            . '`precio_facturar` = `precio_pactado`, '
            . '`precio_cobrar` = `costo_proveedor`, '
            . '`precio_chofer` = ROUND(`costo_proveedor` * 0.16, 2) '
            . 'WHERE `precio_facturar` IS NULL'
        );
    }

    public function down(): void
    {
        Schema::table('viajes', function (Blueprint $table) {
            $table->dropColumn(['precio_facturar', 'precio_cobrar', 'precio_chofer']);
        });
    }
};
