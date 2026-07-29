/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// Native PDF report generation using jsPDF + jspdf-autotable (loaded via
// CDN in index.html, cached by the service worker for offline use after
// the first successful load). Nothing here touches the DOM directly —
// it just returns a jsPDF document the caller can .save() or preview.

import { formatHours, formatMoney, formatDateShort } from '../utils/format.js';

const COLOR = {
  primary: [47, 95, 224],
  primaryDark: [31, 63, 174],
  secondary: [15, 169, 106],
  day: [134, 90, 19],
  night: [91, 79, 179],
  danger: [178, 56, 60],
  ink: [18, 22, 32],
  inkSoft: [75, 84, 104],
  inkFaint: [99, 105, 119],
  border: [226, 231, 241],
  white: [255, 255, 255]
};

export function isPdfLibraryAvailable() {
  return typeof window !== 'undefined' && !!(window.jspdf && window.jspdf.jsPDF);
}

const PERIOD_TITLES = {
  weekly: (anchor) => `Weekly Report — Week of ${formatDateShort(anchor.weekStart)}`,
  monthly: (anchor) => `Monthly Report — ${anchor.monthName} ${anchor.year}`,
  yearly: (anchor) => `Yearly Report — ${anchor.year}`
};

/**
 * Builds a jsPDF document for a computed report period.
 * `periodInfo` = { kind, monthName?, year, weekStart? } describes the title.
 * `data` is the object returned by reports.js's computePeriod().
 * `dayRows` is an array of { date, record|null, overtimeHours } for every day in the
 * period (including days with no record, shown as "Not Logged").
 */
