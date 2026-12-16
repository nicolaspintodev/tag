<?php

namespace App\Models;

use App\Enums\EstadoViaje;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Validation\ValidationException;

class Viaje extends Model
{
    use SoftDeletes;

    protected static function booted(): void
    {
        static::creating(function (Viaje $viaje) {
            if (is_null($viaje->nro_viaje)) {
                $viaje->nro_viaje = (self::max('nro_viaje') ?? 0) + 1;
            }
        });

        static::saving(function (Viaje $viaje) {
            // Auto-set terminado solo cuando se marca facturado (liquidación no altera estado)
            if ($viaje->isDirty('facturado') && $viaje->facturado) {
                $viaje->estado = EstadoViaje::TERMINADO;
            }

            // Validar reglas de negocio
            $viaje->validateBusinessRules();
        });

        static::created(function (Viaje $viaje) {
            if (! array_key_exists('costo_viaje', $viaje->getAttributes())) {
                $viaje->costo_viaje = $viaje->costo_proveedor ?? 0;
                $viaje->saveQuietly();
            }
        });

        static::updated(function (Viaje $viaje) {
            if ($viaje->wasChanged('costo_proveedor')) {
                $viaje->recalcularCostoViaje();
            }
            if ($viaje->wasChanged('precio_cobrar')) {
                $viaje->precio_chofer = round($viaje->precio_cobrar * 0.16, 2);
                $viaje->saveQuietly();
            }
        });
    }

    protected $table = 'viajes';

    protected $appends = ['codigo_viaje', 'costo_proveedor_ajustado'];

    public function getCodigoViajeAttribute()
    {
        $tipo = $this->proveedor_id !== null ? 'T' : 'P';

        return $tipo.'-'.str_pad($this->id, 5, '0', STR_PAD_LEFT);
    }

