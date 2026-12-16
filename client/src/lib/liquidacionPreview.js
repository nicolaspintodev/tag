import { CONDICION_IVA_LABELS } from './columns/clientes';
import { montoBaseViaje, montoViaje, tipoLabel, computeTotals } from './liquidacion';
import { entidadDocumento, entidadNombre, montoLabelVista } from './liquidacionViews';

export const formatCuit = (value) => {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '-';
  if (digits.length <= 2) return digits;
  if (digits.length <= 10) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 10)}-${digits.slice(10, 11)}`;
};

export const buildPreviewMeta = ({ tipo, cliente, proveedor, chofer, fecha_emision }) => {
  let destinatario;
  if (tipo === 'cliente') destinatario = cliente;
  else if (tipo === 'chofer') destinatario = chofer;
  else destinatario = proveedor;

  const condicionIva = destinatario?.condicion_iva;
  const condicionIvaLabel = condicionIva
    ? CONDICION_IVA_LABELS[condicionIva] ?? 'Sin condición IVA'
    : 'Sin condición IVA';

  return [
    { label: 'Tipo', value: tipoLabel(tipo) },
    { label: 'Nombre legal', value: entidadNombre(destinatario, tipo) },
    { label: 'CUIT', value: formatCuit(entidadDocumento(destinatario, tipo)) },
    { label: 'Condición IVA', value: condicionIvaLabel },
    { label: 'Fecha emisión', value: fecha_emision },
  ];
};

export const buildPreviewView = (data = {}) => {
  const { tipo, tipo_destino, viaje_ids = [], viajesData = [], montos = {} } = data;
  const selectedViajes = viaje_ids
    .map(id => viajesData.find(viaje => viaje.id === id))
    .filter(Boolean);
  const tipoDestino = tipo_destino || tipo;
  const rows = selectedViajes.map((viaje) => {
    const mv = montoViaje(viaje, tipo, montos);
    return {
      viaje,
      ...mv,
      monto_chofer: tipo === 'chofer' ? Math.round((mv.monto || 0) * 0.16 * 100) / 100 : 0,
    };
  });
  const totals = computeTotals(selectedViajes, tipo, montos);
  if (tipo === 'chofer') {
    totals.totalChofer = rows.reduce((sum, row) => sum + (row.monto_chofer || 0), 0);
  }

  return {
    meta: buildPreviewMeta(data),
    amountLabel: montoLabelVista(tipoDestino, 'preview'),
    rows,
    totals,
    hasWarnings: selectedViajes.some(viaje => montoBaseViaje(viaje, tipo) < 0),
    isChofer: tipo === 'chofer',
  };
};