export function buildReportPDF({ periodInfo, data, earnings, profile, settings, dayRows }) {
  if (!isPdfLibraryAvailable()) {
    throw new Error('PDF library is not available yet — connect to the internet once so it can be cached for offline use.');
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  let y = 0;

  // --- Header band ---
  doc.setFillColor(...COLOR.primary);
  doc.rect(0, 0, pageWidth, 76, 'F');
  doc.setFillColor(...COLOR.secondary);
  doc.circle(pageWidth - margin - 6, 24, 5, 'F');
  doc.setTextColor(...COLOR.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('Attendra', margin, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Your Work. Your Record.', margin, 50);

  y = 106;

  const title = PERIOD_TITLES[periodInfo.kind](periodInfo);
  doc.setTextColor(...COLOR.ink);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(title, margin, y);
  y += 18;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLOR.inkFaint);
  const generatedLine = profile.fullName
    ? `For ${profile.fullName} · Generated ${new Date().toLocaleDateString()}`
    : `Generated ${new Date().toLocaleDateString()}`;
  doc.text(generatedLine, margin, y);
  y += 24;

  // --- Summary stat grid (5 stats, 2 columns) ---
  const stats = [
    { label: 'Hours Worked', value: `${formatHours(data.totalHours)}` },
    { label: 'Attendance Rate', value: `${data.attendancePct}%` },
    { label: 'Avg Daily Hours', value: `${formatHours(data.avgDailyHours)}` },
    { label: 'Days Reported', value: `${data.daysWorked}/${data.totalDays}` },
    { label: 'Overtime Hours', value: `${formatHours(data.overtimeHours)}` }
  ];
  const colWidth = (pageWidth - margin * 2 - 12) / 2;
  const boxHeight = 46;
  stats.forEach((s, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margin + col * (colWidth + 12);
    const boxY = y + row * (boxHeight + 10);
    doc.setDrawColor(...COLOR.border);
    doc.roundedRect(x, boxY, colWidth, boxHeight, 6, 6, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(...COLOR.ink);
    doc.text(s.value, x + 12, boxY + 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR.inkFaint);
    doc.text(s.label, x + 12, boxY + 35);
  });
  y += Math.ceil(stats.length / 2) * (boxHeight + 10) + 14;

  // --- Hours breakdown chart ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLOR.ink);
  doc.text('Hours Breakdown', margin, y);
  y += 10;

  const chartHeight = 90;
  const chartWidth = pageWidth - margin * 2;
  doc.setDrawColor(...COLOR.border);
  doc.roundedRect(margin, y, chartWidth, chartHeight + 24, 6, 6, 'S');
  const maxHours = Math.max(1, ...data.bars.map((b) => b.hours));
  const barGap = 8;
  const barWidth = (chartWidth - 24 - barGap * (data.bars.length - 1)) / data.bars.length;
  data.bars.forEach((b, i) => {
    const barH = Math.max(2, (b.hours / maxHours) * chartHeight);
    const barX = margin + 12 + i * (barWidth + barGap);
    const barY = y + 12 + (chartHeight - barH);
    doc.setFillColor(...(b.hours > 0 ? COLOR.primary : COLOR.border));
    doc.rect(barX, barY, barWidth, barH, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...COLOR.inkFaint);
    doc.text(String(b.label), barX + barWidth / 2, y + chartHeight + 20, { align: 'center' });
  });
  y += chartHeight + 24 + 20;

  // --- Shift breakdown ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLOR.ink);
  doc.text('Shift Breakdown', margin, y);
  y += 10;
  doc.setDrawColor(...COLOR.border);
  doc.roundedRect(margin, y, pageWidth - margin * 2, 48, 6, 6, 'S');
  doc.setFillColor(...COLOR.day);
  doc.rect(margin + 14, y + 14, 8, 8, 'F');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...COLOR.inkSoft);
  doc.text(`Day Shifts: ${data.dayShifts}`, margin + 30, y + 21);
  doc.setFillColor(...COLOR.night);
  doc.rect(margin + 14, y + 32, 8, 8, 'F');
  doc.text(`Night Shifts: ${data.nightShifts}`, margin + 30, y + 39);
  y += 48 + 20;

  // --- Estimated earnings ---
  if (profile.earningsEnabled && earnings) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...COLOR.ink);
    doc.text('Estimated Earnings', margin, y);
    y += 10;
    const boxH = (!earnings.overtimeRateSet && earnings.overtimeHours) ? 66 : 48;
    doc.setDrawColor(...COLOR.border);
    doc.roundedRect(margin, y, pageWidth - margin * 2, boxH, 6, 6, 'S');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.setTextColor(...COLOR.ink);
    doc.text(formatMoney(earnings.totalPay, profile.currency || settings.currency), margin + 14, y + 24);

    if (earnings.overtimeRateSet && earnings.overtimePay) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(...COLOR.inkSoft);
      doc.text(`Regular ${formatHours(earnings.regularHours)}: ${formatMoney(earnings.regularPay, profile.currency || settings.currency)}`, margin + 14, y + 38);
      doc.text(`Overtime ${formatHours(earnings.overtimeHours)}: ${formatMoney(earnings.overtimePay, profile.currency || settings.currency)}`, margin + 14, y + 50);
    } else if (!earnings.overtimeRateSet && earnings.overtimeHours) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(...COLOR.inkFaint);
      const note = `${formatHours(earnings.overtimeHours)} of this period is overtime, but no Overtime Rate is set — total is gross, exclusive of overtime.`;
      const lines = doc.splitTextToSize(note, pageWidth - margin * 2 - 28);
      doc.text(lines, margin + 14, y + 38);
    }
    y += boxH + 24;
  }

  // --- Daily record table ---
  if (y > pageHeight - 140) {
    doc.addPage();
    y = margin;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(...COLOR.ink);
  doc.text('Daily Record', margin, y);
  y += 10;

  const tableBody = dayRows.map(({ date, record, overtimeHours }) => {
    if (!record) return [formatDateShort(date), 'Not Logged', '—', '—', '—', ''];
    if (record.reported === false) return [formatDateShort(date), 'Absent', '—', '—', '—', record.notes || ''];
    const shiftLabel = record.shift === 'night' ? 'Night' : 'Day';
    const ot = overtimeHours ? formatHours(overtimeHours) : '—';
    return [
      formatDateShort(date), 'Reported', shiftLabel,
      formatHours(record.hoursWorked || 0), ot, record.notes || ''
    ];
  });

  doc.autoTable({
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Date', 'Status', 'Shift', 'Hours', 'Overtime', 'Notes']],
    body: tableBody,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 5, textColor: COLOR.ink, lineColor: COLOR.border },
    headStyles: { fillColor: COLOR.primary, textColor: COLOR.white, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 249, 252] },
    columnStyles: { 5: { cellWidth: 'auto' } }
  });

  // --- Footer on every page ---
  const pageCount = doc.internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...COLOR.inkFaint);
    doc.text('© 2026 Kevin Nyongesa. All Rights Reserved.', margin, pageHeight - 24);
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 24, { align: 'right' });
    doc.text('nyongesa04@gmail.com', margin, pageHeight - 14);
  }

  return doc;
}