    protected $fillable = [
        'nro_viaje',
        'chofer_id',
        'cliente_id',
        'proveedor_id',
        'tractora_id',
        'acoplado_id',
        'estado',
        'facturado',
        'liquidado',
        'liquidado_cliente',
        'liquidado_proveedor',
        'liquidado_chofer',
        'estado_facturacion',
        'origen',
        'destino',
        'fecha_salida',
        'hora_salida',
        'fecha_llegada',
        'hora_llegada',
        'precio_pactado',
        'costo_proveedor',
        'precio_facturar',
        'precio_cobrar',
        'precio_chofer',
        'costo_viaje',
        'km_recorrido',
        'tipo_tarifa',
        'tarifa_valor',
        'tarifa_base',
        'observaciones',
        'created_by',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'estado' => EstadoViaje::class,
            'facturado' => 'boolean',
            'liquidado' => 'boolean',
            'liquidado_cliente' => 'boolean',
            'liquidado_proveedor' => 'boolean',
            'liquidado_chofer' => 'boolean',
            'estado_facturacion' => 'string',
            'fecha_salida' => 'date',
            'fecha_llegada' => 'date',
            'precio_pactado' => 'decimal:2',
            'costo_proveedor' => 'decimal:2',
            'precio_facturar' => 'decimal:2',
            'precio_cobrar' => 'decimal:2',
            'precio_chofer' => 'decimal:2',
            'costo_viaje' => 'decimal:2',
            'km_recorrido' => 'integer',
            'tarifa_valor' => 'decimal:2',
            'tarifa_base' => 'decimal:2',
        ];
    }

    public function getCostoProveedorAjustadoAttribute(): float
    {
        $gastos = $this->relationLoaded('gastos') ? $this->gastos : $this->gastos()->withoutTrashed()->get();
        $anticipos = $this->relationLoaded('anticipos') ? $this->anticipos->sum('monto') : $this->anticipos()->withoutTrashed()->sum('monto');

        $propioReintegro = $gastos->where('clase', 'propio')->where('reintegro', true)->sum('monto');
        $terceroReintegro = $gastos->where('clase', 'proveedor')->where('reintegro', true)->sum('monto');

        $costoProveedorBase = $this->costo_proveedor ?? 0;

        return (float) $costoProveedorBase - (float) $anticipos + (float) $terceroReintegro;
    }

    public function getPrecioChoferAttribute(): float
    {
        return (float) round(($this->precio_cobrar ?? 0) * 0.16, 2);
    }

    public function getFacturadoAttribute(): bool
    {
        return (bool) ($this->attributes['facturado'] ?? false);
    }

    public function getLiquidadoAttribute(): bool
    {
        // Aggregate: true si está liquidado en CUALQUIER concepto
        return (bool) (($this->attributes['liquidado_cliente'] ?? false)
            || ($this->attributes['liquidado_proveedor'] ?? false)
            || ($this->attributes['liquidado_chofer'] ?? false)
            || ($this->attributes['liquidado'] ?? false));
    }

    public function esLiquidadoPara(string $tipo): bool
    {
        return match ($tipo) {
            'cliente' => (bool) ($this->attributes['liquidado_cliente'] ?? false),
            'proveedor' => (bool) ($this->attributes['liquidado_proveedor'] ?? false),
            'chofer' => (bool) ($this->attributes['liquidado_chofer'] ?? false),
            default => false,
        };
    }

    public function marcarLiquidadoPara(string $tipo): void
    {
        $column = match ($tipo) {
            'cliente' => 'liquidado_cliente',
            'proveedor' => 'liquidado_proveedor',
            'chofer' => 'liquidado_chofer',
            default => null,
        };
        if ($column) {
            $this->{$column} = true;
            $this->liquidado = $this->calcularLiquidadoAggregate();
            $this->saveQuietly();
        }
    }

    public function desmarcarLiquidadoPara(string $tipo): void
    {
        $column = match ($tipo) {
            'cliente' => 'liquidado_cliente',
            'proveedor' => 'liquidado_proveedor',
            'chofer' => 'liquidado_chofer',
            default => null,
        };
        if ($column) {
            $this->{$column} = false;
            $this->liquidado = $this->calcularLiquidadoAggregate();
            $this->saveQuietly();
        }
    }

    public function calcularLiquidadoAggregate(): bool
    {
        return (bool) (($this->liquidado_cliente ?? false)
            || ($this->liquidado_proveedor ?? false)
            || ($this->liquidado_chofer ?? false));
    }

    public function getPuedeFacturarseAttribute(): bool
    {
        return $this->estado->value === 'terminado' && ! $this->attributes['facturado'];
    }

    public function getPuedeLiquidarseAttribute(): bool
    {
        // A trip can be liquidated if it's NOT liquidated in ANY concept
        return $this->estado->value === 'terminado'
            && ! (($this->attributes['liquidado_cliente'] ?? false)
                || ($this->attributes['liquidado_proveedor'] ?? false)
                || ($this->attributes['liquidado_chofer'] ?? false)
                || ($this->attributes['liquidado'] ?? false));
    }

    // ---------- Relaciones ----------

    public function unidades(): BelongsToMany
    {
        return $this->belongsToMany(Unidad::class, 'viaje_unidad');
    }

    // Accesor retrocompatible: primera unidad del viaje
    public function getUnidadAttribute()
    {
        return $this->unidades->first();
    }

    public function chofer(): BelongsTo
    {
        return $this->belongsTo(Chofer::class);
    }

    public function cliente(): BelongsTo
    {
        return $this->belongsTo(Cliente::class);
    }

    public function proveedor(): BelongsTo
    {
        return $this->belongsTo(Proveedor::class);
    }

    public function tractora(): BelongsTo
    {
        return $this->belongsTo(Unidad::class, 'tractora_id');
    }

    public function acoplado(): BelongsTo
    {
        return $this->belongsTo(Unidad::class, 'acoplado_id');
    }

    public function carga(): HasOne
    {
        return $this->hasOne(Carga::class);
    }

    public function anticipos(): HasMany
    {
        return $this->hasMany(Anticipo::class);
    }

    public function gastos(): HasMany
    {
        return $this->hasMany(Gasto::class);
    }

    public function documento(): HasOne
    {
        return $this->hasOne(Documento::class);
    }

    public function documentos(): HasMany
    {
        return $this->hasMany(DocumentoViaje::class)->orderBy('orden');
    }

    public function liquidaciones(): BelongsToMany
    {
        return $this->belongsToMany(Liquidacion::class, 'liquidacion_viaje', 'viaje_id', 'liquidacion_id')
            ->withPivot('monto', 'iva_monto')
            ->withTimestamps();
    }

    // ---------- Costo ----------

    public function recalcularCostoViaje(): void
    {
        $gastos = $this->gastos()->withoutTrashed()->get();
        $anticipos = $this->anticipos()->withoutTrashed()->sum('monto');

        $propioSinReintegro = $gastos->where('clase', 'propio')->where('reintegro', false)->sum('monto');
        $terceroReintegro = $gastos->where('clase', 'proveedor')->where('reintegro', true)->sum('monto');

        $costoProveedorBase = $this->costo_proveedor ?? 0;

        $this->costo_viaje = $costoProveedorBase - $anticipos + $propioSinReintegro + $terceroReintegro;
        $this->saveQuietly();
    }

    // ---------- Auditoría ----------

    public function creador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function modificador(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function validateBusinessRules(): void
    {
        $errors = [];

        // Regla: iniciado requiere chofer Y tractora
        if ($this->estado === EstadoViaje::INICIADO) {
            if (empty($this->chofer_id)) {
                $errors['chofer_id'] = 'Un viaje Iniciado debe tener un chofer asignado.';
            }
            if (empty($this->tractora_id)) {
                $errors['tractora_id'] = 'Un viaje Iniciado debe tener una tractora asignada.';
            }

            // Exclusividad de recursos solo en iniciado
            $this->validateResourceExclusivity($errors);
        }

        // Regla: no acoplado sin tractora
        if ($this->acoplado_id && empty($this->tractora_id)) {
            $errors['acoplado_id'] = 'No se puede asignar acoplado sin tractora.';
        }

        // Regla: facturado/liquidado solo en terminado
        $anyLiquidado = ($this->liquidado_cliente ?? false)
            || ($this->liquidado_proveedor ?? false)
            || ($this->liquidado_chofer ?? false)
            || ($this->attributes['liquidado'] ?? false);
        if (($this->facturado || $anyLiquidado) && $this->estado !== EstadoViaje::TERMINADO) {
            $errors['estado'] = 'Solo los viajes Terminados pueden ser facturados/liquidados.';
        }

        // Regla: precio_cobrar <= precio_facturar
        if ($this->precio_facturar !== null && $this->precio_cobrar !== null &&
            $this->precio_cobrar > $this->precio_facturar) {
            $errors['precio_cobrar'] = 'El precio a cobrar no puede ser mayor al precio a facturar.';
        }

        if (! empty($errors)) {
            throw ValidationException::withMessages($errors);
        }
    }

    protected function validateResourceExclusivity(array &$errors): void
    {
        if ($this->chofer_id) {
            $existing = self::where('chofer_id', $this->chofer_id)
                ->where('estado', EstadoViaje::INICIADO)
                ->where('id', '!=', $this->id ?? 0)
                ->exists();
            if ($existing) {
                $errors['chofer_id'] = 'El chofer ya tiene un viaje Iniciado.';
            }
        }

        if ($this->tractora_id) {
            $existing = self::where('tractora_id', $this->tractora_id)
                ->where('estado', EstadoViaje::INICIADO)
                ->where('id', '!=', $this->id ?? 0)
                ->exists();
            if ($existing) {
                $errors['tractora_id'] = 'La tractora ya está en un viaje Iniciado.';
            }
        }

        if ($this->acoplado_id) {
            $existing = self::where('acoplado_id', $this->acoplado_id)
                ->where('estado', EstadoViaje::INICIADO)
                ->where('id', '!=', $this->id ?? 0)
                ->exists();
            if ($existing) {
                $errors['acoplado_id'] = 'El acoplado ya está en un viaje Iniciado.';
            }
        }
    }
}
