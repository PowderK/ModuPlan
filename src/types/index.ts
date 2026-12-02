// src/types/index.ts

export type PouchColor = 'blue' | 'red' | 'yellow' | 'green' | 'orange' | 'gray' | 'purple';

export interface Category {
  id: string;
  name: string;
  colorHex: string;
  iconName?: string;
}

export interface Item {
  id: string;
  name: string;
  unit: string;
  categoryId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PouchItem {
  id: string;
  itemId: string;
  quantity: number;
  sortOrder: number;
  notes?: string;
}

export interface ModulePouch {
  id: string;
  name: string;
  colorTag: PouchColor;
  description?: string;
  imagePath?: string;
  isTemplate: boolean;
  items: PouchItem[];
  createdAt?: string;
  updatedAt?: string;
}

export type ContainerType = 'backpack' | 'equipment_bag' | 'case' | 'other';

export interface BackpackCompartmentItem {
  id: string;
  itemId: string;
  quantity: number;
  sortOrder: number;
}

export interface BackpackCompartmentPouch {
  id: string;
  pouchId: string;
  quantity: number;
  sortOrder: number;
}

export interface BackpackCompartment {
  id: string;
  name: string;
  sortOrder: number;
  imagePath?: string; // Base64 or local image URL
  items: BackpackCompartmentItem[];
  pouches: BackpackCompartmentPouch[];
}

export interface Backpack {
  id: string;
  name: string;
  model?: string;
  type?: ContainerType; // 'backpack' | 'equipment_bag' | 'case' | 'other'
  imagePath?: string;
  isTemplate: boolean;
  isLocked?: boolean;
  compartments: BackpackCompartment[];
  createdAt?: string;
  updatedAt?: string;
}

export interface VehicleCompartmentItem {
  id: string;
  itemId: string;
  quantity: number;
  sortOrder: number;
}

export interface VehicleCompartmentPouch {
  id: string;
  pouchId: string;
  quantity: number;
  sortOrder: number;
}

export interface VehicleCompartmentBackpack {
  id: string;
  backpackId: string;
  quantity: number;
  sortOrder: number;
}

export interface VehicleCompartment {
  id: string;
  name: string;
  section?: string; // e.g. "Außenfach G1", "Patientenraum", "Heck", "Fahrerkabine"
  sortOrder: number;
  imagePath?: string; // Base64 or local image URL
  items: VehicleCompartmentItem[];
  pouches: VehicleCompartmentPouch[];
  backpacks: VehicleCompartmentBackpack[];
}

export interface VehicleGroup {
  id: string;
  name: string; // e.g. "RTW Bayern 2024", "NEF Flotte München"
  description?: string;
  color?: string; // e.g. '#dc2626'
  vehicleType?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Vehicle {
  id: string;
  callSign: string;     // e.g. "Rotkreuz Bayern 71/1"
  vehicleType: string;  // e.g. "RTW (DIN EN 1789 Typ C)", "NEF", "KTW", "GW-San"
  licensePlate?: string;// e.g. "M-RK 7110"
  description?: string;
  station?: string;     // e.g. "Rettungswache München-Mitte"
  imagePath?: string;
  groupId?: string;     // Reference to VehicleGroup
  isLocked?: boolean;   // true = Gesperrt/Freigegeben (Änderungen erzeugen Checklisten), false = Entwurf
  lockedAt?: string;
  lockedBy?: string;
  compartments: VehicleCompartment[];
  createdAt?: string;
  updatedAt?: string;
}

// -------------------------------------------------------------
// ÄNDERUNGSMANAGEMENT & ROLLOUT-CHECKLISTEN
// -------------------------------------------------------------

export type ChangeActionType = 'ADD' | 'REMOVE' | 'REPLACE' | 'QUANTITY';

export interface ChangeItem {
  id: string;
  action: ChangeActionType;
  location: string; // e.g. "Geräteraum G1 -> PAX Notfallrucksack -> Hauptfach"
  targetName: string; // Name of item / pouch / bag
  oldItemName?: string;
  newItemName?: string;
  oldQuantity?: number;
  newQuantity?: number;
  unit?: string;
  notes?: string;
}

export interface VehicleRolloutStatus {
  vehicleId: string;
  callSign: string;
  licensePlate?: string;
  station?: string;
  isCompleted: boolean;
  completedAt?: string;
  completedBy?: string;
  notes?: string;
}

export interface ChangeOrder {
  id: string;
  title: string;
  description?: string;
  createdAt: string;
  createdBy?: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED';
  sourceType: 'VEHICLE' | 'GROUP' | 'BACKPACK' | 'POUCH';
  sourceId: string; // vehicleId or groupId or backpackId
  sourceName: string;
  changes: ChangeItem[];
  vehicleStatuses: VehicleRolloutStatus[];
}

export interface DatabaseState {
  categories: Category[];
  items: Item[];
  pouches: ModulePouch[];
  backpacks: Backpack[];
  vehicles: Vehicle[];
  vehicleGroups?: VehicleGroup[];
  changeOrders?: ChangeOrder[];
}

// -------------------------------------------------------------
// PDF / Report Export Aggregation
// -------------------------------------------------------------

export interface Level1Entry {
  type: 'ITEM' | 'POUCH' | 'BACKPACK';
  name: string;
  quantity: number;
  unit?: string;
  colorTag?: PouchColor;
}

export interface Level1Compartment {
  compartmentName: string;
  section?: string;
  imagePath?: string;
  entries: Level1Entry[];
}

export interface Level2BackpackCompartment {
  name: string;
  imagePath?: string;
  entries: {
    type: 'ITEM' | 'POUCH';
    name: string;
    quantity: number;
    unit?: string;
    colorTag?: PouchColor;
  }[];
}

export interface Level2Backpack {
  backpackName: string;
  vehicleLocation: string; // e.g. "Geräteraum G1"
  model?: string;
  compartments: Level2BackpackCompartment[];
}

export interface Level3PouchItem {
  name: string;
  quantity: number;
  unit: string;
}

export interface Level3Pouch {
  pouchName: string;
  colorTag: PouchColor;
  parentLocation: string;
  imagePath?: string;
  items: Level3PouchItem[];
}

export interface VehicleExportPlan {
  vehicle: Vehicle;
  generatedAt: string;
  level1Summary: Level1Compartment[];
  level2Backpacks: Level2Backpack[];
  level3Pouches: Level3Pouch[];
}
