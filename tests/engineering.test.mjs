import test from 'node:test';
import assert from 'node:assert/strict';
import { computeYield, WASTE_PROFILES, normalizeTons } from '../src/lib/biogasMath.js';

test('CHP calculations conserve the configured electrical/thermal energy split', () => {
  for (const profile of Object.values(WASTE_PROFILES)) for (const tons of [10, 50, 500]) {
    const result = computeYield(tons, profile);
    const dailyEnergy = tons * profile.yieldM3PerTon * profile.ch4 * 9.94;
    assert.ok(Math.abs((result.installedElectricalKWe + result.installedThermalKWth) * 24 - dailyEnergy * .85) < 1e-6);
    assert.ok(Math.abs(result.annualElectricityMWh - result.installedElectricalKWe * 8760 * .92 / 1000) < 1e-6);
    assert.ok(Math.abs(result.annualCO2AvoidedTon - result.annualElectricityMWh * .45) < 1e-6);
    assert.ok(Object.values(result).every(Number.isFinite));
  }
  assert.equal(computeYield(50, WASTE_PROFILES.cattle).installedElectricalKWe, 124.25);
});
test('Number-field commits handle cleared drafts, invalid values, limits and slider step', () => {
  for (const [value, expected] of [['', 50], ['invalid', 50], [Infinity, 50], [-50, 10], [0, 10], [13, 15], [497, 495], [999, 500]]) {
    assert.equal(normalizeTons(value), expected);
  }
  assert.equal(normalizeTons('', 125), 125);
});
