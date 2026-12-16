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

## 3) Modal Viaje: cursor salta al final al formatear moneda
- Fecha: 2026-12-15
- Reporte: al editar campos moneda en modal Viaje, el formateo mueve el cursor al final e impide seguir escribiendo.
- Alcance: todos los campos currency (modal Viaje y patrón común reutilizable).
- Definición:
  - Entrada: coma o punto, 2 decimales.
  - Edición: mostrar valor crudo editable; formatear al blur/visual (no reformatear en cada keystroke).
  - Display: input editable en foco; valor formateado bonito al blur/visual.

## 4) Liquidaciones chofer: usar Cobrar/Chofer, sin IVA
- Fecha: 2026-12-15
- Reporte: en liquidaciones de chofer se debe trabajar con monto a cobrar y monto de chofer (2 columnas), no monto a facturar; reemplazar "costo"; no calcular IVA para choferes.
- Alcance: detalle liquidación, selector de viajes, preview/impresión (y labels relacionados).
- Definición:
  - Columnas/etiquetas: "Cobrar" y "Chofer".
  - "Cobrar" editable (default `viaje.precio_cobrar`); "Chofer" auto 16% de cobrar (solo display/cálculo).
  - Sin IVA ni columnas/totales IVA para chofer.
  - Storage: persistir solo monto a cobrar en `pivot.monto`; chofer calculado al vuelo (sin migración pivot).

## 5) Liquidación no cambia estado de viaje; archivar/restaurar ajusta flag liquidado
- Fecha: 2026-12-15
- Reporte: incluir un viaje en liquidación no debe afectar estado del viaje; estado se maneja manualmente en modal detalle viaje.
- Definición:
  - Liquidar/agregar/quitar viajes: no cambiar `estado` ni `facturado` del viaje.
  - Mantener flags `liquidado_*` por tipo; estado de viaje manual en modal detalle.
  - Al archivar liquidación: desmarcar solo `liquidado_<tipo>` de sus viajes y recalcular `liquidado` agregado.
  - Al restaurar liquidación: volver a marcar `liquidado_<tipo>` y recalcular `liquidado` agregado.
  - Sin migración histórica.
- Estado: implementado en rama `hotfix/cursor-moneda-liquidaciones-chofer-flags` (pendiente PR/merge a main).

## 6) Grid liquidaciones chofer muestra Monto/Monto+IVA en vez de Cobrar/Chofer
- Fecha: 2026-12-16
- Reporte: en listado de liquidaciones (tab chofer) se ven columnas "Monto" y "Monto+IVA"; deben ser "Cobrar" y "Chofer".
- Causa: `client/src/pages/Liquidaciones.jsx` usa headers/valores fijos; `buildLiquidacionGridMontosView` no calcula monto chofer.
- Fix: columnas/valores por tab (chofer: Cobrar=pivot.monto, Chofer=16% de cobrar al vuelo; cliente mantiene Monto/Monto+IVA).

## 7) Montos editables sin formatear en modal detalle de liquidación
- Fecha: 2026-12-16
- Reporte: en detalle liquidación, monto editable "Cobrar" (chofer) y "Precio/Monto" (cliente) sale sin formatear.
- Causa: `client/src/components/liquidacion/LiquidacionDetailModal.jsx` usa `Input type="number"`.
- Fix: usar `CurrencyInput` para monto editable (coma/punto, 2 decimales, formateo en blur) manteniendo recálculo de IVA/chofer.

## 8) Alineación columnas IVA/Subtotal/Chofer en modal detalle
- Fecha: 2026-12-16
- Reporte: números de IVA/Subtotal/Chofer no alinean con su header.
- Causa: `.detail-modal-table .mono` alinea a la derecha mientras `th` queda a la izquierda.
- Fix: alinear columnas numéricas monetarias a la izquierda para que header y valor coincidan.
