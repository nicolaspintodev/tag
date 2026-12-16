import { useEffect, useState, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Plus, Trash2, FileText } from 'lucide-react';
import { viajes } from '../../api/resources';
import Button from '../ui/Button';
import Input from '../ui/Input';

const LIQUIDACION_PROCESOS = [
  { tipo: 'cliente', label: 'Cliente Liquidado', icon: FileText },
  { tipo: 'proveedor', label: 'Proveedor Liquidado', icon: FileText },
  { tipo: 'chofer', label: 'Chofer Liquidado', icon: FileText },
];

const getLiquidacionNumero = (viaje, tipo) => {
  if (!viaje.liquidaciones) return null;
  const liq = viaje.liquidaciones.find(l => l.tipo === tipo && l.numero);
  return liq?.numero ?? null;
};

const getFacturaNumero = (viaje) => {
  if (!viaje.liquidaciones) return null;
  const liq = viaje.liquidaciones.find(l => l.tipo === 'cliente' && l.factura?.numero);
  return liq?.factura?.numero ?? null;
};

const SistemaRow = ({ label, numero, completo }) => (
  <tr className="doc-row sistema-row">
    <td className="drag-cell">
      <span className="drag-handle-disabled" aria-hidden="true">⋮⋮</span>
    </td>
    <td className="nombre-cell">
      <span className={`doc-badge ${completo ? 'completo' : 'pendiente'}`}>
        {completo ? '✓' : '⏳'}
      </span>
      <span className="doc-nombre">{label}</span>
    </td>
    <td className="numero-cell mono">{numero ?? '—'}</td>
    <td className="acciones-cell">
      <span className="sistema-tag">Sistema</span>
    </td>
  </tr>
);

const ManualRow = ({
  doc,
  isEditing,
  editingNombre,
  editingNumero,
  setEditingNombre,
  setEditingNumero,
  onEdit,
  onSave,
  onCancel,
  onDelete,
}) => {
  const {
    setNodeRef,
    attributes,
    listeners,
    isDragging,
  } = useSortable({ id: doc.id });
  const style = CSS.Transform.toString(attributes.style?.transform);
  const transition = attributes.style?.transition;
  const opacity = attributes.style?.opacity;

  return (
    <tr
      ref={setNodeRef}
      className={`doc-row manual-row ${isDragging ? 'dragging' : ''}`}
      style={{ transform: style, transition, opacity }}
    >
      <td className="drag-cell">
        <button
          {...listeners}
          className="drag-handle"
          aria-label="Reordenar documento"
          type="button"
        >
          <GripVertical size={16} aria-hidden="true" />
        </button>
      </td>
      <td className="nombre-cell">
        {isEditing ? (
          <Input
            value={editingNombre}
            onChange={e => setEditingNombre(e.target.value)}
            onBlur={onSave}
            onKeyDown={e => e.key === 'Enter' && onSave()}
            placeholder="Nombre"
            size="sm"
          />
        ) : (
          <span onClick={onEdit}>{doc.nombre}</span>
        )}
      </td>
      <td className="numero-cell mono">
        {isEditing ? (
          <Input
            value={editingNumero}
            onChange={e => setEditingNumero(e.target.value)}
            onBlur={onSave}
            onKeyDown={e => e.key === 'Enter' && onSave()}
            placeholder="Número"
            size="sm"
          />
        ) : (
          <span onClick={onEdit}>{doc.numero}</span>
        )}
      </td>
      <td className="acciones-cell">
        {isEditing ? (
          <>
            <button className="btn-icon" onClick={onSave} aria-label="Guardar" title="Guardar">✓</button>
            <button className="btn-icon" onClick={onCancel} aria-label="Cancelar" title="Cancelar">✕</button>
          </>
        ) : (
          <button className="btn-icon danger" onClick={onDelete} aria-label="Eliminar" title="Eliminar">
            <Trash2 size={14} />
          </button>
        )}
      </td>
    </tr>
  );
};

const AddRow = ({ onAdd, disabled, viajeGuardado }) => (
  <tr className="doc-row add-row">
    <td colSpan={4}>
      <Button
        variant="outline"
        size="sm"
        onClick={onAdd}
        disabled={disabled}
        className="add-doc-btn"
      >
        <Plus size={14} />
        {viajeGuardado ? 'Agregar documento' : 'Guardá el viaje para agregar documentos'}
      </Button>
    </td>
  </tr>
);

const EmptyState = ({ viajeGuardado }) => (
  <tr className="doc-row empty-row">
    <td colSpan={4} className="empty-state">
      {viajeGuardado ? (
        <span>No hay documentos. Agregá el primero.</span>
      ) : (
        <span>Guardá el viaje para poder agregar documentos.</span>
      )}
    </td>
  </tr>
);

