// src/services/labelPdfService.ts
import { jsPDF } from 'jspdf';
import { PrintableLabel, LabelFormatPreset, LabelDesignOptions } from '../types/label';
import { SimpleQR } from '../utils/qrCode';
import { COLOR_TAG_MAP } from '../data/labelPresets';

export class LabelPdfService {
  public static generateLabelSheetPdf(
    labels: PrintableLabel[],
    preset: LabelFormatPreset,
    options: LabelDesignOptions
  ): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = 210;
    const pageHeight = 297;

    // Flatten labels by their copy counts
    const expandedLabels: PrintableLabel[] = [];
    labels.forEach(label => {
      const copies = Math.max(1, label.copies || 1);
      for (let i = 0; i < copies; i++) {
        expandedLabels.push(label);
      }
    });

    const totalSlotsPerPage = preset.columns * preset.rows;
    if (totalSlotsPerPage <= 0) return doc;

    // Apply start offset (skip empty slots for reusing sheets)
    const slotList: (PrintableLabel | null)[] = [];
    const offset = Math.max(0, options.startOffset || 0);
    for (let i = 0; i < offset; i++) {
      slotList.push(null);
    }
    expandedLabels.forEach(lbl => slotList.push(lbl));

    // Calculate how many pages
    const totalPages = Math.max(1, Math.ceil(slotList.length / totalSlotsPerPage));

    for (let page = 0; page < totalPages; page++) {
      if (page > 0) {
        doc.addPage();
      }

      const pageSlots = slotList.slice(page * totalSlotsPerPage, (page + 1) * totalSlotsPerPage);

      pageSlots.forEach((label, index) => {
        const col = index % preset.columns;
        const row = Math.floor(index / preset.columns);

        const x = preset.marginLeftMm + col * (preset.widthMm + preset.gapHorizontalMm);
        const y = preset.marginTopMm + row * (preset.heightMm + preset.gapVerticalMm);

        // Draw cut/border marks
        this.drawLabelBorders(doc, x, y, preset.widthMm, preset.heightMm, options.borderStyle);

        if (label) {
          this.renderSingleLabelOnPdf(doc, label, x, y, preset.widthMm, preset.heightMm, options);
        }
      });
    }

