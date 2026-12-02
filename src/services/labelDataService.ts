// src/services/labelDataService.ts
import { DatabaseState, ModulePouch, Item } from '../types';
import { PrintableLabel, LabelItemEntry } from '../types/label';
import { COLOR_TAG_MAP } from '../data/labelPresets';

export class LabelDataService {
  /**
   * Builds printable labels for all module pouches
   */
  public static getPouchLabels(dbState: DatabaseState): PrintableLabel[] {
    const itemMap = new Map<string, Item>(dbState.items.map(i => [i.id, i]));

    return dbState.pouches.map(pouch => {
      const items: LabelItemEntry[] = (pouch.items || []).map(pi => {
        const item = itemMap.get(pi.itemId);
        return {
          name: item?.name || 'Unbekannter Artikel',
          quantity: pi.quantity,
          unit: item?.unit || 'Stk.',
        };
      });

      const colorMeta = COLOR_TAG_MAP[pouch.colorTag];
      return {
        id: `pouch-${pouch.id}`,
        sourceType: 'pouch',
        sourceId: pouch.id,
        title: pouch.name,
        subtitle: `Modultasche • ${colorMeta ? colorMeta.name.split(' (')[0] : pouch.colorTag}`,
        categoryOrLocation: pouch.description || 'Standardausrüstung',
        colorTag: pouch.colorTag,
        accentColor: colorMeta?.hex,
        items,
        customNotes: pouch.description,
        qrContent: `RD-POUCH:${pouch.name}`,
        copies: 1,
      };
    });
  }

  /**
   * Builds printable labels for backpacks, emergency bags and cases
   */
  public static getBackpackLabels(dbState: DatabaseState): PrintableLabel[] {
    const itemMap = new Map<string, Item>(dbState.items.map(i => [i.id, i]));
    const pouchMap = new Map<string, ModulePouch>(dbState.pouches.map(p => [p.id, p]));

    return dbState.backpacks.map(bp => {
      const allItems: LabelItemEntry[] = [];

      (bp.compartments || []).forEach(comp => {
        // Direct items in compartment
        (comp.items || []).forEach(ci => {
          const itm = itemMap.get(ci.itemId);
          allItems.push({
            name: `${comp.name}: ${itm?.name || 'Artikel'}`,
            quantity: ci.quantity,
            unit: itm?.unit || 'Stk.',
          });
        });

        // Pouches in compartment
        (comp.pouches || []).forEach(cp => {
          const pouch = pouchMap.get(cp.pouchId);
          allItems.push({
            name: `${comp.name}: [Tasche] ${pouch?.name || 'Modultasche'}`,
            quantity: cp.quantity,
            unit: 'Tasche',
          });
        });
      });

      const typeLabel = bp.type === 'equipment_bag' 
        ? 'Gerätetasche' 
        : bp.type === 'case' 
          ? 'Notfallkoffer' 
          : 'Notfallrucksack';

      return {
        id: `backpack-${bp.id}`,
        sourceType: 'backpack',
        sourceId: bp.id,
        title: bp.name,
        subtitle: `${typeLabel} ${bp.model ? `• ${bp.model}` : ''}`,
        categoryOrLocation: `${bp.compartments?.length || 0} Fächer`,
        colorTag: 'red',
        accentColor: '#dc2626',
        items: allItems,
        qrContent: `RD-RUCKSACK:${bp.name}`,
        copies: 1,
      };
    });
  }

  /**
   * Builds printable labels for individual backpack compartments
   */
  public static getBackpackCompartmentLabels(dbState: DatabaseState, backpackId?: string): PrintableLabel[] {
    const itemMap = new Map<string, Item>(dbState.items.map(i => [i.id, i]));
    const pouchMap = new Map<string, ModulePouch>(dbState.pouches.map(p => [p.id, p]));
    const labels: PrintableLabel[] = [];

    const backpacksToProcess = backpackId 
      ? dbState.backpacks.filter(b => b.id === backpackId) 
      : dbState.backpacks;

    backpacksToProcess.forEach(bp => {
      (bp.compartments || []).forEach(comp => {
        const items: LabelItemEntry[] = [];

        (comp.items || []).forEach(ci => {
          const itm = itemMap.get(ci.itemId);
          items.push({
            name: itm?.name || 'Artikel',
            quantity: ci.quantity,
            unit: itm?.unit || 'Stk.',
          });
        });

        (comp.pouches || []).forEach(cp => {
          const pouch = pouchMap.get(cp.pouchId);
          items.push({
            name: `Modultasche: ${pouch?.name || 'Tasche'}`,
            quantity: cp.quantity,
            unit: 'Stk.',
          });
        });

        labels.push({
          id: `bp-comp-${bp.id}-${comp.id}`,
          sourceType: 'backpack_compartment',
          sourceId: comp.id,
          title: `${bp.name} – ${comp.name}`,
          subtitle: `${bp.name} • Fach`,
          categoryOrLocation: comp.name,
          colorTag: 'red',
          accentColor: '#b91c1c',
          items,
          qrContent: `RD-COMP:${bp.name}:${comp.name}`,
          copies: 1,
        });
      });
    });

    return labels;
  }

