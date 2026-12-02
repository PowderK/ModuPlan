// src/components/Backpacks/BackpackManager.tsx
import React, { useState, useRef } from 'react';
import { 
  Briefcase, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  Search, 
  Package, 
  Layers, 
  ChevronRight, 
  FolderPlus,
  Camera,
  Check, 
  X,
  AlertCircle,
  Activity,
  Wind,
  RefreshCw,
  Tag
} from 'lucide-react';
import { Backpack, BackpackCompartment, ModulePouch, Item, ContainerType } from '../../types';
import { StorageService } from '../../services/storageService';

interface BackpackManagerProps {
  backpacks: Backpack[];
  pouches: ModulePouch[];
  items: Item[];
  storageService: StorageService;
}

export const BackpackManager: React.FC<BackpackManagerProps> = ({
  backpacks,
  pouches,
  items,
  storageService,
}) => {
  const [selectedBackpackId, setSelectedBackpackId] = useState<string>(backpacks[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  const [containerTypeFilter, setContainerTypeFilter] = useState<'ALL' | ContainerType>('ALL');

  // Add Item/Pouch Drawer/Modal inside a compartment
  const [assignmentModal, setAssignmentModal] = useState<{
    compartmentId: string;
    type: 'ITEM' | 'POUCH';
  } | null>(null);

  const [selectedAssignId, setSelectedAssignId] = useState<string>('');
  const [assignQuantity, setAssignQuantity] = useState<number>(1);

  // Quick swap article modal inside backpack compartment
  const [swapModal, setSwapModal] = useState<{
    compartmentId: string;
    bpiId: string;
    currentItemId: string;
    quantity: number;
  } | null>(null);
  const [replacementItemId, setReplacementItemId] = useState<string>('');

  // Backpack Meta Modal
  const [isBackpackModalOpen, setIsBackpackModalOpen] = useState(false);
  const [editingBackpack, setEditingBackpack] = useState<Partial<Backpack> | null>(null);

  // New Compartment Modal
  const [isNewCompartmentOpen, setIsNewCompartmentOpen] = useState(false);
  const [newCompartmentName, setNewCompartmentName] = useState('');
  const [newCompImagePath, setNewCompImagePath] = useState('');

  // Compartment image file upload
  const [activeUploadCompId, setActiveUploadCompId] = useState<string | null>(null);
  const bpCompFileInputRef = useRef<HTMLInputElement>(null);
  const newBpCompFileInputRef = useRef<HTMLInputElement>(null);

  const selectedBackpack = backpacks.find(b => b.id === selectedBackpackId) || backpacks[0];

  const itemMap = new Map<string, Item>(items.map(i => [i.id, i]));
  const pouchMap = new Map<string, ModulePouch>(pouches.map(p => [p.id, p]));

  const filteredBackpacks = backpacks.filter(b => {
    const matchesSearch = b.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (b.model && b.model.toLowerCase().includes(searchTerm.toLowerCase()));
    if (!matchesSearch) return false;

    if (containerTypeFilter === 'ALL') return true;
    const currentType = b.type || 'backpack';
    return currentType === containerTypeFilter;
  });

  const getContainerTypeBadge = (type?: ContainerType) => {
    switch (type) {
      case 'equipment_bag':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Wind className="h-3 w-3 text-blue-600" />
            Gerätetasche
          </span>
        );
      case 'case':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Briefcase className="h-3 w-3 text-amber-600" />
            Notfallkoffer
          </span>
        );
      case 'other':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            <Tag className="h-3 w-3 text-slate-600" />
            Tasche / Box
          </span>
        );
      case 'backpack':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
            <Briefcase className="h-3 w-3 text-red-600" />
            Notfallrucksack
          </span>
        );
    }
  };

  const handleOpenAddBackpack = (defaultType: ContainerType = 'backpack') => {
    setEditingBackpack({
      id: 'bp-' + Date.now(),
      name: '',
      model: defaultType === 'equipment_bag' ? 'Weinmann / Corpuls Zubehörtasche' : 'PAX Wasserkuppe',
      type: defaultType,
      isTemplate: true,
      compartments: [
        { id: 'bpc-' + Date.now() + '-1', name: 'Hauptfach', sortOrder: 0, items: [], pouches: [] },
        { id: 'bpc-' + Date.now() + '-2', name: 'Seitentasche / Zubehör', sortOrder: 1, items: [], pouches: [] },
      ],
    });
    setIsBackpackModalOpen(true);
  };

  const handleOpenEditBackpack = (bp: Backpack) => {
    setEditingBackpack({ ...bp, type: bp.type || 'backpack' });
    setIsBackpackModalOpen(true);
  };

  const handleSaveBackpackMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBackpack?.name?.trim()) return;

    storageService.saveBackpack(editingBackpack as Backpack);
    setIsBackpackModalOpen(false);
    if (editingBackpack.id) {
      setSelectedBackpackId(editingBackpack.id);
    }
  };

  const handleDuplicateBackpack = (bp: Backpack) => {
    const duplicated: Backpack = {
      ...bp,
      id: 'bp-' + Date.now(),
      name: `${bp.name} (Kopie)`,
      compartments: bp.compartments.map(c => ({
        ...c,
        id: 'bpc-' + Math.random().toString(36).substr(2, 9),
        items: c.items.map(i => ({ ...i, id: 'bpi-' + Math.random().toString(36).substr(2, 9) })),
        pouches: c.pouches.map(p => ({ ...p, id: 'bpp-' + Math.random().toString(36).substr(2, 9) })),
      })),
      createdAt: new Date().toISOString(),
    };
    storageService.saveBackpack(duplicated);
    setSelectedBackpackId(duplicated.id);
  };

  const handleDeleteBackpack = (bp: Backpack) => {
    if (confirm(`Behälter "${bp.name}" wirklich löschen?`)) {
      storageService.deleteBackpack(bp.id);
      const remaining = backpacks.filter(b => b.id !== bp.id);
      if (remaining.length > 0) setSelectedBackpackId(remaining[0].id);
    }
  };

  const handleAddCompartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBackpack || !newCompartmentName.trim()) return;

    const newComp: BackpackCompartment = {
      id: 'bpc-' + Date.now(),
      name: newCompartmentName.trim(),
      imagePath: newCompImagePath || undefined,
      sortOrder: selectedBackpack.compartments.length,
      items: [],
      pouches: [],
    };

    const updated = {
      ...selectedBackpack,
      compartments: [...selectedBackpack.compartments, newComp],
    };

    storageService.saveBackpack(updated);
    setNewCompartmentName('');
    setNewCompImagePath('');
    setIsNewCompartmentOpen(false);
  };

  const handleDeleteCompartment = (compIdx: number) => {
    if (!selectedBackpack) return;
    if (confirm('Dieses Fach samt Inhalt entfernen?')) {
      const updatedCompartments = selectedBackpack.compartments.filter((_, idx) => idx !== compIdx);
      storageService.saveBackpack({
        ...selectedBackpack,
        compartments: updatedCompartments,
      });
    }
  };

  // Image Upload helpers
  const triggerBpCompImageUpload = (compId: string) => {
    setActiveUploadCompId(compId);
    bpCompFileInputRef.current?.click();
  };

  const handleBpCompImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeUploadCompId || !selectedBackpack) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const base64 = event.target?.result as string;
      const updatedCompartments = selectedBackpack.compartments.map(comp => {
        if (comp.id === activeUploadCompId) {
          return { ...comp, imagePath: base64 };
        }
        return comp;
      });
      storageService.saveBackpack({ ...selectedBackpack, compartments: updatedCompartments });
      setActiveUploadCompId(null);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveBpCompImage = (compId: string) => {
    if (!selectedBackpack) return;
    const updatedCompartments = selectedBackpack.compartments.map(comp => {
      if (comp.id === compId) {
        const copy = { ...comp };
        delete copy.imagePath;
        return copy;
      }
      return comp;
    });
    storageService.saveBackpack({ ...selectedBackpack, compartments: updatedCompartments });
  };

  // Assign to Compartment
  const handleAssignToCompartment = () => {
    if (!selectedBackpack || !assignmentModal || !selectedAssignId) return;

    const updatedCompartments = selectedBackpack.compartments.map(comp => {
      if (comp.id !== assignmentModal.compartmentId) return comp;

      if (assignmentModal.type === 'ITEM') {
        const existing = comp.items.find(i => i.itemId === selectedAssignId);
        if (existing) {
          return {
            ...comp,
            items: comp.items.map(i =>
              i.itemId === selectedAssignId
                ? { ...i, quantity: i.quantity + Number(assignQuantity) }
                : i
            ),
          };
        } else {
          return {
            ...comp,
            items: [
              ...comp.items,
              {
                id: 'bpi-' + Date.now(),
                itemId: selectedAssignId,
                quantity: Number(assignQuantity) || 1,
                sortOrder: comp.items.length,
              },
            ],
          };
        }
      } else {
        const existing = comp.pouches.find(p => p.pouchId === selectedAssignId);
        if (existing) {
          return {
            ...comp,
            pouches: comp.pouches.map(p =>
              p.pouchId === selectedAssignId
                ? { ...p, quantity: p.quantity + Number(assignQuantity) }
                : p
            ),
          };
        } else {
          return {
            ...comp,
            pouches: [
              ...comp.pouches,
              {
                id: 'bpp-' + Date.now(),
                pouchId: selectedAssignId,
                quantity: Number(assignQuantity) || 1,
                sortOrder: comp.pouches.length,
              },
            ],
          };
        }
      }
    });

    storageService.saveBackpack({ ...selectedBackpack, compartments: updatedCompartments });
    setAssignmentModal(null);
    setSelectedAssignId('');
    setAssignQuantity(1);
  };

  const handleUpdateItemQuantity = (compartmentId: string, bpiId: string, delta: number) => {
    if (!selectedBackpack) return;
    const updated = selectedBackpack.compartments.map(comp => {
      if (comp.id !== compartmentId) return comp;
      return {
        ...comp,
        items: comp.items.map(i => i.id === bpiId ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i),
      };
    });
    storageService.saveBackpack({ ...selectedBackpack, compartments: updated });
  };

  const handleRemoveItem = (compartmentId: string, bpiId: string) => {
    if (!selectedBackpack) return;
    const updated = selectedBackpack.compartments.map(comp => {
      if (comp.id !== compartmentId) return comp;
      return {
        ...comp,
        items: comp.items.filter(i => i.id !== bpiId),
      };
    });
    storageService.saveBackpack({ ...selectedBackpack, compartments: updated });
  };

  const handleExecuteArticleSwap = () => {
    if (!selectedBackpack || !swapModal || !replacementItemId) return;
    const updated = selectedBackpack.compartments.map(comp => {
      if (comp.id !== swapModal.compartmentId) return comp;
      return {
        ...comp,
        items: comp.items.map(i => i.id === swapModal.bpiId ? { ...i, itemId: replacementItemId } : i),
      };
    });
    storageService.saveBackpack({ ...selectedBackpack, compartments: updated });
    setSwapModal(null);
    setReplacementItemId('');
  };

  const handleUpdatePouchQuantity = (compartmentId: string, bppId: string, delta: number) => {
    if (!selectedBackpack) return;
    const updated = selectedBackpack.compartments.map(comp => {
      if (comp.id !== compartmentId) return comp;
      return {
        ...comp,
        pouches: comp.pouches.map(p => p.id === bppId ? { ...p, quantity: Math.max(1, p.quantity + delta) } : p),
      };
    });
    storageService.saveBackpack({ ...selectedBackpack, compartments: updated });
  };

  const handleRemovePouch = (compartmentId: string, bppId: string) => {
    if (!selectedBackpack) return;
    const updated = selectedBackpack.compartments.map(comp => {
      if (comp.id !== compartmentId) return comp;
      return {
        ...comp,
        pouches: comp.pouches.filter(p => p.id !== bppId),
      };
    });
    storageService.saveBackpack({ ...selectedBackpack, compartments: updated });
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-6 max-w-7xl mx-auto w-full">
      {/* Hidden File Inputs */}
      <input
        type="file"
        ref={bpCompFileInputRef}
        accept="image/*"
        onChange={handleBpCompImageFileChange}
        className="hidden"
      />
      <input
        type="file"
        ref={newBpCompFileInputRef}
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => setNewCompImagePath(ev.target?.result as string);
            reader.readAsDataURL(file);
          }
        }}
        className="hidden"
      />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-red-600" />
            Notfallrucksäcke & Gerätetaschen
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Verwalte Notfallrucksäcke, Notfallkoffer sowie Gerätetaschen (Beatmungsgeräte, EKG, Absaugung) mit Fächern und Artikeln
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => handleOpenAddBackpack('equipment_bag')}
            className="flex items-center space-x-1.5 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-300 text-xs font-bold rounded-lg shadow-2xs transition-all cursor-pointer"
          >
            <Wind className="h-4 w-4 text-blue-600" />
            <span>+ Neue Gerätetasche</span>
          </button>

          <button
            onClick={() => handleOpenAddBackpack('backpack')}
            className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>+ Neuer Rucksack</span>
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left List (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50 space-y-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Behälter oder Modell suchen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500"
              />
            </div>

            {/* Container Type Filter Chips */}
            <div className="flex gap-1 overflow-x-auto pb-1 text-[10px] font-bold">
              <button
                onClick={() => setContainerTypeFilter('ALL')}
                className={`px-2 py-1 rounded-md transition-all whitespace-nowrap ${
                  containerTypeFilter === 'ALL' ? 'bg-slate-900 text-white' : 'bg-slate-200/70 text-slate-600 hover:bg-slate-200'
                }`}
              >
                Alle ({backpacks.length})
              </button>
              <button
                onClick={() => setContainerTypeFilter('backpack')}
                className={`px-2 py-1 rounded-md transition-all whitespace-nowrap ${
                  containerTypeFilter === 'backpack' ? 'bg-red-600 text-white' : 'bg-red-50 text-red-800 hover:bg-red-100'
                }`}
              >
                🎒 Rucksäcke
              </button>
              <button
                onClick={() => setContainerTypeFilter('equipment_bag')}
                className={`px-2 py-1 rounded-md transition-all whitespace-nowrap ${
                  containerTypeFilter === 'equipment_bag' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-800 hover:bg-blue-100'
                }`}
              >
                🫁 Gerätetaschen
              </button>
              <button
                onClick={() => setContainerTypeFilter('case')}
                className={`px-2 py-1 rounded-md transition-all whitespace-nowrap ${
                  containerTypeFilter === 'case' ? 'bg-amber-600 text-white' : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                💼 Koffer
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredBackpacks.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-center p-4">
                <Briefcase className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-600">Keine Rucksäcke/Taschen vorhanden</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Erstelle deinen ersten Notfallrucksack oder Koffer</p>
                <button
                  onClick={() => handleOpenAddBackpack()}
                  className="mt-3 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  + Neuen Rucksack anlegen
                </button>
              </div>
            ) : (
              filteredBackpacks.map((bp) => {
                const isSelected = selectedBackpack?.id === bp.id;
                const totalPouches = bp.compartments.reduce((acc, c) => acc + c.pouches.length, 0);
                const totalItems = bp.compartments.reduce((acc, c) => acc + c.items.length, 0);

                return (
                  <div
                    key={bp.id}
                    onClick={() => setSelectedBackpackId(bp.id)}
                    className={`p-3 rounded-xl transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-red-50/60 border-red-500 shadow-sm ring-1 ring-red-500/20'
                        : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-xs text-slate-900 line-clamp-1">
                        {bp.name}
                      </span>
                      <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${isSelected ? 'text-red-600 translate-x-0.5' : 'text-slate-400'}`} />
                    </div>
                    
                    <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 flex-wrap">
                      {getContainerTypeBadge(bp.type)}
                      <span className="text-[10px] text-slate-600 font-semibold">
                        {bp.compartments.length} Fächer | {totalPouches} Taschen | {totalItems} Art.
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor (8 Cols) */}
        {selectedBackpack ? (
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
            {/* Header */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center space-x-2 flex-wrap">
                  {getContainerTypeBadge(selectedBackpack.type)}
                  <h2 className="text-base font-extrabold text-slate-900">
                    {selectedBackpack.name}
                  </h2>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-white text-slate-700 border border-slate-300 font-mono font-bold">
                    {selectedBackpack.model || 'Standard'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  {selectedBackpack.compartments.length} Unterteilungen / Taschenfächer definiert
                </p>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setIsNewCompartmentOpen(true)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold border border-emerald-300 transition-colors"
                >
                  <FolderPlus className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Fach hinzufügen</span>
                </button>
                <button
                  onClick={() => handleDuplicateBackpack(selectedBackpack)}
                  className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200"
                  title="Duplizieren"
                >
                  <Copy className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleOpenEditBackpack(selectedBackpack)}
                  className="p-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-600 border border-slate-200"
                  title="Bearbeiten"
                >
                  <Edit3 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteBackpack(selectedBackpack)}
                  className="p-1.5 rounded-lg bg-white hover:bg-red-50 text-slate-400 hover:text-red-600 border border-slate-200 hover:border-red-200"
                  title="Löschen"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Compartments Scrollable */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {selectedBackpack.compartments.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
                  <Briefcase className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-600">Noch keine Fächer angelegt</p>
                  <button
                    onClick={() => setIsNewCompartmentOpen(true)}
                    className="mt-3 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold"
                  >
                    Erstes Fach anlegen
                  </button>
                </div>
              ) : (
                selectedBackpack.compartments.map((comp, compIdx) => (
                  <div key={comp.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-2xs">
                    
                    {/* Compartment Header */}
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 mb-3">
                      <div className="flex items-center space-x-2">
                        <span className="h-6 w-6 rounded-md bg-slate-200 text-slate-700 flex items-center justify-center font-bold text-xs">
                          {compIdx + 1}
                        </span>
                        <h3 className="font-bold text-sm text-slate-900">{comp.name}</h3>
                      </div>

                      <div className="flex items-center space-x-1.5">
                        <button
                          onClick={() => setAssignmentModal({ compartmentId: comp.id, type: 'POUCH' })}
                          className="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold flex items-center gap-1"
                        >
                          <Layers className="h-3 w-3 text-blue-600" />
                          <span>+ Modultasche</span>
                        </button>
                        <button
                          onClick={() => setAssignmentModal({ compartmentId: comp.id, type: 'ITEM' })}
                          className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-bold flex items-center gap-1"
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

                    {/* Compartment Image & Content Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                      
                      {/* Optional Compartment Photo */}
                      <div className="md:col-span-3">
                        {comp.imagePath ? (
                          <div className="relative group rounded-lg overflow-hidden border border-slate-200 bg-white aspect-4/3">
                            <img src={comp.imagePath} alt={comp.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-slate-900/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button
                                onClick={() => triggerBpCompImageUpload(comp.id)}
                                className="p-1.5 bg-white text-slate-800 rounded-md text-xs font-bold"
                                title="Foto ändern"
                              >
                                Ändern
                              </button>
                              <button
                                onClick={() => handleRemoveBpCompImage(comp.id)}
                                className="p-1.5 bg-red-600 text-white rounded-md text-xs font-bold"
                                title="Foto entfernen"
                              >
                                Löschen
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => triggerBpCompImageUpload(comp.id)}
                            className="w-full h-24 border border-dashed border-slate-300 rounded-lg bg-white/60 hover:bg-white flex flex-col items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
                          >
                            <Camera className="h-5 w-5 mb-1 text-slate-400" />
                            <span className="text-[10px] font-semibold">Foto hinzufügen</span>
                          </button>
                        )}
                      </div>

                      {/* Items & Pouches List */}
                      <div className="md:col-span-9 space-y-2">
                        {comp.pouches.length === 0 && comp.items.length === 0 ? (
                          <p className="text-xs text-slate-400 italic py-2">Kein Inhalt verlastet</p>
                        ) : (
                          <>
                            {/* Pouches */}
                            {comp.pouches.map((bpp) => {
                              const pch = pouchMap.get(bpp.pouchId);
                              return (
                                <div
                                  key={bpp.id}
                                  className="flex items-center justify-between p-2 rounded-lg bg-blue-50/70 border border-blue-200 text-xs"
                                >
                                  <div className="flex items-center gap-2">
                                    <Layers className="h-4 w-4 text-blue-600 shrink-0" />
                                    <span className="font-bold text-slate-900">
                                      {pch ? pch.name : 'Unbekannte Modultasche'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <div className="flex items-center border border-slate-200 rounded bg-white">
                                      <button
                                        onClick={() => handleUpdatePouchQuantity(comp.id, bpp.id, -1)}
                                        className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 font-bold"
                                      >
                                        -
                                      </button>
                                      <span className="px-2 py-0.5 font-bold text-slate-900">{bpp.quantity}x</span>
                                      <button
                                        onClick={() => handleUpdatePouchQuantity(comp.id, bpp.id, 1)}
                                        className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-100 font-bold"
                                      >
                                        +
                                      </button>
                                    </div>
                                    <button
                                      onClick={() => handleRemovePouch(comp.id, bpp.id)}
                                      className="p-1 text-slate-400 hover:text-red-600"
                                    >
                                      <X className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}

                            {/* Direct Items */}
                            {comp.items.map((bpi) => {
                              const itm = itemMap.get(bpi.itemId);
                              return (
                                <div
                                  key={bpi.id}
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
                                    <button
                                      onClick={() => {
                                        setSwapModal({
                                          compartmentId: comp.id,
                                          bpiId: bpi.id,
                                          currentItemId: bpi.itemId,
                                          quantity: bpi.quantity
                                        });
                                        setReplacementItemId(items.find(i => i.id !== bpi.itemId)?.id || '');
                                      }}
                                      className="px-2 py-0.5 rounded bg-slate-100 hover:bg-amber-50 hover:text-amber-800 hover:border-amber-300 text-slate-600 border border-slate-200 text-[10px] font-bold flex items-center gap-1 transition-colors"
                                      title="Artikel gegen einen anderen austauschen"
                                    >
                                      <RefreshCw className="h-3 w-3" />
                                      <span>Tausch</span>
                                    </button>

                                    <div className="flex items-center border border-slate-200 rounded bg-slate-50">
                                      <button
                                        onClick={() => handleUpdateItemQuantity(comp.id, bpi.id, -1)}
                                        className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-200 font-bold"
                                      >
                                        -
                                      </button>
                                      <span className="px-2 py-0.5 font-bold text-slate-900">
                                        {bpi.quantity} {itm?.unit || 'Stk'}
                                      </span>
                                      <button
                                        onClick={() => handleUpdateItemQuantity(comp.id, bpi.id, 1)}
                                        className="px-1.5 py-0.5 text-slate-600 hover:bg-slate-200 font-bold"
                                      >
                                        +
                                      </button>
                                    </div>

                                    <button
                                      onClick={() => handleRemoveItem(comp.id, bpi.id)}
                                      className="p-1 text-slate-400 hover:text-red-600"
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
              <Briefcase className="h-8 w-8" />
            </div>
            <h2 className="text-base font-bold text-slate-900 mb-1">Kein Rucksack / Koffer ausgewählt</h2>
            <p className="text-xs text-slate-500 max-w-md mb-6 leading-relaxed">
              Erstelle Notfallrucksäcke, Gerätetaschen oder Notfallkoffer, unterteile sie in Fächer und weise ihnen Modultaschen oder Einzelartikel zu.
            </p>
            <button
              onClick={() => handleOpenAddBackpack()}
              className="flex items-center space-x-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Ersten Rucksack anlegen</span>
            </button>
          </div>
        )}
      </div>

      {/* Backpack Meta Modal */}
      {isBackpackModalOpen && editingBackpack && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">
                {editingBackpack.name ? 'Behälter bearbeiten' : 'Neuen Behälter anlegen'}
              </h2>
              <button
                onClick={() => setIsBackpackModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveBackpackMeta} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Behälter-Typ *
                </label>
                <select
                  value={editingBackpack.type || 'backpack'}
                  onChange={(e) => setEditingBackpack({ ...editingBackpack, type: e.target.value as ContainerType })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-bold focus:outline-none focus:border-red-500"
                >
                  <option value="backpack">🎒 Notfallrucksack (z.B. Pax Wasserkuppe)</option>
                  <option value="equipment_bag">🫁 Gerätetasche (Beatmung Medumat, Corpuls EKG, Absaugung)</option>
                  <option value="case">💼 Notfallkoffer & Ampullarium (z.B. Ulmer Koffer)</option>
                  <option value="other">📦 Sonstiger Behälter / Modulbox</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Name der Vorlage *
                </label>
                <input
                  type="text"
                  required
                  placeholder="z. B. Beatmungstasche Medumat oder Notfallrucksack Primär"
                  value={editingBackpack.name || ''}
                  onChange={(e) => setEditingBackpack({ ...editingBackpack, name: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Modell / Hersteller
                </label>
                <input
                  type="text"
                  placeholder="z. B. Weinmann Medumat Standard 2 Zubehörtasche / PAX"
                  value={editingBackpack.model || ''}
                  onChange={(e) => setEditingBackpack({ ...editingBackpack, model: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsBackpackModalOpen(false)}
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

      {/* New Compartment Modal */}
      {isNewCompartmentOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FolderPlus className="h-4 w-4 text-emerald-600" />
                Neues Fach / Tasche anlegen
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
                  Name der Unterteilung *
                </label>
                <input
                  type="text"
                  required
                  placeholder="z. B. Seitentasche Beatmungsschlauch, Hauptfach..."
                  value={newCompartmentName}
                  onChange={(e) => setNewCompartmentName(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-red-500"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Foto für Fach (optional)
                </label>
                {newCompImagePath ? (
                  <div className="border rounded-lg p-2 flex items-center gap-2">
                    <img src={newCompImagePath} alt="Preview" className="h-10 w-14 object-cover rounded" />
                    <span className="text-xs text-slate-600 flex-1">Foto ausgewählt</span>
                    <button
                      type="button"
                      onClick={() => setNewCompImagePath('')}
                      className="text-red-600 p-1"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => newBpCompFileInputRef.current?.click()}
                    className="w-full py-2 border border-dashed rounded-lg flex items-center justify-center gap-2 text-slate-600 bg-slate-50 hover:bg-slate-100"
                  >
                    <Camera className="h-4 w-4 text-slate-500" />
                    <span>Foto auswählen</span>
                  </button>
                )}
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
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs"
                >
                  Anlegen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assignment Modal */}
      {assignmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                {assignmentModal.type === 'POUCH' ? (
                  <>
                    <Layers className="h-4 w-4 text-blue-600" />
                    Modultasche in Fach verlasten
                  </>
                ) : (
                  <>
                    <Package className="h-4 w-4 text-emerald-600" />
                    Einzelartikel in Fach verlasten
                  </>
                )}
              </h2>
              <button
                onClick={() => setAssignmentModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  {assignmentModal.type === 'POUCH' ? 'Modultasche auswählen' : 'Artikel auswählen'}
                </label>

                {assignmentModal.type === 'POUCH' ? (
                  <select
                    value={selectedAssignId}
                    onChange={(e) => setSelectedAssignId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                  >
                    <option value="">-- Modultasche wählen --</option>
                    {pouches.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} [{p.colorTag}] ({p.items.length} Artikel)
                      </option>
                    ))}
                  </select>
                ) : (
                  <select
                    value={selectedAssignId}
                    onChange={(e) => setSelectedAssignId(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                  >
                    <option value="">-- Artikel wählen --</option>
                    {items.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name} ({i.unit})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Soll-Menge
                </label>
                <input
                  type="number"
                  min="1"
                  value={assignQuantity}
                  onChange={(e) => setAssignQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-bold focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setAssignmentModal(null)}
                  className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
                >
                  Abbrechen
                </button>
                <button
                  type="button"
                  onClick={handleAssignToCompartment}
                  disabled={!selectedAssignId}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white font-bold shadow-sm cursor-pointer"
                >
                  Verlasten
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Article Swap Modal */}
      {swapModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-amber-50">
              <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
                <RefreshCw className="h-4 w-4 text-amber-600" />
                Artikel im Fach austauschen
              </h2>
              <button
                onClick={() => setSwapModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold uppercase">Bisheriger Artikel</span>
                <p className="font-bold text-slate-900 text-sm mt-0.5">
                  {itemMap.get(swapModal.currentItemId)?.name || 'Aktueller Artikel'}
                </p>
                <span className="text-[11px] text-slate-500">Menge: {swapModal.quantity} {itemMap.get(swapModal.currentItemId)?.unit}</span>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Neuen Ersatz-Artikel auswählen *
                </label>
                <select
                  value={replacementItemId}
                  onChange={(e) => setReplacementItemId(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Artikel wählen --</option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({i.unit})
                    </option>
                  ))}
                </select>
              </div>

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
                  onClick={handleExecuteArticleSwap}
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

    </div>
  );
};
