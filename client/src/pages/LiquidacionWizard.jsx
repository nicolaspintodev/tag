import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { X, ChevronLeft, Save, FileText } from 'lucide-react';
import { liquidaciones as liquidacionesResource, viajes as viajesResource } from '../api/resources';
import StateBar from '../components/ui/StateBar';
import LiquidacionToolbar from '../components/liquidacion/LiquidacionToolbar';
import EntityPickerModal from '../components/liquidacion/EntityPickerModal';
import LiquidacionPreview from '../components/liquidacion/LiquidacionPreview';
import LiquidacionSelectionGrid from '../components/grid/LiquidacionSelectionGrid';
import { buildSelectionGridColumns } from '../lib/columns/liquidacion';
import { deriveMontos, deriveMontosSeleccion, computeSelectionSubtotal } from '../lib/liquidacion';
import { viajesLoadErrorMessage } from '../lib/liquidacionPicker';
import { formatCurrency } from '../lib/currency';

const STORAGE_KEY = 'liquidacion_wizard_draft';

const initialState = {
  tipo: 'cliente',
  tipo_destino: 'cliente',
  cliente_id: null,
  proveedor_id: null,
  chofer_id: null,
  cliente: null,
  proveedor: null,
  chofer: null,
  fecha_emision: new Date().toISOString().slice(0, 10),
  notas: '',
  viaje_ids: [],
  montos: {},
  viajesData: [],
};

