<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class DocumentoViaje extends Model
{
    use SoftDeletes;

    protected $table = 'documento_viaje';

    protected $fillable = [
        'viaje_id',
        'nombre',
        'numero',
        'orden',
    ];

    protected function casts(): array
    {
        return [
            'orden' => 'integer',
        ];
    }

    public function viaje(): BelongsTo
    {
        return $this->belongsTo(Viaje::class);
    }

    public function archivos(): HasMany
    {
        return $this->hasMany(DocumentoArchivo::class, 'documento_viaje_id');
    }
}