    return doc;
  }

  private static drawLabelBorders(
    doc: jsPDF,
    x: number,
    y: number,
    w: number,
    h: number,
    style: 'solid' | 'dashed' | 'none'
  ) {
    if (style === 'none') return;

    doc.saveGraphicsState();
    doc.setDrawColor(203, 213, 225); // Slate 300
    doc.setLineWidth(0.2);

    if (style === 'dashed') {
      // jsPDF dashed line simulation
      doc.setLineDashPattern([1.5, 1.5], 0);
      doc.rect(x, y, w, h, 'S');
    } else {
      doc.setLineDashPattern([], 0);
      doc.rect(x, y, w, h, 'S');
    }
    doc.restoreGraphicsState();
  }

  private static renderSingleLabelOnPdf(
    doc: jsPDF,
    label: PrintableLabel,
    x: number,
    y: number,
    w: number,
    h: number,
    options: LabelDesignOptions
  ) {
    // Resolve accent color
    let accentHex = '#dc2626'; // Default RD Red
    if (label.accentColor) {
      accentHex = label.accentColor;
    } else if (label.colorTag && COLOR_TAG_MAP[label.colorTag]) {
      accentHex = COLOR_TAG_MAP[label.colorTag].hex;
    }

    const [r, g, b] = this.hexToRgb(accentHex);
    const innerPadding = Math.min(3, w * 0.04);
    const contentX = x + innerPadding;
    const contentY = y + innerPadding;
    const contentW = w - 2 * innerPadding;
    const contentH = h - 2 * innerPadding;

    // 1. Accent Color Bar
    if (options.showColorBar) {
      doc.setFillColor(r, g, b);
      if (options.colorBarPosition === 'top') {
        const barHeight = Math.min(4, h * 0.1);
        doc.rect(x, y, w, barHeight, 'F');
      } else {
        const barWidth = Math.min(4, w * 0.05);
        doc.rect(x, y, barWidth, h, 'F');
      }
    }

    const startX = options.showColorBar && options.colorBarPosition === 'left' ? contentX + 2.5 : contentX;
    const availableW = options.showColorBar && options.colorBarPosition === 'left' ? contentW - 2.5 : contentW;
    let currY = options.showColorBar && options.colorBarPosition === 'top' ? contentY + 2.5 : contentY;

    // 2. Organization / Header top badge
    if (options.organizationName && h >= 40) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(Math.max(5, Math.min(7, w * 0.08)));
      doc.setTextColor(148, 163, 184); // Slate 400
      doc.text(options.organizationName.toUpperCase(), startX, currY + 2);
      currY += 4;
    }

    // 3. Title & Subtitle
    if (options.showTitle && label.title) {
      doc.setFont('helvetica', 'bold');
      let titleFontSize = 10;
      if (options.fontSizePreference === 'compact' || w < 75 || h < 40) {
        titleFontSize = Math.min(9, Math.max(6.5, w * 0.1));
      } else if (options.fontSizePreference === 'large' && w >= 100) {
        titleFontSize = 13;
      } else {
        titleFontSize = Math.min(11, Math.max(8, w * 0.11));
      }

      doc.setFontSize(titleFontSize);
      doc.setTextColor(15, 23, 42); // Slate 900
      
      const maxTitleW = options.showQrCode && h < 60 ? availableW - (Math.min(18, w * 0.25) + 2) : availableW;
      const splitTitle = doc.splitTextToSize(label.title, maxTitleW);
      doc.text(splitTitle[0] || label.title, startX, currY + (titleFontSize * 0.35));
      currY += (titleFontSize * 0.38) + 1.5;
    }

    // Subtitle / Location Path
    if (options.showSubtitle && (label.subtitle || label.categoryOrLocation)) {
      const subText = [label.subtitle, label.categoryOrLocation].filter(Boolean).join(' • ');
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(Math.max(5.5, Math.min(7.5, w * 0.075)));
      doc.setTextColor(100, 116, 139); // Slate 500
      const splitSub = doc.splitTextToSize(subText, availableW);
      doc.text(splitSub[0], startX, currY + 1.5);
      currY += 4;
    }

    // Divider line if label is tall enough
    if (h >= 35) {
      doc.setDrawColor(226, 232, 240); // Slate 200
      doc.setLineWidth(0.2);
      doc.line(startX, currY, startX + availableW, currY);
      currY += 2;
    }

    // 4. QR Code calculation
    const qrSize = Math.max(12, Math.min(22, Math.min(w * 0.28, h * 0.35)));
    const hasQr = options.showQrCode && Boolean(label.qrContent || label.title);
    const qrX = x + w - innerPadding - qrSize;
    const qrY = y + h - innerPadding - qrSize - (options.showCheckDateLine && h >= 50 ? 5 : 0);

    // Draw QR Code if enabled
    if (hasQr) {
      const qrText = label.qrContent || `RD-BELADEPLAN:${label.sourceType.toUpperCase()}:${label.title}`;
      try {
        const qrMatrix = SimpleQR.generateMatrix(qrText);
        const matrixDim = qrMatrix.length;
        const moduleSize = qrSize / matrixDim;

        doc.setFillColor(15, 23, 42); // slate 900
        for (let mr = 0; mr < matrixDim; mr++) {
          for (let mc = 0; mc < matrixDim; mc++) {
            if (qrMatrix[mr][mc]) {
              doc.rect(qrX + mc * moduleSize, qrY + mr * moduleSize, moduleSize, moduleSize, 'F');
            }
          }
        }
      } catch (err) {
        console.warn('QR draw failed:', err);
      }
    }

    // 5. Item List / Inhaltsangabe
    if (options.showItemList && label.items && label.items.length > 0 && h >= 32) {
      const remainingH = (y + h - innerPadding - (options.showCheckDateLine && h >= 45 ? 6 : 1)) - currY;
      
      const itemFontSize = Math.max(5.5, Math.min(7.5, h * 0.08));
      doc.setFontSize(itemFontSize);
      
      const lineHeight = itemFontSize * 0.42 + 1.4;
      const maxRows = Math.max(1, Math.floor(remainingH / lineHeight));
      const displayItems = label.items.slice(0, Math.min(options.maxItemsPerLabel, maxRows));

      // Check if we can do 2 columns (e.g. for DIN A6 or A5 formats)
      const isTwoColumn = w >= 95 && displayItems.length > 5;
      const colWidth = isTwoColumn ? (availableW - (hasQr ? qrSize + 3 : 0)) / 2 - 2 : availableW - (hasQr && currY + displayItems.length * lineHeight > qrY ? qrSize + 3 : 0);

      displayItems.forEach((item, idx) => {
        let itemColX = startX;
        let itemRowY = currY + idx * lineHeight;

        if (isTwoColumn) {
          const half = Math.ceil(displayItems.length / 2);
          const cIdx = idx >= half ? 1 : 0;
          const rIdx = idx >= half ? idx - half : idx;
          itemColX = startX + cIdx * (colWidth + 4);
          itemRowY = currY + rIdx * lineHeight;
        }

        if (itemRowY + lineHeight > y + h - innerPadding) return;

        // Bullet point
        doc.setFillColor(r, g, b);
        doc.circle(itemColX + 0.8, itemRowY - 0.7, 0.4, 'F');

        // Quantity badge
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        const qtyStr = item.quantity !== undefined ? `${item.quantity}x ` : '';
        doc.text(qtyStr, itemColX + 2.2, itemRowY);
        const qtyWidth = doc.getTextWidth(qtyStr);

        // Name
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(51, 65, 85);
        
        const availableNameWidth = colWidth - 2.5 - qtyWidth;
        let itemName = item.name;
        if (doc.getTextWidth(itemName) > availableNameWidth) {
          while (itemName.length > 4 && doc.getTextWidth(itemName + '…') > availableNameWidth) {
            itemName = itemName.slice(0, -1);
          }
          itemName += '…';
        }

        doc.text(itemName, itemColX + 2.2 + qtyWidth, itemRowY);
      });

      // If items truncated, show indicator
      if (label.items.length > displayItems.length) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(itemFontSize * 0.85);
        doc.setTextColor(148, 163, 184);
        const moreText = `+ ${label.items.length - displayItems.length} weitere Artikel`;
        doc.text(moreText, startX + 2, y + h - innerPadding - (options.showCheckDateLine ? 6 : 1.5));
      }
    } else if (label.customNotes && h >= 30) {
      // Notes or short description
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(6.5);
      doc.setTextColor(100, 116, 139);
      const splitNotes = doc.splitTextToSize(label.customNotes, availableW - (hasQr ? qrSize + 2 : 0));
      doc.text(splitNotes.slice(0, 3), startX, currY + 3);
    }

    // 6. Check / Signature / Revision line at bottom
    if (options.showCheckDateLine && h >= 45) {
      const footerY = y + h - innerPadding - 1;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.5);
      doc.setTextColor(148, 163, 184);
      doc.text('Geprüft am: ______________  Visum: ________', startX, footerY);
    }
  }

  private static hexToRgb(hex: string): [number, number, number] {
    let cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
      cleanHex = cleanHex.split('').map(c => c + c).join('');
    }
    const num = parseInt(cleanHex, 16);
    if (isNaN(num)) return [220, 38, 38];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
  }
}
