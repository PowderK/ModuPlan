// src/data/seedData.ts
import { DatabaseState } from "../types";

export const initialSeedData: DatabaseState = {
  categories: [
    {
      id: "cat-verbrauchsmaterial",
      name: "Verbrauchsmaterial",
      colorHex: "#16a34a",
      iconName: "Package",
    },
    {
      id: "cat-medikamente",
      name: "Medikamente",
      colorHex: "#ea580c",
      iconName: "Pill",
    },
    {
      id: "cat-gebrauchsmaterial",
      name: "Gebrauchsmaterial",
      colorHex: "#2563eb",
      iconName: "Activity",
    },
    {
      id: "cat-sonstige",
      name: "Sonstige Produkte",
      colorHex: "#64748b",
      iconName: "Layers",
    },
  ],
  items: [],
  pouches: [],
  backpacks: [],
  vehicles: [],
  vehicleGroups: [],
  changeOrders: [],
};