export default function DocumentosViajeSection({ viaje, onDocumentosChange }) {
  const [manualDocs, setManualDocs] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [editingNombre, setEditingNombre] = useState('');
  const [editingNumero, setEditingNumero] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const viajeGuardado = viaje?.id && !String(viaje.id).startsWith('new-');

  const loadDocs = useCallback(async () => {
    if (!viajeGuardado) {
      setManualDocs([]);
      return;
    }
    try {
      const docs = await viajes.documentos(viaje.id);
      setManualDocs(docs || []);
    } catch (err) {
      console.error('Error cargando documentos:', err);
      setManualDocs([]);
    }
  }, [viajeGuardado, viaje?.id]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  useEffect(() => {
    if (onDocumentosChange) {
      onDocumentosChange(manualDocs);
    }
  }, [manualDocs, onDocumentosChange]);

  const handleEdit = (doc) => {
    setEditingId(doc.id);
    setEditingNombre(doc.nombre);
    setEditingNumero(doc.numero);
  };

  const handleSave = async (doc) => {
    if (!editingNombre.trim() || !editingNumero.trim()) {
      setError('Nombre y número son obligatorios');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await viajes.updateDocumento(doc.id, {
        nombre: editingNombre.trim(),
        numero: editingNumero.trim(),
      });
      setManualDocs(prev => prev.map(d => d.id === doc.id ? { ...d, nombre: editingNombre.trim(), numero: editingNumero.trim() } : d));
      setEditingId(null);
    } catch (err) {
      setError(err.message || 'Error al guardar');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditingId(null);
    setEditingNombre('');
    setEditingNumero('');
    setError('');
  };

  const handleDelete = async (doc) => {
    if (!window.confirm('¿Eliminar este documento?')) return;
    setSaving(true);
    try {
      await viajes.deleteDocumento(doc.id);
      setManualDocs(prev => prev.filter(d => d.id !== doc.id));
    } catch (err) {
      setError(err.message || 'Error al eliminar');
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async () => {
    if (!viajeGuardado) return;
    setSaving(true);
    setError('');
    try {
      const newDoc = await viajes.createDocumento(viaje.id, {
        nombre: 'Nuevo documento',
        numero: '',
      });
      setManualDocs(prev => [...prev, newDoc]);
      setEditingId(newDoc.id);
      setEditingNombre(newDoc.nombre);
      setEditingNumero(newDoc.numero);
    } catch (err) {
      setError(err.message || 'Error al crear');
    } finally {
      setSaving(false);
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = manualDocs.findIndex(d => d.id === active.id);
    const newIndex = manualDocs.findIndex(d => d.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const newOrder = arrayMove(manualDocs, oldIndex, newIndex);
    setManualDocs(newOrder);

    try {
      await viajes.reorderDocumentos(viaje.id, newOrder.map((d, i) => ({ id: d.id, orden: i })));
    } catch (err) {
      setError(err.message || 'Error al reordenar');
      loadDocs();
    }
  };

  const sistemaRows = LIQUIDACION_PROCESOS
    .filter(({ tipo }) => tipo !== 'proveedor' || Boolean(viaje?.proveedor_id || viaje?.proveedor))
    .map(({ tipo, label }) => {
      const numero = getLiquidacionNumero(viaje, tipo);
      const completo = Boolean(numero);
      return (
        <SistemaRow
          key={tipo}
          label={label}
          numero={numero}
          completo={completo}
        />
      );
    });

  const facturaNumero = getFacturaNumero(viaje);
  const facturaCompleto = Boolean(facturaNumero);
  const facturaRow = (
    <SistemaRow
      key="facturado"
      label="Facturado"
      numero={facturaNumero}
      completo={facturaCompleto}
    />
  );

  return (
    <div className="documentos-viaje-section">
      {error && <div className="doc-error">{error}</div>}
      <div className="doc-table-wrap">
        <table className="doc-table">
          <thead>
            <tr>
              <th className="drag-col" style={{ width: '40px' }} />
              <th>Nombre</th>
              <th className="mono" style={{ width: '180px' }}>Número</th>
              <th className="acciones-col" style={{ width: '80px' }} />
            </tr>
          </thead>
          <tbody>
            {sistemaRows}
            {facturaRow}
            {manualDocs.length > 0 ? (
              <SortableContext
                items={manualDocs.map(d => d.id)}
                strategy={verticalListSortingStrategy}
              >
                {manualDocs.map((doc) => (
                  <ManualRow
                    key={doc.id}
                    doc={doc}
                    isEditing={editingId === doc.id}
                    editingNombre={editingNombre}
                    editingNumero={editingNumero}
                    setEditingNombre={setEditingNombre}
                    setEditingNumero={setEditingNumero}
                    onEdit={() => handleEdit(doc)}
                    onSave={() => handleSave(doc)}
                    onCancel={handleCancel}
                    onDelete={() => handleDelete(doc)}
                  />
                ))}
                <AddRow onAdd={handleAdd} disabled={!viajeGuardado || saving} viajeGuardado={viajeGuardado} />
              </SortableContext>
            ) : (
              <EmptyState viajeGuardado={viajeGuardado} />
            )}
          </tbody>
        </table>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        {manualDocs.length > 0 && null}
      </DndContext>
    </div>
  );
}