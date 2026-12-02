// src/components/LabelDesigner/CustomLabelModal.tsx
import React, { useState } from 'react';
import { X, Plus, Trash2, Tag, Layers, Check } from 'lucide-react';
import { PrintableLabel, LabelItemEntry } from '../../types/label';
import { COLOR_TAG_MAP } from '../../data/labelPresets';
import { PouchColor } from '../../types';

interface CustomLabelModalProps {
  initialLabel?: PrintableLabel | null;
  onSave: (label: PrintableLabel) => void;
  onClose: () => void;
}

export const CustomLabelModal: React.FC<CustomLabelModalProps> = ({
  initialLabel,
  onSave,
  onClose,
}) => {
  const [title, setTitle] = useState(initialLabel?.title || 'Fachbeschriftung / Inhaltsangabe');
  const [subtitle, setSubtitle] = useState(initialLabel?.subtitle || 'Lagerort / Fach');
  const [categoryOrLocation, setCategoryOrLocation] = useState(initialLabel?.categoryOrLocation || 'Geräteraum G1');
  const [colorTag, setColorTag] = useState<PouchColor | string>(initialLabel?.colorTag || 'red');
  const [customNotes, setCustomNotes] = useState(initialLabel?.customNotes || '');
  const [qrContent, setQrContent] = useState(initialLabel?.qrContent || '');
  const [copies, setCopies] = useState(initialLabel?.copies || 1);
  const [items, setItems] = useState<LabelItemEntry[]>(
    initialLabel?.items && initialLabel.items.length > 0
      ? [...initialLabel.items]
      : [
          { name: 'Artikel 1', quantity: 2, unit: 'Stk' },
          { name: 'Artikel 2', quantity: 1, unit: 'Stk' },
        ]
  );

  const handleAddItemRow = () => {
    setItems(prev => [...prev, { name: '', quantity: 1, unit: 'Stk' }]);
  };

  const handleUpdateItemRow = (index: number, field: keyof LabelItemEntry, val: any) => {
    setItems(prev => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: val };
      return copy;
    });
  };

  const handleRemoveItemRow = (index: number) => {
    setItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Bitte gib einen Titel für das Etikett ein.');
      return;
    }

    const colorMeta = COLOR_TAG_MAP[colorTag];

    const label: PrintableLabel = {
      id: initialLabel?.id || `custom-${Date.now()}`,
      sourceType: 'custom',
      title: title.trim(),
      subtitle: subtitle.trim(),
      categoryOrLocation: categoryOrLocation.trim(),
      colorTag,
      accentColor: colorMeta?.hex || '#dc2626',
      items: items.filter(i => i.name.trim().length > 0),
      customNotes: customNotes.trim(),
      qrContent: qrContent.trim() || `RD-LABEL:${title.trim()}`,
      copies: Math.max(1, copies),
    };

    onSave(label);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center shadow-xs">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                {initialLabel ? 'Etikett bearbeiten' : 'Freies Etikett entwerfen'}
              </h2>
              <p className="text-xs text-slate-500">
                Erstelle individuelle Aufkleber für Schubfächer, Sonderkoffer oder Wandbeschriftungen
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {/* Title */}
            <div className="md:col-span-2">
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Titel / Fachname *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="z.B. Geräteraum G1 - Sauerstoff & Absaugung"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-1 focus:ring-red-500 focus:border-red-500 font-semibold"
              />
            </div>

            {/* Subtitle */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Untertitel / Kategorie
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={e => setSubtitle(e.target.value)}
                placeholder="z.B. Notfallausrüstung RTW"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-1 focus:ring-red-500"
              />
            </div>

            {/* Location */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Lagerort / Fahrzeug
              </label>
              <input
                type="text"
                value={categoryOrLocation}
                onChange={e => setCategoryOrLocation(e.target.value)}
                placeholder="z.B. RTW Bayern 71/1"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs focus:ring-1 focus:ring-red-500"
              />
            </div>
          </div>

          {/* Color Tag Picker */}
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Kennzeichnungsfarbe / Rettungsdienst-Farbcode
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {Object.entries(COLOR_TAG_MAP).map(([key, meta]) => {
                const isSelected = colorTag === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setColorTag(key as PouchColor)}
                    className={`flex items-center space-x-2 p-2 rounded-lg border text-left text-xs transition-all cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900 font-bold'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: meta.hex }} />
                    <span className="truncate text-[11px] text-slate-800">{meta.name.split(' (')[0]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded-xl p-3 bg-slate-50/50 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Inhaltspositionen / Packliste ({items.length})
              </span>
              <button
                type="button"
                onClick={handleAddItemRow}
                className="text-xs text-red-600 hover:text-red-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Zeile hinzufügen</span>
              </button>
            </div>

            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
              {items.map((item, idx) => (
                <div key={idx} className="flex items-center space-x-2 bg-white p-1.5 rounded-lg border border-slate-200">
                  <input
                    type="number"
                    min="1"
                    value={item.quantity || 1}
                    onChange={e => handleUpdateItemRow(idx, 'quantity', parseInt(e.target.value) || 1)}
                    className="w-14 px-2 py-1 text-xs rounded border border-slate-300 text-center font-bold"
                    placeholder="Menge"
                  />
                  <input
                    type="text"
                    value={item.unit || 'Stk'}
                    onChange={e => handleUpdateItemRow(idx, 'unit', e.target.value)}
                    className="w-16 px-2 py-1 text-xs rounded border border-slate-300 text-center"
                    placeholder="Einh."
                  />
                  <input
                    type="text"
                    value={item.name}
                    onChange={e => handleUpdateItemRow(idx, 'name', e.target.value)}
                    className="flex-1 px-2.5 py-1 text-xs rounded border border-slate-300 font-medium"
                    placeholder="Artikel-Bezeichnung..."
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveItemRow(idx)}
                    className="text-slate-400 hover:text-red-600 p-1 rounded cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* QR Code & Copies */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                QR-Code Inhalt (Text oder ID)
              </label>
              <input
                type="text"
                value={qrContent}
                onChange={e => setQrContent(e.target.value)}
                placeholder="z.B. RD-G1-SAUERSTOFF"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Anzahl Kopien auf dem Bogen
              </label>
              <input
                type="number"
                min="1"
                max="100"
                value={copies}
                onChange={e => setCopies(parseInt(e.target.value) || 1)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold"
              />
            </div>
          </div>

          {/* Footer Submit Bar */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Abbrechen
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-red-600 hover:bg-red-700 shadow-md shadow-red-600/20 cursor-pointer flex items-center gap-1.5"
            >
              <Check className="h-4 w-4" />
              <span>Etikett übernehmen</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
