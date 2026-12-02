// src/components/Pouches/PouchManager.tsx
import React, { useState } from 'react';
import { 
  Layers, 
  Plus, 
  Trash2, 
  Edit3, 
  Copy, 
  Search, 
  Package, 
  Check, 
  X,
  ChevronRight,
  AlertCircle
} from 'lucide-react';
import { ModulePouch, Item, PouchColor, PouchItem } from '../../types';
import { StorageService } from '../../services/storageService';

interface PouchManagerProps {
  pouches: ModulePouch[];
  items: Item[];
  storageService: StorageService;
  onOpenLabels?: (pouchId?: string) => void;
}

const COLOR_OPTIONS: { key: PouchColor; label: string; class: string; bg: string; text: string }[] = [
  { key: 'blue', label: 'Blau (Atmung/Diagnostik)', class: 'badge-blue', bg: '#2563eb', text: '#1e40af' },
  { key: 'red', label: 'Rot (Kreislauf/Zugang)', class: 'badge-red', bg: '#dc2626', text: '#991b1b' },
  { key: 'green', label: 'Grün (Trauma/Wunde)', class: 'badge-green', bg: '#16a34a', text: '#166534' },
  { key: 'yellow', label: 'Gelb (Pädiatrie/Kinder)', class: 'badge-yellow', bg: '#ca8a04', text: '#854d0e' },
  { key: 'orange', label: 'Orange (Sonderausrüstung)', class: 'badge-orange', bg: '#ea580c', text: '#9a3412' },
  { key: 'purple', label: 'Lila (Verbrennung/Gift)', class: 'badge-purple', bg: '#9333ea', text: '#6b21a8' },
  { key: 'gray', label: 'Grau/Schwarz (Zubehör)', class: 'badge-gray', bg: '#475569', text: '#1e293b' },
];

