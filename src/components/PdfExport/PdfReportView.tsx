// src/components/PdfExport/PdfReportView.tsx
import React, { useState } from 'react';
import { 
  FileDown, 
  Printer, 
  Layers, 
  Briefcase, 
  Package, 
  CheckCircle2, 
  CalendarClock, 
  Truck,
  Image as ImageIcon,
  ChevronDown
} from 'lucide-react';
import { Vehicle, VehicleExportPlan } from '../../types';
import { StorageService } from '../../services/storageService';
import { PdfReportService } from '../../services/pdfReportService';

interface PdfReportViewProps {
  vehicles: Vehicle[];
  selectedVehicleId?: string;
  storageService: StorageService;
}

export const PdfReportView: React.FC<PdfReportViewProps> = ({
  vehicles,
  selectedVehicleId: initialVehicleId,
  storageService,
}) => {
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    initialVehicleId || vehicles[0]?.id || ''
  );
  const [activeTabLevel, setActiveTabLevel] = useState<'ALL' | 'L1' | 'L2' | 'L3'>('ALL');
  const [isExporting, setIsExporting] = useState(false);

  const plan: VehicleExportPlan | null = selectedVehicleId
    ? storageService.getVehicleExportPlan(selectedVehicleId)
    : null;

  const handleDownloadPdf = () => {
    if (!plan) return;
    setIsExporting(true);
    try {
      const doc = PdfReportService.generateVehicleReport(plan);
      const filename = `ModuPlan_${plan.vehicle.callSign.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
      doc.save(filename);
    } catch (e) {
      console.error('PDF generation error:', e);
      alert('Fehler beim Erstellen des PDFs');
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    if (!plan) return;
    try {
      const doc = PdfReportService.generateVehicleReport(plan);
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
    } catch (e) {
      console.error('Print error:', e);
      alert('Fehler beim Drucken');
    }
  };

  if (!plan) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4 border border-red-100 shadow-xs">
          <Truck className="h-8 w-8" />
        </div>
        <h2 className="text-base font-bold text-slate-900 mb-1">Keine Fahrzeug-Beladepläne vorhanden</h2>
        <p className="text-xs text-slate-500 max-w-md mb-2 leading-relaxed">
          Sobald du Einsatzfahrzeuge und Beladungsfächer anlegst, wird hier automatisch der 3-Ebenen Prüfbericht als druckfertiges PDF generiert.
        </p>
      </div>
    );
  }

  // Calculate statistics
  const totalL1Entries = plan.level1Summary.reduce((acc, c) => acc + c.entries.length, 0);
  const totalPhotos = plan.level1Summary.filter(c => Boolean(c.imagePath)).length;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-6 max-w-7xl mx-auto w-full">
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileDown className="h-5 w-5 text-red-600" />
            3-Ebenen Beladeplan & Prüfbericht (DIN A4 Export)
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Hierarchischer Gesamtreport mit Fahrzeug-Übersicht, Rucksack-Aufschlüsselung, Modultaschen-Checkliste & Referenzfotos
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Vehicle Selector Dropdown */}
          <div className="relative">
            <select
              value={selectedVehicleId}
              onChange={(e) => setSelectedVehicleId(e.target.value)}
              className="appearance-none bg-white border border-slate-300 rounded-lg pl-3 pr-8 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:border-red-500 cursor-pointer shadow-xs"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.callSign} ({v.vehicleType})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
          </div>

          <button
            onClick={handlePrint}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-300 transition-colors shadow-2xs"
          >
            <Printer className="h-4 w-4" />
            <span>Drucken</span>
          </button>

          <button
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold rounded-lg shadow-md shadow-red-600/20 border border-red-500/50 transition-all cursor-pointer"
          >
            <FileDown className="h-4 w-4" />
            <span>{isExporting ? 'Generiere...' : 'Als PDF herunterladen'}</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-semibold">Fahrzeug-Fächer</span>
          <p className="text-2xl font-black text-slate-900 mt-0.5">{plan.vehicle.compartments.length}</p>
          <span className="text-[10px] text-slate-400 font-medium">{totalL1Entries} Einträge auf Ebene 1</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-semibold">Verlastete Rucksäcke</span>
          <p className="text-2xl font-black text-red-600 mt-0.5">{plan.level2Backpacks.length}</p>
          <span className="text-[10px] text-slate-400 font-medium">Ebene 2 Aufschlüsselung</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-semibold">Modultaschen Gesamt</span>
          <p className="text-2xl font-black text-blue-600 mt-0.5">{plan.level3Pouches.length}</p>
          <span className="text-[10px] text-slate-400 font-medium">Ebene 3 Einzelprüfung</span>
        </div>

        <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] text-slate-500 font-semibold">Fach-Fotos</span>
          <p className="text-2xl font-black text-amber-600 mt-0.5">{totalPhotos}</p>
          <span className="text-[10px] text-slate-400 font-medium">Fotos im PDF-Report</span>
        </div>
      </div>

      {/* Level Switcher Filter */}
      <div className="flex border-b border-slate-200 bg-slate-100 px-4 pt-2 gap-2 text-xs rounded-t-xl">
        <button
          onClick={() => setActiveTabLevel('ALL')}
          className={`px-3 py-2 rounded-t-lg font-bold transition-all ${
            activeTabLevel === 'ALL'
              ? 'bg-white text-slate-900 border-t-2 border-red-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Alle 3 Ebenen Gesamtübersicht
        </button>
        <button
          onClick={() => setActiveTabLevel('L1')}
          className={`px-3 py-2 rounded-t-lg font-bold transition-all ${
            activeTabLevel === 'L1'
              ? 'bg-white text-red-700 border-t-2 border-red-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ebene 1: Fahrzeugfächer & Fotos
        </button>
        <button
          onClick={() => setActiveTabLevel('L2')}
          className={`px-3 py-2 rounded-t-lg font-bold transition-all ${
            activeTabLevel === 'L2'
              ? 'bg-white text-blue-700 border-t-2 border-blue-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ebene 2: Rucksäcke & Fächer
        </button>
        <button
          onClick={() => setActiveTabLevel('L3')}
          className={`px-3 py-2 rounded-t-lg font-bold transition-all ${
            activeTabLevel === 'L3'
              ? 'bg-white text-emerald-700 border-t-2 border-emerald-600 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Ebene 3: Modultaschen-Checkliste
        </button>
      </div>

      {/* Interactive Report Viewport */}
      <div className="flex-1 bg-white border border-slate-200 rounded-b-xl shadow-xs overflow-y-auto p-6 space-y-8">
        
        {/* ========================================================================= */}
        {/* EBENE 1 */}
        {/* ========================================================================= */}
        {(activeTabLevel === 'ALL' || activeTabLevel === 'L1') && (
          <section className="space-y-3">
            <div className="flex items-center space-x-2 border-b border-red-100 pb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-red-700">
                Ebene 1: Fahrzeug-Übersicht (Fachweise Verlastung)
              </h2>
              <span className="text-[11px] text-slate-500 font-medium">
                (Direkte Zuweisungen je Fahrzeugfach & hinterlegte Referenzfotos)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plan.level1Summary.map((comp, idx) => (
                <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
                  <div className="flex items-center justify-between mb-3 border-b border-slate-100 pb-2">
                    <span className="font-bold text-xs text-slate-900">
                      {comp.compartmentName}
                    </span>
                    {comp.section && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                        {comp.section}
                      </span>
                    )}
                  </div>

                  {/* Photo preview in Ebene 1 card if present */}
                  {comp.imagePath && (
                    <div className="mb-3 flex items-center gap-3 p-2 bg-slate-50 rounded-lg border border-slate-200">
                      <img
                        src={comp.imagePath}
                        alt={comp.compartmentName}
                        className="h-14 w-20 object-cover rounded border border-slate-300"
                      />
                      <div className="text-[11px] text-slate-600">
                        <span className="font-bold text-slate-800">Fach-Foto aktiv</span>
                        <p className="text-[10px] text-slate-500">Wird im PDF neben der Tabelle gedruckt</p>
                      </div>
                    </div>
                  )}

                  {comp.entries.length === 0 ? (
                    <p className="text-[11px] text-slate-400 italic">Keine Beladung hinterlegt</p>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {comp.entries.map((entry, eIdx) => (
                        <div key={eIdx} className="flex items-center justify-between py-1 border-b border-slate-100">
                          <div className="flex items-center space-x-2">
                            {entry.type === 'BACKPACK' && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                                Rucksack
                              </span>
                            )}
                            {entry.type === 'POUCH' && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                Tasche
                              </span>
                            )}
                            {entry.type === 'ITEM' && (
                              <span className="px-1.5 py-0.2 rounded text-[10px] text-slate-700 bg-slate-100 border border-slate-200">
                                Artikel
                              </span>
                            )}
                            <span className="font-semibold text-slate-800">{entry.name}</span>
                          </div>
                          <span className="font-mono font-bold text-slate-900">
                            {entry.quantity} {entry.unit || 'Stk'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* EBENE 2 */}
        {/* ========================================================================= */}
        {(activeTabLevel === 'ALL' || activeTabLevel === 'L2') && plan.level2Backpacks.length > 0 && (
          <section className="space-y-3 pt-4">
            <div className="flex items-center space-x-2 border-b border-blue-100 pb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-blue-700">
                Ebene 2: Notfallrucksäcke & Koffer (Fachweise Aufschlüsselung)
              </h2>
            </div>

            <div className="space-y-4">
              {plan.level2Backpacks.map((bp, bpIdx) => (
                <div key={bpIdx} className="bg-white rounded-xl border border-slate-200 p-5 shadow-2xs">
                  <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-red-600" />
                        {bp.backpackName}
                      </h3>
                      <p className="text-[11px] text-slate-500 font-medium">
                        Modell: {bp.model || 'Standard'} &bull; Verlastet in: <span className="text-slate-800 font-bold">{bp.vehicleLocation}</span>
                      </p>
                    </div>
                    <span className="text-xs px-2 py-1 rounded bg-slate-100 text-slate-700 font-mono font-bold">
                      {bp.compartments.length} Unterteilungen
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {bp.compartments.map((bpc, cIdx) => (
                      <div key={cIdx} className="p-3 bg-slate-50 rounded-xl border border-slate-200">
                        <div className="font-bold text-xs text-slate-800 mb-2 flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            {bpc.name}
                          </div>
                          {bpc.imagePath && (
                            <span className="text-[10px] text-amber-700 font-semibold bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                              Foto hinterlegt
                            </span>
                          )}
                        </div>

                        {bpc.imagePath && (
                          <img
                            src={bpc.imagePath}
                            alt={bpc.name}
                            className="h-12 w-16 object-cover rounded border border-slate-300 mb-2"
                          />
                        )}

                        {bpc.entries.length === 0 ? (
                          <p className="text-[11px] text-slate-400 italic">Leer</p>
                        ) : (
                          <div className="space-y-1 text-xs">
                            {bpc.entries.map((entry, eIdx) => (
                              <div key={eIdx} className="flex items-center justify-between py-1 border-b border-slate-200/60">
                                <span className="text-slate-700 font-medium">
                                  {entry.type === 'POUCH' ? '📦 ' : '🔹 '}
                                  {entry.name}
                                </span>
                                <span className="font-mono text-slate-900 font-bold">
                                  {entry.quantity} {entry.unit || 'Stk'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ========================================================================= */}
        {/* EBENE 3 */}
        {/* ========================================================================= */}
        {(activeTabLevel === 'ALL' || activeTabLevel === 'L3') && plan.level3Pouches.length > 0 && (
          <section className="space-y-3 pt-4">
            <div className="flex items-center space-x-2 border-b border-emerald-100 pb-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-emerald-700">
                Ebene 3: Modultaschen-Inhaltscheckliste & MHD-Kontrolle
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plan.level3Pouches.map((pouch, pIdx) => (
                <div key={pIdx} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col shadow-2xs">
                  <div className="flex items-center justify-between mb-2 border-b border-slate-100 pb-2">
                    <span className="font-bold text-xs text-slate-900">
                      {pouch.pouchName}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 uppercase font-mono font-bold">
                      {pouch.colorTag}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium mb-3">
                    Standort: {pouch.parentLocation}
                  </p>

                  <div className="space-y-1.5 text-xs flex-1">
                    {pouch.items.map((pi, piIdx) => (
                      <div key={piIdx} className="flex items-center justify-between py-1 border-b border-slate-100">
                        <div className="flex items-center space-x-2">
                          <CheckCircle2 className="h-3 w-3 text-slate-400" />
                          <span className="text-slate-800 font-medium">{pi.name}</span>
                        </div>
                        <div className="flex items-center space-x-3 font-mono text-slate-600">
                          <span className="text-slate-900 font-bold">{pi.quantity} {pi.unit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

      </div>
    </div>
  );
};
