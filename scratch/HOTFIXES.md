# HOTFIXES

## 1) Liquidaciones en "pendiente" no se pueden editar (TAG-131 marcado como review pero no implementado)
- Fecha: 2026-12-15
- Reporte: al abrir una liquidación en estado `pendiente` no permite editar (campos/botones deshabilitados, no se pueden agregar/quitar viajes ni guardar).
- Causa confirmada:
  - Frontend: `client/src/components/liquidacion/LiquidacionDetailModal.jsx` usa `isBorrador = draft?.estado === 'borrador'` y bloquea edición/acciones.
  - Frontend: `client/src/lib/liquidacionDetail.js` (`shouldCloseAfterSave`).
  - Backend: `api/app/Http/Controllers/LiquidacionController.php` devuelve 422 si `estado !== 'borrador'` en update/viajesDisponibles/agregar/quitar/actualizarMonto/updateDetalle/cambiarEstado.
  - Tests: `api/tests/Feature/LiquidacionDetalleTest.php` fija comportamiento “solo borrador editable”.
- Alcance hotfix mínimo propuesto:
  - Permitir editar en `borrador` y `pendiente`.
  - Mantener `facturada` bloqueada.
  - Mantener transición solo `borrador -> pendiente` (no romper flujo actual).
- Alcance completo TAG-131 (más grande, no hotfix mínimo): eliminar estados borrador/pendiente, liquidaciones siempre editables, ajustar UI de estados y flujo de facturación.

## 2) Modal Viajes > tab Documentación deja pantalla en blanco (runtime error) — FIXED
- Fecha: 2026-12-15
- Reporte: al abrir modal de viajes en tab Documentación, pantalla en blanco.
- Error consola:
  - `Uncaught TypeError: Cannot read properties of undefined (reading 'style')`
  - Stack minificado: `index-D5GUeOpY.js` (`rl ...`)
- Causa: en `client/src/components/viaje/DocumentosViajeSection.jsx`, el componente `ManualRow` esperaba `attributes` y `listeners` como props, pero llamaba a `useSortable` internamente sin usar sus valores de retorno. `attributes` era `undefined` y al acceder a `attributes.style` explotaba.
- Fix: PR #153 / commit `74b72c6` — `ManualRow` ahora usa los valores de retorno de `useSortable` (`attributes`, `listeners`, `isDragging`, `setNodeRef`) directamente en lugar de esperarlos como props.
- Verificado: lint/build/tests ✅, CD deploy + health check ✅.