export const PouchManager: React.FC<PouchManagerProps> = ({
  pouches,
  items,
  storageService,
  onOpenLabels,
}) => {
  const [selectedPouchId, setSelectedPouchId] = useState<string>(pouches[0]?.id || '');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Item Adder in selected pouch
  const [isAddingItem, setIsAddingItem] = useState(false);
  const [selectedItemToAdd, setSelectedItemToAdd] = useState<string>('');
  const [itemQuantityToAdd, setItemQuantityToAdd] = useState<number>(1);

  // Edit / Create Pouch Metadata Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPouch, setEditingPouch] = useState<Partial<ModulePouch> | null>(null);

  const selectedPouch = pouches.find(p => p.id === selectedPouchId) || pouches[0];

  const filteredPouches = pouches.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const itemMap = new Map<string, Item>(items.map(i => [i.id, i]));

  const handleOpenAddPouch = () => {
    setEditingPouch({
      id: 'pouch-' + Date.now(),
      name: '',
      colorTag: 'blue',
      description: '',
      isTemplate: true,
      items: [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEditPouch = (pouch: ModulePouch) => {
    setEditingPouch({ ...pouch });
    setIsModalOpen(true);
  };

  const handleSavePouchMeta = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPouch?.name?.trim()) return;

    storageService.savePouch(editingPouch as ModulePouch);
    setIsModalOpen(false);
    if (editingPouch.id) {
      setSelectedPouchId(editingPouch.id);
    }
  };

  const handleDuplicatePouch = (pouch: ModulePouch) => {
    const duplicated: ModulePouch = {
      ...pouch,
      id: 'pouch-' + Date.now(),
      name: `${pouch.name} (Kopie)`,
      items: pouch.items.map(i => ({ ...i, id: 'pi-' + Math.random().toString(36).substr(2, 9) })),
      createdAt: new Date().toISOString(),
    };
    storageService.savePouch(duplicated);
    setSelectedPouchId(duplicated.id);
  };

  const handleDeletePouch = (pouch: ModulePouch) => {
    if (confirm(`Modultasche "${pouch.name}" wirklich löschen?`)) {
      storageService.deletePouch(pouch.id);
      const remaining = pouches.filter(p => p.id !== pouch.id);
      if (remaining.length > 0) setSelectedPouchId(remaining[0].id);
    }
  };

  const handleAddItemToPouch = () => {
    if (!selectedPouch || !selectedItemToAdd) return;

    const existingIdx = selectedPouch.items.findIndex(i => i.itemId === selectedItemToAdd);
    let updatedItems: PouchItem[];

    if (existingIdx >= 0) {
      updatedItems = [...selectedPouch.items];
      updatedItems[existingIdx].quantity += Number(itemQuantityToAdd);
    } else {
      updatedItems = [
        ...selectedPouch.items,
        {
          id: 'pi-' + Date.now(),
          itemId: selectedItemToAdd,
          quantity: Number(itemQuantityToAdd) || 1,
          sortOrder: selectedPouch.items.length,
        }
      ];
    }

    storageService.savePouch({
      ...selectedPouch,
      items: updatedItems,
    });

    setIsAddingItem(false);
    setSelectedItemToAdd('');
    setItemQuantityToAdd(1);
  };

  const handleUpdateItemQuantity = (piId: string, delta: number) => {
    if (!selectedPouch) return;
    const updated = selectedPouch.items.map(pi => {
      if (pi.id === piId) {
        const newQty = Math.max(1, pi.quantity + delta);
        return { ...pi, quantity: newQty };
      }
      return pi;
    });

    storageService.savePouch({
      ...selectedPouch,
      items: updated,
    });
  };

  const handleRemoveItemFromPouch = (piId: string) => {
    if (!selectedPouch) return;
    const updated = selectedPouch.items.filter(pi => pi.id !== piId);
    storageService.savePouch({
      ...selectedPouch,
      items: updated,
    });
  };

  const getColorMeta = (color: PouchColor) => {
    return COLOR_OPTIONS.find(c => c.key === color) || COLOR_OPTIONS[0];
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-6 max-w-7xl mx-auto w-full">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Layers className="h-5 w-5 text-red-600" />
            Modultaschen-Vorlagen & Konfiguration
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Definiere standardisierte Modultaschen nach Farbcode für Notfallrucksäcke und Fahrzeugfächer
          </p>
        </div>

        <button
          onClick={handleOpenAddPouch}
          className="flex items-center space-x-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer w-fit"
        >
          <Plus className="h-4 w-4" />
          <span>Neue Modultasche erstellen</span>
        </button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">
        
        {/* Left List (4 Cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
          <div className="p-3 border-b border-slate-200 bg-slate-50">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Modultasche suchen..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {filteredPouches.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-center p-4">
                <Layers className="h-8 w-8 text-slate-300 mb-2" />
                <p className="text-xs font-semibold text-slate-600">Keine Modultaschen vorhanden</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Erstelle deine erste Standard-Modultasche</p>
                <button
                  onClick={handleOpenAddPouch}
                  className="mt-3 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer"
                >
                  + Neue Modultasche erstellen
                </button>
              </div>
            ) : (
              filteredPouches.map((pouch) => {
                const isSelected = selectedPouch?.id === pouch.id;
                const color = getColorMeta(pouch.colorTag);
                return (
                  <div
                    key={pouch.id}
                    onClick={() => setSelectedPouchId(pouch.id)}
                    className={`p-3 rounded-xl transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-red-50/60 border-red-500 shadow-sm ring-1 ring-red-500/20'
                        : 'bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 shadow-2xs"
                          style={{ backgroundColor: color.bg }}
                        />
                        <span className="font-bold text-xs text-slate-900 line-clamp-1">
                          {pouch.name}
                        </span>
                      </div>
                      <ChevronRight className={`h-4 w-4 transition-transform ${isSelected ? 'text-red-600 translate-x-0.5' : 'text-slate-400'}`} />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 pl-5">
                      <span>{pouch.items.length} Artikel zugewiesen</span>
                      <span className="text-[10px] uppercase font-mono font-bold" style={{ color: color.text }}>
                        {pouch.colorTag}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Editor (8 Cols) */}
        {selectedPouch ? (
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col overflow-hidden">
            {/* Pouch Header Details */}
            <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center space-x-3">
                <span
                  className="w-4 h-4 rounded-full shrink-0 shadow-sm ring-2 ring-white"
                  style={{ backgroundColor: getColorMeta(selectedPouch.colorTag).bg }}
                />
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    {selectedPouch.name}
                  </h2>
                  <p className="text-xs text-slate-500 font-medium">
                    {selectedPouch.description || 'Keine Beschreibung hinterlegt'}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {onOpenLabels && (
                  <button
                    onClick={() => onOpenLabels(selectedPouch.id)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold border border-indigo-200 transition-colors cursor-pointer"
                    title="Etikett im Druckcenter entwerfen / drucken"
                  >
                    <Layers className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Label drucken</span>
                  </button>
                )}
                <button
                  onClick={() => handleDuplicatePouch(selectedPouch)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer"
                  title="Duplizieren"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>Kopieren</span>
                </button>
                <button
                  onClick={() => handleOpenEditPouch(selectedPouch)}
                  className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 transition-colors cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Bearbeiten</span>
                </button>
                <button
                  onClick={() => handleDeletePouch(selectedPouch)}
                  className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 transition-colors cursor-pointer"
                  title="Löschen"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Pouch Content Items */}
            <div className="flex-1 flex flex-col overflow-hidden p-5 bg-slate-50/40">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
                  <Package className="h-4 w-4 text-red-600" />
                  Enthaltene Artikel & Soll-Mengen ({selectedPouch.items.length})
                </h3>

                {!isAddingItem && (
                  <button
                    onClick={() => setIsAddingItem(true)}
                    className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Artikel hinzufügen</span>
                  </button>
                )}
              </div>

              {/* Add Item Inline Card */}
              {isAddingItem && (
                <div className="p-4 rounded-xl bg-white border border-slate-300 mb-4 shadow-sm animate-in fade-in duration-150">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-800">Artikel zu "{selectedPouch.name}" hinzufügen</span>
                    <button
                      onClick={() => setIsAddingItem(false)}
                      className="text-slate-400 hover:text-slate-700"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3 text-xs">
                    <div className="md:col-span-8">
                      <select
                        value={selectedItemToAdd}
                        onChange={(e) => setSelectedItemToAdd(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                      >
                        <option value="">-- Artikel aus Katalog wählen --</option>
                        {items.map(itm => (
                          <option key={itm.id} value={itm.id}>
                            {itm.name} ({itm.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2">
                      <input
                        type="number"
                        min="1"
                        value={itemQuantityToAdd}
                        onChange={(e) => setItemQuantityToAdd(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-bold text-center focus:outline-none focus:border-red-500"
                        placeholder="Menge"
                      />
                    </div>

                    <div className="md:col-span-2 flex items-center">
                      <button
                        onClick={handleAddItemToPouch}
                        disabled={!selectedItemToAdd}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white rounded-lg font-bold transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>Hinzufügen</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Items List */}
              <div className="flex-1 overflow-y-auto space-y-2">
                {selectedPouch.items.length === 0 ? (
                  <div className="h-48 flex flex-col items-center justify-center text-slate-400 border border-dashed border-slate-300 rounded-xl bg-white">
                    <AlertCircle className="h-8 w-8 text-slate-300 mb-2" />
                    <p className="text-xs font-medium">Diese Modultasche enthält noch keine Artikel.</p>
                    <button
                      onClick={() => setIsAddingItem(true)}
                      className="mt-3 text-xs text-red-600 font-bold hover:underline"
                    >
                      Jetzt ersten Artikel hinzufügen
                    </button>
                  </div>
                ) : (
                  selectedPouch.items.map((pi, idx) => {
                    const itm = itemMap.get(pi.itemId);
                    return (
                      <div
                        key={pi.id}
                        className="p-3 bg-white hover:bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between transition-colors text-xs shadow-2xs"
                      >
                        <div className="flex items-center space-x-3">
                          <span className="font-mono text-[11px] text-slate-400 font-bold w-5">
                            {idx + 1}.
                          </span>
                          <div>
                            <span className="font-semibold text-slate-900">
                              {itm ? itm.name : 'Unbekannter Artikel'}
                            </span>
                          </div>
                        </div>

                        {/* Quantity Controls */}
                        <div className="flex items-center space-x-3">
                          <div className="flex items-center space-x-1 bg-slate-50 px-2 py-1 rounded-lg border border-slate-300">
                            <button
                              onClick={() => handleUpdateItemQuantity(pi.id, -1)}
                              className="w-5 h-5 flex items-center justify-center rounded bg-white hover:bg-slate-200 text-slate-700 font-bold border border-slate-200"
                            >
                              -
                            </button>
                            <span className="w-8 text-center font-bold text-slate-900">
                              {pi.quantity}
                            </span>
                            <button
                              onClick={() => handleUpdateItemQuantity(pi.id, 1)}
                              className="w-5 h-5 flex items-center justify-center rounded bg-white hover:bg-slate-200 text-slate-700 font-bold border border-slate-200"
                            >
                              +
                            </button>
                            <span className="text-[11px] text-slate-500 pl-1">
                              {itm?.unit || 'Stk'}
                            </span>
                          </div>

                          <button
                            onClick={() => handleRemoveItemFromPouch(pi.id)}
                            className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors"
                            title="Artikel aus Tasche entfernen"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="lg:col-span-8 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col items-center justify-center p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-100 shadow-xs">
              <Layers className="h-8 w-8" />
            </div>
            <h2 className="text-base font-bold text-slate-900 mb-1">Keine Modultasche ausgewählt</h2>
            <p className="text-xs text-slate-500 max-w-md mb-6 leading-relaxed">
              Erstelle farbcodierte Modultaschen (z.B. Atmung, Diagnostik, Zugang, Trauma) und weise ihnen Soll-Mengen aus dem 512-Artikel-Katalog zu.
            </p>
            <button
              onClick={handleOpenAddPouch}
              className="flex items-center space-x-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Erste Modultasche erstellen</span>
            </button>
          </div>
        )}

      </div>

      {/* Metadata Edit Modal */}
      {isModalOpen && editingPouch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-slate-300 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Layers className="h-4 w-4 text-red-600" />
                {editingPouch.id && pouches.some(p => p.id === editingPouch.id) ? 'Modultasche bearbeiten' : 'Neue Modultasche'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSavePouchMeta} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Name der Modultasche *
                </label>
                <input
                  type="text"
                  required
                  placeholder="z. B. Modultasche Atmung / Intubation"
                  value={editingPouch.name || ''}
                  onChange={(e) => setEditingPouch({ ...editingPouch, name: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-bold focus:outline-none focus:border-red-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-2">
                  Farbcode (PAX / Rettungsdienst Standard)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => setEditingPouch({ ...editingPouch, colorTag: c.key })}
                      className={`flex items-center space-x-2 p-2 rounded-lg border text-left transition-all ${
                        editingPouch.colorTag === c.key
                          ? 'bg-slate-100 border-red-600 text-slate-900 shadow-2xs font-bold'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{ backgroundColor: c.bg }}
                      />
                      <span className="text-[11px] font-medium">{c.label.split(' ')[0]}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Beschreibung / Einsatzzweck
                </label>
                <textarea
                  rows={2}
                  placeholder="z. B. Atemwegssicherung Erwachsene nach Algorithmus..."
                  value={editingPouch.description || ''}
                  onChange={(e) => setEditingPouch({ ...editingPouch, description: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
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
