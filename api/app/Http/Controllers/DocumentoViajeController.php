<?php

namespace App\Http\Controllers;

use App\Models\DocumentoViaje;
use App\Models\Viaje;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class DocumentoViajeController extends Controller
{
    public function index(Request $request, $viajeId)
    {
        $viaje = Viaje::findOrFail($viajeId);
        $documentos = $viaje->documentos()->orderBy('orden')->get();
        return response()->json($documentos);
    }

    public function store(Request $request, $viajeId)
    {
        $viaje = Viaje::findOrFail($viajeId);

        $validated = $request->validate([
            'nombre' => 'required|string|max:255',
            'numero' => 'required|string|max:100',
            'orden' => 'nullable|integer|min:0',
        ]);

        $maxOrden = $viaje->documentos()->max('orden') ?? -1;
        $validated['orden'] = $validated['orden'] ?? ($maxOrden + 1);

        $documento = $viaje->documentos()->create($validated);

        return response()->json($documento, 201);
    }

    public function update(Request $request, $id)
    {
        $documento = DocumentoViaje::findOrFail($id);

        $validated = $request->validate([
            'nombre' => 'sometimes|required|string|max:255',
            'numero' => 'sometimes|required|string|max:100',
            'orden' => 'nullable|integer|min:0',
        ]);

        $documento->update($validated);

        return response()->json($documento);
    }

    public function destroy($id)
    {
        $documento = DocumentoViaje::findOrFail($id);
        $documento->delete();

        return response()->json(['message' => 'Documento eliminado']);
    }

    public function reorder(Request $request, $viajeId)
    {
        $viaje = Viaje::findOrFail($viajeId);

        $validated = $request->validate([
            'documentos' => 'required|array',
            'documentos.*.id' => 'required|exists:documento_viaje,id',
            'documentos.*.orden' => 'required|integer|min:0',
        ]);

        foreach ($validated['documentos'] as $item) {
            DocumentoViaje::where('id', $item['id'])
                ->where('viaje_id', $viajeId)
                ->update(['orden' => $item['orden']]);
        }

        return response()->json(['message' => 'Orden actualizado']);
    }
}