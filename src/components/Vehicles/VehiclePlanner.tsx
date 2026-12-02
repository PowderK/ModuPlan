// src/components/Vehicles/VehiclePlanner.tsx
import React, { useState, useRef } from 'react';
import { 
  Truck, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  Search, 
  Package, 
  Layers, 
  Briefcase, 
  ChevronRight, 
  FolderPlus,
  FileDown,
  MapPin,
  Camera,
  Image as ImageIcon,
  X,
  AlertCircle,
  Lock,
  Unlock,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  ClipboardList,
  Check,
  Users,
  CheckCircle2,
  Wind
} from 'lucide-react';
import { Vehicle, VehicleCompartment, Backpack, ModulePouch, Item, VehicleGroup, ContainerType } from '../../types';
import { StorageService } from '../../services/storageService';

interface VehiclePlannerProps {
  vehicles: Vehicle[];
  backpacks: Backpack[];
  pouches: ModulePouch[];
  items: Item[];
  vehicleGroups?: VehicleGroup[];
  storageService: StorageService;
  onOpenPdfReport: (vehicleId: string) => void;
  onOpenRolloutTab?: () => void;
  isAddingNewVehicle?: boolean;
  onCloseNewVehicleModal?: () => void;
}

export const VehiclePlanner: React.FC<VehiclePlannerProps> = ({
  vehicles,
  backpacks,
  pouches,
  items,
  vehicleGroups = [],
  storageService,
  onOpenPdfReport,
  onOpenRolloutTab,
  isAddingNewVehicle,
  onCloseNewVehicleModal,
}) => {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(vehicles[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGroupFilter, setSelectedGroupFilter] = useState<string>('ALL');
  const [activeSectionFilter, setActiveSectionFilter] = useState<string>('ALL');

  // New / Edit Vehicle Modal
  const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Partial<Vehicle> | null>(null);

  // Vehicle Groups Manager Modal
  const [isGroupManagerOpen, setIsGroupManagerOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');

  // Sync Group Modal
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  // Lock / Unlock Confirmation Modal
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [lockSigneeName, setLockSigneeName] = useState('Wachleitung / Desinfektor');

  // Article Swap Modal
  const [swapModal, setSwapModal] = useState<{
    compartmentId: string;
    vciId: string;
    currentItemId: string;
    currentQuantity: number;
    location: string;
  } | null>(null);
  const [replacementItemId, setReplacementItemId] = useState<string>('');
  const [swapNotes, setSwapNotes] = useState<string>('Standard-Umstellung Beladeplan');
  const [swapApplyToGroup, setSwapApplyToGroup] = useState<boolean>(true);

  // New Compartment Modal
  const [isNewCompartmentOpen, setIsNewCompartmentOpen] = useState(false);
  const [newCompData, setNewCompData] = useState({ name: '', section: 'Außenfächer', imagePath: '' });

  // Quick-Add Drawer / Modal for compartment
  const [quickAddModal, setQuickAddModal] = useState<{
    compartmentId: string;
    tab: 'ITEMS' | 'POUCHES' | 'BACKPACKS';
  } | null>(null);

  const [quickPickerSearch, setQuickPickerSearch] = useState('');
  const [quickAddQuantity, setQuickAddQuantity] = useState(1);
  const [quickAddNotes, setQuickAddNotes] = useState('');

  // Compartment image upload
  const [activeUploadCompId, setActiveUploadCompId] = useState<string | null>(null);
  const compFileInputRef = useRef<HTMLInputElement>(null);
  const newCompFileInputRef = useRef<HTMLInputElement>(null);

  const selectedVehicle = vehicles.find(v => v.id === selectedVehicleId) || vehicles[0];

  const itemMap = new Map<string, Item>(items.map(i => [i.id, i]));
  const pouchMap = new Map<string, ModulePouch>(pouches.map(p => [p.id, p]));
  const backpackMap = new Map<string, Backpack>(backpacks.map(b => [b.id, b]));
  const groupMap = new Map<string, VehicleGroup>(vehicleGroups.map(g => [g.id, g]));

  React.useEffect(() => {
    if (isAddingNewVehicle) {
      handleOpenAddVehicle();
    }
  }, [isAddingNewVehicle]);

  // Active rollouts for selected vehicle / group
  const dbChangeOrders = storageService.getChangeOrders();
  const activeRollouts = dbChangeOrders.filter(co => 
    co.status !== 'COMPLETED' && 
    (co.vehicleStatuses.some(vs => vs.vehicleId === selectedVehicle?.id && !vs.isCompleted) ||
     co.sourceId === selectedVehicle?.groupId)
  );

  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch = v.callSign.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.vehicleType.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (v.licensePlate && v.licensePlate.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (v.station && v.station.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    if (selectedGroupFilter === 'ALL') return true;
    if (selectedGroupFilter === 'NONE') return !v.groupId;
    return v.groupId === selectedGroupFilter;
  });

  const sections = Array.from(
    new Set(selectedVehicle?.compartments.map(c => c.section || 'Allgemein') || [])
  );

  const displayedCompartments = selectedVehicle?.compartments.filter(c => {
    if (activeSectionFilter === 'ALL') return true;
    return (c.section || 'Allgemein') === activeSectionFilter;
  }) || [];

  const handleOpenAddVehicle = () => {
    setEditingVehicle({
      id: 'veh-' + Date.now(),
      callSign: '',
      vehicleType: 'Rettungswagen (RTW)',
      licensePlate: '',
      station: 'Hauptwache',
      description: '',
      groupId: vehicleGroups[0]?.id || undefined,
      isLocked: false,
      compartments: [
        { id: 'vc-' + Date.now() + '-1', name: 'Geräteraum G1 (Außen links)', section: 'Außenfächer', sortOrder: 0, items: [], pouches: [], backpacks: [] },
        { id: 'vc-' + Date.now() + '-2', name: 'Geräteraum G2 (Außen rechts)', section: 'Außenfächer', sortOrder: 1, items: [], pouches: [], backpacks: [] },
        { id: 'vc-' + Date.now() + '-3', name: 'Patientenraum Schrankwand B', section: 'Patientenraum', sortOrder: 2, items: [], pouches: [], backpacks: [] },
      ]
    });
    setIsVehicleModalOpen(true);
  };

  const handleOpenEditVehicle = (veh: Vehicle) => {
    setEditingVehicle({ ...veh });
    setIsVehicleModalOpen(true);
  };

  const handleSaveVehicleMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle?.callSign?.trim()) return;

    storageService.saveVehicle(editingVehicle as Vehicle);
    setIsVehicleModalOpen(false);
    if (editingVehicle.id) {
      setSelectedVehicleId(editingVehicle.id);
    }
    if (onCloseNewVehicleModal) onCloseNewVehicleModal();
  };

  const handleDeleteVehicle = (veh: Vehicle) => {
    if (confirm(`Fahrzeug "${veh.callSign}" wirklich löschen?`)) {
      storageService.deleteVehicle(veh.id);
      const remaining = vehicles.filter(v => v.id !== veh.id);
      if (remaining.length > 0) setSelectedVehicleId(remaining[0].id);
    }
  };

  const handleToggleLock = () => {
    if (!selectedVehicle) return;
    const newLockState = !selectedVehicle.isLocked;
    storageService.toggleVehicleLock(selectedVehicle.id, newLockState, lockSigneeName);
    setIsLockModalOpen(false);
  };

  const handleAddCompartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle || !newCompData.name.trim()) return;

    const newComp: VehicleCompartment = {
      id: 'vc-' + Date.now(),
      name: newCompData.name.trim(),
      section: newCompData.section.trim(),
      imagePath: newCompData.imagePath || undefined,
      sortOrder: selectedVehicle.compartments.length,
      items: [],
      pouches: [],
      backpacks: [],
    };

    const updated = {
      ...selectedVehicle,
      compartments: [...selectedVehicle.compartments, newComp],
    };

    storageService.saveVehicle(updated);
    setNewCompData({ name: '', section: 'Außenfächer', imagePath: '' });
    setIsNewCompartmentOpen(false);
  };

  const handleDeleteCompartment = (compIdx: number) => {
    if (!selectedVehicle) return;
    if (confirm('Dieses Fahrzeugfach samt allen verlasteten Gegenständen entfernen?')) {
      const updatedCompartments = selectedVehicle.compartments.filter((_, idx) => idx !== compIdx);
      storageService.saveVehicle({
        ...selectedVehicle,
        compartments: updatedCompartments,
      });
    }
  };

  // Image Upload helpers
  const triggerCompImageUpload = (compId: string) => {
    setActiveUploadCompId(compId);
    compFileInputRef.current?.click();
  };

  const handleCompImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUploadCompId || !selectedVehicle) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const updatedCompartments = selectedVehicle.compartments.map(comp => {
        if (comp.id === activeUploadCompId) {
          return { ...comp, imagePath: base64 };
        }
        return comp;
      });
      storageService.saveVehicle({ ...selectedVehicle, compartments: updatedCompartments });
      setActiveUploadCompId(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveCompImage = (compId: string) => {
    if (!selectedVehicle) return;
    const updatedCompartments = selectedVehicle.compartments.map(comp => {
      if (comp.id === compId) {
        const copy = { ...comp };
        delete copy.imagePath;
        return copy;
      }
      return comp;
    });
    storageService.saveVehicle({ ...selectedVehicle, compartments: updatedCompartments });
  };

  // Quick Add Item / Pouch / Backpack
  const handleAddAssignment = (id: string, type: 'ITEM' | 'POUCH' | 'BACKPACK') => {
    if (!selectedVehicle || !quickAddModal) return;

    const comp = selectedVehicle.compartments.find(c => c.id === quickAddModal.compartmentId);
    const locationName = `${selectedVehicle.callSign} -> ${comp?.name || 'Fach'}`;

    const updatedCompartments = selectedVehicle.compartments.map(c => {
      if (c.id !== quickAddModal.compartmentId) return c;

      if (type === 'ITEM') {
        const existing = c.items.find(i => i.itemId === id);
        if (existing) {
          return {
            ...c,
            items: c.items.map(i =>
              i.itemId === id ? { ...i, quantity: i.quantity + Number(quickAddQuantity) } : i
            ),
          };
        } else {
          return {
            ...c,
            items: [
              ...c.items,
              { id: 'vci-' + Date.now(), itemId: id, quantity: Number(quickAddQuantity) || 1, sortOrder: c.items.length }
            ],
          };
        }
      } else if (type === 'POUCH') {
        const existing = c.pouches.find(p => p.pouchId === id);
        if (existing) {
          return {
            ...c,
            pouches: c.pouches.map(p =>
              p.pouchId === id ? { ...p, quantity: p.quantity + Number(quickAddQuantity) } : p
            ),
          };
        } else {
          return {
            ...c,
            pouches: [
              ...c.pouches,
              { id: 'vcp-' + Date.now(), pouchId: id, quantity: Number(quickAddQuantity) || 1, sortOrder: c.pouches.length }
            ],
          };
        }
      } else {
        const existing = c.backpacks.find(b => b.backpackId === id);
        if (existing) {
          return {
            ...c,
            backpacks: c.backpacks.map(b =>
              b.backpackId === id ? { ...b, quantity: b.quantity + Number(quickAddQuantity) } : b
            ),
          };
        } else {
          return {
            ...c,
            backpacks: [
              ...c.backpacks,
              { id: 'vcb-' + Date.now(), backpackId: id, quantity: Number(quickAddQuantity) || 1, sortOrder: c.backpacks.length }
            ],
          };
        }
      }
    });

    storageService.saveVehicle({ ...selectedVehicle, compartments: updatedCompartments });

    // If locked, automatically record a change order with rollout checklist!
    if (selectedVehicle.isLocked) {
      let targetName = '';
      let unit = 'Stk';
      if (type === 'ITEM') {
        const itm = itemMap.get(id);
        targetName = itm?.name || 'Artikel';
        unit = itm?.unit || 'Stk';
      } else if (type === 'POUCH') {
        targetName = `Modultasche: ${pouchMap.get(id)?.name || 'Tasche'}`;
      } else {
        const bp = backpackMap.get(id);
        targetName = `${bp?.type === 'equipment_bag' ? 'Gerätetasche' : 'Notfallrucksack'}: ${bp?.name || 'Behälter'}`;
      }

      storageService.recordVehicleChange({
        vehicle: selectedVehicle,
        action: 'ADD',
        location: locationName,
        targetName,
        newItemName: targetName,
        newQuantity: quickAddQuantity,
        unit,
        notes: quickAddNotes || 'Ergänzung im gesperrten Beladeplan',
        applyToAllInGroup: true,
      });
    }

    setQuickAddModal(null);
    setQuickPickerSearch('');
    setQuickAddQuantity(1);
    setQuickAddNotes('');
  };

  // Article Swap execution
  const handleExecuteSwap = () => {
    if (!selectedVehicle || !swapModal || !replacementItemId) return;

    const oldItem = itemMap.get(swapModal.currentItemId);
    const newItem = itemMap.get(replacementItemId);

    const updatedCompartments = selectedVehicle.compartments.map(comp => {
      if (comp.id !== swapModal.compartmentId) return comp;
      return {
        ...comp,
        items: comp.items.map(i => i.id === swapModal.vciId ? { ...i, itemId: replacementItemId } : i),
      };
    });

    storageService.saveVehicle({ ...selectedVehicle, compartments: updatedCompartments });

    // If locked, record change order!
    if (selectedVehicle.isLocked) {
      storageService.recordVehicleChange({
        vehicle: selectedVehicle,
        action: 'REPLACE',
        location: swapModal.location,
        targetName: newItem?.name || 'Neuer Artikel',
        oldItemName: oldItem?.name,
        newItemName: newItem?.name,
        oldQuantity: swapModal.currentQuantity,
        newQuantity: swapModal.currentQuantity,
        unit: newItem?.unit || oldItem?.unit || 'Stk',
        notes: swapNotes,
        applyToAllInGroup: swapApplyToGroup,
      });
    }

    setSwapModal(null);
    setReplacementItemId('');
    setSwapNotes('Standard-Umstellung Beladeplan');
  };

  // Remove item with change tracking if locked
  const handleRemoveItem = (comp: VehicleCompartment, vciId: string, itemId: string, quantity: number) => {
    if (!selectedVehicle) return;

    const itm = itemMap.get(itemId);
    const updated = selectedVehicle.compartments.map(c => {
      if (c.id !== comp.id) return c;
      return { ...c, items: c.items.filter(i => i.id !== vciId) };
    });

    storageService.saveVehicle({ ...selectedVehicle, compartments: updated });

    if (selectedVehicle.isLocked) {
      storageService.recordVehicleChange({
        vehicle: selectedVehicle,
        action: 'REMOVE',
        location: `${selectedVehicle.callSign} -> ${comp.name}`,
        targetName: itm?.name || 'Artikel',
        oldItemName: itm?.name,
        oldQuantity: quantity,
        unit: itm?.unit || 'Stk',
        notes: 'Artikel aus gesperrtem Beladeplan entnommen',
        applyToAllInGroup: true,
      });
    }
  };

  // Update item quantity
  const handleUpdateItemQuantity = (comp: VehicleCompartment, vciId: string, itemId: string, currentQty: number, delta: number) => {
    if (!selectedVehicle) return;
    const newQty = Math.max(1, currentQty + delta);
    if (newQty === currentQty) return;

    const itm = itemMap.get(itemId);
    const updated = selectedVehicle.compartments.map(c => {
      if (c.id !== comp.id) return c;
      return {
        ...c,
        items: c.items.map(i => i.id === vciId ? { ...i, quantity: newQty } : i)
      };
    });

    storageService.saveVehicle({ ...selectedVehicle, compartments: updated });

    if (selectedVehicle.isLocked) {
      storageService.recordVehicleChange({
        vehicle: selectedVehicle,
        action: 'QUANTITY',
        location: `${selectedVehicle.callSign} -> ${comp.name}`,
        targetName: itm?.name || 'Artikel',
        oldQuantity: currentQty,
        newQuantity: newQty,
        unit: itm?.unit || 'Stk',
        notes: `Mengenanpassung von ${currentQty} auf ${newQty}`,
        applyToAllInGroup: true,
      });
    }
  };

  const handleRemovePouch = (compId: string, vcpId: string) => {
    if (!selectedVehicle) return;
    const updated = selectedVehicle.compartments.map(c => {
      if (c.id !== compId) return c;
      return { ...c, pouches: c.pouches.filter(p => p.id !== vcpId) };
    });
    storageService.saveVehicle({ ...selectedVehicle, compartments: updated });
  };

  const handleRemoveBackpack = (compId: string, vcbId: string) => {
    if (!selectedVehicle) return;
    const updated = selectedVehicle.compartments.map(c => {
      if (c.id !== compId) return c;
      return { ...c, backpacks: c.backpacks.filter(b => b.id !== vcbId) };
    });
    storageService.saveVehicle({ ...selectedVehicle, compartments: updated });
  };

  // Sync group
  const handleExecuteGroupSync = () => {
    if (!selectedVehicle || !selectedVehicle.groupId) return;
    const res = storageService.syncGroupLoading(selectedVehicle.id);
    setIsSyncModalOpen(false);
    alert(`Beladeplan erfolgreich auf ${res.syncedCount} Fahrzeug(e) der Gruppe übertragen!`);
  };

  // Create vehicle group
  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;
    const newGroup: VehicleGroup = {
      id: 'vg-' + Date.now(),
      name: newGroupName.trim(),
      description: newGroupDesc.trim() || undefined,
      color: '#dc2626',
    };
    storageService.saveVehicleGroup(newGroup);
    setNewGroupName('');
    setNewGroupDesc('');
  };

  const getContainerIcon = (type?: ContainerType) => {
    if (type === 'equipment_bag') return <Wind className="h-4 w-4 text-blue-600" />;
    if (type === 'case') return <Briefcase className="h-4 w-4 text-amber-600" />;
    return <Briefcase className="h-4 w-4 text-red-600" />;
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-4 sm:p-6 max-w-7xl mx-auto w-full">
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={compFileInputRef}
        accept="image/*"
        onChange={handleCompImageFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={newCompFileInputRef}
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => setNewCompData({ ...newCompData, imagePath: ev.target?.result as string });
            reader.readAsDataURL(file);
          }
        }}
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4 shrink-0">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Truck className="h-5 w-5 text-red-600" />
              Fahrzeuge & Beladeplaner
            </h1>
            {selectedVehicle?.groupId && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200">
                Gruppe: {groupMap.get(selectedVehicle.groupId)?.name}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Verwalte Fahrzeugbeladungen, Fahrzeuggruppen und erstelle automatische Umsetzungs-Checklisten
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsGroupManagerOpen(true)}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold border border-slate-300 transition-colors"
          >
            <Users className="h-3.5 w-3.5 text-slate-600" />
            <span>Fahrzeuggruppen</span>
          </button>

          {selectedVehicle?.groupId && (
            <button
              onClick={() => setIsSyncModalOpen(true)}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-xs font-bold transition-colors"
              title="Beladung auf alle Fahrzeuge der Gruppe übertragen"
            >
              <RefreshCw className="h-3.5 w-3.5 text-blue-600" />
              <span>Gruppe synchronisieren</span>
            </button>
          )}

          <button
            onClick={handleOpenAddVehicle}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Neues Fahrzeug</span>
          </button>
        </div>
      </div>

      {/* Active Rollout Alert Banner */}
      {activeRollouts.length > 0 && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-300 rounded-xl flex items-center justify-between gap-3 text-xs shrink-0 animate-in fade-in">
          <div className="flex items-center gap-2 text-amber-900 font-medium">
            <ClipboardList className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              <strong>Aktive Rollout-Checkliste:</strong> {activeRollouts[0].title} ({activeRollouts[0].vehicleStatuses.filter(v => v.isCompleted).length}/{activeRollouts[0].vehicleStatuses.length} Fahrzeuge erledigt)
            </span>
          </div>
          {onOpenRolloutTab && (
            <button
              onClick={onOpenRolloutTab}
              className="px-3 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer"
            >
              Checkliste öffnen ➔
            </button>
          )}
        </div>
      )}

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left List (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Fahrzeug, Kennzeichen, Wache..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Group Filter Chips */}
            <div className="flex gap-1 overflow-x-auto pb-1 text-[10px] font-bold">
              <button
                onClick={() => setSelectedGroupFilter('ALL')}
                className={`px-2 py-1 rounded-md transition-all whitespace-nowrap ${
                  selectedGroupFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Alle ({vehicles.length})
              </button>
              {vehicleGroups.map(g => (
                <button
                  key={g.id}
                  onClick={() => setSelectedGroupFilter(g.id)}
                  className={`px-2 py-1 rounded-md transition-all whitespace-nowrap ${
                    selectedGroupFilter === g.id ? 'bg-red-600 text-white' : 'bg-red-50 text-red-800 hover:bg-red-100'
                  }`}
                >
                  {g.name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredVehicles.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-center p-4">
                <Truck className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-600">Keine Fahrzeuge vorhanden</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Erstelle dein erstes Einsatzfahrzeug</p>
                <button
                  onClick={handleOpenAddVehicle}
                  className="mt-3 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  + Neues Fahrzeug anlegen
                </button>
              </div>
            ) : (
              filteredVehicles.map((veh) => {
                const isSelected = selectedVehicle?.id === veh.id;
                const group = veh.groupId ? groupMap.get(veh.groupId) : null;

                return (
                  <div
                    key={veh.id}
                    onClick={() => setSelectedVehicleId(veh.id)}
                    className={`p-3 rounded-xl transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-red-50/60 border-red-500 shadow-sm ring-1 ring-red-500/20'
                        : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-extrabold text-xs text-slate-900">{veh.callSign}</span>
                        {veh.isLocked ? (
                          <span title="Gesperrt / Freigegeben" className="text-emerald-700">
                            <Lock className="h-3 w-3 inline" />
                          </span>
                        ) : (
                          <span title="Entwurfsmodus (Nicht gesperrt)" className="text-slate-400">
                            <Unlock className="h-3 w-3 inline" />
                          </span>
                        )}
                      </div>
                      <ChevronRight className={`h-4 w-4 transition-transform ${isSelected ? 'text-red-600 translate-x-0.5' : 'text-slate-400'}`} />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="truncate max-w-[170px]">{veh.vehicleType}</span>
                      <span className="font-mono text-[10px] bg-slate-100 px-1 py-0.5 rounded border border-slate-200">
                        {veh.licensePlate || 'o.K.'}
                      </span>
                    </div>

                    {group && (
                      <div className="mt-1.5 flex items-center gap-1">
                        <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200">
                          {group.name}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor (8 Cols) */}
        {selectedVehicle ? (
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
            
            {/* Vehicle Header & Lock Controls */}
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/80">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
                      {selectedVehicle.callSign}
                    </h2>
                    <span className="text-xs px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-300 font-semibold">
                      {selectedVehicle.vehicleType}
                    </span>
                    {selectedVehicle.licensePlate && (
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                        {selectedVehicle.licensePlate}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    <span>{selectedVehicle.station || 'Hauptwache'}</span>
                    <span>• {selectedVehicle.compartments.length} Fächer</span>
                  </p>
                </div>

                {/* Right Top Actions */}
                <div className="flex items-center gap-2">
                  
                  {/* SPERRE / FREIGABE BUTTON */}
                  <button
                    onClick={() => setIsLockModalOpen(true)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      selectedVehicle.isLocked
                        ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 shadow-2xs'
                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-300'
                    }`}
                    title="Sperre / Freigabe ändern"
                  >
                    {selectedVehicle.isLocked ? (
                      <>
                        <Lock className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Freigegeben & Gesperrt</span>
                      </>
                    ) : (
                      <>
                        <Unlock className="h-3.5 w-3.5 text-amber-600" />
                        <span>Entwurf (Offen)</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => onOpenPdfReport(selectedVehicle.id)}
                    className="p-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                    title="PDF-Beladeplan erstellen"
                  >
                    <FileDown className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => handleOpenEditVehicle(selectedVehicle)}
                    className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200"
                    title="Fahrzeugstammdaten bearbeiten"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>

                  <button
                    onClick={() => handleDeleteVehicle(selectedVehicle)}
                    className="p-1.5 rounded-lg bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200"
                    title="Fahrzeug löschen"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Lock Status Info Hint */}
              <div className={`p-2.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 ${
                selectedVehicle.isLocked 
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
                  : 'bg-amber-50/70 border-amber-200 text-amber-950'
              }`}>
                <div className="flex items-center gap-1.5">
                  {selectedVehicle.isLocked ? (
                    <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                  )}
                  <span>
                    {selectedVehicle.isLocked
                      ? `Beladeplan gesperrt (Freigegeben von ${selectedVehicle.lockedBy || 'Wachleitung'}). Änderungen erzeugen automatisch Umsetzungs-Checklisten für die Flotte.`
                      : 'Entwurfsmodus aktiv: Beladung kann frei ohne Checklisten-Pflicht bearbeitet werden.'}
                  </span>
                </div>

                <button
                  onClick={() => setIsNewCompartmentOpen(true)}
                  className="px-2.5 py-1 rounded bg-white text-slate-800 hover:bg-slate-100 border border-slate-200 font-bold text-[10px] shrink-0 flex items-center gap-1 shadow-2xs"
                >
                  <FolderPlus className="h-3 w-3 text-red-600" />
                  <span>+ Fach</span>
                </button>
              </div>

              {/* Section Filters */}
              {sections.length > 1 && (
                <div className="flex gap-1 overflow-x-auto mt-3 pt-2 border-t border-slate-200/60 text-[11px] font-bold">
                  <button
                    onClick={() => setActiveSectionFilter('ALL')}
                    className={`px-2 py-0.5 rounded-md ${
                      activeSectionFilter === 'ALL' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Alle Bereiche
                  </button>
                  {sections.map(sec => (
                    <button
                      key={sec}
                      onClick={() => setActiveSectionFilter(sec)}
                      className={`px-2 py-0.5 rounded-md ${
                        activeSectionFilter === sec ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {sec}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Compartments Scrollable */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {displayedCompartments.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
                  <Truck className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-600">Noch keine Fächer für diesen Bereich angelegt</p>
                  <button
                    onClick={() => setIsNewCompartmentOpen(true)}
                    className="mt-3 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-bold"
                  >
                    Erstes Fahrzeugfach anlegen
                  </button>
                </div>
              ) : (
                displayedCompartments.map((comp, compIdx) => (
                  <div key={comp.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-2xs">
                    
                    {/* Compartment Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="h-6 w-6 rounded-md bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                          {compIdx + 1}
                        </span>
                        <div>
                          <h3 className="font-bold text-sm text-slate-900">{comp.name}</h3>
                          {comp.section && (
                            <span className="text-[10px] text-slate-500 font-medium">Bereich: {comp.section}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center space-x-1.5 flex-wrap">
                        <button
                          onClick={() => setQuickAddModal({ compartmentId: comp.id, tab: 'BACKPACKS' })}
                          className="px-2 py-1 rounded bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Briefcase className="h-3 w-3 text-red-600" />
                          <span>+ Rucksack / Tasche</span>
                        </button>
                        <button
                          onClick={() => setQuickAddModal({ compartmentId: comp.id, tab: 'POUCHES' })}
                          className="px-2 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Layers className="h-3 w-3 text-blue-600" />
                          <span>+ Modultasche</span>
                        </button>
                        <button
                          onClick={() => setQuickAddModal({ compartmentId: comp.id, tab: 'ITEMS' })}
                          className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Package className="h-3 w-3 text-emerald-600" />
                          <span>+ Artikel</span>
                        </button>
                        <button
                          onClick={() => handleDeleteCompartment(compIdx)}
                          className="p-1 text-slate-400 hover:text-red-600 rounded"
                          title="Fach löschen"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Compartment Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      
                      {/* Photo column */}
                      <div className="md:col-span-3">
                        {comp.imagePath ? (
                          <div className="relative group rounded-lg overflow-hidden border border-slate-200 bg-white aspect-4/3">
                            <img src={comp.imagePath} alt={comp.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button
                                onClick={() => triggerCompImageUpload(comp.id)}
                                className="p-1.5 bg-white text-slate-800 rounded-md text-xs font-bold"
                              >
                                Ändern
                              </button>
                              <button
                                onClick={() => handleRemoveCompImage(comp.id)}
                                className="p-1.5 bg-red-600 text-white rounded-md text-xs font-bold"
                              >
                                Löschen
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => triggerCompImageUpload(comp.id)}
                            className="w-full h-24 border border-dashed border-slate-300 rounded-lg bg-white/60 hover:bg-white flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
                          >
                            <Camera className="h-5 w-5 mb-1 text-slate-400" />
                            <span className="text-[10px] font-semibold">Foto hinzufügen</span>
                          </button>
                        )}
                      </div>

                      {/* Items & Containers */}
                      <div className="md:col-span-9 space-y-2">
                        {comp.backpacks.length === 0 && comp.pouches.length === 0 && comp.items.length === 0 ? (
                          <p className="text-xs text-slate-400 italic py-2">Kein Inhalt verlastet</p>
                        ) : (
                          <>
                            {/* Backpacks & Equipment Bags */}
                            {comp.backpacks.map(vcb => {
                              const bp = backpackMap.get(vcb.backpackId);
                              return (
                                <div
                                  key={vcb.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-red-50/70 border border-red-200 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    {getContainerIcon(bp?.type)}
                                    <span className="font-bold text-slate-900">
                                      {bp?.type === 'equipment_bag' ? 'Gerätetasche: ' : bp?.type === 'case' ? 'Notfallkoffer: ' : 'Notfallrucksack: '}
                                      {bp ? bp.name : 'Unbekannter Behälter'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 font-bold text-slate-800 bg-white rounded border border-slate-200">
                                      {vcb.quantity}x
                                    </span>
                                    <button
                                      onClick={() => handleRemoveBackpack(comp.id, vcb.id)}
                                      className="p-1 text-slate-400 hover:text-red-600"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}

                            {/* Direct Pouches */}
                            {comp.pouches.map(vcp => {
                              const pch = pouchMap.get(vcp.pouchId);
                              return (
                                <div
                                  key={vcp.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 border border-blue-200 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <Layers className="h-4 w-4 text-blue-600 shrink-0" />
                                    <span className="font-bold text-slate-900">
                                      Modultasche: {pch ? pch.name : 'Unbekannte Tasche'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 font-bold text-slate-800 bg-white rounded border border-slate-200">
                                      {vcp.quantity}x
                                    </span>
                                    <button
                                      onClick={() => handleRemovePouch(comp.id, vcp.id)}
                                      className="p-1 text-slate-400 hover:text-red-600"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}

                            {/* Direct Items */}
                            {comp.items.map(vci => {
                              const itm = itemMap.get(vci.itemId);
                              return (
                                <div
                                  key={vci.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-white border border-slate-200 text-xs hover:border-slate-300"
                                >
                                  <div className="flex items-center gap-2">
                                    <Package className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                                    <div>
                                      <span className="font-medium text-slate-900">
                                        {itm ? itm.name : 'Unbekannter Artikel'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2">
                                    {/* Quick Swap Article Button */}
                                    <button
                                      onClick={() => {
                                        setSwapModal({
                                          compartmentId: comp.id,
                                          vciId: vci.id,
                                          currentItemId: vci.itemId,
                                          currentQuantity: vci.quantity,
                                          location: `${selectedVehicle.callSign} -> ${comp.name}`
                                        });
                                        setReplacementItemId(items.find(i => i.id !== vci.itemId)?.id || '');
                                      }}
                                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 text-slate-600 border border-slate-200 text-[10px] font-bold flex items-center gap-1 transition-colors"
                                      title="Artikel austauschen (erzeugt Checkliste wenn gesperrt)"
                                    >
                                      <RefreshCw className="h-3 w-3" />
                                      <span>Tausch</span>
                                    </button>

                                    <div className="flex items-center border border-slate-200 rounded bg-slate-50">
                                      <button
                                        onClick={() => handleUpdateItemQuantity(comp, vci.id, vci.itemId, vci.quantity, -1)}
                                        className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-200 font-bold"
                                      >
                                        -
                                      </button>
                                      <span className="px-2 py-0.5 font-bold text-slate-900">
                                        {vci.quantity} {itm?.unit || 'Stk'}
                                      </span>
                                      <button
                                        onClick={() => handleUpdateItemQuantity(comp, vci.id, vci.itemId, vci.quantity, 1)}
                                        className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-200 font-bold"
                                      >
                                        +
                                      </button>
                                    </div>

                                    <button
                                      onClick={() => handleRemoveItem(comp, vci.id, vci.itemId, vci.quantity)}
                                      className="p-1 text-slate-400 hover:text-red-600"
                                      title="Artikel entfernen"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </>
                        )}
                      </div>
                    </div>

                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col items-center justify-center p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4 border border-red-100 shadow-xs">
              <Truck className="h-8 w-8" />
            </div>
            <h2 className="text-base font-bold text-slate-900 mb-1">Kein Fahrzeug ausgewählt</h2>
            <p className="text-xs text-slate-500 max-w-md mb-6 leading-relaxed">
              Alle bisherigen Fahrzeuge und Beladungen wurden gelöscht. Du kannst jetzt ein neues Einsatzfahrzeug anlegen und Fächer sowie Notfallausrüstung konfigurieren.
            </p>
            <button
              onClick={handleOpenAddVehicle}
              className="flex items-center space-x-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Erstes Fahrzeug anlegen</span>
            </button>
          </div>
        )}
      </div>

      {/* SPERR-MODAL */}
      {isLockModalOpen && selectedVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className={`flex items-center justify-between px-6 py-4 border-b ${
              selectedVehicle.isLocked ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'
            }`}>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                {selectedVehicle.isLocked ? (
                  <>
                    <Unlock className="h-5 w-5 text-amber-600" />
                    Beladeplan entsperren (Entwurfsmodus)
                  </>
                ) : (
                  <>
                    <Lock className="h-5 w-5 text-emerald-600" />
                    Beladeplan freigeben & sperren
                  </>
                )}
              </h2>
              <button
                onClick={() => setIsLockModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <p className="font-bold text-slate-900">
                  {selectedVehicle.isLocked ? 'Sperre aufheben:' : 'Freigabe aktivieren:'}
                </p>
                <p className="text-slate-600 leading-relaxed">
                  {selectedVehicle.isLocked ? (
                    'Im entsperrten Entwurfsmodus können Artikel und Fächer frei bearbeitet werden, ohne dass automatische Umsetzungs-Checklisten für die Wachmannschaft generiert werden.'
                  ) : (
                    'Sobald der Beladeplan gesperrt ist, wird jede spätere Artikel-Änderung (Entfernen, Hinzufügen, Austauschen) automatisch in einer Fahrzeug-Checkliste protokolliert, damit die Umrüstung auf allen Wachen nachvollziehbar abgehakt werden kann.'
                  )}
                </p>
              </div>

              {!selectedVehicle.isLocked && (
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Freigegeben durch (Name / Funktion) *
                  </label>
                  <input
                    type="text"
                    value={lockSigneeName}
                    onChange={(e) => setLockSigneeName(e.target.value)}
                    placeholder="z.B. Wachleiter M. Weber / Desinfektor"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-emerald-500"
                  />
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsLockModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleToggleLock}
                  className={`px-4 py-2 rounded-lg text-white font-bold shadow-sm cursor-pointer ${
                    selectedVehicle.isLocked
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-emerald-600 hover:bg-emerald-700'
                  }`}
                >
                  {selectedVehicle.isLocked ? 'Entsperren' : 'Jetzt freigeben & sperren'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ARTIKEL-AUSTAUSCH MODAL */}
      {swapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-50">
              <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-amber-600" />
                Artikel austauschen & Checkliste erstellen
              </h2>
              <button
                onClick={() => setSwapModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Bisheriger Artikel</span>
                <p className="font-bold text-slate-900 text-sm">
                  {itemMap.get(swapModal.currentItemId)?.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  Menge: {swapModal.currentQuantity} {itemMap.get(swapModal.currentItemId)?.unit} | Ort: {swapModal.location}
                </p>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Neuer Ersatz-Artikel *
                </label>
                <select
                  value={replacementItemId}
                  onChange={(e) => setReplacementItemId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Neuer Artikel wählen --</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Begründung / QM-Hinweis für die Wachen
                </label>
                <input
                  type="text"
                  value={swapNotes}
                  onChange={(e) => setSwapNotes(e.target.value)}
                  placeholder="z.B. Umstellung nach Ärztlichem Leiter Beschluss..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              {selectedVehicle?.groupId && (
                <div className="p-3 rounded-lg bg-blue-50 border border-blue-200 flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="swapGroupCheckbox"
                    checked={swapApplyToGroup}
                    onChange={(e) => setSwapApplyToGroup(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="swapGroupCheckbox" className="text-xs text-blue-900 font-semibold cursor-pointer">
                    Auf alle {vehicles.filter(v => v.groupId === selectedVehicle.groupId).length} Fahrzeuge der Gruppe anwenden & in Checkliste aufnehmen
                  </label>
                </div>
              )}

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setSwapModal(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleExecuteSwap}
                  disabled={!replacementItemId || replacementItemId === swapModal.currentItemId}
                  className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold shadow-sm cursor-pointer"
                >
                  Jetzt austauschen
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUICK ADD DRAWER / MODAL */}
      {quickAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-300 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                {quickAddModal.tab === 'ITEMS' && <Package className="h-5 w-5 text-emerald-600" />}
                {quickAddModal.tab === 'POUCHES' && <Layers className="h-5 w-5 text-blue-600" />}
                {quickAddModal.tab === 'BACKPACKS' && <Briefcase className="h-5 w-5 text-red-600" />}
                <span>
                  {quickAddModal.tab === 'ITEMS' ? 'Einzelartikel verlasten' : quickAddModal.tab === 'POUCHES' ? 'Modultasche verlasten' : 'Notfallrucksack / Gerätetasche verlasten'}
                </span>
              </h2>
              <button
                onClick={() => setQuickAddModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 bg-slate-50/50 shrink-0 space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Suchen..."
                  value={quickPickerSearch}
                  onChange={(e) => setQuickPickerSearch(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500"
                  autoFocus
                />
              </div>

              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-slate-700 font-bold">Menge:</span>
                  <input
                    type="number"
                    min="1"
                    value={quickAddQuantity}
                    onChange={(e) => setQuickAddQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-20 bg-white border border-slate-300 rounded-lg px-2.5 py-1 text-slate-900 font-bold"
                  />
                </div>
                {selectedVehicle?.isLocked && (
                  <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    🔒 Wird in Rollout-Checkliste erfasst
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-1.5 divide-y divide-slate-100">
              {quickAddModal.tab === 'ITEMS' && items
                .filter(i => i.name.toLowerCase().includes(quickPickerSearch.toLowerCase()))
                .map(itm => (
                  <div
                    key={itm.id}
                    onClick={() => handleAddAssignment(itm.id, 'ITEM')}
                    className="p-2.5 rounded-lg hover:bg-slate-50 flex items-center justify-between cursor-pointer group transition-colors text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900 group-hover:text-emerald-700">{itm.name}</p>
                      <span className="text-[10px] text-slate-500">{itm.unit}</span>
                    </div>
                    <button className="px-2.5 py-1 bg-emerald-50 text-emerald-800 rounded font-bold border border-emerald-200 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                      + Hinzufügen
                    </button>
                  </div>
                ))}

              {quickAddModal.tab === 'POUCHES' && pouches
                .filter(p => p.name.toLowerCase().includes(quickPickerSearch.toLowerCase()))
                .map(pch => (
                  <div
                    key={pch.id}
                    onClick={() => handleAddAssignment(pch.id, 'POUCH')}
                    className="p-2.5 rounded-lg hover:bg-slate-50 flex items-center justify-between cursor-pointer group transition-colors text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900 group-hover:text-blue-700">{pch.name}</p>
                      <span className="text-[10px] text-slate-500">Farbe: {pch.colorTag} • {pch.items.length} Artikel</span>
                    </div>
                    <button className="px-2.5 py-1 bg-blue-50 text-blue-800 rounded font-bold border border-blue-200 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      + Verlasten
                    </button>
                  </div>
                ))}

              {quickAddModal.tab === 'BACKPACKS' && backpacks
                .filter(b => b.name.toLowerCase().includes(quickPickerSearch.toLowerCase()) || (b.model && b.model.toLowerCase().includes(quickPickerSearch.toLowerCase())))
                .map(bp => (
                  <div
                    key={bp.id}
                    onClick={() => handleAddAssignment(bp.id, 'BACKPACK')}
                    className="p-2.5 rounded-lg hover:bg-slate-50 flex items-center justify-between cursor-pointer group transition-colors text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        {getContainerIcon(bp.type)}
                        <p className="font-bold text-slate-900 group-hover:text-red-700">{bp.name}</p>
                      </div>
                      <span className="text-[10px] text-slate-500">{bp.model || 'Standard'} • {bp.compartments.length} Fächer</span>
                    </div>
                    <button className="px-2.5 py-1 bg-red-50 text-red-800 rounded font-bold border border-red-200 group-hover:bg-red-600 group-hover:text-white transition-colors">
                      + Verlasten
                    </button>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* FAHRZEUGGRUPPEN MANAGER MODAL */}
      {isGroupManagerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-slate-300 overflow-hidden max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50 shrink-0">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-red-600" />
                Fahrzeuggruppen (Flottenverwaltung)
              </h2>
              <button
                onClick={() => setIsGroupManagerOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto">
              <form onSubmit={handleCreateGroup} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <h3 className="text-xs font-bold text-slate-900">Neue Fahrzeuggruppe erstellen</h3>
                <input
                  type="text"
                  required
                  placeholder="Gruppenname (z.B. RTW Bayern 2024 oder KTW Flotte Süd)"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                />
                <input
                  type="text"
                  placeholder="Beschreibung (optional)"
                  value={newGroupDesc}
                  onChange={(e) => setNewGroupDesc(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  className="w-full py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-xs cursor-pointer"
                >
                  Gruppe anlegen
                </button>
              </form>

              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-700">Vorhandene Gruppen</h3>
                {vehicleGroups.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Noch keine Gruppen angelegt</p>
                ) : (
                  vehicleGroups.map(g => {
                    const assignedVehicles = vehicles.filter(v => v.groupId === g.id);
                    return (
                      <div key={g.id} className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-slate-900">{g.name}</p>
                          <span className="text-[11px] text-slate-500">
                            {assignedVehicles.length} Fahrzeuge zugewiesen ({assignedVehicles.map(v => v.callSign).join(', ') || 'keine'})
                          </span>
                        </div>
                        <button
                          onClick={() => {
                            if (confirm(`Gruppe "${g.name}" löschen?`)) {
                              storageService.deleteVehicleGroup(g.id);
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                          title="Gruppe löschen"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SYNC GROUP MODAL */}
      {isSyncModalOpen && selectedVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-blue-50">
              <h2 className="text-base font-bold text-blue-950 flex items-center gap-2">
                <RefreshCw className="h-5 w-5 text-blue-600" />
                Beladung in der Gruppe synchronisieren
              </h2>
              <button
                onClick={() => setIsSyncModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-700 leading-relaxed">
                Möchtest du den aktuellen Beladeplan von <strong>{selectedVehicle.callSign}</strong> als Standard auf alle anderen Fahrzeuge der Gruppe <strong>{groupMap.get(selectedVehicle.groupId || '')?.name}</strong> übertragen?
              </p>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <span className="font-bold text-slate-800">Ziel-Fahrzeuge:</span>
                <ul className="list-disc list-inside space-y-0.5">
                  {vehicles.filter(v => v.groupId === selectedVehicle.groupId && v.id !== selectedVehicle.id).map(v => (
                    <li key={v.id}>{v.callSign} ({v.station || 'Wache'})</li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsSyncModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleExecuteGroupSync}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold shadow-sm cursor-pointer"
                >
                  Jetzt synchronisieren
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* NEW COMPARTMENT MODAL */}
      {isNewCompartmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-red-600" />
                Neues Fahrzeugfach anlegen
              </h2>
              <button
                onClick={() => setIsNewCompartmentOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddCompartment} className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Name des Fachs *
                </label>
                <input
                  type="text"
                  required
                  placeholder="z.B. Geräteraum G1, Heckfach, Schrank B..."
                  value={newCompData.name}
                  onChange={(e) => setNewCompData({ ...newCompData, name: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-red-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Bereich / Sektion
                </label>
                <select
                  value={newCompData.section}
                  onChange={(e) => setNewCompData({ ...newCompData, section: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-red-500"
                >
                  <option value="Außenfächer">Außenfächer (Geräteräume)</option>
                  <option value="Patientenraum">Patientenraum</option>
                  <option value="Kofferraum">Kofferraum / Heck</option>
                  <option value="Fahrerkabine">Fahrerkabine</option>
                  <option value="Dach">Dachkasten</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsNewCompartmentOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold shadow-xs"
                >
                  Anlegen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* NEW / EDIT VEHICLE META MODAL */}
      {isVehicleModalOpen && editingVehicle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">
                {editingVehicle.callSign ? 'Fahrzeug bearbeiten' : 'Neues Fahrzeug anlegen'}
              </h2>
              <button
                onClick={() => setIsVehicleModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveVehicleMeta} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Funkrufname *
                </label>
                <input
                  type="text"
                  required
                  placeholder="z.B. Rotkreuz Bayern 71/1 oder Florian 10/1"
                  value={editingVehicle.callSign || ''}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, callSign: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500 font-bold"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Fahrzeugtyp *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="z.B. RTW, NEF, KTW, GW-San"
                    value={editingVehicle.vehicleType || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, vehicleType: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1">
                    Amtl. Kennzeichen
                  </label>
                  <input
                    type="text"
                    placeholder="z.B. M-RK 7110"
                    value={editingVehicle.licensePlate || ''}
                    onChange={(e) => setEditingVehicle({ ...editingVehicle, licensePlate: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Fahrzeuggruppe (Beladungs-Standard)
                </label>
                <select
                  value={editingVehicle.groupId || ''}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, groupId: e.target.value || undefined })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-red-500"
                >
                  <option value="">-- Keine Gruppe (Einzelfahrzeug) --</option>
                  {vehicleGroups.map(g => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Wache / Standort
                </label>
                <input
                  type="text"
                  placeholder="z.B. Rettungswache München-Mitte"
                  value={editingVehicle.station || ''}
                  onChange={(e) => setEditingVehicle({ ...editingVehicle, station: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsVehicleModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold shadow-sm cursor-pointer"
                >
                  Speichern
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
