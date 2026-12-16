import { describe, it, expect } from 'vitest';
import { buildSelectionGridColumns } from './liquidacion';

describe('buildSelectionGridColumns', () => {
  it('usa columnas Cobrar y Chofer para chofer (sin IVA)', () => {
    const columns = buildSelectionGridColumns('chofer');
    const cobrar = columns.find(column => column.accessor === 'monto_cobrar');
    const chofer = columns.find(column => column.accessor === 'monto_chofer');
    const iva = columns.find(column => column.accessor === 'iva_monto');

    expect(cobrar?.header).toBe('Cobrar');
    expect(chofer?.header).toBe('Chofer');
    expect(iva).toBeUndefined();
  });

  it('mantiene precio_pactado con header Precio para cliente', () => {
    const columns = buildSelectionGridColumns('cliente');
    const amountColumn = columns.find(column => column.accessor === 'precio_pactado');

    expect(amountColumn).toBeDefined();
    expect(amountColumn.header).toBe('Precio');
  });
});