  /**
   * Builds printable labels for vehicle compartments (Fahrzeugfächer & Lagerorte)
   */
  public static getVehicleCompartmentLabels(dbState: DatabaseState, vehicleId?: string): PrintableLabel[] {
    const itemMap = new Map<string, Item>(dbState.items.map(i => [i.id, i]));
    const pouchMap = new Map<string, ModulePouch>(dbState.pouches.map(p => [p.id, p]));
    const backpackMap = new Map<string, import('../types').Backpack>(dbState.backpacks.map(b => [b.id, b]));
    const labels: PrintableLabel[] = [];

    const vehiclesToProcess = vehicleId 
      ? dbState.vehicles.filter(v => v.id === vehicleId) 
      : dbState.vehicles;

    vehiclesToProcess.forEach(veh => {
      (veh.compartments || []).forEach(comp => {
        const items: LabelItemEntry[] = [];

        // Direct items
        (comp.items || []).forEach(vi => {
          const itm = itemMap.get(vi.itemId);
          items.push({
            name: itm?.name || 'Artikel',
            quantity: vi.quantity,
            unit: itm?.unit || 'Stk.',
          });
        });

        // Backpacks
        (comp.backpacks || []).forEach(vb => {
          const bp = backpackMap.get(vb.backpackId);
          items.push({
            name: `[Rucksack/Koffer] ${bp?.name || 'Behälter'}`,
            quantity: vb.quantity,
            unit: 'Stk.',
          });
        });

        // Pouches
        (comp.pouches || []).forEach(vp => {
          const pouch = pouchMap.get(vp.pouchId);
          items.push({
            name: `[Modultasche] ${pouch?.name || 'Tasche'}`,
            quantity: vp.quantity,
            unit: 'Stk.',
          });
        });

        labels.push({
          id: `veh-comp-${veh.id}-${comp.id}`,
          sourceType: 'vehicle_compartment',
          sourceId: comp.id,
          title: comp.name,
          subtitle: `${veh.callSign} ${comp.section ? `• ${comp.section}` : ''}`,
          categoryOrLocation: `${veh.station || 'Wache'} • ${veh.vehicleType}`,
          colorTag: 'red',
          accentColor: '#dc2626',
          items,
          qrContent: `RD-FACH:${veh.callSign}:${comp.name}`,
          copies: 1,
        });
      });
    });

    return labels;
  }

  /**
   * Builds printable labels for items / articles
   */
  public static getItemLabels(dbState: DatabaseState, categoryId?: string): PrintableLabel[] {
    const catMap = new Map<string, string>((dbState.categories || []).map(c => [c.id, c.name]));
    
    let itemsToProcess = dbState.items;
    if (categoryId) {
      itemsToProcess = itemsToProcess.filter(i => i.categoryId === categoryId);
    }

    return itemsToProcess.map(item => {
      const catName = item.categoryId ? catMap.get(item.categoryId) : undefined;
      return {
        id: `item-${item.id}`,
        sourceType: 'item',
        sourceId: item.id,
        title: item.name,
        subtitle: catName || 'Artikel',
        categoryOrLocation: catName,
        colorTag: 'gray',
        accentColor: '#475569',
        items: [
          {
            name: item.name,
            quantity: 1,
            unit: item.unit || 'Stk.',
          }
        ],
        qrContent: `RD-ITEM:${item.id}:${item.name}`,
        copies: 1,
      };
    });
  }

  /**
   * Create a new blank/custom label template
   */
  public static createCustomLabel(): PrintableLabel {
    return {
      id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      sourceType: 'custom',
      title: 'Neues Inhalts-Etikett',
      subtitle: 'Freie Beschriftung / Fach-Inhalt',
      categoryOrLocation: 'Rettungswache Standard',
      colorTag: 'red',
      accentColor: '#dc2626',
      items: [
        { name: 'Beispiel-Material 1', quantity: 2, unit: 'Stk.' },
        { name: 'Beispiel-Material 2', quantity: 1, unit: 'Pck.' },
      ],
      customNotes: 'Freie Notizen / Prüfhinweise',
      qrContent: 'RD-CUSTOM:LABEL',
      copies: 1,
    };
  }
}
