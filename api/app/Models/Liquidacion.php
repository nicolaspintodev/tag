<?php

namespace App\Models;

use App\Enums\TipoLiquidacion;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;

class Liquidacion extends Model
{
    use SoftDeletes;

    protected $table = 'liquidaciones';

    protected $fillable = [
        'numero',
        'tipo',
        'tipo_destino',
        'cliente_id',
        'proveedor_id',
        'chofer_id',
        'fecha_emision',
        'total',
        'estado',
        'notas',
        'created_by',
    ];

    protected function casts(): array
    {
        return [
            'tipo' => TipoLiquidacion::class,
            'tipo_destino' => 'string',
            'fecha_emision' => 'date',
            'total' => 'decimal:2',
        ];
    }

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class);
    }

    public function proveedor(): BelongsTo
    {
        return $this->belongsTo(Proveedor::class);
    }

    public function chofer(): BelongsTo
    {
        return $this->belongsTo(Chofer::class);
    }

    public function entity()
    {
        return match ($this->tipo) {
            TipoLiquidacion::CLIENTE => $this->cliente,
            TipoLiquidacion::PROVEEDOR => $this->proveedor,
            TipoLiquidacion::CHOFER => $this->chofer,
            default => null,
        };
    }

    public function viajes(): BelongsToMany
    {
        return $this->belongsToMany(Viaje::class, 'liquidacion_viaje', 'liquidacion_id', 'viaje_id')
            ->withPivot('monto', 'iva_monto')
            ->withTimestamps();
    }

    public function factura(): HasOne
    {
        return $this->hasOne(Factura::class);
    }

    public function creador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
