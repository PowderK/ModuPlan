// src/types/label.ts
import { PouchColor } from './index';

export type LabelSourceType = 
  | 'vehicle_compartment' 
  | 'backpack' 
  | 'backpack_compartment' 
  | 'pouch' 
  | 'item' 
  | 'custom';

export interface LabelItemEntry {
  name: string;
  quantity?: number;
  unit?: string;
}

export interface PrintableLabel {
  id: string;
  sourceType: LabelSourceType;
  sourceId?: string;
  title: string;
  subtitle?: string;
  categoryOrLocation?: string;
  colorTag?: PouchColor | string;
  accentColor?: string; // Hex color code
  iconName?: string;
  items: LabelItemEntry[];
  customNotes?: string;
  qrContent?: string;
  copies: number;
}

export interface LabelFormatPreset {
  id: string;
  name: string;
  description: string;
  widthMm: number;
  heightMm: number;
  columns: number;
  rows: number;
  marginTopMm: number;
  marginLeftMm: number;
  marginRightMm: number;
  marginBottomMm: number;
  gapHorizontalMm: number;
  gapVerticalMm: number;
  suggestedFor?: string;
  isCustom?: boolean;
}

export interface LabelDesignOptions {
  showTitle: boolean;
  showSubtitle: boolean;
  showLocation: boolean;
  showItemList: boolean;
  maxItemsPerLabel: number;
  showQuantities: boolean;
  showArticleNumbers?: boolean;
  showMhdBadge?: boolean;
  showQrCode: boolean;
  qrCodeType: 'compact' | 'standard';
  showColorBar: boolean;
  colorBarPosition: 'top' | 'left';
  showBorder: boolean;
  borderStyle: 'solid' | 'dashed' | 'none'; // dashed = Schnittmarken für Schere
  showCheckDateLine: boolean;
  organizationName: string;
  fontSizePreference: 'compact' | 'normal' | 'large';
  startOffset: number; // Skip first N slots for used label sheets
}
