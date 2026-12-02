// src/components/LabelDesigner/LabelLivePreview.tsx
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  FileDown, 
  Printer, 
  Eye, 
  ZoomIn, 
  ZoomOut, 
  ChevronLeft, 
  ChevronRight, 
  Layers, 
  CheckCircle,
  QrCode,
  Sparkles,
  Info,
  FileSpreadsheet,
  ChevronDown
} from 'lucide-react';
import { PrintableLabel, LabelFormatPreset, LabelDesignOptions } from '../../types/label';
import { LabelPdfService } from '../../services/labelPdfService';
import { LabelCsvService } from '../../services/labelCsvService';
import { COLOR_TAG_MAP } from '../../data/labelPresets';
import { SimpleQR } from '../../utils/qrCode';

interface LabelLivePreviewProps {
  selectedLabels: PrintableLabel[];
  preset: LabelFormatPreset;
  options: LabelDesignOptions;
}

export const LabelLivePreview: React.FC<LabelLivePreviewProps> = ({
  selectedLabels,
  preset,
  options,
}) => {
  const [currentPage, setCurrentPage] = useState(0);
  const [previewMode, setPreviewMode] = useState<'sheet' | 'single'>('sheet');
  const [selectedPreviewLabelIndex, setSelectedPreviewLabelIndex] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [isCsvDropdownOpen, setIsCsvDropdownOpen] = useState(false);
  const csvDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (csvDropdownRef.current && !csvDropdownRef.current.contains(e.target as Node)) {
        setIsCsvDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Flatten labels by copy counts
  const expandedLabels = useMemo(() => {
    const list: PrintableLabel[] = [];
    selectedLabels.forEach(lbl => {
      const copies = Math.max(1, lbl.copies || 1);
      for (let i = 0; i < copies; i++) {
        list.push(lbl);
      }
    });
    return list;
  }, [selectedLabels]);

  const slotsPerPage = preset.columns * preset.rows;

  // Build slot layout including offset
  const allSlots = useMemo(() => {
    const slots: (PrintableLabel | null)[] = [];
    for (let i = 0; i < (options.startOffset || 0); i++) {
      slots.push(null);
    }
    expandedLabels.forEach(l => slots.push(l));
    return slots;
  }, [expandedLabels, options.startOffset]);

  const totalPages = Math.max(1, Math.ceil(allSlots.length / slotsPerPage));
  const activePage = Math.min(currentPage, totalPages - 1);

  const pageSlots = useMemo(() => {
    const start = activePage * slotsPerPage;
    return allSlots.slice(start, start + slotsPerPage);
  }, [allSlots, activePage, slotsPerPage]);

  const handleDownloadPdf = () => {
    if (expandedLabels.length === 0) {
      alert('Bitte wähle mindestens ein Etikett aus.');
      return;
    }

    setIsExporting(true);
    try {
      const doc = LabelPdfService.generateLabelSheetPdf(selectedLabels, preset, options);
      const filename = `Etiketten_${preset.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);
    } catch (e) {
      console.error('Label PDF error:', e);
      alert('Fehler beim Erstellen des Etiketten-PDFs');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (expandedLabels.length === 0) {
      alert('Bitte wähle mindestens ein Etikett aus.');
      return;
    }

    try {
      const doc = LabelPdfService.generateLabelSheetPdf(selectedLabels, preset, options);
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
    } catch (e) {
      console.error('Print error:', e);
      alert('Fehler beim Drucken');
    }
  };

  const handleExportCsv = (mode: 'labels' | 'items') => {
    if (selectedLabels.length === 0) {
      alert('Bitte wähle mindestens ein Etikett aus.');
      return;
    }
    LabelCsvService.downloadCsv(selectedLabels, options, mode);
    setIsCsvDropdownOpen(false);
  };

  // Preview QR Data URL generator
  const activeDetailLabel = expandedLabels[selectedPreviewLabelIndex] || expandedLabels[0];

  return (
    <div className="flex flex-col h-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
      {/* Top Action & View Bar */}
      <div className="p-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center space-x-2">
          {/* Mode Switch */}
          <div className="flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white p-0.5 text-xs font-semibold">
            <button
              onClick={() => setPreviewMode('sheet')}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                previewMode === 'sheet'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>DIN A4 Bogen</span>
            </button>
            <button
              onClick={() => setPreviewMode('single')}
              className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 transition-colors cursor-pointer ${
                previewMode === 'single'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Detail-Vorschau</span>
            </button>
          </div>

          {previewMode === 'sheet' && totalPages > 1 && (
            <div className="flex items-center space-x-1.5 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs">
              <button
                disabled={activePage === 0}
                onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                className="text-slate-600 hover:text-slate-900 disabled:text-slate-300 p-0.5 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-semibold text-slate-700">
                Seite {activePage + 1} von {totalPages}
              </span>
              <button
                disabled={activePage >= totalPages - 1}
                onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                className="text-slate-600 hover:text-slate-900 disabled:text-slate-300 p-0.5 cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Actions: CSV, Print & PDF Buttons */}
        <div className="flex items-center space-x-2">
          {/* CSV Export Dropdown */}
          <div className="relative" ref={csvDropdownRef}>
            <button
              onClick={() => setIsCsvDropdownOpen(!isCsvDropdownOpen)}
              disabled={selectedLabels.length === 0}
              className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold disabled:opacity-50 transition-colors cursor-pointer shadow-2xs"
              title="CSV für externe Label-Drucker wie Brother P-touch, DYMO oder Zebra exportieren"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
              <span>CSV Export</span>
              <ChevronDown className="h-3 w-3 text-emerald-600" />
            </button>

            {isCsvDropdownOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-72 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 animate-in fade-in slide-in-from-top-1 duration-100 text-xs">
                <div className="px-3 py-1 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  CSV-Format für externen Drucker
                </div>

                <button
                  onClick={() => handleExportCsv('labels')}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50/60 flex items-start space-x-2.5 text-slate-800 cursor-pointer"
                >
                  <div className="w-2 h-2 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Etiketten-Format (1 Zeile / Label)</div>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      Für Brother P-touch, DYMO, Zebra Designer & BarTender (inkl. mehrzeiliger Packliste & QR-Code)
                    </p>
                  </div>
                </button>

                <button
                  onClick={() => handleExportCsv('items')}
                  className="w-full text-left px-3 py-2 hover:bg-emerald-50/60 flex items-start space-x-2.5 text-slate-800 border-t border-slate-100 cursor-pointer"
                >
                  <div className="w-2 h-2 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900">Artikel-Detailzeilen (1 Zeile / Artikel)</div>
                    <p className="text-[11px] text-slate-500 leading-tight">
                      Für Inventur, ERP-Systeme & Excel-Tabellen
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={handlePrint}
            disabled={expandedLabels.length === 0}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-semibold disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5 text-slate-600" />
            <span>Drucken</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            disabled={expandedLabels.length === 0 || isExporting}
            className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold shadow-sm shadow-red-600/20 disabled:opacity-50 transition-all cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>{isExporting ? 'Erstelle PDF...' : 'DIN A4 PDF Export'}</span>
          </button>
        </div>
      </div>

      {/* Main Preview Container */}
      <div className="flex-1 overflow-y-auto p-4 flex items-center justify-center bg-slate-100/80">
        {expandedLabels.length === 0 ? (
          <div className="text-center p-8 text-slate-400">
            <Info className="h-10 w-10 mx-auto mb-2 text-slate-300" />
            <p className="text-sm font-semibold text-slate-600">Keine Etiketten in der Druckauswahl</p>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              Wähle links Etiketten aus oder klicke auf "Alle anwählen", um die Druckvorschau zu sehen.
            </p>
          </div>
        ) : previewMode === 'sheet' ? (
          // ================= DIN A4 SHEET PREVIEW =================
          <div className="flex flex-col items-center">
            {/* Sheet Metadata badge */}
            <div className="mb-2 text-[11px] font-mono text-slate-500 bg-white px-3 py-1 rounded-full border border-slate-200 shadow-xs">
              DIN A4 Bogen: {preset.name.split(' (')[0]} • {preset.widthMm} x {preset.heightMm} mm • {expandedLabels.length} Etiketten ({totalPages} {totalPages === 1 ? 'Bogen' : 'Bögen'})
            </div>

            {/* Simulated DIN A4 Page (Proportion 210 x 297 mm) */}
            <div 
              className="bg-white shadow-md border border-slate-300 rounded relative overflow-hidden transition-all"
              style={{
                width: '420px',
                height: '594px',
                paddingTop: `${(preset.marginTopMm / 297) * 594}px`,
                paddingBottom: `${(preset.marginBottomMm / 297) * 594}px`,
                paddingLeft: `${(preset.marginLeftMm / 210) * 420}px`,
                paddingRight: `${(preset.marginRightMm / 210) * 420}px`,
              }}
            >
              <div 
                className="w-full h-full grid"
                style={{
                  gridTemplateColumns: `repeat(${preset.columns}, 1fr)`,
                  gridTemplateRows: `repeat(${preset.rows}, 1fr)`,
                  columnGap: `${(preset.gapHorizontalMm / 210) * 420}px`,
                  rowGap: `${(preset.gapVerticalMm / 297) * 594}px`,
                }}
              >
                {Array.from({ length: slotsPerPage }).map((_, slotIdx) => {
                  const label = pageSlots[slotIdx];
                  const borderClass = options.borderStyle === 'dashed' 
                    ? 'border border-dashed border-slate-300' 
                    : options.borderStyle === 'solid' 
                      ? 'border border-slate-300' 
                      : 'border-transparent';

                  if (!label) {
                    return (
                      <div
                        key={slotIdx}
                        className={`bg-slate-50/50 ${borderClass} flex items-center justify-center text-[10px] text-slate-300 font-mono`}
                      >
                        [Leer]
                      </div>
                    );
                  }

                  const colorMeta = label.colorTag ? COLOR_TAG_MAP[label.colorTag] : null;
                  const accentHex = label.accentColor || colorMeta?.hex || '#dc2626';

                  return (
                    <div
                      key={slotIdx}
                      className={`bg-white ${borderClass} p-1 flex flex-col justify-between overflow-hidden relative select-none`}
                    >
                      {/* Top/Left Accent Bar */}
                      {options.showColorBar && (
                        options.colorBarPosition === 'top' ? (
                          <div className="absolute top-0 left-0 right-0 h-1" style={{ backgroundColor: accentHex }} />
                        ) : (
                          <div className="absolute top-0 bottom-0 left-0 w-1" style={{ backgroundColor: accentHex }} />
                        )
                      )}

                      <div className={`flex-1 min-w-0 ${options.showColorBar && options.colorBarPosition === 'left' ? 'pl-1.5' : ''} ${options.showColorBar && options.colorBarPosition === 'top' ? 'pt-1' : ''}`}>
                        {/* Title */}
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[9px] font-bold text-slate-900 truncate leading-tight">
                            {label.title}
                          </span>
                        </div>

                        {/* Subtitle */}
                        {options.showSubtitle && (
                          <p className="text-[7.5px] text-slate-500 truncate leading-tight">
                            {label.subtitle || label.categoryOrLocation}
                          </p>
                        )}

                        {/* Items list preview */}
                        {options.showItemList && label.items.length > 0 && preset.heightMm >= 35 && (
                          <div className="mt-0.5 space-y-0.2">
                            {label.items.slice(0, 3).map((item, iIdx) => (
                              <div key={iIdx} className="text-[7px] text-slate-600 truncate flex items-center space-x-1">
                                <span className="w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: accentHex }} />
                                <span className="font-semibold text-slate-800">{item.quantity}x</span>
                                <span className="truncate">{item.name}</span>
                              </div>
                            ))}
                            {label.items.length > 3 && (
                              <span className="text-[6.5px] text-slate-400 italic block">
                                +{label.items.length - 3} weitere
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Bottom row: QR & Date Line */}
                      <div className="flex items-end justify-between mt-0.5">
                        {options.showCheckDateLine && preset.heightMm >= 45 && (
                          <span className="text-[6px] text-slate-400">Geprüft: ______</span>
                        )}
                        {options.showQrCode && (
                          <div className="w-3.5 h-3.5 bg-slate-900 rounded-xs flex items-center justify-center text-[5px] text-white font-mono ml-auto">
                            QR
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          // ================= SINGLE LABEL HIGH-RES DETAIL VIEW =================
          <div className="flex flex-col items-center max-w-lg w-full">
            {/* Label selector picker if multiple */}
            {expandedLabels.length > 1 && (
              <div className="mb-3 flex items-center space-x-2 bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-xs">
                <span className="text-xs text-slate-500 font-medium">Vorschau für:</span>
                <select
                  value={selectedPreviewLabelIndex}
                  onChange={e => setSelectedPreviewLabelIndex(parseInt(e.target.value) || 0)}
                  className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
                >
                  {expandedLabels.map((l, idx) => (
                    <option key={idx} value={idx}>#{idx + 1}: {l.title}</option>
                  ))}
                </select>
              </div>
            )}

            {activeDetailLabel && (
              <div 
                className="bg-white border-2 border-slate-300 rounded-xl shadow-lg p-5 w-full relative overflow-hidden transition-all"
                style={{
                  minHeight: '220px',
                }}
              >
                {/* Accent Color Band */}
                {options.showColorBar && (
                  options.colorBarPosition === 'top' ? (
                    <div 
                      className="absolute top-0 left-0 right-0 h-3" 
                      style={{ backgroundColor: activeDetailLabel.accentColor || '#dc2626' }} 
                    />
                  ) : (
                    <div 
                      className="absolute top-0 bottom-0 left-0 w-3.5" 
                      style={{ backgroundColor: activeDetailLabel.accentColor || '#dc2626' }} 
                    />
                  )
                )}

                <div className={`${options.showColorBar && options.colorBarPosition === 'left' ? 'pl-4' : ''} ${options.showColorBar && options.colorBarPosition === 'top' ? 'pt-2' : ''}`}>
                  {/* Top Organization Header */}
                  {options.organizationName && (
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-between">
                      <span>{options.organizationName}</span>
                      <span className="text-slate-300 font-mono text-[9px]">DIN EN 1789</span>
                    </div>
                  )}

                  {/* Title & Subtitle */}
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-2 mb-3">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                        {activeDetailLabel.title}
                      </h2>
                      {options.showSubtitle && (
                        <p className="text-xs text-slate-500 font-medium">
                          {[activeDetailLabel.subtitle, activeDetailLabel.categoryOrLocation].filter(Boolean).join(' • ')}
                        </p>
                      )}
                    </div>

                    {/* Color pill */}
                    {activeDetailLabel.colorTag && (
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-800 shrink-0">
                        {COLOR_TAG_MAP[activeDetailLabel.colorTag]?.name.split(' (')[0] || activeDetailLabel.colorTag}
                      </span>
                    )}
                  </div>

                  {/* Items Packlist */}
                  {options.showItemList && activeDetailLabel.items && activeDetailLabel.items.length > 0 ? (
                    <div className="space-y-1.5 my-3">
                      <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                        <span>Inhaltsübersicht ({activeDetailLabel.items.length} Positionen):</span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        {activeDetailLabel.items.map((itm, iIdx) => (
                          <div key={iIdx} className="flex items-center space-x-1.5 text-slate-700 py-0.5">
                            <span 
                              className="w-1.5 h-1.5 rounded-full shrink-0" 
                              style={{ backgroundColor: activeDetailLabel.accentColor || '#dc2626' }} 
                            />
                            {options.showQuantities && (
                              <span className="font-bold text-slate-900 shrink-0">
                                {itm.quantity}x
                              </span>
                            )}
                            <span className="truncate">{itm.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : activeDetailLabel.customNotes ? (
                    <p className="text-xs text-slate-600 italic my-3 bg-slate-50 p-2 rounded">
                      {activeDetailLabel.customNotes}
                    </p>
                  ) : null}

                  {/* Footer Bar: Check line & QR Code */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-4 mt-4">
                    {options.showCheckDateLine && (
                      <div className="text-[10px] text-slate-400">
                        <span>Geprüft am: __________________</span>
                        <span className="ml-3">Visum: ________</span>
                      </div>
                    )}

                    {options.showQrCode && (
                      <div className="flex items-center space-x-2 shrink-0 ml-auto">
                        <div className="p-1 bg-white border border-slate-200 rounded shadow-xs flex items-center justify-center">
                          <QrCode className="h-8 w-8 text-slate-900" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
