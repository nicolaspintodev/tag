<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Unidad extends Model
{
    use SoftDeletes;

    protected $table = 'unidades';

    protected $fillable = [
        'proveedor_id',
        'patente',
        'marca',
        'modelo',
        'anio',
        'tipo',
        'numero',
        'vtv_vencimiento',
        'seguro_vencimiento',
        'vencimiento_senasa',
        'activo',
    ];

    protected function casts(): array
    {
        return [
            'vtv_vencimiento' => 'date',
            'seguro_vencimiento' => 'date',
            'vencimiento_senasa' => 'date',
            'activo' => 'boolean',
            'tipo' => 'string',
        ];
    }

    public function proveedor(): BelongsTo
    {
        return $this->belongsTo(Proveedor::class);
    }

    public function viajes(): BelongsToMany
    {
        return $this->belongsToMany(Viaje::class, 'viaje_unidad');
    }
}
