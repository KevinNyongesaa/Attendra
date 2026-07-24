/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// Overtime model:
// - The employee manually marks overtime per day when logging attendance —
//   either "whole day" (all hours worked that day) or a specific number of
//   hours. Attendra never guesses at overtime from a daily hour cap.
// - Marked overtime hours are only PAID at the overtime rate once the
//   employee's non-overtime ("unmarked") hours reach a monthly threshold
//   (default 208h, resets each calendar month, editable per profile) — e.g.
//   "must complete 208 regular hours before earning overtime." Until that
//   threshold is met, marked-overtime hours are simply paid at the regular
//   rate instead, since the employee hasn't finished their base quota yet.
// - Because the threshold is inherently a per-calendar-month concept,
//   multi-month ranges (a yearly report, or a week that crosses a month
//   boundary) are evaluated one calendar month at a time and then summed.

export const DEFAULT_MONTHLY_THRESHOLD = 208;

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Overtime hours the employee declared for a single reported day (0 if none). */
export function recordOvertimeHours(record) {
  if (!record || record.reported !== true) return 0;
  const hours = record.hoursWorked || 0;
  const declared = Number(record.overtimeHours) || 0;
  return Math.min(Math.max(0, declared), hours);
}

/**
 * Computes paid regular/overtime hours & pay for records that all fall
 * within a single calendar month, applying the monthly threshold gate.
 */
function computeMonthEarnings(records, rates, monthlyThreshold, includeFixedPay) {
  let totalHours = 0;
  let markedOvertimeHours = 0;
  let daysWorked = 0;

  records.forEach((r) => {
    if (!r || r.reported !== true) return;
    daysWorked += 1;
    totalHours += r.hoursWorked || 0;
    markedOvertimeHours += recordOvertimeHours(r);
  });

  const unmarkedHours = Math.max(0, totalHours - markedOvertimeHours);
  const threshold = Number(monthlyThreshold) || DEFAULT_MONTHLY_THRESHOLD;
  const thresholdMet = unmarkedHours >= threshold;

  // Once the gate is met, marked-overtime hours are paid as overtime and
  // everything else is regular. Until then, ALL hours (including the ones
  // marked overtime) are paid at the regular rate.
  const regularHours = thresholdMet ? unmarkedHours : totalHours;
  const overtimeHours = thresholdMet ? markedOvertimeHours : 0;
  const pendingOvertimeHours = thresholdMet ? 0 : markedOvertimeHours;

  const hourlyRate = Number(rates.hourlyRate) || 0;
  const overtimeRate = Number(rates.overtimeRate) || (hourlyRate ? hourlyRate * 1.5 : 0);

  let regularPay = 0;
  if (hourlyRate) {
    regularPay = regularHours * hourlyRate;
  } else if (Number(rates.dailyRate)) {
    regularPay = daysWorked * Number(rates.dailyRate);
  } else if (includeFixedPay && Number(rates.monthlySalary)) {
    regularPay = Number(rates.monthlySalary);
  }

  const overtimePay = overtimeHours * overtimeRate;

  return {
    totalHours, markedOvertimeHours, unmarkedHours, thresholdMet, pendingOvertimeHours,
    regularHours, overtimeHours, regularPay, overtimePay
  };
}

/**
 * Aggregates earnings across any set of records, correctly gating overtime
 * pay per calendar month even if the records span multiple months.
 * `includeFixedPay` controls whether a flat monthlySalary is credited once
 * per month present in the data — pass false for sub-month views (e.g. a
 * single week) where crediting a full month's salary would be misleading.
 */
export function computeEarnings(records, rates = {}, monthlyThreshold = DEFAULT_MONTHLY_THRESHOLD, includeFixedPay = true) {
  const byMonth = new Map();
  records.forEach((r) => {
    if (!r || r.reported !== true) return;
    const key = r.date.slice(0, 7);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key).push(r);
  });

  const totals = {
    totalHours: 0, markedOvertimeHours: 0, unmarkedHours: 0, pendingOvertimeHours: 0,
    regularHours: 0, overtimeHours: 0, regularPay: 0, overtimePay: 0,
    monthsMet: 0, monthsTotal: byMonth.size
  };

  byMonth.forEach((monthRecords) => {
    const m = computeMonthEarnings(monthRecords, rates, monthlyThreshold, includeFixedPay);
    totals.totalHours += m.totalHours;
    totals.markedOvertimeHours += m.markedOvertimeHours;
    totals.unmarkedHours += m.unmarkedHours;
    totals.pendingOvertimeHours += m.pendingOvertimeHours;
    totals.regularHours += m.regularHours;
    totals.overtimeHours += m.overtimeHours;
    totals.regularPay += m.regularPay;
    totals.overtimePay += m.overtimePay;
    if (m.thresholdMet) totals.monthsMet += 1;
  });

  return {
    totalHours: round2(totals.totalHours),
    markedOvertimeHours: round2(totals.markedOvertimeHours),
    unmarkedHours: round2(totals.unmarkedHours),
    pendingOvertimeHours: round2(totals.pendingOvertimeHours),
    thresholdMet: totals.monthsTotal > 0 && totals.monthsMet === totals.monthsTotal,
    monthlyThreshold: Number(monthlyThreshold) || DEFAULT_MONTHLY_THRESHOLD,
    regularHours: round2(totals.regularHours),
    overtimeHours: round2(totals.overtimeHours),
    regularPay: Math.round(totals.regularPay),
    overtimePay: Math.round(totals.overtimePay),
    totalPay: Math.round(totals.regularPay + totals.overtimePay)
  };
}
