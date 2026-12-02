// src/services/pdfReportService.ts
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { VehicleExportPlan } from '../types';

export class PdfReportService {
  public static generateVehicleReport(plan: VehicleExportPlan): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;

    // Helper: Header on pages
    const drawPageHeader = (title: string, subtitle?: string) => {
      // Top bar accent
      doc.setFillColor(220, 38, 38); // Red 600
      doc.rect(margin, 10, 4, 14, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42); // Slate 900
      doc.text(title, margin + 7, 16);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139); // Slate 500
      if (subtitle) {
        doc.text(subtitle, margin + 7, 21);
      }

      // Vehicle Metadata badge on top right
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.setTextColor(220, 38, 38);
      doc.text(plan.vehicle.callSign, pageWidth - margin, 15, { align: 'right' });

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      const subInfo = `${plan.vehicle.vehicleType} | ${plan.vehicle.licensePlate || 'o.K.'}`;
      doc.text(subInfo, pageWidth - margin, 20, { align: 'right' });

      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.5);
      doc.line(margin, 26, pageWidth - margin, 26);
    };

    let startY = 32;

    // =========================================================================
    // TITELSEITE / METADATEN-HEADER
    // =========================================================================
    drawPageHeader(
      'FAHRZEUG-BELADEPLAN & PRÜFPROTOKOLL',
      `Erstellt am: ${plan.generatedAt} | Rettungsdienst Standard`
    );

    // Infobox
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, startY, pageWidth - 2 * margin, 20, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text('FAHRZEUG-DATEN:', margin + 4, startY + 6);
    doc.text('STATION / WACHE:', margin + 70, startY + 6);
    doc.text('PRÜFSTATUS:', margin + 130, startY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${plan.vehicle.callSign} (${plan.vehicle.vehicleType})`, margin + 4, startY + 12);
    doc.text(`Kennzeichen: ${plan.vehicle.licensePlate || 'Nicht angegeben'}`, margin + 4, startY + 17);

    doc.text(`${plan.vehicle.station || 'Hauptwache'}`, margin + 70, startY + 12);
    doc.text(`Fächeranzahl: ${plan.vehicle.compartments.length}`, margin + 70, startY + 17);

    doc.text(`[  ] Vollständig geprüft`, margin + 130, startY + 12);
    doc.text(`Datum / Name: _________________`, margin + 130, startY + 17);

    startY += 26;

    // =========================================================================
    // EBENE 1: FAHRZEUG-ÜBERSICHT (Fachweise mit Foto-Unterstützung)
    // =========================================================================
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(185, 28, 28); // Brand red
    doc.text('EBENE 1: FAHRZEUG-ÜBERSICHT (FACHWEISE VERLASTUNG)', margin, startY);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('Direkte Beladung je Fahrzeugfach mit Referenzfotos und Behältern', margin, startY + 4);

    startY += 8;

    plan.level1Summary.forEach((comp) => {
      // Check page break
      if (startY > pageHeight - 50) {
        doc.addPage();
        drawPageHeader(
          'EBENE 1: FAHRZEUG-ÜBERSICHT (FORTSETZUNG)',
          `Fahrzeug: ${plan.vehicle.callSign}`
        );
        startY = 32;
      }

      const hasPhoto = Boolean(comp.imagePath);
      const tableWidth = hasPhoto ? pageWidth - 2 * margin - 36 : pageWidth - 2 * margin;

      // Compartment Header bar
      doc.setFillColor(241, 245, 249);
      doc.setDrawColor(203, 213, 225);
      doc.roundedRect(margin, startY, pageWidth - 2 * margin, 6.5, 1, 1, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(comp.compartmentName, margin + 3, startY + 4.5);

      if (comp.section) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`[Bereich: ${comp.section}]`, margin + 3 + doc.getTextWidth(comp.compartmentName) + 3, startY + 4.5);
      }

      startY += 7.5;
      const initialCompTableY = startY;

      // Build rows for this compartment
      const rows: any[] = [];
      if (comp.entries.length === 0) {
        rows.push([
          { content: 'Keine Einträge in diesem Fach hinterlegt', colSpan: 3, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }
        ]);
      } else {
        comp.entries.forEach((entry) => {
          let badge = '[ARTIKEL]';
          if (entry.type === 'POUCH') badge = '[TASCHE]';
          if (entry.type === 'BACKPACK') badge = '[RUCKSACK]';

          rows.push([
            {
              content: `${badge} ${entry.name}`,
              styles: {
                fontStyle: entry.type === 'BACKPACK' ? 'bold' : (entry.type === 'POUCH' ? 'bold' : 'normal'),
                textColor: entry.type === 'BACKPACK' ? [185, 28, 28] : (entry.type === 'POUCH' ? [30, 64, 175] : [30, 41, 59])
              }
            },
            `${entry.quantity} ${entry.unit || 'Stk.'}`,
            '[  ] OK'
          ]);
        });
      }

      autoTable(doc, {
        startY: startY,
        margin: { left: margin, right: hasPhoto ? margin + 36 : margin },
        tableWidth: tableWidth,
        head: [['Verlasteter Inhalt / Behälter', 'Soll-Menge', 'Prüfung']],
        body: rows,
        theme: 'grid',
        headStyles: {
          fillColor: [51, 65, 85],
          textColor: [255, 255, 255],
          fontStyle: 'bold',
          fontSize: 7.5,
          cellPadding: 1.5,
        },
        styles: {
          fontSize: 7.5,
          cellPadding: 1.5,
          lineColor: [226, 232, 240],
        },
        columnStyles: {
          0: { cellWidth: 'auto' },
          1: { cellWidth: 26, halign: 'center' },
          2: { cellWidth: 20, halign: 'center', fontStyle: 'bold' },
        },
      });

      // @ts-ignore
      const tableFinalY = doc.lastAutoTable.finalY;

      // Draw Compartment Photo if present
      if (hasPhoto && comp.imagePath) {
        try {
          const photoX = margin + tableWidth + 3;
          const photoY = initialCompTableY;
          const photoW = 33;
          const photoH = Math.min(28, Math.max(20, tableFinalY - initialCompTableY));

          // Background box
          doc.setFillColor(248, 250, 252);
          doc.setDrawColor(203, 213, 225);
          doc.roundedRect(photoX, photoY, photoW, photoH, 1, 1, 'FD');

          doc.addImage(comp.imagePath, 'JPEG', photoX + 0.5, photoY + 0.5, photoW - 1, photoH - 1);
        } catch (imgErr) {
          console.warn('Could not embed compartment photo into PDF:', imgErr);
        }
      }

      startY = Math.max(tableFinalY, initialCompTableY + (hasPhoto ? 30 : 0)) + 4;
    });

    // =========================================================================
    // EBENE 2: RUCKSACK-EBENE (Fachweise Aufschlüsselung)
    // =========================================================================
    if (plan.level2Backpacks.length > 0) {
      doc.addPage();
      drawPageHeader(
        'EBENE 2: NOTFALLRUCKSÄCKE & KOFFER',
        'Fachweise Aufschlüsselung der Rucksack-Inhalte und zugeordneten Modultaschen'
      );

      let bpY = 32;

      plan.level2Backpacks.forEach((bp) => {
        if (bpY > pageHeight - 50) {
          doc.addPage();
          drawPageHeader('EBENE 2: NOTFALLRUCKSÄCKE & KOFFER (FORTSETZUNG)', `Fahrzeug: ${plan.vehicle.callSign}`);
          bpY = 32;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.setTextColor(185, 28, 28);
        doc.text(`Rucksack: ${bp.backpackName} (${bp.model || 'Standard'})`, margin, bpY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`Verlastungsort im Fahrzeug: ${bp.vehicleLocation}`, margin, bpY + 4);

        bpY += 6;

        bp.compartments.forEach((bpc) => {
          if (bpY > pageHeight - 40) {
            doc.addPage();
            drawPageHeader('EBENE 2: NOTFALLRUCKSÄCKE & KOFFER (FORTSETZUNG)', `Fahrzeug: ${plan.vehicle.callSign}`);
            bpY = 32;
          }

          const hasPhoto = Boolean(bpc.imagePath);
          const tableWidth = hasPhoto ? pageWidth - 2 * margin - 32 : pageWidth - 2 * margin;

          const bpTableBody: any[] = [];
          if (bpc.entries.length === 0) {
            bpTableBody.push([
              { content: 'Keine Zuweisungen in diesem Rucksackfach', colSpan: 3, styles: { fontStyle: 'italic', textColor: [148, 163, 184] } }
            ]);
          } else {
            bpc.entries.forEach((entry) => {
              const typeBadge = entry.type === 'POUCH' ? '[TASCHE]' : '[ARTIKEL]';
              bpTableBody.push([
                {
                  content: `${typeBadge} ${entry.name}`,
                  styles: {
                    fontStyle: entry.type === 'POUCH' ? 'bold' : 'normal',
                    textColor: entry.type === 'POUCH' ? [30, 64, 175] : [30, 41, 59]
                  }
                },
                `${entry.quantity} ${entry.unit || 'Stk'}`,
                '[  ] OK'
              ]);
            });
          }

          // Mini header for backpack compartment
          doc.setFillColor(241, 245, 249);
          doc.setDrawColor(226, 232, 240);
          doc.rect(margin, bpY, pageWidth - 2 * margin, 5.5, 'FD');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(8);
          doc.setTextColor(51, 65, 85);
          doc.text(`Fach: ${bpc.name}`, margin + 2.5, bpY + 3.8);

          bpY += 6;
          const tableStart = bpY;

          autoTable(doc, {
            startY: bpY,
            margin: { left: margin, right: hasPhoto ? margin + 32 : margin },
            tableWidth: tableWidth,
            head: [['Inhalt / Modultasche', 'Soll-Menge', 'Prüfung']],
            body: bpTableBody,
            theme: 'grid',
            headStyles: {
              fillColor: [71, 85, 105],
              textColor: [255, 255, 255],
              fontStyle: 'bold',
              fontSize: 7.5,
              cellPadding: 1.5,
            },
            styles: {
              fontSize: 7.5,
              cellPadding: 1.5,
              lineColor: [226, 232, 240],
            },
            columnStyles: {
              0: { cellWidth: 'auto' },
              1: { cellWidth: 24, halign: 'center' },
              2: { cellWidth: 18, halign: 'center' },
            },
          });

          // @ts-ignore
          const finalY = doc.lastAutoTable.finalY;

          if (hasPhoto && bpc.imagePath) {
            try {
              const photoX = margin + tableWidth + 2.5;
              const photoY = tableStart;
              const photoW = 29.5;
              const photoH = Math.min(24, Math.max(16, finalY - tableStart));

              doc.addImage(bpc.imagePath, 'JPEG', photoX, photoY, photoW, photoH);
            } catch (e) {
              console.warn('Could not add backpack compartment image:', e);
            }
          }

          bpY = Math.max(finalY, tableStart + (hasPhoto ? 26 : 0)) + 3.5;
        });

        bpY += 4;
      });
    }

    // =========================================================================
    // EBENE 3: MODULTASCHEN-DETAILINHALTE (Checklisten-Charakter)
    // =========================================================================
    if (plan.level3Pouches.length > 0) {
      doc.addPage();
      drawPageHeader(
        'EBENE 3: MODULTASCHEN-INHALTSCHECKLISTE',
        'Detaillierte Einzelteil-Prüfung aller Modultaschen mit MHD-Kontrolle'
      );

      let pouchY = 32;

      plan.level3Pouches.forEach((pouch) => {
        const colorName = pouch.colorTag ? pouch.colorTag.toUpperCase() : 'STANDARD';

        if (pouchY > pageHeight - 45) {
          doc.addPage();
          drawPageHeader(
            'EBENE 3: MODULTASCHEN-INHALTSCHECKLISTE (FORTSETZUNG)',
            'Detaillierte Einzelteil-Prüfung aller Modultaschen mit MHD-Kontrolle'
          );
          pouchY = 32;
        }

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(30, 41, 59);
        doc.text(`Modultasche: ${pouch.pouchName} [Farbcode: ${colorName}]`, margin, pouchY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(`Standort: ${pouch.parentLocation}`, margin, pouchY + 3.8);

        pouchY += 5.5;

        const pouchTableBody = pouch.items.map((pi) => [
          pi.name,
          `${pi.quantity} ${pi.unit}`,
          '[  ] Vollständig'
        ]);

        autoTable(doc, {
          startY: pouchY,
          margin: { left: margin, right: margin },
          head: [['Artikelbezeichnung', 'Soll-Menge', 'Prüfung']],
          body: pouchTableBody,
          theme: 'grid',
          headStyles: {
            fillColor: [30, 64, 175], // Blue 800
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 7.5,
            cellPadding: 1.5,
          },
          styles: {
            fontSize: 7.5,
            cellPadding: 1.5,
            lineColor: [226, 232, 240],
          },
          columnStyles: {
            0: { cellWidth: 'auto' },
            1: { cellWidth: 30, halign: 'center' },
            2: { cellWidth: 26, halign: 'center' },
          },
        });

        // @ts-ignore
        pouchY = doc.lastAutoTable.finalY + 6;
      });
    }

    // =========================================================================
    // FOOTER AUF ALLEN SEITEN
    // =========================================================================
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `ModuPlan | ${plan.vehicle.callSign} | Stand: ${plan.generatedAt}`,
        margin,
        pageHeight - 7.5
      );

      doc.text(
        `Seite ${i} von ${totalPages}`,
        pageWidth - margin,
        pageHeight - 7.5,
        { align: 'right' }
      );
    }

    return doc;
  }

  // =========================================================================
  // ÄNDERUNGS- & ROLLOUT-CHECKLISTE PDF
  // =========================================================================
  public static generateRolloutChecklistReport(order: import('../types').ChangeOrder): jsPDF {
    const doc = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 14;

    // Header bar
    doc.setFillColor(234, 88, 12); // Orange 600
    doc.rect(margin, 10, 4, 14, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text('UMSETZUNGS-CHECKLISTE (BELADUNGSÄNDERUNG)', margin + 7, 16);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Erstellt am: ${new Date(order.createdAt).toLocaleString('de-DE')} | Erfasser: ${order.createdBy || 'Wachleitung'}`, margin + 7, 21);

    // Status Badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    const statusColor: [number, number, number] = order.status === 'COMPLETED' ? [16, 185, 129] : [234, 88, 12];
    doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
    const statusText = order.status === 'COMPLETED' ? 'VOLLSTÄNDIG UMGESETZT' : order.status === 'IN_PROGRESS' ? 'IN UMSETZUNG' : 'OFFEN';
    doc.text(statusText, pageWidth - margin, 16, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text(order.sourceName, pageWidth - margin, 21, { align: 'right' });

    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.5);
    doc.line(margin, 26, pageWidth - margin, 26);

    let startY = 32;

    // Auftragsinfo Box
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(margin, startY, pageWidth - 2 * margin, 22, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    doc.text(order.title, margin + 4, startY + 6);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    if (order.description) {
      doc.text(`Hinweise / Begründung: ${order.description}`, margin + 4, startY + 12, { maxWidth: pageWidth - 2 * margin - 8 });
    }
    const completedCount = order.vehicleStatuses.filter(v => v.isCompleted).length;
    doc.text(`Fortschritt: ${completedCount} von ${order.vehicleStatuses.length} Fahrzeugen umgesetzt (${Math.round((completedCount / (order.vehicleStatuses.length || 1)) * 100)}%)`, margin + 4, startY + 18);

    startY += 28;

    // 1. DURCHZUFÜHRENDE ÄNDERUNGEN
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('1. BELADUNGSANWEISUNG / MASSNAHMEN:', margin, startY);
    startY += 4;

    const changesTableBody = order.changes.map(ch => {
      let actionLabel = '';
      if (ch.action === 'REPLACE') {
        actionLabel = '🔄 AUSTAUSCH';
      } else if (ch.action === 'REMOVE') {
        actionLabel = '❌ ENTFERNEN';
      } else if (ch.action === 'ADD') {
        actionLabel = '➕ HINZUFÜGEN';
      } else {
        actionLabel = '🔢 MENGE';
      }

      let detail = '';
      if (ch.action === 'REPLACE') {
        detail = `Alter Artikel: ${ch.oldItemName || '-'}\n➔ Neuer Artikel: ${ch.newItemName || ch.targetName} (${ch.newQuantity || 1} ${ch.unit || 'Stk'})`;
      } else if (ch.action === 'REMOVE') {
        detail = `Entfernen: ${ch.targetName} (Menge: ${ch.oldQuantity || 1} ${ch.unit || 'Stk'})`;
      } else if (ch.action === 'ADD') {
        detail = `Hinzufügen: ${ch.newItemName || ch.targetName} (Menge: ${ch.newQuantity || 1} ${ch.unit || 'Stk'})`;
      } else {
        detail = `${ch.targetName}: Menge ändern von ${ch.oldQuantity || 0} auf ${ch.newQuantity || 0} ${ch.unit || 'Stk'}`;
      }

      if (ch.notes) {
        detail += `\nHinweis: ${ch.notes}`;
      }

      return [actionLabel, ch.location, detail];
    });

    autoTable(doc, {
      startY: startY,
      margin: { left: margin, right: margin },
      head: [['Aktion', 'Einbauort / Fach / Tasche', 'Detailanweisung']],
      body: changesTableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [51, 65, 85], // Slate 700
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
        lineColor: [226, 232, 240],
      },
      columnStyles: {
        0: { cellWidth: 28, fontStyle: 'bold' },
        1: { cellWidth: 60 },
        2: { cellWidth: 'auto' },
      }
    });

    // @ts-ignore
    startY = doc.lastAutoTable.finalY + 8;

    // 2. FAHRZEUG-UMSETZUNGS-PROTOKOLL
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 41, 59);
    doc.text('2. FAHRZEUG-CHECKLISTE / ABZEICHNUNG:', margin, startY);
    startY += 4;

    const vehiclesTableBody = order.vehicleStatuses.map(vs => {
      const statusSymbol = vs.isCompleted ? '[ X ] ERLEDIGT' : '[   ] OFFEN';
      const executionInfo = vs.isCompleted 
        ? `${vs.completedBy || 'Mitarbeiter'}\nam ${vs.completedAt ? new Date(vs.completedAt).toLocaleDateString('de-DE') : '-'}`
        : 'Datum / Name:\n__________________';

      return [
        statusSymbol,
        vs.callSign,
        vs.licensePlate || 'o.K.',
        vs.station || 'Hauptwache',
        executionInfo,
        vs.notes || ''
      ];
    });

    autoTable(doc, {
      startY: startY,
      margin: { left: margin, right: margin },
      head: [['Status', 'Funkrufname', 'Kennzeichen', 'Wache', 'Umgesetzt durch / Datum', 'Bemerkung']],
      body: vehiclesTableBody,
      theme: 'grid',
      headStyles: {
        fillColor: [220, 38, 38], // Red 600
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: 8,
      },
      styles: {
        fontSize: 8,
        cellPadding: 2,
        lineColor: [226, 232, 240],
      },
      columnStyles: {
        0: { cellWidth: 26, fontStyle: 'bold', halign: 'center' },
        1: { cellWidth: 42, fontStyle: 'bold' },
        2: { cellWidth: 24 },
        3: { cellWidth: 32 },
        4: { cellWidth: 38 },
        5: { cellWidth: 'auto' },
      }
    });

    // Footer
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
      doc.setPage(i);
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.4);
      doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(
        `ModuPlan | Umsetzungs-Checkliste: ${order.title}`,
        margin,
        pageHeight - 7.5
      );

      doc.text(
        `Seite ${i} von ${totalPages}`,
        pageWidth - margin,
        pageHeight - 7.5,
        { align: 'right' }
      );
    }

    return doc;
  }
}

