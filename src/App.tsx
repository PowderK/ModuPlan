// src/App.tsx
import React, { useState, useEffect } from 'react';
import { Header, ActiveTab } from './components/Header';
import { ArticleManager } from './components/Articles/ArticleManager';
import { PouchManager } from './components/Pouches/PouchManager';
import { BackpackManager } from './components/Backpacks/BackpackManager';
import { VehiclePlanner } from './components/Vehicles/VehiclePlanner';
import { RolloutManager } from './components/Rollouts/RolloutManager';
import { PdfReportView } from './components/PdfExport/PdfReportView';
import { BackupManager } from './components/Backup/BackupManager';
import { LabelDesigner } from './components/LabelDesigner/LabelDesigner';
import { StorageService } from './services/storageService';
import { DatabaseState } from './types';

export const App: React.FC = () => {
  const storageService = StorageService.getInstance();
  const [dbState, setDbState] = useState<DatabaseState>(storageService.getState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('vehicles');
  const [activePdfVehicleId, setActivePdfVehicleId] = useState<string | undefined>(undefined);
  const [activeLabelVehicleId, setActiveLabelVehicleId] = useState<string | undefined>(undefined);
  const [activeLabelPouchId, setActiveLabelPouchId] = useState<string | undefined>(undefined);
  const [activeLabelBackpackId, setActiveLabelBackpackId] = useState<string | undefined>(undefined);
  const [isAddingNewVehicle, setIsAddingNewVehicle] = useState(false);

  // Subscribe to storage changes
  useEffect(() => {
    const unsubscribe = storageService.subscribe(() => {
      setDbState({ ...storageService.getState() });
    });
    return () => unsubscribe();
  }, [storageService]);

  const handleOpenPdfReport = (vehicleId: string) => {
    setActivePdfVehicleId(vehicleId);
    setActiveTab('pdf');
  };

  const handleQuickExport = () => {
    setActiveTab('pdf');
  };

  const handleNewVehicle = () => {
    setActiveTab('vehicles');
    setIsAddingNewVehicle(true);
  };

  // Count active/open rollout checklists
  const activeRolloutsCount = (dbState.changeOrders || []).filter(
    co => co.status !== 'COMPLETED'
  ).length;

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-50 text-slate-900 overflow-hidden select-none">
      {/* Top App Header */}
      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        activeRolloutsCount={activeRolloutsCount}
        onQuickExport={handleQuickExport}
        onNewVehicle={handleNewVehicle}
      />

      {/* Main Viewport */}
      <main className="flex-1 flex overflow-hidden">
        {activeTab === 'vehicles' && (
          <VehiclePlanner
            vehicles={dbState.vehicles}
            backpacks={dbState.backpacks}
            pouches={dbState.pouches}
            items={dbState.items}
            vehicleGroups={dbState.vehicleGroups || []}
            storageService={storageService}
            onOpenPdfReport={handleOpenPdfReport}
            onOpenRolloutTab={() => setActiveTab('rollouts')}
            isAddingNewVehicle={isAddingNewVehicle}
            onCloseNewVehicleModal={() => setIsAddingNewVehicle(false)}
          />
        )}

        {activeTab === 'backpacks' && (
          <BackpackManager
            backpacks={dbState.backpacks}
            pouches={dbState.pouches}
            items={dbState.items}
            storageService={storageService}
          />
        )}

        {activeTab === 'pouches' && (
          <PouchManager
            pouches={dbState.pouches}
            items={dbState.items}
            storageService={storageService}
            onOpenLabels={(pouchId) => {
              setActiveLabelPouchId(pouchId);
              setActiveTab('labels');
            }}
          />
        )}

        {activeTab === 'articles' && (
          <ArticleManager
            items={dbState.items}
            categories={dbState.categories}
            storageService={storageService}
          />
        )}

        {activeTab === 'rollouts' && (
          <RolloutManager
            changeOrders={dbState.changeOrders || []}
            vehicles={dbState.vehicles}
            vehicleGroups={dbState.vehicleGroups || []}
            items={dbState.items}
            storageService={storageService}
          />
        )}

        {activeTab === 'labels' && (
          <LabelDesigner
            dbState={dbState}
            initialSelectedPouchId={activeLabelPouchId}
            initialSelectedVehicleId={activeLabelVehicleId}
            initialSelectedBackpackId={activeLabelBackpackId}
          />
        )}

        {activeTab === 'pdf' && (
          <PdfReportView
            vehicles={dbState.vehicles}
            selectedVehicleId={activePdfVehicleId}
            storageService={storageService}
          />
        )}

        {activeTab === 'backup' && (
          <BackupManager
            dbState={dbState}
            storageService={storageService}
          />
        )}
      </main>
    </div>
  );
};
