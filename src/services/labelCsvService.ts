// src/services/labelCsvService.ts
import { PrintableLabel, LabelDesignOptions } from '../types/label';
import { COLOR_TAG_MAP } from '../data/labelPresets';

export type CsvExportMode = 'labels' | 'items';

export class LabelCsvService {
  /**
   * Generates CSV string from printable labels formatted for external label printers
   * (e.g. Brother P-touch Editor, DYMO Connect, Zebra Designer, Bartender, Excel)
   */
  public static generateCsv(
    labels: PrintableLabel[],
    options: LabelDesignOptions,
    mode: CsvExportMode = 'labels',
    delimiter: string = ';'
  ): string {
    const escapeCsv = (val: string | number | boolean | undefined | null): string => {
      if (val === undefined || val === null) return '""';
      const str = String(val);
      if (str.includes(delimiter) || str.includes('"') || str.includes('\n') || str.includes('\r')) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return `"${str}"`;
    };

    const lines: string[] = [];

    if (mode === 'labels') {
      // Header: 1 row per label
      const headers = [
        'ID',
        'Titel',
        'Untertitel',
        'Lagerort_Fahrzeug',
        'Typ',
        'Farbcode_Name',
        'Farbcode_Hex',
        'Inhaltsliste_Kompakt',
        'Inhaltsliste_Mehrzeilig',
        'Anzahl_Positionen',
        'QR_Barcode_Inhalt',
        'Kopien',
        'Organisation',
        'Pruefhinweis',
        'Notizen',
      ];
      lines.push(headers.join(delimiter));

      labels.forEach(lbl => {
        const colorMeta = lbl.colorTag ? COLOR_TAG_MAP[lbl.colorTag] : null;
        const colorName = colorMeta ? colorMeta.name.split(' (')[0] : (lbl.colorTag || '');
        const colorHex = lbl.accentColor || colorMeta?.hex || '#dc2626';

        // Compact comma-separated list
        const compactItems = (lbl.items || [])
          .map(i => `${i.quantity ? `${i.quantity}x ` : ''}${i.name}`)
          .join(', ');

        // Multi-line list (with newlines inside the quoted cell)
        const multilineItems = (lbl.items || [])
          .map(i => `• ${i.quantity ? `${i.quantity}x ` : ''}${i.name}`)
          .join('\n');

        const qrText = lbl.qrContent || `RD-LABEL:${lbl.sourceType.toUpperCase()}:${lbl.title}`;
        const checkLine = options.showCheckDateLine ? 'Geprüft am: ____________ Visum: ____' : '';

        const row = [
          escapeCsv(lbl.id),
          escapeCsv(lbl.title),
          escapeCsv(lbl.subtitle || ''),
          escapeCsv(lbl.categoryOrLocation || ''),
          escapeCsv(lbl.sourceType),
          escapeCsv(colorName),
          escapeCsv(colorHex),
          escapeCsv(compactItems),
          escapeCsv(multilineItems),
          escapeCsv(lbl.items ? lbl.items.length : 0),
          escapeCsv(qrText),
          escapeCsv(lbl.copies || 1),
          escapeCsv(options.organizationName || ''),
          escapeCsv(checkLine),
          escapeCsv(lbl.customNotes || ''),
        ];

        lines.push(row.join(delimiter));
      });
    } else {
      // Header: 1 row per individual item position
      const headers = [
        'Etikett_ID',
        'Etikett_Titel',
        'Etikett_Typ',
        'Lagerort',
        'Farbcode',
        'Artikel_Name',
        'Menge',
        'Einheit',
        'QR_Barcode_Inhalt',
        'Kopien',
      ];
      lines.push(headers.join(delimiter));

      labels.forEach(lbl => {
        const colorMeta = lbl.colorTag ? COLOR_TAG_MAP[lbl.colorTag] : null;
        const colorName = colorMeta ? colorMeta.name.split(' (')[0] : (lbl.colorTag || '');
        const qrText = lbl.qrContent || `RD-LABEL:${lbl.sourceType.toUpperCase()}:${lbl.title}`;

        if (!lbl.items || lbl.items.length === 0) {
          const row = [
            escapeCsv(lbl.id),
            escapeCsv(lbl.title),
            escapeCsv(lbl.sourceType),
            escapeCsv(lbl.categoryOrLocation || lbl.subtitle || ''),
            escapeCsv(colorName),
            escapeCsv(lbl.title),
            escapeCsv(1),
            escapeCsv('Stk.'),
            escapeCsv(qrText),
            escapeCsv(lbl.copies || 1),
          ];
          lines.push(row.join(delimiter));
        } else {
          lbl.items.forEach(itm => {
            const row = [
              escapeCsv(lbl.id),
              escapeCsv(lbl.title),
              escapeCsv(lbl.sourceType),
              escapeCsv(lbl.categoryOrLocation || lbl.subtitle || ''),
              escapeCsv(colorName),
              escapeCsv(itm.name),
              escapeCsv(itm.quantity || 1),
              escapeCsv(itm.unit || 'Stk.'),
              escapeCsv(qrText),
              escapeCsv(lbl.copies || 1),
            ];
            lines.push(row.join(delimiter));
          });
        }
      });
    }

    // Prepend UTF-8 BOM so external label software & Excel properly recognize umlauts
    return '\uFEFF' + lines.join('\r\n');
  }

  /**
   * Triggers browser download of the CSV file
   */
  public static downloadCsv(
    labels: PrintableLabel[],
    options: LabelDesignOptions,
    mode: CsvExportMode = 'labels',
    customFilename?: string
  ): void {
    const csvContent = this.generateCsv(labels, options, mode, ';');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = customFilename || `Etiketten_Export_${mode === 'labels' ? 'Kompakt' : 'Detail'}_${dateStr}.csv`;

    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
