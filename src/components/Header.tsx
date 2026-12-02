// src/components/Header.tsx
import React from 'react';
import { 
  Truck, 
  Briefcase, 
  Package, 
  Layers, 
  FileDown, 
  Database, 
  ShieldAlert,
  ClipboardList,
  Plus
} from 'lucide-react';

export type ActiveTab = 'vehicles' | 'backpacks' | 'pouches' | 'articles' | 'rollouts' | 'labels' | 'pdf' | 'backup';

interface HeaderProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  selectedVehicleCallSign?: string;
  activeRolloutsCount?: number;
  onQuickExport: () => void;
  onNewVehicle: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onTabChange,
  activeRolloutsCount = 0,
  onQuickExport,
  onNewVehicle,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 shrink-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onTabChange('vehicles')}>
            <img
              src="./icon.png"
              alt="ModuPlan Logo"
              className="h-10 w-10 rounded-xl object-cover shadow-md border border-slate-200"
            />
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-extrabold text-base tracking-tight text-slate-900">
                  Modu<span className="text-red-600 font-bold">Plan</span>
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 uppercase font-semibold">
                  Offline Desktop
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">Rettungsdienst Beladeplan & Checklisten</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <nav className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => onTabChange('vehicles')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'vehicles'
                  ? 'bg-white text-red-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Truck className="h-4 w-4 text-red-600" />
              <span>Fahrzeuge & Planer</span>
            </button>

            <button
              onClick={() => onTabChange('backpacks')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'backpacks'
                  ? 'bg-white text-red-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Briefcase className="h-4 w-4" />
              <span>Rucksäcke & Taschen</span>
            </button>

            <button
              onClick={() => onTabChange('pouches')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'pouches'
                  ? 'bg-white text-red-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Modultaschen</span>
            </button>

            <button
              onClick={() => onTabChange('articles')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'articles'
                  ? 'bg-white text-red-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Package className="h-4 w-4" />
              <span>Artikelkatalog</span>
            </button>

            {/* Checklists & Change Tracking Tab */}
            <button
              onClick={() => onTabChange('rollouts')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'rollouts'
                  ? 'bg-white text-orange-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <ClipboardList className="h-4 w-4 text-orange-600" />
              <span>Änderungen</span>
              {activeRolloutsCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] font-black bg-orange-600 text-white animate-pulse">
                  {activeRolloutsCount}
                </span>
              )}
            </button>

            {/* Labels & Druckcenter Tab */}
            <button
              onClick={() => onTabChange('labels')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'labels'
                  ? 'bg-white text-indigo-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <FileDown className="h-4 w-4 text-indigo-600" />
              <span className="text-indigo-700">Druckcenter / Labels</span>
            </button>

            <button
              onClick={() => onTabChange('pdf')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'pdf'
                  ? 'bg-white text-emerald-700 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <FileDown className="h-4 w-4 text-emerald-600" />
              <span className="text-emerald-700">PDF-Report</span>
            </button>

            <button
              onClick={() => onTabChange('backup')}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                activeTab === 'backup'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200 font-bold'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              <Database className="h-4 w-4" />
              <span>Backup</span>
            </button>
          </nav>

          {/* Quick Actions */}
          <div className="flex items-center space-x-3">
            {activeTab === 'vehicles' && (
              <button
                onClick={onNewVehicle}
                className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-300 transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5 text-red-600" />
                <span>Neues Fahrzeug</span>
              </button>
            )}

            <button
              onClick={onQuickExport}
              className="flex items-center space-x-2 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 text-white text-xs font-bold shadow-md shadow-red-600/20 border border-red-500/50 transition-all cursor-pointer"
            >
              <FileDown className="h-4 w-4" />
              <span>PDF Druck / Export</span>
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
