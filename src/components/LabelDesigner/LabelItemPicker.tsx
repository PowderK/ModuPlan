// src/components/LabelDesigner/LabelItemPicker.tsx
import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Truck, 
  Briefcase, 
  Layers, 
  Package, 
  Plus, 
  CheckSquare, 
  Square, 
  Filter,
  CheckCircle2,
  Trash2,
  Copy,
  ChevronRight
} from 'lucide-react';
import { DatabaseState, Vehicle, Backpack, ModulePouch } from '../../types';
import { PrintableLabel, LabelSourceType } from '../../types/label';
import { LabelDataService } from '../../services/labelDataService';
import { COLOR_TAG_MAP } from '../../data/labelPresets';

interface LabelItemPickerProps {
  dbState: DatabaseState;
  selectedLabels: PrintableLabel[];
  onAddLabels: (labels: PrintableLabel[]) => void;
  onRemoveLabel: (id: string) => void;
  onUpdateLabelCopies: (id: string, copies: number) => void;
  onClearSelected: () => void;
  onOpenCustomLabelModal: (label?: PrintableLabel) => void;
}

type CategoryTab = 'pouches' | 'vehicles' | 'backpacks' | 'items' | 'selected';

export const LabelItemPicker: React.FC<LabelItemPickerProps> = ({
  dbState,
  selectedLabels,
  onAddLabels,
  onRemoveLabel,
  onUpdateLabelCopies,
  onClearSelected,
  onOpenCustomLabelModal,
}) => {
  const [activeTab, setActiveTab] = useState<CategoryTab>('pouches');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('all');
  const [selectedBackpackId, setSelectedBackpackId] = useState<string>('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [backpackLevel, setBackpackLevel] = useState<'full' | 'compartments'>('full');

  // Pre-generate available label pools
  const pouchLabels = useMemo(() => LabelDataService.getPouchLabels(dbState), [dbState]);
  const vehicleCompLabels = useMemo(() => LabelDataService.getVehicleCompartmentLabels(dbState), [dbState]);
  const backpackLabels = useMemo(() => LabelDataService.getBackpackLabels(dbState), [dbState]);
  const backpackCompLabels = useMemo(() => LabelDataService.getBackpackCompartmentLabels(dbState), [dbState]);
  const itemLabels = useMemo(() => LabelDataService.getItemLabels(dbState), [dbState]);

  // Map of currently selected label IDs for fast lookup
  const selectedIdMap = useMemo(() => {
    const map = new Map<string, PrintableLabel>();
    selectedLabels.forEach(l => map.set(l.id, l));
    return map;
  }, [selectedLabels]);

  // Filter current pool based on tab & filters
  const currentPool = useMemo(() => {
    let pool: PrintableLabel[] = [];

    if (activeTab === 'pouches') {
      pool = pouchLabels;
    } else if (activeTab === 'vehicles') {
      pool = selectedVehicleId === 'all'
        ? vehicleCompLabels
        : LabelDataService.getVehicleCompartmentLabels(dbState, selectedVehicleId);
    } else if (activeTab === 'backpacks') {
      pool = backpackLevel === 'full'
        ? (selectedBackpackId === 'all' ? backpackLabels : backpackLabels.filter(b => b.sourceId === selectedBackpackId))
        : LabelDataService.getBackpackCompartmentLabels(dbState, selectedBackpackId === 'all' ? undefined : selectedBackpackId);
    } else if (activeTab === 'items') {
      pool = selectedCategoryId === 'all'
        ? itemLabels
        : LabelDataService.getItemLabels(dbState, selectedCategoryId);
    }

    if (!searchQuery.trim()) return pool;

    const q = searchQuery.toLowerCase();
    return pool.filter(l => 
      l.title.toLowerCase().includes(q) ||
      (l.subtitle && l.subtitle.toLowerCase().includes(q)) ||
      (l.categoryOrLocation && l.categoryOrLocation.toLowerCase().includes(q)) ||
      l.items.some(i => i.name.toLowerCase().includes(q))
    );
  }, [
    activeTab, 
    searchQuery, 
    selectedVehicleId, 
    selectedBackpackId, 
    selectedCategoryId, 
    backpackLevel,
    pouchLabels,
    vehicleCompLabels,
    backpackLabels,
    backpackCompLabels,
    itemLabels,
    dbState
  ]);

  const handleToggleSelect = (label: PrintableLabel) => {
    if (selectedIdMap.has(label.id)) {
      onRemoveLabel(label.id);
    } else {
      onAddLabels([{ ...label, copies: 1 }]);
    }
  };

  const handleSelectAllCurrent = () => {
    const toAdd = currentPool.filter(l => !selectedIdMap.has(l.id));
    if (toAdd.length > 0) {
      onAddLabels(toAdd);
    }
  };

  const handleDeselectAllCurrent = () => {
    currentPool.forEach(l => {
      if (selectedIdMap.has(l.id)) {
        onRemoveLabel(l.id);
      }
    });
  };

  const totalSelectedCount = selectedLabels.reduce((acc, l) => acc + (l.copies || 1), 0);

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      {/* Category Tabs Header */}
      <div className="border-b border-slate-200 bg-slate-50/70 p-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center space-x-1 overflow-x-auto py-0.5">
            <button
              onClick={() => setActiveTab('pouches')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                activeTab === 'pouches'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Modultaschen ({pouchLabels.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('vehicles')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                activeTab === 'vehicles'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Truck className="h-3.5 w-3.5" />
              <span>Fahrzeugfächer ({vehicleCompLabels.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('backpacks')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                activeTab === 'backpacks'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Briefcase className="h-3.5 w-3.5" />
              <span>Rucksäcke ({backpackLabels.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('items')}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all shrink-0 cursor-pointer ${
                activeTab === 'items'
                  ? 'bg-red-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              <span>Artikel ({itemLabels.length})</span>
            </button>
          </div>

          {/* Selected queue badge tab */}
          <button
            onClick={() => setActiveTab('selected')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 border cursor-pointer ${
              activeTab === 'selected'
                ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            <CheckCircle2 className={`h-3.5 w-3.5 ${activeTab === 'selected' ? 'text-emerald-400' : 'text-emerald-600'}`} />
            <span>Druckauswahl ({selectedLabels.length} • {totalSelectedCount} Stk)</span>
          </button>
        </div>
      </div>

      {/* Sub-Filters & Search Bar (When not on selected tab) */}
      {activeTab !== 'selected' && (
        <div className="p-3 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center space-x-2 flex-1 min-w-[200px]">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Etiketten, Fächer, Artikel durchsuchen..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500 bg-slate-50/50"
              />
            </div>

            {/* Vehicle subfilter */}
            {activeTab === 'vehicles' && (
              <select
                value={selectedVehicleId}
                onChange={e => setSelectedVehicleId(e.target.value)}
                className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                <option value="all">Alle Fahrzeuge ({dbState.vehicles.length})</option>
                {dbState.vehicles.map(v => (
                  <option key={v.id} value={v.id}>{v.callSign} ({v.compartments?.length || 0} Fächer)</option>
                ))}
              </select>
            )}

            {/* Backpack subfilter & Level */}
            {activeTab === 'backpacks' && (
              <div className="flex items-center space-x-1.5">
                <select
                  value={selectedBackpackId}
                  onChange={e => setSelectedBackpackId(e.target.value)}
                  className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-red-500"
                >
                  <option value="all">Alle Rucksäcke & Taschen</option>
                  {dbState.backpacks.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>

                <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-slate-100 p-0.5 text-[11px]">
                  <button
                    onClick={() => setBackpackLevel('full')}
                    className={`px-2 py-0.5 rounded font-medium ${backpackLevel === 'full' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                  >
                    Gesamt
                  </button>
                  <button
                    onClick={() => setBackpackLevel('compartments')}
                    className={`px-2 py-0.5 rounded font-medium ${backpackLevel === 'compartments' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'}`}
                  >
                    Fächer einzeln
                  </button>
                </div>
              </div>
            )}

            {/* Category subfilter for articles */}
            {activeTab === 'items' && (
              <select
                value={selectedCategoryId}
                onChange={e => setSelectedCategoryId(e.target.value)}
                className="text-xs py-1.5 px-2.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-1 focus:ring-red-500"
              >
                <option value="all">Alle Kategorien</option>
                {(dbState.categories || []).map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* Quick Select Actions */}
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSelectAllCurrent}
              className="text-xs text-red-600 hover:text-red-700 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <CheckSquare className="h-3 w-3" />
              <span>Alle anwählen ({currentPool.length})</span>
            </button>
            <button
              onClick={handleDeselectAllCurrent}
              className="text-xs text-slate-500 hover:text-slate-700 font-medium px-2 py-1 rounded hover:bg-slate-100 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Square className="h-3 w-3" />
              <span>Abwählen</span>
            </button>
            <button
              onClick={() => onOpenCustomLabelModal()}
              className="text-xs bg-slate-900 hover:bg-slate-800 text-white font-medium px-2.5 py-1.5 rounded-lg transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 text-red-400" />
              <span>Freies Label</span>
            </button>
          </div>
        </div>
      )}

      {/* Main List Area */}
      <div className="flex-1 overflow-y-auto p-3 divide-y divide-slate-100">
        {activeTab === 'selected' ? (
          // ================= SELECTED QUEUE VIEW =================
          <div>
            <div className="flex items-center justify-between pb-3 mb-2 border-b border-slate-200">
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  Ausgewählte Etiketten für den Druck ({selectedLabels.length})
                </h3>
                <p className="text-[11px] text-slate-500">
                  Passe hier die Kopienanzahl an oder entferne Etiketten aus dem aktuellen Druckauftrag.
                </p>
              </div>
              {selectedLabels.length > 0 && (
                <button
                  onClick={onClearSelected}
                  className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 px-2.5 py-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Auswahl leeren</span>
                </button>
              )}
            </div>

            {selectedLabels.length === 0 ? (
              <div className="py-12 text-center text-slate-400">
                <CheckCircle2 className="h-10 w-10 mx-auto mb-2 text-slate-300" />
                <p className="text-sm font-medium text-slate-600">Noch keine Etiketten ausgewählt</p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  Wähle oben aus den Tabs Modultaschen, Fahrzeugfächer oder Rucksäcke aus, um Etiketten zur Druckliste hinzuzufügen.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {selectedLabels.map((lbl, idx) => {
                  const colorMeta = lbl.colorTag ? COLOR_TAG_MAP[lbl.colorTag] : null;
                  return (
                    <div
                      key={lbl.id}
                      className="flex items-center justify-between p-2.5 rounded-lg border border-slate-200 bg-slate-50/60 hover:bg-slate-50 transition-all"
                    >
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <span className="text-[10px] font-mono text-slate-400 w-5 text-center">
                          #{idx + 1}
                        </span>
                        
                        {/* Accent swatch */}
                        <div 
                          className="w-2.5 h-8 rounded-full shrink-0" 
                          style={{ backgroundColor: lbl.accentColor || colorMeta?.hex || '#dc2626' }} 
                        />

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center space-x-2">
                            <span className="text-xs font-bold text-slate-900 truncate">
                              {lbl.title}
                            </span>
                            {lbl.colorTag && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded font-medium bg-slate-200 text-slate-700">
                                {colorMeta?.name.split(' (')[0] || lbl.colorTag}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 truncate">
                            {[lbl.subtitle, lbl.categoryOrLocation].filter(Boolean).join(' • ')} 
                            {lbl.items.length > 0 && ` (${lbl.items.length} Inhaltspositionen)`}
                          </p>
                        </div>
                      </div>

                      {/* Copies stepper & delete */}
                      <div className="flex items-center space-x-3 shrink-0 ml-3">
                        <div className="flex items-center space-x-1.5 bg-white border border-slate-200 rounded-lg px-2 py-1">
                          <span className="text-[10px] text-slate-500 font-medium mr-1">Kopien:</span>
                          <button
                            onClick={() => onUpdateLabelCopies(lbl.id, Math.max(1, (lbl.copies || 1) - 1))}
                            className="w-5 h-5 flex items-center justify-center rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold text-slate-800 w-5 text-center">
                            {lbl.copies || 1}
                          </span>
                          <button
                            onClick={() => onUpdateLabelCopies(lbl.id, (lbl.copies || 1) + 1)}
                            className="w-5 h-5 flex items-center justify-center rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        {lbl.sourceType === 'custom' && (
                          <button
                            onClick={() => onOpenCustomLabelModal(lbl)}
                            className="text-xs text-slate-600 hover:text-slate-900 p-1.5 rounded hover:bg-slate-200 cursor-pointer"
                            title="Bearbeiten"
                          >
                            ✏️
                          </button>
                        )}

                        <button
                          onClick={() => onRemoveLabel(lbl.id)}
                          className="text-slate-400 hover:text-red-600 p-1 rounded hover:bg-red-50 transition-colors cursor-pointer"
                          title="Aus Druckliste entfernen"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          // ================= POOL BROWSER =================
          <div className="space-y-1.5">
            {currentPool.length === 0 ? (
              <div className="py-10 text-center text-slate-400">
                <Search className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                <p className="text-xs font-medium text-slate-600">Keine passenden Einträge gefunden</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Versuche einen anderen Suchbegriff oder Filter.</p>
              </div>
            ) : (
              currentPool.map(label => {
                const isSelected = selectedIdMap.has(label.id);
                const colorMeta = label.colorTag ? COLOR_TAG_MAP[label.colorTag] : null;

                return (
                  <div
                    key={label.id}
                    onClick={() => handleToggleSelect(label)}
                    className={`flex items-center justify-between p-2.5 rounded-lg border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-red-500 bg-red-50/40 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0 flex-1">
                      <div className="shrink-0">
                        {isSelected ? (
                          <div className="w-5 h-5 rounded bg-red-600 flex items-center justify-center text-white">
                            <CheckSquare className="h-3.5 w-3.5" />
                          </div>
                        ) : (
                          <div className="w-5 h-5 rounded border border-slate-300 hover:border-slate-400 bg-white" />
                        )}
                      </div>

                      {/* Accent color pill */}
                      <div
                        className="w-2 h-7 rounded-full shrink-0"
                        style={{ backgroundColor: label.accentColor || colorMeta?.hex || '#cbd5e1' }}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center space-x-2">
                          <span className={`text-xs font-bold truncate ${isSelected ? 'text-red-950' : 'text-slate-900'}`}>
                            {label.title}
                          </span>
                          {label.colorTag && (
                            <span className="text-[10px] px-1.5 py-0.2 rounded font-medium bg-slate-100 text-slate-700">
                              {colorMeta?.name.split(' (')[0] || label.colorTag}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {[label.subtitle, label.categoryOrLocation].filter(Boolean).join(' • ')}
                          {label.items.length > 0 && ` (${label.items.length} Positionen)`}
                        </p>
                      </div>
                    </div>

                    {/* Preview summary pill */}
                    <div className="text-right shrink-0 ml-3">
                      <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {label.items.length} Pos.
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
};
