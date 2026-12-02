// src/components/Backup/BackupManager.tsx
import React, { useState, useRef } from 'react';
import { 
  Database, 
  Download, 
  Upload, 
  CheckCircle, 
  AlertTriangle,
  FileCode,
  ShieldCheck
} from 'lucide-react';
import { DatabaseState } from '../../types';
import { StorageService } from '../../services/storageService';

interface BackupManagerProps {
  dbState: DatabaseState;
  storageService: StorageService;
}

export const BackupManager: React.FC<BackupManagerProps> = ({
  dbState,
  storageService,
}) => {
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportJson = () => {
    const jsonStr = storageService.exportDatabase();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ModuPlan_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setSuccessMessage('Datenbank-Backup erfolgreich heruntergeladen!');
    setTimeout(() => setSuccessMessage(null), 4000);
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const success = storageService.importDatabase(content);
      if (success) {
        setSuccessMessage('Backup erfolgreich importiert!');
      } else {
        alert('Fehler beim Importieren der Datei. Bitte überprüfe das JSON-Format.');
      }
      setTimeout(() => setSuccessMessage(null), 4000);
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleResetDefaults = () => {
    if (confirm('Möchtest du wirklich alle Daten auf den Rettungsdienst-Standarddatensatz zurücksetzen? Aktuelle Änderungen gehen verloren.')) {
      storageService.resetToDefaults();
      setSuccessMessage('Standard-Datensatz erfolgreich wiederhergestellt!');
      setTimeout(() => setSuccessMessage(null), 4000);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden p-6 max-w-4xl mx-auto w-full">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Database className="h-5 w-5 text-red-600" />
          Datensicherung & Offline-Verwaltung
        </h1>
        <p className="text-xs text-slate-500 font-medium mt-0.5">
          Exportiere und sichere deine Beladepläne lokal oder tausche Vorlagen zwischen Rettungswachen aus
        </p>
      </div>

      {successMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold rounded-xl flex items-center gap-2 mb-6 animate-in fade-in">
          <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="space-y-6">
        {/* Backup Status */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <h2 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Aktueller Datenbank-Status
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 text-center">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Fahrzeuge</span>
              <p className="text-lg font-black text-slate-900 mt-1">{dbState.vehicles.length}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Gruppen</span>
              <p className="text-lg font-black text-red-700 mt-1">{dbState.vehicleGroups?.length || 0}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Rucksäcke & Taschen</span>
              <p className="text-lg font-black text-red-600 mt-1">{dbState.backpacks.length}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Modultaschen</span>
              <p className="text-lg font-black text-blue-600 mt-1">{dbState.pouches.length}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Artikelstamm</span>
              <p className="text-lg font-black text-emerald-600 mt-1">{dbState.items.length}</p>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span className="text-[11px] text-slate-500 font-semibold">Checklisten</span>
              <p className="text-lg font-black text-orange-600 mt-1">{dbState.changeOrders?.length || 0}</p>
            </div>
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Export Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="p-2.5 rounded-xl bg-red-50 text-red-600 w-fit mb-3 border border-red-200">
                <Download className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                Backup exportieren (.json)
              </h3>
              <p className="text-xs text-slate-500 font-medium mb-4">
                Erstellt eine vollständige Sicherungsdatei aller Fahrzeuge, Rucksäcke, Modultaschen, Fotos und Artikel.
              </p>
            </div>

            <button
              onClick={handleExportJson}
              className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-md shadow-red-600/20 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <FileCode className="h-4 w-4" />
              <span>JSON-Backup herunterladen</span>
            </button>
          </div>

          {/* Import Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
            <div>
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 w-fit mb-3 border border-blue-200">
                <Upload className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">
                Backup wiederherstellen
              </h3>
              <p className="text-xs text-slate-500 font-medium mb-4">
                Lade eine zuvor exportierte JSON-Datei hoch, um den Datenbestand einzuspielen.
              </p>
            </div>

            <input
              type="file"
              accept=".json"
              ref={fileInputRef}
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-bold border border-slate-300 transition-all cursor-pointer flex items-center justify-center gap-2"
            >
              <Upload className="h-4 w-4 text-blue-600" />
              <span>Backup-Datei auswählen</span>
            </button>
          </div>

        </div>

        {/* Reset Defaults */}
        <div className="bg-amber-50/50 p-5 rounded-2xl border border-amber-200 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <h4 className="text-xs font-bold text-slate-900">
                Standard-Musterdaten wiederherstellen
              </h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Setzt die Datenbank auf die mitgelieferten RTW & NEF Einsatzpläne nach DIN EN 1789 zurück.
              </p>
            </div>
          </div>

          <button
            onClick={handleResetDefaults}
            className="px-3.5 py-2 rounded-lg bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-colors shadow-2xs"
          >
            Zurücksetzen
          </button>
        </div>

      </div>
    </div>
  );
};
