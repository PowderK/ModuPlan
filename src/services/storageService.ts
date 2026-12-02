// src/services/storageService.ts
import { 
  DatabaseState, 
  Vehicle, 
  ModulePouch, 
  Backpack, 
  Item, 
  Category, 
  VehicleGroup,
  ChangeOrder,
  ChangeItem,
  VehicleRolloutStatus,
  VehicleExportPlan, 
  Level1Compartment, 
  Level2Backpack, 
  Level3Pouch 
} from '../types';
import { initialSeedData } from '../data/seedData';

const STORAGE_KEY = 'beladeplan_db_v4';

export class StorageService {
  private static instance: StorageService;
  private state: DatabaseState;
  private listeners: Set<() => void> = new Set();

  private constructor() {
    this.state = this.loadInitialState();
  }

  public static getInstance(): StorageService {
    if (!StorageService.instance) {
      StorageService.instance = new StorageService();
    }
    return StorageService.instance;
  }

  private loadInitialState(): DatabaseState {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.vehicles && parsed.items) {
          // Migration/Defaults for new arrays
          if (!parsed.vehicleGroups) {
            parsed.vehicleGroups = initialSeedData.vehicleGroups || [];
          }
          if (!parsed.changeOrders) {
            parsed.changeOrders = initialSeedData.changeOrders || [];
          }
          // Ensure backpacks have type
          if (parsed.backpacks) {
            parsed.backpacks = parsed.backpacks.map((b: Backpack) => ({
              ...b,
              type: b.type || (b.name.toLowerCase().includes('gerät') || b.name.toLowerCase().includes('beatmung') || b.name.toLowerCase().includes('ekg') ? 'equipment_bag' : (b.name.toLowerCase().includes('koffer') ? 'case' : 'backpack'))
            }));
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Could not read localStorage, falling back to seed data:', e);
    }
    return JSON.parse(JSON.stringify(initialSeedData));
  }

  private persist(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.error('Error persisting database:', e);
    }
    this.notifyListeners();
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notifyListeners(): void {
    this.listeners.forEach((l) => l());
  }

  public getState(): DatabaseState {
    return this.state;
  }

  public resetToDefaults(): void {
    this.state = JSON.parse(JSON.stringify(initialSeedData));
    this.persist();
  }

