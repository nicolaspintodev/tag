import { describe, it, expect } from 'vitest';
import { buildPreviewMeta, buildPreviewView } from '../../lib/liquidacionPreview';
import { montoLabel, tipoLabel } from '../../lib/liquidacion';

describe('buildPreviewMeta', () => {
  it('omite el número y explicita la condición IVA faltante', () => {
    const meta = buildPreviewMeta({
      tipo: 'cliente',
      cliente: {
        id: 2,
        razon_social: 'Distribuidora Norte',
        cuit: '30-22222222-5',
        condicion_iva: null,
      },
      fecha_emision: '2026-11-20',
    });

    expect(meta).toEqual([
      { label: 'Tipo', value: 'Cliente' },
      { label: 'Nombre legal', value: 'Distribuidora Norte' },
      { label: 'CUIT', value: '30-22222222-5' },
      { label: 'Condición IVA', value: 'Sin condición IVA' },
      { label: 'Fecha emisión', value: '2026-11-20' },
    ]);
  });

  it('muestra la etiqueta legible de condición IVA conocida', () => {
    const meta = buildPreviewMeta({
      tipo: 'cliente',
      cliente: {
        id: 3,
        razon_social: 'Tabacalera del Norte SA',
        cuit: '30-50000123-9',
        condicion_iva: 'responsable_inscripto',
      },
      fecha_emision: '2026-11-20',
    });

    expect(meta.find(item => item.label === 'Condición IVA')).toEqual({
      label: 'Condición IVA',
      value: 'Responsable Inscripto',
    });
  });
});

describe('buildPreviewView', () => {
  const data = {
    tipo: 'chofer',
    chofer: {
      id: 3,
      nombre: 'Chofer',
      apellido: 'Test',
      cuil: '20-33333333-4',
      condicion_iva: 'responsable_inscripto',
    },
    fecha_emision: '2026-11-21',
    viaje_ids: [1],
    viajesData: [
      { id: 1, codigo_viaje: 'V-1', precio_chofer: '12800.00', precio_cobrar: '80000.00', precio_facturar: '170000.00' },
    ],
    montos: {},
  };

  it('usa monto a cobrar para chofer, etiqueta Cobrar y sin IVA', () => {
    const view = buildPreviewView(data);

    expect(view.amountLabel).toBe('Cobrar');
    expect(view.meta.find(item => item.label === 'Nombre legal')?.value).toBe('Chofer Test');
    expect(view.meta.find(item => item.label === 'CUIT')?.value).toBe('20-33333333-4');
    expect(view.rows).toEqual([
      {
        viaje: data.viajesData[0],
        monto: 80000,
        iva_monto: 0,
        monto_final: 80000,
        monto_chofer: 12800,
      },
    ]);
    expect(view.totals).toMatchObject({
      subtotal: 80000,
      ivaTotal: 0,
      total: 80000,
      totalChofer: 12800,
    });
    expect(view.meta).toEqual(buildPreviewMeta(data));
    expect(view.hasWarnings).toBe(false);
  });

  it('respeta montos guardados en la vista previa', () => {
    const view = buildPreviewView({
      ...data,
      montos: { 1: { monto: 20000, iva_monto: 0, monto_final: 20000 } },
    });

    expect(view.rows[0]).toMatchObject({
      monto: 20000,
      iva_monto: 0,
      monto_final: 20000,
      monto_chofer: 3200,
    });
    expect(view.totals.total).toBe(20000);
  });

  it('marca warning por monto a cobrar negativo en chofer', () => {
    const view = buildPreviewView({
      ...data,
      viajesData: [
        { id: 1, codigo_viaje: 'V-1', precio_chofer: -1, precio_cobrar: -1, precio_facturar: 170000 },
      ],
    });

    expect(view.hasWarnings).toBe(true);
  });

  it('mantiene precio_facturar y etiqueta Precio para cliente', () => {
    const view = buildPreviewView({
      ...data,
      tipo: 'cliente',
      cliente: data.chofer,
      viajesData: [
        { id: 1, codigo_viaje: 'V-1', precio_facturar: '170000.00', precio_cobrar: '80000.00', precio_chofer: '12800.00' },
      ],
    });

    expect(view.amountLabel).toBe('Precio');
    expect(view.rows[0].monto).toBe(170000);
    expect(view.totals.total).toBe(205700);
  });
});

describe('etiquetas compartidas de liquidación', () => {
  it('muestra Cobrar/Chofer para chofer y Precio/Cliente para cliente', () => {
    expect(montoLabel('chofer')).toBe('Cobrar');
    expect(tipoLabel('chofer')).toBe('Chofer');
    expect(montoLabel('cliente')).toBe('Precio');
    expect(tipoLabel('cliente')).toBe('Cliente');
  });
});
