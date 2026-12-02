// src/components/Rollouts/RolloutManager.tsx
import React, { useState } from 'react';
import { 
  ClipboardList, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Plus, 
  Trash2, 
  Printer, 
  FileDown, 
  Search, 
  Filter, 
  RefreshCw, 
  ArrowRight, 
  Check, 
  X, 
  Truck, 
  User, 
  Layers,
  ChevronRight,
  Sparkles,
  Info
} from 'lucide-react';
import { ChangeOrder, Vehicle, VehicleGroup, Item } from '../../types';
import { StorageService } from '../../services/storageService';
import { PdfReportService } from '../../services/pdfReportService';

interface RolloutManagerProps {
  changeOrders: ChangeOrder[];
  vehicles: Vehicle[];
  vehicleGroups: VehicleGroup[];
  items: Item[];
  storageService: StorageService;
}

export const RolloutManager: React.FC<RolloutManagerProps> = ({
  changeOrders,
  vehicles,
  vehicleGroups,
  items,
  storageService,
}) => {
  const [selectedOrderId, setSelectedOrderId] = useState<string>(changeOrders[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [onlyOpenVehicles, setOnlyOpenVehicles] = useState(false);

  // New manual ChangeOrder modal
  const [isNewOrderModalOpen, setIsNewOrderModalOpen] = useState(false);
  const [newOrderData, setNewOrderData] = useState<{
    title: string;
    description: string;
    createdBy: string;
    targetType: 'GROUP' | 'VEHICLE';
    targetId: string;
    action: 'ADD' | 'REMOVE' | 'REPLACE' | 'QUANTITY';
    location: string;
    oldItemId: string;
    newItemId: string;
    quantity: number;
    notes: string;
  }>({
    title: '',
    description: '',
    createdBy: '',
    targetType: vehicleGroups.length > 0 ? 'GROUP' : 'VEHICLE',
    targetId: vehicleGroups[0]?.id || vehicles[0]?.id || '',
    action: 'REPLACE',
    location: 'Geräteraum G1',
    oldItemId: items[0]?.id || '',
    newItemId: items[1]?.id || '',
    quantity: 1,
    notes: '',
  });

  const selectedOrder = changeOrders.find(o => o.id === selectedOrderId) || changeOrders[0];

  const filteredOrders = changeOrders.filter(order => {
    const matchesSearch = order.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.sourceName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.changes.some(c => 
        c.targetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.oldItemName && c.oldItemName.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (c.newItemName && c.newItemName.toLowerCase().includes(searchTerm.toLowerCase()))
      );

    if (!matchesSearch) return false;
    if (statusFilter === 'ALL') return true;
    return order.status === statusFilter;
  });

  const handleExportPdf = (order: ChangeOrder) => {
    const doc = PdfReportService.generateRolloutChecklistReport(order);
    const sanitizedTitle = order.title.replace(/[^a-zA-Z0-9_-]/g, '_').substring(0, 30);
    doc.save(`Checkliste_ModuPlan_${sanitizedTitle}.pdf`);
  };

  const handlePrintPdf = (order: ChangeOrder) => {
    const doc = PdfReportService.generateRolloutChecklistReport(order);
    doc.autoPrint();
    const blobUrl = doc.output('bloburl');
    window.open(blobUrl, '_blank');
  };

  const handleToggleVehicleStatus = (orderId: string, vehicleId: string, currentStatus: boolean, defaultName: string = 'Wachpersonal') => {
    storageService.updateVehicleRolloutStatus(
      orderId,
      vehicleId,
      !currentStatus,
      !currentStatus ? defaultName : undefined
    );
  };

  const handleUpdateVehicleSignee = (orderId: string, vehicleId: string, name: string, isCompleted: boolean) => {
    storageService.updateVehicleRolloutStatus(
      orderId,
      vehicleId,
      isCompleted,
      name
    );
  };

  const handleUpdateVehicleNotes = (orderId: string, vehicleId: string, notes: string, isCompleted: boolean, signee?: string) => {
    storageService.updateVehicleRolloutStatus(
      orderId,
      vehicleId,
      isCompleted,
      signee,
      notes
    );
  };

  const handleMarkAllVehicles = (order: ChangeOrder, completed: boolean) => {
    order.vehicleStatuses.forEach(vs => {
      storageService.updateVehicleRolloutStatus(
        order.id,
        vs.vehicleId,
        completed,
        completed ? 'Wachleiter / Sammelquittung' : undefined
      );
    });
  };

  const handleDeleteOrder = (order: ChangeOrder) => {
    if (confirm(`Änderungsauftrag "${order.title}" wirklich löschen?`)) {
      storageService.deleteChangeOrder(order.id);
      const remaining = changeOrders.filter(o => o.id !== order.id);
      if (remaining.length > 0) setSelectedOrderId(remaining[0].id);
    }
  };

  const handleCreateManualOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrderData.title.trim()) return;

    let affectedVehicles: Vehicle[] = [];
    let sourceName = '';

    if (newOrderData.targetType === 'GROUP') {
      const group = vehicleGroups.find(g => g.id === newOrderData.targetId);
      sourceName = group ? `Gruppe: ${group.name}` : 'Fahrzeuggruppe';
      affectedVehicles = vehicles.filter(v => v.groupId === newOrderData.targetId);
      if (affectedVehicles.length === 0) affectedVehicles = vehicles;
    } else {
      const veh = vehicles.find(v => v.id === newOrderData.targetId);
      sourceName = veh ? veh.callSign : 'Einzelfahrzeug';
      affectedVehicles = veh ? [veh] : vehicles.slice(0, 1);
    }

    const oldItem = items.find(i => i.id === newOrderData.oldItemId);
    const newItem = items.find(i => i.id === newOrderData.newItemId);

    const changeOrder: ChangeOrder = {
      id: 'co-' + Date.now(),
      title: newOrderData.title.trim(),
      description: newOrderData.description.trim(),
      createdAt: new Date().toISOString(),
      createdBy: newOrderData.createdBy.trim() || 'Wachleitung',
      status: 'OPEN',
      sourceType: newOrderData.targetType,
      sourceId: newOrderData.targetId,
      sourceName,
      changes: [
        {
          id: 'ci-' + Date.now(),
          action: newOrderData.action,
          location: newOrderData.location.trim(),
          targetName: newOrderData.action === 'REPLACE' ? (newItem?.name || 'Neuer Artikel') : (newOrderData.action === 'REMOVE' ? (oldItem?.name || 'Artikel') : (newItem?.name || 'Artikel')),
          oldItemName: oldItem?.name,
          newItemName: newItem?.name,
          oldQuantity: newOrderData.action === 'REPLACE' || newOrderData.action === 'REMOVE' ? newOrderData.quantity : undefined,
          newQuantity: newOrderData.action === 'REPLACE' || newOrderData.action === 'ADD' ? newOrderData.quantity : undefined,
          unit: newItem?.unit || oldItem?.unit || 'Stk',
          notes: newOrderData.notes.trim() || undefined,
        }
      ],
      vehicleStatuses: affectedVehicles.map(v => ({
        vehicleId: v.id,
        callSign: v.callSign,
        licensePlate: v.licensePlate,
        station: v.station,
        isCompleted: false,
      }))
    };

    storageService.saveChangeOrder(changeOrder);
    setSelectedOrderId(changeOrder.id);
    setIsNewOrderModalOpen(false);
  };

  const getActionBadge = (action: ChangeOrder['changes'][0]['action']) => {
    switch (action) {
      case 'REPLACE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <RefreshCw className="h-3 w-3 text-amber-600 animate-spin-reverse" />
            Artikel austauschen
          </span>
        );
      case 'REMOVE':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-rose-50 text-rose-800 border border-rose-200">
            <X className="h-3 w-3 text-rose-600" />
            Artikel entfernen
          </span>
        );
      case 'ADD':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Plus className="h-3 w-3 text-emerald-600" />
            Artikel hinzufügen
          </span>
        );
      case 'QUANTITY':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200">
            <Layers className="h-3 w-3 text-blue-600" />
            Menge ändern
          </span>
        );
    }
  };

  return (
    <div className="flex-1 flex h-full overflow-hidden bg-slate-100">
      
      {/* LEFT SIDEBAR: Change Orders List */}
      <aside className="w-80 sm:w-96 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-xs z-10">
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-orange-50 text-orange-600 border border-orange-200">
                <ClipboardList className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-bold text-sm text-slate-900 leading-tight">Änderungen & Checklisten</h2>
                <p className="text-[11px] text-slate-500 font-medium">Rollout-Aufträge für Flotte</p>
              </div>
            </div>

            <button
              onClick={() => setIsNewOrderModalOpen(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              title="Neuen manuellen Änderungsauftrag anlegen"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Neu</span>
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Änderung, Artikel oder Fahrzeug suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:bg-white text-slate-800 placeholder-slate-400"
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="flex gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 text-[11px] font-semibold">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`flex-1 py-1 rounded-md transition-all ${
                statusFilter === 'ALL' ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Alle ({changeOrders.length})
            </button>
            <button
              onClick={() => setStatusFilter('IN_PROGRESS')}
              className={`flex-1 py-1 rounded-md transition-all ${
                statusFilter === 'IN_PROGRESS' ? 'bg-white text-orange-700 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Aktiv
            </button>
            <button
              onClick={() => setStatusFilter('COMPLETED')}
              className={`flex-1 py-1 rounded-md transition-all ${
                statusFilter === 'COMPLETED' ? 'bg-white text-emerald-700 shadow-xs font-bold' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Erledigt
            </button>
          </div>
        </div>

        {/* Orders List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
          {filteredOrders.length === 0 ? (
            <div className="text-center py-12 px-4">
              <ClipboardList className="h-10 w-10 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-600">Keine Änderungsaufträge gefunden</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Änderungen an gesperrten Beladeplänen erzeugen automatisch Checklisten.
              </p>
            </div>
          ) : (
            filteredOrders.map(order => {
              const completedCount = order.vehicleStatuses.filter(v => v.isCompleted).length;
              const totalCount = order.vehicleStatuses.length;
              const percent = Math.round((completedCount / (totalCount || 1)) * 100);
              const isSelected = order.id === selectedOrder?.id;

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrderId(order.id)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50/70 border-orange-300 shadow-xs'
                      : 'bg-white hover:bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`text-xs font-bold leading-snug line-clamp-2 ${isSelected ? 'text-orange-950' : 'text-slate-900'}`}>
                      {order.title}
                    </h3>
                    {order.status === 'COMPLETED' ? (
                      <span className="shrink-0 p-1 rounded-full bg-emerald-100 text-emerald-700" title="Vollständig umgesetzt">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                    ) : (
                      <span className="shrink-0 p-1 rounded-full bg-orange-100 text-orange-700" title="In Umsetzung">
                        <Clock className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span className="truncate max-w-[170px]">{order.sourceName}</span>
                    <span>{new Date(order.createdAt).toLocaleDateString('de-DE')}</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-600 mb-1">
                      <span>Fahrzeuge: {completedCount}/{totalCount}</span>
                      <span>{percent}%</span>
                    </div>
                    <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          percent === 100 ? 'bg-emerald-500' : 'bg-orange-500'
                        }`}
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Lock Explanatory Note */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
          <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
          <p>
            <strong>Tipp:</strong> Im Fahrzeugplaner kannst du Beladepläne <strong>sperren</strong> 🔒. Jede spätere Artikeländerung erzeugt direkt hier eine Umsetzungsliste.
          </p>
        </div>
      </aside>

      {/* RIGHT MAIN AREA: Selected Order Details & Interactive Checklist */}
      {selectedOrder ? (
        <main className="flex-1 flex flex-col h-full overflow-hidden">
          
          {/* Top Bar of Selected Order */}
          <div className="p-4 sm:p-6 bg-white border-b border-slate-200 shadow-2xs shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                    {selectedOrder.sourceName}
                  </span>
                  {selectedOrder.status === 'COMPLETED' ? (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3" /> Vollständig umgesetzt
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-orange-100 text-orange-800 border border-orange-200 flex items-center gap-1">
                      <Clock className="h-3 w-3" /> In Umsetzung ({selectedOrder.vehicleStatuses.filter(v => v.isCompleted).length}/{selectedOrder.vehicleStatuses.length})
                    </span>
                  )}
                  <span className="text-[11px] text-slate-400">
                    Erstellt am {new Date(selectedOrder.createdAt).toLocaleString('de-DE')} von {selectedOrder.createdBy || 'Wachleitung'}
                  </span>
                </div>

                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  {selectedOrder.title}
                </h1>

                {selectedOrder.description && (
                  <p className="text-xs text-slate-600 font-medium max-w-3xl">
                    {selectedOrder.description}
                  </p>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handlePrintPdf(selectedOrder)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 transition-colors cursor-pointer"
                  title="Direkt drucken"
                >
                  <Printer className="h-4 w-4 text-slate-600" />
                  <span>Drucken</span>
                </button>

                <button
                  onClick={() => handleExportPdf(selectedOrder)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
                  title="Als PDF herunterladen"
                >
                  <FileDown className="h-4 w-4" />
                  <span>PDF-Checkliste</span>
                </button>

                <button
                  onClick={() => handleDeleteOrder(selectedOrder)}
                  className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 transition-colors cursor-pointer"
                  title="Änderungsauftrag löschen"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            
            {/* 1. SECTION: ÄNDERUNGSDETAILS / WAS IST ZU TUN */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-orange-600" />
                1. Beladungsanweisung (Konkrete Maßnahmen auf den Fahrzeugen)
              </h2>

              <div className="space-y-3">
                {selectedOrder.changes.map(ch => (
                  <div key={ch.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        {getActionBadge(ch.action)}
                        <span className="text-xs font-bold text-slate-800 bg-white px-2 py-0.5 rounded border border-slate-200">
                          Ort: {ch.location}
                        </span>
                      </div>

                      {/* Detail Text */}
                      {ch.action === 'REPLACE' && (
                        <div className="flex items-center gap-2 text-xs text-slate-700 font-medium flex-wrap">
                          <span className="line-through text-slate-400">{ch.oldItemName || 'Bisheriger Artikel'}</span>
                          <ArrowRight className="h-3.5 w-3.5 text-orange-600 shrink-0" />
                          <span className="font-bold text-slate-900 bg-orange-50 px-1.5 py-0.5 rounded text-orange-950 border border-orange-200">
                            {ch.newItemName || ch.targetName} ({ch.newQuantity || 1} {ch.unit || 'Stk'})
                          </span>
                        </div>
                      )}

                      {ch.action === 'REMOVE' && (
                        <p className="text-xs text-rose-900 font-medium">
                          Entfernen / Entnahme: <strong className="font-bold">{ch.targetName}</strong> ({ch.oldQuantity || 1} {ch.unit || 'Stk'})
                        </p>
                      )}

                      {ch.action === 'ADD' && (
                        <p className="text-xs text-emerald-900 font-medium">
                          Neu einrüsten: <strong className="font-bold">{ch.newItemName || ch.targetName}</strong> ({ch.newQuantity || 1} {ch.unit || 'Stk'})
                        </p>
                      )}

                      {ch.action === 'QUANTITY' && (
                        <p className="text-xs text-blue-900 font-medium">
                          Menge anpassen für <strong>{ch.targetName}</strong>: von {ch.oldQuantity || 0} auf {ch.newQuantity || 0} {ch.unit || 'Stk'}
                        </p>
                      )}

                      {ch.notes && (
                        <p className="text-[11px] text-slate-500 italic">
                          Begründung / QM-Hinweis: {ch.notes}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 2. SECTION: INTERAKTIVE FAHRZEUG-CHECKLISTE */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                    <Truck className="h-4 w-4 text-red-600" />
                    2. Fahrzeug-Checkliste ({selectedOrder.vehicleStatuses.length} Fahrzeuge)
                  </h2>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Hake hier digital ab, sobald die Beladung auf dem jeweiligen Fahrzeug umgerüstet wurde.
                  </p>
                </div>

                {/* Checklist Tools */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setOnlyOpenVehicles(!onlyOpenVehicles)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      onlyOpenVehicles
                        ? 'bg-orange-50 text-orange-800 border-orange-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {onlyOpenVehicles ? 'Alle Fahrzeuge zeigen' : 'Nur offene Fahrzeuge'}
                  </button>

                  <button
                    onClick={() => handleMarkAllVehicles(selectedOrder, true)}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Alle als erledigt
                  </button>
                </div>
              </div>

              {/* Vehicle Checklist Cards */}
              <div className="space-y-2.5">
                {selectedOrder.vehicleStatuses
                  .filter(vs => !onlyOpenVehicles || !vs.isCompleted)
                  .map(vs => (
                    <div
                      key={vs.vehicleId}
                      className={`p-3.5 rounded-xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-3 ${
                        vs.isCompleted
                          ? 'bg-emerald-50/40 border-emerald-200'
                          : 'bg-white hover:bg-slate-50/80 border-slate-200'
                      }`}
                    >
                      {/* Left: Checkbox + Vehicle Info */}
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleToggleVehicleStatus(selectedOrder.id, vs.vehicleId, vs.isCompleted)}
                          className={`h-6 w-6 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${
                            vs.isCompleted
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white border-slate-300 hover:border-orange-500 text-transparent'
                          }`}
                        >
                          <Check className="h-4 w-4 stroke-[3]" />
                        </button>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-sm text-slate-900">{vs.callSign}</span>
                            {vs.licensePlate && (
                              <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                {vs.licensePlate}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 font-medium">
                            {vs.station || 'Hauptwache'}
                          </span>
                        </div>
                      </div>

                      {/* Right: Signature / Paramedic info / Notes */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 text-xs">
                        {vs.isCompleted ? (
                          <div className="flex items-center gap-2 bg-emerald-100/60 px-3 py-1.5 rounded-lg border border-emerald-200 text-emerald-900 font-medium">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                            <span>
                              Umgesetzt von <strong>{vs.completedBy || 'Mitarbeiter'}</strong> {vs.completedAt ? `am ${new Date(vs.completedAt).toLocaleDateString('de-DE')} (${new Date(vs.completedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })})` : ''}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 w-full sm:w-auto">
                            <input
                              type="text"
                              placeholder="Name des Durchführenden..."
                              defaultValue={vs.completedBy || ''}
                              onBlur={(e) => handleUpdateVehicleSignee(selectedOrder.id, vs.vehicleId, e.target.value, vs.isCompleted)}
                              className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 text-slate-800"
                            />
                            <button
                              onClick={() => handleToggleVehicleStatus(selectedOrder.id, vs.vehicleId, vs.isCompleted)}
                              className="px-3 py-1 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-bold shrink-0 shadow-2xs transition-colors cursor-pointer"
                            >
                              Als erledigt abhaken
                            </button>
                          </div>
                        )}

                        <input
                          type="text"
                          placeholder="Notiz / Bemerkung..."
                          defaultValue={vs.notes || ''}
                          onBlur={(e) => handleUpdateVehicleNotes(selectedOrder.id, vs.vehicleId, e.target.value, vs.isCompleted, vs.completedBy)}
                          className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-orange-500 text-slate-700 w-full sm:w-44"
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </div>

          </div>
        </main>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
          <ClipboardList className="h-16 w-16 text-slate-300 mb-3" />
          <h2 className="text-base font-bold text-slate-800">Kein Änderungsauftrag ausgewählt</h2>
          <p className="text-xs text-slate-500 max-w-md mt-1">
            Wähle links einen Auftrag aus oder erstelle einen neuen, um Umsetzungs-Checklisten für die Flotte zu verwalten.
          </p>
        </div>
      )}

      {/* MODAL: Neuer manueller Änderungsauftrag */}
      {isNewOrderModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 mb-4">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-orange-50 text-orange-600 border border-orange-200">
                  <ClipboardList className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-base text-slate-900">Neuen Änderungsauftrag anlegen</h3>
              </div>
              <button
                onClick={() => setIsNewOrderModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManualOrder} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Titel des Auftrags / Betreff *
                </label>
                <input
                  type="text"
                  required
                  placeholder="z.B. Umstellung Chest Seal & Beatmungsfilter"
                  value={newOrderData.title}
                  onChange={(e) => setNewOrderData({ ...newOrderData, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:bg-white text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ziel / Geltungsbereich
                  </label>
                  <select
                    value={newOrderData.targetType}
                    onChange={(e) => setNewOrderData({ 
                      ...newOrderData, 
                      targetType: e.target.value as any,
                      targetId: e.target.value === 'GROUP' ? (vehicleGroups[0]?.id || '') : (vehicles[0]?.id || '')
                    })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                  >
                    <option value="GROUP">Ganze Fahrzeuggruppe</option>
                    <option value="VEHICLE">Einzelnes Fahrzeug</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {newOrderData.targetType === 'GROUP' ? 'Fahrzeuggruppe auswählen' : 'Fahrzeug auswählen'}
                  </label>
                  {newOrderData.targetType === 'GROUP' ? (
                    <select
                      value={newOrderData.targetId}
                      onChange={(e) => setNewOrderData({ ...newOrderData, targetId: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                    >
                      {vehicleGroups.map(g => (
                        <option key={g.id} value={g.id}>{g.name}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={newOrderData.targetId}
                      onChange={(e) => setNewOrderData({ ...newOrderData, targetId: e.target.value })}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                    >
                      {vehicles.map(v => (
                        <option key={v.id} value={v.id}>{v.callSign} ({v.vehicleType})</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Aktionsart
                  </label>
                  <select
                    value={newOrderData.action}
                    onChange={(e) => setNewOrderData({ ...newOrderData, action: e.target.value as any })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900 font-bold"
                  >
                    <option value="REPLACE">🔄 Artikel austauschen</option>
                    <option value="REMOVE">❌ Artikel entfernen</option>
                    <option value="ADD">➕ Artikel neu hinzufügen</option>
                    <option value="QUANTITY">🔢 Menge ändern</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Ort / Fach / Behälter
                  </label>
                  <input
                    type="text"
                    value={newOrderData.location}
                    onChange={(e) => setNewOrderData({ ...newOrderData, location: e.target.value })}
                    placeholder="z.B. Geräteraum G1 -> PAX Notfallrucksack"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                  />
                </div>
              </div>

              {/* Item pickers based on action */}
              {(newOrderData.action === 'REPLACE' || newOrderData.action === 'REMOVE') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Bisheriger / Zu entfernender Artikel
                  </label>
                  <select
                    value={newOrderData.oldItemId}
                    onChange={(e) => setNewOrderData({ ...newOrderData, oldItemId: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                  >
                    {items.map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                    ))}
                  </select>
                </div>
              )}

              {(newOrderData.action === 'REPLACE' || newOrderData.action === 'ADD') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Neuer / Hinzuzufügender Artikel
                  </label>
                  <select
                    value={newOrderData.newItemId}
                    onChange={(e) => setNewOrderData({ ...newOrderData, newItemId: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                  >
                    {items.map(i => (
                      <option key={i.id} value={i.id}>{i.name} ({i.unit})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Stückzahl / Menge
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={newOrderData.quantity}
                    onChange={(e) => setNewOrderData({ ...newOrderData, quantity: Number(e.target.value) || 1 })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Erstellt durch (Name / Rolle)
                  </label>
                  <input
                    type="text"
                    value={newOrderData.createdBy}
                    onChange={(e) => setNewOrderData({ ...newOrderData, createdBy: e.target.value })}
                    placeholder="z.B. M. Weber (Wachleiter)"
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Begründung / QM-Hinweis für die Wachen
                </label>
                <textarea
                  rows={2}
                  value={newOrderData.description}
                  onChange={(e) => setNewOrderData({ ...newOrderData, description: e.target.value })}
                  placeholder="z.B. Umstellung gemäß Ärztlichem Leiter Beschluss 03/2026..."
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-orange-500 text-slate-900"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewOrderModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-lg shadow-sm"
                >
                  Änderungsauftrag erstellen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