  public importDatabase(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (data && Array.isArray(data.items) && Array.isArray(data.vehicles)) {
        if (!data.vehicleGroups) data.vehicleGroups = [];
        if (!data.changeOrders) data.changeOrders = [];
        this.state = data;
        this.persist();
        return true;
      }
    } catch (e) {
      console.error('Import failed:', e);
    }
    return false;
  }

  public exportDatabase(): string {
    return JSON.stringify(this.state, null, 2);
  }

  // -------------------------------------------------------------
  // ARTIKEL CRUD
  // -------------------------------------------------------------
  public saveItem(item: Item): void {
    const idx = this.state.items.findIndex(i => i.id === item.id);
    if (idx >= 0) {
      this.state.items[idx] = { ...item, updatedAt: new Date().toISOString() };
    } else {
      this.state.items.push({
        ...item,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    this.persist();
  }

  public deleteItem(id: string): void {
    this.state.items = this.state.items.filter(i => i.id !== id);
    // Cleanup references in pouches, backpacks, vehicles
    this.state.pouches.forEach(p => {
      p.items = p.items.filter(pi => pi.itemId !== id);
    });
    this.state.backpacks.forEach(b => {
      b.compartments.forEach(c => {
        c.items = c.items.filter(ci => ci.itemId !== id);
      });
    });
    this.state.vehicles.forEach(v => {
      v.compartments.forEach(c => {
        c.items = c.items.filter(ci => ci.itemId !== id);
      });
    });
    this.persist();
  }

  // -------------------------------------------------------------
  // KATEGORIEN CRUD
  // -------------------------------------------------------------
  public saveCategory(category: Category): void {
    const idx = this.state.categories.findIndex(c => c.id === category.id);
    if (idx >= 0) {
      this.state.categories[idx] = category;
    } else {
      this.state.categories.push(category);
    }
    this.persist();
  }

  public deleteCategory(id: string): void {
    this.state.categories = this.state.categories.filter(c => c.id !== id);
    this.state.items.forEach(i => {
      if (i.categoryId === id) i.categoryId = undefined;
    });
    this.persist();
  }

  // -------------------------------------------------------------
  // MODULTASCHEN CRUD
  // -------------------------------------------------------------
  public savePouch(pouch: ModulePouch): void {
    const idx = this.state.pouches.findIndex(p => p.id === pouch.id);
    if (idx >= 0) {
      this.state.pouches[idx] = { ...pouch, updatedAt: new Date().toISOString() };
    } else {
      this.state.pouches.push({
        ...pouch,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    this.persist();
  }

  public deletePouch(id: string): void {
    this.state.pouches = this.state.pouches.filter(p => p.id !== id);
    // Cleanup references
    this.state.backpacks.forEach(b => {
      b.compartments.forEach(c => {
        c.pouches = c.pouches.filter(cp => cp.pouchId !== id);
      });
    });
    this.state.vehicles.forEach(v => {
      v.compartments.forEach(c => {
        c.pouches = c.pouches.filter(cp => cp.pouchId !== id);
      });
    });
    this.persist();
  }

  // -------------------------------------------------------------
  // NOTFALLRUCKSÄCKE & GERÄTETASCHEN CRUD
  // -------------------------------------------------------------
  public saveBackpack(backpack: Backpack): void {
    const idx = this.state.backpacks.findIndex(b => b.id === backpack.id);
    const updatedBackpack: Backpack = {
      ...backpack,
      type: backpack.type || 'backpack',
      updatedAt: new Date().toISOString()
    };
    if (idx >= 0) {
      this.state.backpacks[idx] = updatedBackpack;
    } else {
      this.state.backpacks.push({
        ...updatedBackpack,
        createdAt: new Date().toISOString(),
      });
    }
    this.persist();
  }

  public deleteBackpack(id: string): void {
    this.state.backpacks = this.state.backpacks.filter(b => b.id !== id);
    // Cleanup references
    this.state.vehicles.forEach(v => {
      v.compartments.forEach(c => {
        c.backpacks = c.backpacks.filter(cb => cb.backpackId !== id);
      });
    });
    this.persist();
  }

  // -------------------------------------------------------------
  // FAHRZEUG-GRUPPEN CRUD
  // -------------------------------------------------------------
  public saveVehicleGroup(group: VehicleGroup): void {
    if (!this.state.vehicleGroups) this.state.vehicleGroups = [];
    const idx = this.state.vehicleGroups.findIndex(g => g.id === group.id);
    if (idx >= 0) {
      this.state.vehicleGroups[idx] = { ...group, updatedAt: new Date().toISOString() };
    } else {
      this.state.vehicleGroups.push({
        ...group,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    this.persist();
  }

  public deleteVehicleGroup(id: string): void {
    if (!this.state.vehicleGroups) return;
    this.state.vehicleGroups = this.state.vehicleGroups.filter(g => g.id !== id);
    // Unassign vehicles from this group
    this.state.vehicles.forEach(v => {
      if (v.groupId === id) v.groupId = undefined;
    });
    this.persist();
  }

  /**
   * Synchronize the complete loading plan of a source vehicle to all other vehicles in the group
   */
  public syncGroupLoading(sourceVehicleId: string, targetVehicleIds?: string[]): { syncedCount: number } {
    const sourceVeh = this.state.vehicles.find(v => v.id === sourceVehicleId);
    if (!sourceVeh) return { syncedCount: 0 };

    const groupId = sourceVeh.groupId;
    let targetVehicles = this.state.vehicles.filter(v => v.id !== sourceVehicleId);
    if (targetVehicleIds && targetVehicleIds.length > 0) {
      targetVehicles = targetVehicles.filter(v => targetVehicleIds.includes(v.id));
    } else if (groupId) {
      targetVehicles = targetVehicles.filter(v => v.groupId === groupId);
    }

    let count = 0;
    targetVehicles.forEach(target => {
      // Clone compartments deeply with new unique IDs
      const clonedCompartments = JSON.parse(JSON.stringify(sourceVeh.compartments)).map((c: any) => ({
        ...c,
        id: 'vc-' + Math.random().toString(36).substr(2, 9),
        items: c.items.map((i: any) => ({ ...i, id: 'vci-' + Math.random().toString(36).substr(2, 9) })),
        pouches: c.pouches.map((p: any) => ({ ...p, id: 'vcp-' + Math.random().toString(36).substr(2, 9) })),
        backpacks: c.backpacks.map((b: any) => ({ ...b, id: 'vcb-' + Math.random().toString(36).substr(2, 9) })),
      }));

      target.compartments = clonedCompartments;
      target.updatedAt = new Date().toISOString();
      count++;
    });

    this.persist();
    return { syncedCount: count };
  }

  // -------------------------------------------------------------
  // FAHRZEUGE CRUD & SPERR-MANAGEMENT
  // -------------------------------------------------------------
  public saveVehicle(vehicle: Vehicle): void {
    const idx = this.state.vehicles.findIndex(v => v.id === vehicle.id);
    if (idx >= 0) {
      this.state.vehicles[idx] = { ...vehicle, updatedAt: new Date().toISOString() };
    } else {
      this.state.vehicles.push({
        ...vehicle,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
    }
    this.persist();
  }

  public deleteVehicle(id: string): void {
    this.state.vehicles = this.state.vehicles.filter(v => v.id !== id);
    // Cleanup in change orders
    if (this.state.changeOrders) {
      this.state.changeOrders.forEach(co => {
        co.vehicleStatuses = co.vehicleStatuses.filter(vs => vs.vehicleId !== id);
      });
    }
    this.persist();
  }

  public toggleVehicleLock(vehicleId: string, isLocked: boolean, lockedBy: string = 'Wachleitung / Desinfektor'): void {
    const veh = this.state.vehicles.find(v => v.id === vehicleId);
    if (veh) {
      veh.isLocked = isLocked;
      veh.lockedAt = isLocked ? new Date().toISOString() : undefined;
      veh.lockedBy = isLocked ? lockedBy : undefined;
      veh.updatedAt = new Date().toISOString();
      this.persist();
    }
  }

  // -------------------------------------------------------------
  // ÄNDERUNGSAUFTRÄGE & ROLLOUT-CHECKLISTEN
  // -------------------------------------------------------------
  public getChangeOrders(): ChangeOrder[] {
    return this.state.changeOrders || [];
  }

  public saveChangeOrder(order: ChangeOrder): void {
    if (!this.state.changeOrders) this.state.changeOrders = [];
    const idx = this.state.changeOrders.findIndex(co => co.id === order.id);
    if (idx >= 0) {
      this.state.changeOrders[idx] = order;
    } else {
      this.state.changeOrders.unshift(order);
    }
    this.persist();
  }

  public deleteChangeOrder(orderId: string): void {
    if (!this.state.changeOrders) return;
    this.state.changeOrders = this.state.changeOrders.filter(co => co.id !== orderId);
    this.persist();
  }

  public updateVehicleRolloutStatus(
    orderId: string,
    vehicleId: string,
    isCompleted: boolean,
    completedBy?: string,
    notes?: string
  ): void {
    if (!this.state.changeOrders) return;
    const order = this.state.changeOrders.find(co => co.id === orderId);
    if (!order) return;

    const vStatus = order.vehicleStatuses.find(vs => vs.vehicleId === vehicleId);
    if (vStatus) {
      vStatus.isCompleted = isCompleted;
      vStatus.completedAt = isCompleted ? new Date().toISOString() : undefined;
      if (completedBy) vStatus.completedBy = completedBy;
      if (notes !== undefined) vStatus.notes = notes;
    }

    // Update overarching status
    const allCompleted = order.vehicleStatuses.every(vs => vs.isCompleted);
    const anyCompleted = order.vehicleStatuses.some(vs => vs.isCompleted);
    if (allCompleted) {
      order.status = 'COMPLETED';
    } else if (anyCompleted) {
      order.status = 'IN_PROGRESS';
    } else {
      order.status = 'OPEN';
    }

    this.persist();
  }

  /**
   * Helper to create a Rollout Checklist when a locked vehicle or vehicle group has changes.
   * If a vehicle is part of a group, all vehicles in the group are automatically included in the checklist!
   */
  public recordVehicleChange({
    vehicle,
    action,
    location,
    targetName,
    oldItemName,
    newItemName,
    oldQuantity,
    newQuantity,
    unit,
    notes,
    orderTitle,
    createdBy,
    applyToAllInGroup = true,
  }: {
    vehicle: Vehicle;
    action: 'ADD' | 'REMOVE' | 'REPLACE' | 'QUANTITY';
    location: string;
    targetName: string;
    oldItemName?: string;
    newItemName?: string;
    oldQuantity?: number;
    newQuantity?: number;
    unit?: string;
    notes?: string;
    orderTitle?: string;
    createdBy?: string;
    applyToAllInGroup?: boolean;
  }): ChangeOrder | null {
    if (!this.state.changeOrders) this.state.changeOrders = [];

    // Find affected vehicles (single vehicle or entire group)
    let affectedVehicles = [vehicle];
    const group = this.state.vehicleGroups?.find(g => g.id === vehicle.groupId);

    if (applyToAllInGroup && vehicle.groupId && group) {
      affectedVehicles = this.state.vehicles.filter(v => v.groupId === vehicle.groupId);
    }

    const changeItem: ChangeItem = {
      id: 'ci-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
      action,
      location,
      targetName,
      oldItemName,
      newItemName,
      oldQuantity,
      newQuantity,
      unit,
      notes,
    };

    let title = orderTitle;
    if (!title) {
      if (action === 'REPLACE') {
        title = `Austausch: ${oldItemName || 'Artikel'} ➔ ${newItemName || targetName}`;
      } else if (action === 'REMOVE') {
        title = `Entnahme / Entfernen: ${targetName}`;
      } else if (action === 'ADD') {
        title = `Neuausstattung / Hinzufügen: ${targetName}`;
      } else {
        title = `Mengenanpassung: ${targetName}`;
      }
    }

    const vehicleStatuses: VehicleRolloutStatus[] = affectedVehicles.map(v => ({
      vehicleId: v.id,
      callSign: v.callSign,
      licensePlate: v.licensePlate,
      station: v.station,
      isCompleted: v.id === vehicle.id, // Mark the one being edited right now as completed or open
      completedAt: v.id === vehicle.id ? new Date().toISOString() : undefined,
      completedBy: v.id === vehicle.id ? (createdBy || 'Im Planer direkt geändert') : undefined,
      notes: v.id === vehicle.id ? 'Im Planer erfasst' : undefined,
    }));

    const changeOrder: ChangeOrder = {
      id: 'co-' + Date.now(),
      title,
      description: notes || `Generiert durch Änderung am ${vehicle.callSign} (${location})`,
      createdAt: new Date().toISOString(),
      createdBy: createdBy || 'ModuPlan System',
      status: vehicleStatuses.every(vs => vs.isCompleted) ? 'COMPLETED' : 'IN_PROGRESS',
      sourceType: group ? 'GROUP' : 'VEHICLE',
      sourceId: group ? group.id : vehicle.id,
      sourceName: group ? `Gruppe: ${group.name}` : vehicle.callSign,
      changes: [changeItem],
      vehicleStatuses,
    };

    this.state.changeOrders.unshift(changeOrder);
    this.persist();
    return changeOrder;
  }

  // -------------------------------------------------------------
  // HIERARCHIE-RESOLVER & PDF-EXPORT BERECHNUNG
  // -------------------------------------------------------------
  public getVehicleExportPlan(vehicleId: string): VehicleExportPlan | null {
    const vehicle = this.state.vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return null;

    const itemMap = new Map<string, Item>(this.state.items.map(i => [i.id, i]));
    const pouchMap = new Map<string, ModulePouch>(this.state.pouches.map(p => [p.id, p]));
    const backpackMap = new Map<string, Backpack>(this.state.backpacks.map(b => [b.id, b]));

    // 1. EBENE: Fahrzeug-Übersicht fachweise
    const level1Summary: Level1Compartment[] = vehicle.compartments.map(comp => {
      const entries: Level1Compartment['entries'] = [];

      // Direct items
      comp.items.forEach(ci => {
        const itm = itemMap.get(ci.itemId);
        if (itm) {
          entries.push({
            type: 'ITEM',
            name: itm.name,
            quantity: ci.quantity,
            unit: itm.unit,
          });
        }
      });

      // Direct pouches
      comp.pouches.forEach(cp => {
        const pch = pouchMap.get(cp.pouchId);
        if (pch) {
          entries.push({
            type: 'POUCH',
            name: `Modultasche: ${pch.name}`,
            quantity: cp.quantity,
            unit: 'Tasche(n)',
            colorTag: pch.colorTag,
          });
        }
      });

      // Direct backpacks & equipment bags
      comp.backpacks.forEach(cb => {
        const bp = backpackMap.get(cb.backpackId);
        if (bp) {
          const typeLabel = bp.type === 'equipment_bag' 
            ? 'Gerätetasche' 
            : bp.type === 'case' 
            ? 'Notfallkoffer' 
            : 'Notfallrucksack';

          entries.push({
            type: 'BACKPACK',
            name: `${typeLabel}: ${bp.name}`,
            quantity: cb.quantity,
            unit: 'Stk',
          });
        }
      });

      return {
        compartmentName: comp.name,
        section: comp.section,
        imagePath: comp.imagePath,
        entries,
      };
    });

    // 2. EBENE: Rucksack- & Gerätetaschen-Inhalte
    const level2Backpacks: Level2Backpack[] = [];
    const referencedPouchIds = new Map<string, string>(); // pouchId -> parent location info

    vehicle.compartments.forEach(comp => {
      // Direct pouches on vehicle level
      comp.pouches.forEach(cp => {
        referencedPouchIds.set(cp.pouchId, `Fahrzeugfach: ${comp.name}`);
      });

      // Backpacks & Equipment bags
      comp.backpacks.forEach(cb => {
        const bp = backpackMap.get(cb.backpackId);
        if (bp) {
          const bpCompartments = bp.compartments.map(bpc => {
            const entries: Level2Backpack['compartments'][0]['entries'] = [];

            bpc.items.forEach(bi => {
              const itm = itemMap.get(bi.itemId);
              if (itm) {
                entries.push({
                  type: 'ITEM',
                  name: itm.name,
                  quantity: bi.quantity,
                  unit: itm.unit,
                });
              }
            });

            bpc.pouches.forEach(bpouch => {
              const pch = pouchMap.get(bpouch.pouchId);
              if (pch) {
                entries.push({
                  type: 'POUCH',
                  name: `Modultasche: ${pch.name}`,
                  quantity: bpouch.quantity,
                  unit: 'Tasche(n)',
                  colorTag: pch.colorTag,
                });
                referencedPouchIds.set(
                  bpouch.pouchId,
                  `${bp.name} ➔ ${bpc.name} (im ${comp.name})`
                );
              }
            });

            return {
              name: bpc.name,
              imagePath: bpc.imagePath,
              entries,
            };
          });

          const typeLabel = bp.type === 'equipment_bag' 
            ? 'Gerätetasche' 
            : bp.type === 'case' 
            ? 'Notfallkoffer' 
            : 'Notfallrucksack';

          level2Backpacks.push({
            backpackName: `${typeLabel}: ${bp.name}`,
            vehicleLocation: comp.name,
            model: bp.model,
            compartments: bpCompartments,
          });
        }
      });
    });

    // 3. EBENE: Detaillierte Modultaschen-Inhalte
    const level3Pouches: Level3Pouch[] = [];
    referencedPouchIds.forEach((location, pouchId) => {
      const pch = pouchMap.get(pouchId);
      if (pch) {
        const pouchItems: Level3Pouch['items'] = pch.items.map(pi => {
          const itm = itemMap.get(pi.itemId);
          return {
            name: itm ? itm.name : 'Unbekannter Artikel',
            quantity: pi.quantity,
            unit: itm ? itm.unit : 'Stk',
          };
        });

        level3Pouches.push({
          pouchName: pch.name,
          colorTag: pch.colorTag,
          parentLocation: location,
          items: pouchItems,
        });
      }
    });

    return {
      vehicle,
      generatedAt: new Date().toLocaleString('de-DE'),
      level1Summary,
      level2Backpacks,
      level3Pouches,
    };
  }
}
