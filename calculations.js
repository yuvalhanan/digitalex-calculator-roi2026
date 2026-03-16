/**
 * Core ROI calculation logic — extracted for testing.
 * All functions are pure (no DOM dependencies).
 */

/**
 * Format a number as a Hebrew currency string.
 * @param {number} n
 * @returns {string}
 */
function fmt(n) {
  if (n === null || isNaN(n)) return '—';
  if (Math.abs(n) >= 1000000) return '₪' + (n / 1000000).toFixed(1) + 'M';
  if (Math.abs(n) >= 1000)    return '₪' + Math.round(n).toLocaleString('he-IL');
  return '₪' + n.toFixed(0);
}

/**
 * Format a number to d decimal places, or '—' if invalid.
 * @param {number} n
 * @param {number} d
 * @returns {string}
 */
function fmtN(n, d = 1) {
  return (n === null || isNaN(n)) ? '—' : n.toFixed(d);
}

/**
 * Calculate ROI metrics from campaign inputs.
 * @param {{budget: number, leads: number, closeRate: number, dealValue: number}} inputs
 * @returns {{budget, leads, cr, dv, conv, cpl, rev, profit, roi, roas}}
 */
function calcMetrics({ budget, leads, closeRate, dealValue }) {
  const cr   = closeRate;
  const dv   = dealValue;
  const conv   = leads * (cr / 100);
  const cpl    = leads > 0 ? budget / leads : 0;
  const rev    = conv * dv;
  const profit = rev - budget;
  const roi    = budget > 0 ? (profit / budget) * 100 : 0;
  const roas   = budget > 0 ? rev / budget : 0;
  return { budget, leads, cr, dv, conv, cpl, rev, profit, roi, roas };
}

/**
 * Build the PDF summary lines from a metrics object (same logic as exportPDF).
 * @param {ReturnType<typeof calcMetrics>} D
 * @param {string} dateStr  formatted date string
 * @returns {{ line1: string, line2: string, line3: string, roiLabel: string }}
 */
function buildPDFSummary(D, dateStr = '') {
  const roiLabel  = D.roi >= 100 ? 'מצוין' : D.roi >= 0 ? 'חיובי' : 'שלילי';
  const returnPer = D.roas.toFixed(2);
  const line1 = `בהתבסס על תקציב פרסום חודשי של ${fmt(D.budget)} ו-${D.leads} לידים, הפרויקט מייצר ${fmtN(D.conv, 1)} עסקאות סגורות בחודש.`;
  const line2 = `ה-ROI הצפוי הוא ${fmtN(D.roi, 1)}% — על כל ₪1 שמושקע, מחזיר ₪${returnPer} (ROAS ${fmtN(D.roas, 2)}x).`;
  const line3 = `סה"כ הכנסות חזויות: ${fmt(D.rev)} | רווח נקי אחרי פרסום: ${fmt(D.profit)} (${roiLabel}).`;
  return { line1, line2, line3, roiLabel };
}

module.exports = { fmt, fmtN, calcMetrics, buildPDFSummary };
