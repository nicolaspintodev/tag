import { describe, expect, it } from 'vitest';
import { filterQuickSearchOptions, findExactQuickSearchMatch } from './viajesQuickSearch';

const choferOptions = [
  { value: '', label: 'Seleccionar...' },
  { value: 1, label: 'Juan Perez', numero: 'CH-001' },
  { value: 2, label: 'Ana Gomez', numero: 'CH-010' },
  { value: 3, label: 'Sin numero', numero: '' },
];

const clienteOptions = [
  { value: '', label: 'Seleccionar...' },
  { value: 10, label: 'Acme SA', cuit: '30-12345678-9' },
  { value: 11, label: 'Beta SRL', cuit: '27-11111111-2' },
];

describe('filterQuickSearchOptions', () => {
  it('filtra por numero parcial en chofer/unidad', () => {
    expect(filterQuickSearchOptions(choferOptions, '001', 'chofer_id').map((o) => o.value)).toEqual(['', 1]);
  });

  it('devuelve todas las opciones con input vacio', () => {
    expect(filterQuickSearchOptions(choferOptions, '', 'chofer_id')).toHaveLength(4);
  });

  it('filtra cliente por CUIT parcial', () => {
    expect(filterQuickSearchOptions(clienteOptions, '12345678', 'cliente_id').map((o) => o.value)).toEqual(['', 10]);
  });

  it('no rompe opciones sin numero (solo quedan si no matchean por query)', () => {
    expect(filterQuickSearchOptions(choferOptions, '999', 'chofer_id').map((o) => o.value)).toEqual(['']);
  });
});

describe('findExactQuickSearchMatch', () => {
  it('encuentra match exacto por numero', () => {
    expect(findExactQuickSearchMatch(choferOptions, 'CH-010', 'tractora_id')?.value).toBe(2);
  });

  it('encuentra match exacto por numero sin ceros/prefijo incompleto solo si coincide normalizado', () => {
    expect(findExactQuickSearchMatch(choferOptions, 'ch-001', 'chofer_id')?.value).toBe(1);
  });

  it('no auto-selecciona cuando hay multiples matches', () => {
    expect(findExactQuickSearchMatch(choferOptions, 'CH-0', 'chofer_id')).toBeNull();
  });

  it('encuentra cliente por CUIT exacto', () => {
    expect(findExactQuickSearchMatch(clienteOptions, '30-12345678-9', 'cliente_id')?.value).toBe(10);
  });

  it('encuentra cliente por ID exacto', () => {
    expect(findExactQuickSearchMatch(clienteOptions, '11', 'cliente_id')?.value).toBe(11);
  });
});
