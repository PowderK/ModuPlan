// src/components/LabelDesigner/LabelDesignOptionsPanel.tsx
import React from 'react';
import { 
  SlidersHorizontal, 
  QrCode, 
  Palette, 
  FileText, 
  Scissors, 
  CalendarCheck,
  Type,
  Building2,
  ListOrdered
} from 'lucide-react';
import { LabelDesignOptions } from '../../types/label';

interface LabelDesignOptionsPanelProps {
  options: LabelDesignOptions;
  onChangeOptions: (updated: LabelDesignOptions) => void;
}

export const LabelDesignOptionsPanel: React.FC<LabelDesignOptionsPanelProps> = ({
  options,
  onChangeOptions,
}) => {
  const handleToggle = (field: keyof LabelDesignOptions) => {
    onChangeOptions({
      ...options,
      [field]: !options[field],
    });
  };

  const handleChange = <K extends keyof LabelDesignOptions>(field: K, val: LabelDesignOptions[K]) => {
    onChangeOptions({
      ...options,
      [field]: val,
    });
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <SlidersHorizontal className="h-4 w-4 text-red-600" />
            <span>Layout & Design-Optionen</span>
          </h3>
          <p className="text-[11px] text-slate-500">
            Passe Inhaltsdarstellung, QR-Codes, Schnittmarken und Schriftgrößen an.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        
        {/* 1. Inhaltsliste & Packliste */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center space-x-1.5 font-bold text-slate-800 text-xs">
            <ListOrdered className="h-3.5 w-3.5 text-red-600" />
            <span>Inhaltsangabe / Packliste</span>
          </div>

          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.showItemList}
              onChange={() => handleToggle('showItemList')}
              className="rounded text-red-600 focus:ring-red-500 h-3.5 w-3.5"
            />
            <span className="font-semibold text-slate-700">Inhaltsliste anzeigen</span>
          </label>

          {options.showItemList && (
            <div className="pl-5 space-y-1.5 pt-1 text-[11px] text-slate-600">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.showQuantities}
                  onChange={() => handleToggle('showQuantities')}
                  className="rounded text-red-600 h-3 w-3"
                />
                <span>Mengen & Einheiten (z.B. "2x")</span>
              </label>

              <div className="pt-1 flex items-center justify-between">
                <span className="text-slate-500">Max. Zeilen pro Label:</span>
                <input
                  type="number"
                  min="3"
                  max="30"
                  value={options.maxItemsPerLabel}
                  onChange={e => handleChange('maxItemsPerLabel', parseInt(e.target.value) || 10)}
                  className="w-14 px-1.5 py-0.5 rounded border border-slate-300 bg-white text-right text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* 2. Visuelle Akzente & Farben */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center space-x-1.5 font-bold text-slate-800 text-xs">
            <Palette className="h-3.5 w-3.5 text-blue-600" />
            <span>Farbstreifen & Kennzeichnung</span>
          </div>

          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={options.showColorBar}
              onChange={() => handleToggle('showColorBar')}
              className="rounded text-red-600 focus:ring-red-500 h-3.5 w-3.5"
            />
            <span className="font-semibold text-slate-700">Farbiger Akzentstreifen</span>
          </label>

          {options.showColorBar && (
            <div className="pl-5 space-y-1.5 pt-1 text-[11px] text-slate-600">
              <div className="flex items-center space-x-2">
                <span className="text-slate-500">Position:</span>
                <div className="flex items-center border border-slate-300 rounded overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => handleChange('colorBarPosition', 'left')}
                    className={`px-2 py-0.5 text-[11px] font-medium ${options.colorBarPosition === 'left' ? 'bg-slate-800 text-white' : 'text-slate-600'}`}
                  >
                    Links
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChange('colorBarPosition', 'top')}
                    className={`px-2 py-0.5 text-[11px] font-medium ${options.colorBarPosition === 'top' ? 'bg-slate-800 text-white' : 'text-slate-600'}`}
                  >
                    Oben
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="pt-1">
            <label className="flex items-center space-x-2 cursor-pointer">
              <input
                type="checkbox"
                checked={options.showQrCode}
                onChange={() => handleToggle('showQrCode')}
                className="rounded text-red-600 focus:ring-red-500 h-3.5 w-3.5"
              />
              <span className="font-semibold text-slate-700 flex items-center gap-1">
                <QrCode className="h-3 w-3 text-slate-600" />
                <span>QR-Code / Ident-Code</span>
              </span>
            </label>
          </div>
        </div>

        {/* 3. Schnittmarken & Organisation */}
        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2.5">
          <div className="flex items-center space-x-1.5 font-bold text-slate-800 text-xs">
            <Scissors className="h-3.5 w-3.5 text-orange-600" />
            <span>Ränder, Schnittlinien & Siegel</span>
          </div>

          <div className="space-y-1 text-[11px]">
            <span className="text-slate-600 font-semibold block">Schnittlinien / Rahmen:</span>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => handleChange('borderStyle', 'dashed')}
                className={`px-2 py-1 rounded text-center font-medium border cursor-pointer ${
                  options.borderStyle === 'dashed'
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
              >
                ✂️ Gestrichelt
              </button>
              <button
                type="button"
                onClick={() => handleChange('borderStyle', 'solid')}
                className={`px-2 py-1 rounded text-center font-medium border cursor-pointer ${
                  options.borderStyle === 'solid'
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Linie
              </button>
              <button
                type="button"
                onClick={() => handleChange('borderStyle', 'none')}
                className={`px-2 py-1 rounded text-center font-medium border cursor-pointer ${
                  options.borderStyle === 'none'
                    ? 'bg-slate-800 text-white border-slate-800'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
              >
                Randlos
              </button>
            </div>
          </div>

          <label className="flex items-center space-x-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={options.showCheckDateLine}
              onChange={() => handleToggle('showCheckDateLine')}
              className="rounded text-red-600 focus:ring-red-500 h-3.5 w-3.5"
            />
            <span className="font-semibold text-slate-700">Prüfzeile ("Geprüft am:...")</span>
          </label>

          <div className="pt-1">
            <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
              Organisation / Wachen-Aufdruck:
            </label>
            <input
              type="text"
              value={options.organizationName}
              onChange={e => handleChange('organizationName', e.target.value)}
              placeholder="z.B. Rettungswache Nord"
              className="w-full px-2 py-1 text-xs rounded border border-slate-300 bg-white"
            />
          </div>
        </div>

      </div>
    </div>
  );
};
