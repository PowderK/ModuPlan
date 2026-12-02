// src/components/LabelDesigner/LabelFormatSelector.tsx
import React, { useState } from 'react';
import { Sliders, LayoutGrid, Check, Settings2, Sparkles, HelpCircle } from 'lucide-react';
import { LabelFormatPreset, LabelDesignOptions } from '../../types/label';
import { LABEL_PRESETS } from '../../data/labelPresets';

interface LabelFormatSelectorProps {
  currentPreset: LabelFormatPreset;
  onSelectPreset: (preset: LabelFormatPreset) => void;
  designOptions: LabelDesignOptions;
  onChangeDesignOptions: (options: LabelDesignOptions) => void;
}

export const LabelFormatSelector: React.FC<LabelFormatSelectorProps> = ({
  currentPreset,
  onSelectPreset,
  designOptions,
  onChangeDesignOptions,
}) => {
  const [isCustomMode, setIsCustomMode] = useState(Boolean(currentPreset.isCustom));
  const [customPreset, setCustomPreset] = useState<LabelFormatPreset>({
    id: 'custom-format',
    name: 'Benutzerdefiniertes Format',
    description: 'Eigene Abmessungen & Ränder in Millimeter',
    widthMm: 100,
    heightMm: 50,
    columns: 2,
    rows: 5,
    marginTopMm: 10,
    marginLeftMm: 5,
    marginRightMm: 5,
    marginBottomMm: 10,
    gapHorizontalMm: 2,
    gapVerticalMm: 2,
    isCustom: true,
  });

  const handleSelectPreset = (preset: LabelFormatPreset) => {
    setIsCustomMode(false);
    onSelectPreset(preset);
  };

  const handleCustomChange = (field: keyof LabelFormatPreset, val: number) => {
    const updated = {
      ...customPreset,
      [field]: val,
      isCustom: true,
    };
    setCustomPreset(updated);
    if (isCustomMode) {
      onSelectPreset(updated);
    }
  };

  const handleToggleCustom = () => {
    setIsCustomMode(true);
    onSelectPreset(customPreset);
  };

  const totalSlots = currentPreset.columns * currentPreset.rows;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <LayoutGrid className="h-4 w-4 text-red-600" />
            <span>Etiketten-Format (DIN A4 Bogen)</span>
          </h3>
          <p className="text-[11px] text-slate-500">
            Wähle das Format deiner Aufkleber-Bögen oder erstelle ein individuelles Raster.
          </p>
        </div>

        <button
          onClick={handleToggleCustom}
          className={`px-2.5 py-1 text-xs rounded-lg font-medium border transition-colors flex items-center gap-1 cursor-pointer ${
            isCustomMode
              ? 'bg-red-50 text-red-700 border-red-300 font-bold'
              : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'
          }`}
        >
          <Settings2 className="h-3.5 w-3.5" />
          <span>Eigene Maße (mm)</span>
        </button>
      </div>

      {/* Preset Grid Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
        {LABEL_PRESETS.map(preset => {
          const isSelected = !isCustomMode && currentPreset.id === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => handleSelectPreset(preset)}
              className={`text-left p-2.5 rounded-xl border transition-all relative cursor-pointer ${
                isSelected
                  ? 'border-red-600 bg-red-50/50 shadow-xs ring-1 ring-red-500'
                  : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              {isSelected && (
                <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-red-600 flex items-center justify-center text-white">
                  <Check className="h-2.5 w-2.5" />
                </div>
              )}
              
              <div className="flex items-center space-x-1.5 mb-1">
                <span className="text-xs font-bold text-slate-900">
                  {preset.name.split(' (')[0]}
                </span>
              </div>

              <div className="flex items-center space-x-1 text-[11px] font-mono text-red-600 font-semibold mb-1">
                <span>{preset.widthMm} x {preset.heightMm} mm</span>
                <span className="text-slate-400 font-normal">({preset.columns}x{preset.rows})</span>
              </div>

              <p className="text-[10px] text-slate-500 line-clamp-2 leading-tight">
                {preset.description}
              </p>
            </button>
          );
        })}
      </div>

      {/* Custom Dimension Editor (When active) */}
      {isCustomMode && (
        <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Sliders className="h-3.5 w-3.5 text-red-600" />
            <span>Individuelle Bogen-Geometrie (Millimeter)</span>
          </h4>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Breite (mm)</label>
              <input
                type="number"
                min="20"
                max="210"
                value={customPreset.widthMm}
                onChange={e => handleCustomChange('widthMm', parseFloat(e.target.value) || 20)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Höhe (mm)</label>
              <input
                type="number"
                min="15"
                max="297"
                value={customPreset.heightMm}
                onChange={e => handleCustomChange('heightMm', parseFloat(e.target.value) || 15)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Spalten (Quer)</label>
              <input
                type="number"
                min="1"
                max="8"
                value={customPreset.columns}
                onChange={e => handleCustomChange('columns', parseInt(e.target.value) || 1)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Zeilen (Längs)</label>
              <input
                type="number"
                min="1"
                max="20"
                value={customPreset.rows}
                onChange={e => handleCustomChange('rows', parseInt(e.target.value) || 1)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Rand Oben (mm)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={customPreset.marginTopMm}
                onChange={e => handleCustomChange('marginTopMm', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Rand Links (mm)</label>
              <input
                type="number"
                min="0"
                max="50"
                value={customPreset.marginLeftMm}
                onChange={e => handleCustomChange('marginLeftMm', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Abstand H (mm)</label>
              <input
                type="number"
                min="0"
                max="30"
                value={customPreset.gapHorizontalMm}
                onChange={e => handleCustomChange('gapHorizontalMm', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-600 mb-1">Abstand V (mm)</label>
              <input
                type="number"
                min="0"
                max="30"
                value={customPreset.gapVerticalMm}
                onChange={e => handleCustomChange('gapVerticalMm', parseFloat(e.target.value) || 0)}
                className="w-full px-2.5 py-1 rounded border border-slate-300 bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* Startposition / Angebrochene Bögen Re-use Selector */}
      <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1">
            <span>Startposition auf dem 1. Bogen</span>
            <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-semibold border border-emerald-200">
              Bogen-Wiederverwendung
            </span>
          </span>
          <p className="text-[11px] text-slate-500">
            Klicke auf das Feld, ab dem gedruckt werden soll, um bereits benutzte Etiketten auszulassen.
          </p>
        </div>

        {/* Mini Sheet Grid Preview for interactive offset click */}
        <div className="flex items-center space-x-2">
          <div 
            className="p-1 bg-slate-100 border border-slate-300 rounded grid gap-0.5"
            style={{
              gridTemplateColumns: `repeat(${currentPreset.columns}, minmax(0, 1fr))`,
              width: `${Math.max(60, currentPreset.columns * 22)}px`,
            }}
          >
            {Array.from({ length: totalSlots }).map((_, slotIdx) => {
              const isSkipped = slotIdx < (designOptions.startOffset || 0);
              return (
                <button
                  key={slotIdx}
                  type="button"
                  title={`Starten bei Slot #${slotIdx + 1}`}
                  onClick={() => onChangeDesignOptions({ ...designOptions, startOffset: slotIdx })}
                  className={`h-4 text-[9px] font-mono flex items-center justify-center rounded-xs transition-colors cursor-pointer ${
                    isSkipped
                      ? 'bg-slate-300 text-slate-500'
                      : slotIdx === (designOptions.startOffset || 0)
                        ? 'bg-emerald-600 text-white font-bold'
                        : 'bg-white text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {slotIdx + 1}
                </button>
              );
            })}
          </div>

          {(designOptions.startOffset || 0) > 0 && (
            <button
              onClick={() => onChangeDesignOptions({ ...designOptions, startOffset: 0 })}
              className="text-[10px] text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              Zurücksetzen
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
