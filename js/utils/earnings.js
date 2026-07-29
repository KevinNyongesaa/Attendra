/*
 * Copyright © 2026 Kevin Nyongesa
 * Author: Kevin Nyongesa
 * Project: Attendra
 * All Rights Reserved.
 */

// Overtime model:
// - The employee can manually mark a day as overtime (whole day, or a
//   specific number of hours) — those hours are ALWAYS paid at the
//   overtime rate, immediately.
// - On top of that, Attendra automatically detects overtime: once
//   cumulative hours worked in a calendar month (counted in date order)
//   pass a threshold (default 208h, editable per profile, resets each
//   month), any further hours worked that month — even ones never
//   manually marked — are automatically treated as overtime too.
// - Because this is inherently chronological within a calendar month,
//   figuring out whether a given day is "before" or "after" the monthly
//   cutoff requires the full month's history, not just whatever subset
//   of days is being reported on (e.g. a single week).
// - Overtime pay requires an explicit Overtime Rate from the user. There is
//   no assumed multiplier (e.g. 1.5x hourly) — if no rate is set, overtime
//   hours are tracked and shown, but gross earnings are reported exclusive
//   of overtime rather than guessed at.

export const DEFAULT_MONTHLY_THRESHOLD = 208;

function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** Overtime hours the employee manually declared for a single reported day (0 if none). */
export function recordOvertimeHours(record) {
  if (!record || record.reported !== true) return 0;
  const hours = record.hoursWorked || 0;
  const declared = Number(record.overtimeHours) || 0;
  return Math.min(Math.max(0, declared), hours);
}

/**
 * Walks every reported record in `allRecords`, grouped by calendar month and
 * sorted by date, tagging each day with how many of its hours count as
 * regular vs. overtime once manual marks + the monthly auto-threshold are
 * both applied. Returns a Map keyed by ISO date.
 */
function tagOvertimeByDate(allRecords, monthlyThreshold) {
  const threshold = Number(monthlyThreshold) || DEFAULT_MONTHLY_THRESHOLD;
  const byMonth = new Map();

  allRecords.forEach((r) => {
    if (!r || r.reported !== true) return;
    const key = r.date.slice(0, 7);
    if (!byMonth.has(key)) byMonth.set(key, []);
    byMonth.get(key).push(r);
  });

  const tagged = new Map();

  byMonth.forEach((monthRecords) => {
    const sorted = [...monthRecords].sort((a, b) => (a.date < b.date ? -1 : 1));
    let cumulativeHours = 0;

    sorted.forEach((r) => {
      const dayHours = r.hoursWorked || 0;
      const manualOvertime = recordOvertimeHours(r);
      const nonManualHours = Math.max(0, dayHours - manualOvertime);

      const remainingCapacity = Math.max(0, threshold - cumulativeHours);
      const autoRegular = Math.min(nonManualHours, remainingCapacity);
      const autoOvertime = nonManualHours - autoRegular;

      tagged.set(r.date, {
        regularHours: autoRegular,
        overtimeHours: manualOvertime + autoOvertime,
        manualOvertime,
        autoOvertime
      });

      cumulativeHours += dayHours;
    });
  });

  return tagged;
}

/**
 * Public wrapper: returns a Map of ISO date -> { regularHours, overtimeHours,
 * manualOvertime, autoOvertime } for every reported day in `allRecords`.
 * Used wherever a specific day's *combined* (manual + auto-detected)
 * overtime is needed — e.g. the PDF report's daily table.
 */
export function getDailyOvertimeBreakdown(allRecords, monthlyThreshold) {
  return tagOvertimeByDate(allRecords, monthlyThreshold);
}

/**
 * Computes pay for `records` (the period being reported on — a week, month,
 * or year), using `allRecords` (the full history) to correctly determine
 * which of those hours are automatically overtime under the monthly
 * threshold, even if `records` is only a sub-range of a month.
 *
 * `includeFixedPay` controls whether a flat monthlySalary is credited —
 * pass false for sub-month views (e.g. a single week) where crediting a
 * full month's salary would be misleading.
 */
