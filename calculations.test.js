/**
 * Tests for calculations.js — covers fmt, fmtN, calcMetrics, buildPDFSummary.
 * Runs with Node.js built-in test runner (node --test).
 */
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { fmt, fmtN, calcMetrics, buildPDFSummary } = require('./calculations');

// ─── fmt ────────────────────────────────────────────────────────────────────
describe('fmt', () => {
  it('formats millions', () => {
    assert.equal(fmt(2500000), '₪2.5M');
    assert.equal(fmt(1000000), '₪1.0M');
  });

  it('formats thousands with locale separator', () => {
    const result = fmt(10000);
    assert.ok(result.startsWith('₪'), 'should start with ₪');
    assert.ok(result.includes('10'), 'should contain 10');
  });

  it('formats small numbers', () => {
    assert.equal(fmt(500), '₪500');
    assert.equal(fmt(0), '₪0');
  });

  it('returns — for NaN and null', () => {
    assert.equal(fmt(NaN), '—');
    assert.equal(fmt(null), '—');
  });

  it('handles negative millions', () => {
    assert.equal(fmt(-2000000), '₪-2.0M');
  });
});

// ─── fmtN ───────────────────────────────────────────────────────────────────
describe('fmtN', () => {
  it('formats to 1 decimal by default', () => {
    assert.equal(fmtN(3.567), '3.6');
    assert.equal(fmtN(100), '100.0');
  });

  it('formats to specified decimal places', () => {
    assert.equal(fmtN(3.567, 2), '3.57');
    assert.equal(fmtN(3.567, 0), '4');
  });

  it('returns — for NaN and null', () => {
    assert.equal(fmtN(NaN), '—');
    assert.equal(fmtN(null), '—');
  });
});

// ─── calcMetrics ─────────────────────────────────────────────────────────────
describe('calcMetrics', () => {
  it('calculates basic metrics correctly', () => {
    // budget=10000, leads=100, closeRate=20%, dealValue=3000
    const D = calcMetrics({ budget: 10000, leads: 100, closeRate: 20, dealValue: 3000 });
    assert.equal(D.conv, 20);           // 100 * 20%
    assert.equal(D.cpl, 100);           // 10000 / 100
    assert.equal(D.rev, 60000);         // 20 * 3000
    assert.equal(D.profit, 50000);      // 60000 - 10000
    assert.equal(D.roi, 500);           // (50000 / 10000) * 100
    assert.equal(D.roas, 6);            // 60000 / 10000
  });

  it('returns zero ROI when budget is zero', () => {
    const D = calcMetrics({ budget: 0, leads: 50, closeRate: 10, dealValue: 1000 });
    assert.equal(D.roi, 0);
    assert.equal(D.roas, 0);
    assert.equal(D.cpl, 0);
  });

  it('returns zero CPL when leads is zero', () => {
    const D = calcMetrics({ budget: 5000, leads: 0, closeRate: 10, dealValue: 1000 });
    assert.equal(D.cpl, 0);
    assert.equal(D.conv, 0);
    assert.equal(D.rev, 0);
  });

  it('calculates negative ROI correctly', () => {
    // budget=10000, leads=10, closeRate=5%, dealValue=1000 → rev=500, profit=-9500
    const D = calcMetrics({ budget: 10000, leads: 10, closeRate: 5, dealValue: 1000 });
    assert.equal(D.rev, 500);
    assert.equal(D.profit, -9500);
    assert.ok(D.roi < 0, 'ROI should be negative');
    assert.ok(Math.abs(D.roi - (-95)) < 0.01, `expected roi≈-95, got ${D.roi}`);
  });

  it('small business preset produces expected results', () => {
    const D = calcMetrics({ budget: 3000, leads: 40, closeRate: 15, dealValue: 1500 });
    assert.equal(D.conv, 6);            // 40 * 15%
    assert.equal(D.cpl, 75);            // 3000 / 40
    assert.equal(D.rev, 9000);          // 6 * 1500
    assert.equal(D.profit, 6000);       // 9000 - 3000
    assert.equal(D.roi, 200);           // (6000/3000)*100
    assert.equal(D.roas, 3);            // 9000/3000
  });

  it('ecommerce preset produces expected results', () => {
    const D = calcMetrics({ budget: 20000, leads: 500, closeRate: 3, dealValue: 450 });
    assert.equal(D.conv, 15);           // 500 * 3%
    assert.equal(D.cpl, 40);            // 20000 / 500
    assert.equal(D.rev, 6750);          // 15 * 450
    assert.equal(D.profit, -13250);     // 6750 - 20000
    assert.ok(Math.abs(D.roi - (-66.25)) < 0.01, `expected roi≈-66.25, got ${D.roi}`);
  });

  it('enterprise preset produces expected results', () => {
    const D = calcMetrics({ budget: 80000, leads: 200, closeRate: 25, dealValue: 15000 });
    assert.equal(D.conv, 50);           // 200 * 25%
    assert.equal(D.cpl, 400);           // 80000 / 200
    assert.equal(D.rev, 750000);        // 50 * 15000
    assert.equal(D.profit, 670000);     // 750000 - 80000
    assert.ok(Math.abs(D.roi - 837.5) < 0.01, `expected roi≈837.5, got ${D.roi}`);
    assert.ok(Math.abs(D.roas - 9.375) < 0.0001, `expected roas≈9.375, got ${D.roas}`);
  });
});

// ─── buildPDFSummary ─────────────────────────────────────────────────────────
describe('buildPDFSummary', () => {
  const D = calcMetrics({ budget: 10000, leads: 100, closeRate: 20, dealValue: 3000 });

  it('returns correct roiLabel for high ROI', () => {
    const { roiLabel } = buildPDFSummary(D);
    assert.equal(roiLabel, 'מצוין');   // roi=500 >= 100
  });

  it('returns correct roiLabel for low positive ROI', () => {
    const Dlow = calcMetrics({ budget: 10000, leads: 100, closeRate: 5, dealValue: 1000 });
    // roi = (5000 - 10000)/10000 * 100 = -50% → שלילי
    const { roiLabel } = buildPDFSummary(Dlow);
    assert.equal(roiLabel, 'שלילי');
  });

  it('returns correct roiLabel for moderate ROI', () => {
    // budget=10000, leads=100, cr=10%, dv=1500 → rev=15000, profit=5000, roi=50
    const Dmid = calcMetrics({ budget: 10000, leads: 100, closeRate: 10, dealValue: 1500 });
    const { roiLabel } = buildPDFSummary(Dmid);
    assert.equal(roiLabel, 'חיובי');  // roi=50, just below 100
  });

  it('line1 contains budget and leads count', () => {
    const { line1 } = buildPDFSummary(D);
    assert.ok(line1.includes('100'), 'line1 should mention lead count');
    assert.ok(line1.includes('₪'), 'line1 should mention currency');
  });

  it('line2 contains ROI percentage and ROAS', () => {
    const { line2 } = buildPDFSummary(D);
    assert.ok(line2.includes('500.0%'), 'line2 should mention ROI value');
    assert.ok(line2.includes('ROAS'), 'line2 should mention ROAS');
  });

  it('line3 contains revenue and profit', () => {
    const { line3 } = buildPDFSummary(D);
    assert.ok(line3.includes('הכנסות'), 'line3 should mention revenue');
    assert.ok(line3.includes('רווח'), 'line3 should mention profit');
  });

  it('line3 includes roiLabel', () => {
    const { line3, roiLabel } = buildPDFSummary(D);
    assert.ok(line3.includes(roiLabel), 'line3 should include the roi label');
  });
});
