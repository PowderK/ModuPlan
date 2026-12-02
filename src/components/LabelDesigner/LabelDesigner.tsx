// src/components/LabelDesigner/LabelDesigner.tsx
import React, { useState, useEffect } from 'react';
import { 
  Printer, 
  FileDown, 
  Layers, 
  Truck, 
  Briefcase, 
  Package, 
  Tag, 
  Sparkles,
  SlidersHorizontal,
  ChevronDown,
  LayoutGrid,
  Info
} from 'lucide-react';
import { DatabaseState } from '../../types';
import { PrintableLabel, LabelFormatPreset, LabelDesignOptions } from '../../types/label';
import { LABEL_PRESETS, DEFAULT_DESIGN_OPTIONS } from '../../data/labelPresets';
import { LabelDataService } from '../../services/labelDataService';
import { LabelItemPicker } from './LabelItemPicker';
import { LabelFormatSelector } from './LabelFormatSelector';
import { LabelDesignOptionsPanel } from './LabelDesignOptionsPanel';
import { LabelLivePreview } from './LabelLivePreview';
import { CustomLabelModal } from './CustomLabelModal';

interface LabelDesignerProps {
  dbState: DatabaseState;
  initialSelectedPouchId?: string;
  initialSelectedVehicleId?: string;
  initialSelectedBackpackId?: string;
}

export const LabelDesigner: React.FC<LabelDesignerProps> = ({
  dbState,
  initialSelectedPouchId,
  initialSelectedVehicleId,
  initialSelectedBackpackId,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<LabelFormatPreset>(LABEL_PRESETS[0]);
  const [designOptions, setDesignOptions] = useState<LabelDesignOptions>(DEFAULT_DESIGN_OPTIONS);
  const [selectedLabels, setSelectedLabels] = useState<PrintableLabel[]>([]);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [editingCustomLabel, setEditingCustomLabel] = useState<PrintableLabel | null>(null);
  const [activeSettingsTab, setActiveSettingsTab] = useState<'format' | 'design'>('format');

  // Initialize with any pre-selected items or default with all pouches
  useEffect(() => {
    if (initialSelectedPouchId) {
      const allPouches = LabelDataService.getPouchLabels(dbState);
      const target = allPouches.find(p => p.sourceId === initialSelectedPouchId);
      if (target) {
        setSelectedLabels([target]);
        return;
      }
    }

    if (initialSelectedVehicleId) {
      const vehicleLabels = LabelDataService.getVehicleCompartmentLabels(dbState, initialSelectedVehicleId);
      if (vehicleLabels.length > 0) {
        setSelectedLabels(vehicleLabels);
        return;
      }
    }

    if (initialSelectedBackpackId) {
      const backpackLabels = LabelDataService.getBackpackCompartmentLabels(dbState, initialSelectedBackpackId);
      if (backpackLabels.length > 0) {
        setSelectedLabels(backpackLabels);
        return;
      }
    }

    // Default: Pre-select module pouches as nice initial demonstration
    const pouchLabels = LabelDataService.getPouchLabels(dbState);
    if (pouchLabels.length > 0 && selectedLabels.length === 0) {
      setSelectedLabels(pouchLabels);
    }
  }, [initialSelectedPouchId, initialSelectedVehicleId, initialSelectedBackpackId, dbState]);

  const handleAddLabels = (newLabels: PrintableLabel[]) => {
    setSelectedLabels(prev => {
      const existingIds = new Set(prev.map(l => l.id));
      const filtered = newLabels.filter(l => !existingIds.has(l.id));
      return [...prev, ...filtered];
    });
  };

  const handleRemoveLabel = (id: string) => {
    setSelectedLabels(prev => prev.filter(l => l.id !== id));
  };

  const handleUpdateLabelCopies = (id: string, copies: number) => {
    setSelectedLabels(prev =>
      prev.map(l => (l.id === id ? { ...l, copies } : l))
    );
  };

  const handleClearSelected = () => {
    setSelectedLabels([]);
  };

  const handleOpenCustomModal = (label?: PrintableLabel) => {
    setEditingCustomLabel(label || null);
    setIsCustomModalOpen(true);
  };

  const handleSaveCustomLabel = (label: PrintableLabel) => {
    setSelectedLabels(prev => {
      const existsIndex = prev.findIndex(l => l.id === label.id);
      if (existsIndex >= 0) {
        const copy = [...prev];
        copy[existsIndex] = label;
        return copy;
      } else {
        return [...prev, label];
      }
    });
    setIsCustomModalOpen(false);
    setEditingCustomLabel(null);
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-slate-100 p-4 lg:p-6 max-w-7xl mx-auto w-full">
      {/* Top Title Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 shrink-0">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Tag className="h-5 w-5 text-red-600" />
            <span>Etiketten- & Beschriftungszentrum (Druckcenter)</span>
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Individuelle Inhalts-Aufkleber für Modultaschen, Notfallrucksäcke, Fahrzeugfächer und Schubladen im DIN A4 Bogenformat
          </p>
        </div>

        {/* Quick format & layout tab buttons */}
        <div className="flex items-center space-x-1.5 bg-white border border-slate-200 p-1 rounded-xl shadow-2xs">
          <button
            onClick={() => setActiveSettingsTab('format')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSettingsTab === 'format'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Etiketten-Format ({selectedPreset.name.split(' (')[0]})</span>
          </button>

          <button
            onClick={() => setActiveSettingsTab('design')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeSettingsTab === 'design'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Design & QR-Optionen</span>
          </button>
        </div>
      </div>

      {/* Format & Design Accordion/Panel */}
      <div className="mb-4 shrink-0">
        {activeSettingsTab === 'format' ? (
          <LabelFormatSelector
            currentPreset={selectedPreset}
            onSelectPreset={setSelectedPreset}
            designOptions={designOptions}
            onChangeDesignOptions={setDesignOptions}
          />
        ) : (
          <LabelDesignOptionsPanel
            options={designOptions}
            onChangeOptions={setDesignOptions}
          />
        )}
      </div>

      {/* Main Workspace Split View */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden min-h-0">
        {/* Left Column: Data Source Selector & Selection Queue */}
        <div className="lg:col-span-6 flex flex-col overflow-hidden h-full">
          <LabelItemPicker
            dbState={dbState}
            selectedLabels={selectedLabels}
            onAddLabels={handleAddLabels}
            onRemoveLabel={handleRemoveLabel}
            onUpdateLabelCopies={handleUpdateLabelCopies}
            onClearSelected={handleClearSelected}
            onOpenCustomLabelModal={handleOpenCustomModal}
          />
        </div>

        {/* Right Column: Live Sheet & Label Preview & Export */}
        <div className="lg:col-span-6 flex flex-col overflow-hidden h-full">
          <LabelLivePreview
            selectedLabels={selectedLabels}
            preset={selectedPreset}
            options={designOptions}
          />
        </div>
      </div>

      {/* Modal for Custom / Editable Labels */}
      {isCustomModalOpen && (
        <CustomLabelModal
          initialLabel={editingCustomLabel}
          onSave={handleSaveCustomLabel}
          onClose={() => {
            setIsCustomModalOpen(false);
            setEditingCustomLabel(null);
          }}
        />
      )}
    </div>
  );
};