export function computeEarnings(records, allRecords, rates = {}, monthlyThreshold = DEFAULT_MONTHLY_THRESHOLD, includeFixedPay = true) {
  const tagged = tagOvertimeByDate(allRecords, monthlyThreshold);

  let totalHours = 0;
  let regularHours = 0;
  let overtimeHours = 0;
  let daysWorked = 0;

  records.forEach((r) => {
    if (!r || r.reported !== true) return;
    daysWorked += 1;
    totalHours += r.hoursWorked || 0;
    const t = tagged.get(r.date) || { regularHours: 0, overtimeHours: 0 };
    regularHours += t.regularHours;
    overtimeHours += t.overtimeHours;
  });

  const hourlyRate = Number(rates.hourlyRate) || 0;
  // No assumed multiplier: if the user hasn't set an explicit overtime rate,
  // overtime hours simply aren't priced in — gross earnings are exclusive
  // of overtime rather than guessed at 1.5x or any other multiplier.
  const overtimeRate = Number(rates.overtimeRate) || 0;
  const overtimeRateSet = overtimeRate > 0;

  let regularPay = 0;
  if (hourlyRate) {
    regularPay = regularHours * hourlyRate;
  } else if (Number(rates.dailyRate)) {
    regularPay = daysWorked * Number(rates.dailyRate);
  } else if (includeFixedPay && Number(rates.monthlySalary)) {
    // A flat monthly salary must be credited once per calendar month
    // actually represented in this period — applying it only once would
    // badly under-count a Yearly report (or any multi-month period).
    const distinctMonths = new Set(
      records.filter((r) => r && r.reported === true).map((r) => r.date.slice(0, 7))
    ).size;
    regularPay = Number(rates.monthlySalary) * Math.max(1, distinctMonths);
  }

  const overtimePay = overtimeRateSet ? overtimeHours * overtimeRate : 0;

  return {
    totalHours: round2(totalHours),
    regularHours: round2(regularHours),
    overtimeHours: round2(overtimeHours),
    overtimeRateSet,
    regularPay: Math.round(regularPay),
    overtimePay: Math.round(overtimePay),
    totalPay: Math.round(regularPay + overtimePay),
    monthlyThreshold: Number(monthlyThreshold) || DEFAULT_MONTHLY_THRESHOLD
  };
}

/**
 * Detailed, day-by-day breakdown for a single calendar month — used by the
 * dedicated Earnings & Overtime view. Distinguishes manually-marked from
 * automatically-detected overtime for full transparency, unlike
 * computeEarnings() which only returns the combined total.
 */
export function getMonthlyBreakdown(allRecords, rates = {}, monthlyThreshold = DEFAULT_MONTHLY_THRESHOLD, monthKey) {
  const tagged = tagOvertimeByDate(allRecords, monthlyThreshold);
  const monthRecords = allRecords
    .filter((r) => r && r.reported === true && r.date.slice(0, 7) === monthKey)
    .sort((a, b) => (a.date < b.date ? -1 : 1));

  const days = monthRecords.map((r) => {
    const t = tagged.get(r.date) || { regularHours: 0, overtimeHours: 0, manualOvertime: 0, autoOvertime: 0 };
    return {
      date: r.date,
      shift: r.shift || null,
      notes: r.notes || '',
      hoursWorked: round2(r.hoursWorked || 0),
      regularHours: round2(t.regularHours),
      overtimeHours: round2(t.overtimeHours),
      manualOvertime: round2(t.manualOvertime),
      autoOvertime: round2(t.autoOvertime)
    };
  });

  const totalHours = days.reduce((s, d) => s + d.hoursWorked, 0);
  const regularHours = days.reduce((s, d) => s + d.regularHours, 0);
  const overtimeHours = days.reduce((s, d) => s + d.overtimeHours, 0);
  const manualOvertimeHours = days.reduce((s, d) => s + d.manualOvertime, 0);
  const autoOvertimeHours = days.reduce((s, d) => s + d.autoOvertime, 0);
  const daysWorked = days.length;

  const hourlyRate = Number(rates.hourlyRate) || 0;
  const overtimeRate = Number(rates.overtimeRate) || 0;
  const overtimeRateSet = overtimeRate > 0;

  let regularPay = 0;
  if (hourlyRate) {
    regularPay = regularHours * hourlyRate;
  } else if (Number(rates.dailyRate)) {
    regularPay = daysWorked * Number(rates.dailyRate);
  } else if (Number(rates.monthlySalary)) {
    regularPay = Number(rates.monthlySalary);
  }
  const overtimePay = overtimeRateSet ? overtimeHours * overtimeRate : 0;

  return {
    monthKey,
    days,
    daysWorked,
    totalHours: round2(totalHours),
    regularHours: round2(regularHours),
    overtimeHours: round2(overtimeHours),
    manualOvertimeHours: round2(manualOvertimeHours),
    autoOvertimeHours: round2(autoOvertimeHours),
    overtimeRateSet,
    regularPay: Math.round(regularPay),
    overtimePay: Math.round(overtimePay),
    totalPay: Math.round(regularPay + overtimePay),
    monthlyThreshold: Number(monthlyThreshold) || DEFAULT_MONTHLY_THRESHOLD
  };
}