export default function LiquidacionWizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const urlTipoDestino = searchParams.get('tipo_destino');

  const getInitialState = useMemo(() => ({
    ...initialState,
    tipo_destino: urlTipoDestino && ['cliente', 'chofer', 'proveedor', 'ambos'].includes(urlTipoDestino)
      ? urlTipoDestino
      : initialState.tipo_destino,
  }), [urlTipoDestino]);

  const [vista, setVista] = useState('edicion');
  const [data, setData] = useState(getInitialState);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fetchError, setFetchError] = useState('');
  const [saveState] = useState({});
  const [lastAction, setLastAction] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setData(prev => ({ ...prev, ...parsed }));
      } catch (e) {
        console.warn('Failed to parse wizard draft', e);
      }
    }
  }, []);

  const saveDraft = useCallback(() => {
    const draft = {
      ...data,
      selectedIds,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  }, [data, selectedIds]);

  const clearDraft = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  useEffect(() => {
    saveDraft();
  }, [saveDraft]);

  const fetchViajes = useCallback(async () => {
    const { tipo, cliente_id, proveedor_id, chofer_id } = dataRef.current;
    if (!cliente_id && !proveedor_id && !chofer_id) {
      setFetchError('');
      return;
    }

    setLoading(true);
    setFetchError('');
    try {
      const params = { tipo };
      if (tipo === 'cliente') params.cliente_id = cliente_id;
      else if (tipo === 'proveedor') params.proveedor_id = proveedor_id;
      else if (tipo === 'chofer') params.chofer_id = chofer_id;

      const response = await viajesResource.disponiblesParaLiquidacion(params);
      const viajesArray = Array.isArray(response) ? response : [];
      const montos = deriveMontos(viajesArray, tipo);

      setData(prev => ({ ...prev, viajesData: viajesArray, montos }));
    } catch (err) {
      console.error('Error fetching viajes:', err);
      setFetchError(viajesLoadErrorMessage('viajes'));
      setData(prev => ({ ...prev, viajesData: [], montos: {} }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchViajes();
  }, [fetchViajes, data.tipo, data.cliente_id, data.proveedor_id, data.chofer_id]);

  const handleTipoChange = useCallback((newTipo) => {
    const tipoDestinoMap = {
      cliente: 'cliente',
      chofer: 'chofer',
      proveedor: 'proveedor',
    };
    setData(prev => ({
      ...prev,
      tipo: newTipo,
      tipo_destino: tipoDestinoMap[newTipo] || 'cliente',
      cliente_id: null,
      proveedor_id: null,
      chofer_id: null,
      cliente: null,
      proveedor: null,
      chofer: null,
      viaje_ids: [],
      selectedIds: [],
      montos: {},
      viajesData: [],
    }));
    setSelectedIds([]);
  }, []);

  const handleEntityPick = useCallback(() => {
    setModalOpen(true);
  }, []);

  const handleEntityClear = useCallback(() => {
    setData(prev => {
      const entityIdKey = prev.tipo === 'cliente' ? 'cliente_id' : (prev.tipo === 'chofer' ? 'chofer_id' : 'proveedor_id');
      const entityKey = prev.tipo === 'cliente' ? 'cliente' : (prev.tipo === 'chofer' ? 'chofer' : 'proveedor');
      return {
        ...prev,
        [entityIdKey]: null,
        [entityKey]: null,
        viaje_ids: [],
        selectedIds: [],
        montos: {},
        viajesData: [],
      };
    });
    setSelectedIds([]);
  }, []);

  const handleEntitySelect = useCallback((entity) => {
    setData(prev => {
      const entityIdKey = prev.tipo === 'cliente' ? 'cliente_id' : (prev.tipo === 'chofer' ? 'chofer_id' : 'proveedor_id');
      const entityKey = prev.tipo === 'cliente' ? 'cliente' : (prev.tipo === 'chofer' ? 'chofer' : 'proveedor');
      return {
        ...prev,
        [entityIdKey]: entity.id,
        [entityKey]: entity,
        viaje_ids: [],
        selectedIds: [],
        montos: {},
        viajesData: [],
      };
    });
    setSelectedIds([]);
    setModalOpen(false);
  }, []);

  const handleFechaChange = useCallback((value) => {
    setData(prev => ({ ...prev, fecha_emision: value }));
  }, []);

  const handleSelectionChange = useCallback((newSelectedIds) => {
    setSelectedIds(newSelectedIds);
    setData(prev => ({ ...prev, viaje_ids: newSelectedIds }));

    if (newSelectedIds.length > 0) {
      const newMontos = deriveMontosSeleccion(data.viajesData, newSelectedIds, data.tipo);
      setData(prev => ({ ...prev, montos: { ...prev.montos, ...newMontos } }));
    }
  }, [data.tipo, data.viajesData]);

  const goToPreview = useCallback(() => {
    if (data.cliente_id || data.proveedor_id || data.chofer_id) {
      if (selectedIds.length > 0) {
        setVista('preview');
      }
    }
  }, [data.cliente_id, data.proveedor_id, data.chofer_id, selectedIds.length]);

  const goToEdicion = useCallback(() => {
    setVista('edicion');
  }, []);

  const submit = async (estado) => {
    setLoading(true);
    setError(null);

    try {
      let entityIdKey, entityIdValue;
      if (data.tipo === 'cliente') {
        entityIdKey = 'cliente_id';
        entityIdValue = data.cliente_id;
      } else if (data.tipo === 'chofer') {
        entityIdKey = 'chofer_id';
        entityIdValue = data.chofer_id;
      } else {
        entityIdKey = 'proveedor_id';
        entityIdValue = data.proveedor_id;
      }

      const payload = {
        tipo: data.tipo,
        tipo_destino: data.tipo_destino,
        [entityIdKey]: entityIdValue,
        fecha_emision: data.fecha_emision,
        notas: data.notas || undefined,
        estado,
        viajes: data.viaje_ids.map(viajeId => ({
          viaje_id: viajeId,
          monto: data.montos[viajeId]?.monto,
          iva_monto: data.montos[viajeId]?.iva_monto,
        })),
      };

      const response = await liquidacionesResource.create(payload);
      clearDraft();
      setLastAction({ type: 'saved', message: `Liquidación ${response.numero} creada como ${estado}` });
      navigate('/liquidaciones');
    } catch (err) {
      setError(err.message || 'Error al crear liquidación');
      setLastAction({ type: 'error', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBorrador = () => submit('borrador');
  const handleCrear = () => submit('pendiente');

  const hasDestinatario = data.cliente_id || data.proveedor_id || data.chofer_id;
  const isEdicion = vista === 'edicion';

  const columns = useMemo(() => buildSelectionGridColumns(data.tipo), [data.tipo]);
  const rows = useMemo(() => {
    const montos = data.montos || {};
    return (data.viajesData || []).map((v) => {
      const m = montos[v.id] || {};
      return {
        ...v,
        ...m,
        monto_cobrar: m.monto ?? v.precio_cobrar ?? v.costo_proveedor ?? 0,
        monto_chofer: m.monto_chofer ?? Math.round(((m.monto ?? v.precio_cobrar ?? 0) * 0.16) * 100) / 100,
      };
    });
  }, [data.viajesData, data.montos]);

  const subtotal = computeSelectionSubtotal(
    rows.filter(v => selectedIds.includes(v.id)),
    data.tipo,
    data.montos,
  );

  return (
    <div className="resource-page" style={{
      margin: '1rem',
      height: 'calc(100vh - 2rem)',
      width: 'calc(100% - 2rem)',
      border: '1px solid var(--border-color)',
      borderRadius: 'var(--radius-lg)',
      boxShadow: 'var(--shadow-md)',
      background: 'var(--bg-card)',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      <div className="wizard-header" style={{
        padding: '1rem 1.5rem',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexShrink: 0
      }}>
        <span className="wizard-header-title">Nueva Liquidación</span>
        <button className="wizard-close-btn" onClick={() => navigate('/liquidaciones')} title="Volver">
          <X size={20} />
        </button>
      </div>

          {isEdicion ? (
            <>
              <LiquidacionToolbar
                tipo={data.tipo}
                tipo_destino={data.tipo_destino}
                cliente={data.cliente}
                proveedor={data.proveedor}
                chofer={data.chofer}
                fecha_emision={data.fecha_emision}
                onTipoChange={handleTipoChange}
                onEntityPick={handleEntityPick}
                onEntityClear={handleEntityClear}
                onFechaChange={handleFechaChange}
              />

          <div className="wizard-content" style={{
            padding: '1.5rem',
            flex: '1',
            overflow: 'auto',
            minHeight: 0
          }}>
            {fetchError && <div className="wizard-fetch-error" role="alert">{fetchError}</div>}
            <LiquidacionSelectionGrid
              columns={columns}
              rows={rows}
              rowKey="id"
              selectedIds={selectedIds}
              onSelectionChange={handleSelectionChange}
              loading={loading}
              hideToolbar={true}
            />

            {selectedIds.length > 0 && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: 'var(--color-success-bg)', borderRadius: 'var(--radius-md)', color: 'var(--color-success-text)' }}>
                <strong>{selectedIds.length} viajes seleccionados</strong> — Subtotal: {formatCurrency(subtotal, { showSymbol: true })}
              </div>
            )}
          </div>
        </>
        ) : (
        <LiquidacionPreview
          data={{
            ...data,
            tipo_destino: data.tipo_destino,
            updateData: (patch) => setData(prev => ({ ...prev, ...patch })),
          }}
          error={error}
        />
      )}

      <div className="wizard-footer" style={{
        padding: '1rem 1.5rem',
        borderTop: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'flex-end',
        gap: '0.5rem',
        background: 'var(--bg-secondary)',
        flexShrink: 0
      }}>
        {isEdicion ? (
          <button
            type="button"
            className={`wizard-btn ${hasDestinatario && selectedIds.length > 0 ? 'wizard-btn-primary' : 'wizard-btn-outline'}`}
            onClick={goToPreview}
            disabled={loading || !hasDestinatario || selectedIds.length === 0}
          >
            {'Vista previa >'}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="wizard-btn wizard-btn-outline"
              onClick={goToEdicion}
              disabled={loading}
            >
              <ChevronLeft size={16} /> Editar
            </button>
            <button
              type="button"
              className="wizard-btn wizard-btn-outline"
              onClick={handleSaveBorrador}
              disabled={loading || selectedIds.length === 0}
            >
              <Save size={16} /> Guardar Borrador
            </button>
            <button
              type="button"
              className="wizard-btn wizard-btn-primary"
              onClick={handleCrear}
              disabled={loading || selectedIds.length === 0}
            >
              <FileText size={16} /> Crear Liquidación
            </button>
          </>
        )}
      </div>

      {lastAction && <StateBar key={Date.now()} count={1} singular="liquidación" plural="liquidaciones" saveState={saveState} errors={error ? { _global: error } : {}} rows={[]} lastAction={lastAction} />}

      <EntityPickerModal
        tipo={data.tipo}
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSelect={handleEntitySelect}
      />
    </div>
  );
}