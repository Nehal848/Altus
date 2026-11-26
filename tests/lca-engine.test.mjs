import test from 'node:test';
import assert from 'node:assert/strict';

import { METAL_PROJECTS } from '../public/src/data/metalProjects.js';
import {
  buildScenarioComparison,
  convertFlowUnit,
  runDeterministicLca
} from '../public/src/engine/lcaEngine.js';
import { imputeMissingFlows } from '../public/src/engine/aiLayer.js';
import { calculateCarbonFinance } from '../public/src/engine/carbonFinance.js';

test('deterministic LCA computes lower carbon footprint for recycled pathway than virgin', () => {
  const aluminum = METAL_PROJECTS[0];
  const imputedFlows = imputeMissingFlows(aluminum.inventoryFlows, aluminum);
  const comparison = buildScenarioComparison(
    aluminum,
    imputedFlows,
    aluminum.defaultScenario,
    'recipe2016',
    'cradle-to-cradle',
    'ecoinvent-4.1'
  );

  const virgin = comparison.find((s) => s.key === 'virgin').result;
  const recycled = comparison.find((s) => s.key === 'recycled').result;
  const optimized = comparison.find((s) => s.key === 'optimized').result;

  assert.ok(recycled.totals.carbonKg < virgin.totals.carbonKg, 'Recycled scenario must reduce carbon');
  assert.ok(optimized.totals.carbonKg < recycled.totals.carbonKg, 'AI-optimized scenario must reduce carbon further');
  assert.ok(optimized.totals.energyKwh < virgin.totals.energyKwh, 'Optimized scenario must reduce energy');
});

test('AI imputation fills missing flows with confidence bounds and SHAP factors', () => {
  const aluminum = METAL_PROJECTS[0];
  const beforeMissing = aluminum.inventoryFlows.filter((f) => f.missing).length;
  assert.ok(beforeMissing > 0, 'Project fixture should include missing flows for demo');

  const imputed = imputeMissingFlows(aluminum.inventoryFlows, aluminum);
  const afterMissing = imputed.filter((f) => f.missing).length;
  assert.equal(afterMissing, 0);

  const imputedNodes = imputed.filter((f) => f.imputed);
  assert.equal(imputedNodes.length, beforeMissing);
  for (const node of imputedNodes) {
    assert.ok(node.quantity > 0);
    assert.ok(node.stdDev > 0);
    assert.ok(Array.isArray(node.shapFactors) && node.shapFactors.length >= 3);
  }
});

test('unit converter handles kWh<->MJ and t<->kg accurately', () => {
  assert.equal(convertFlowUnit(100, 'kWh', 'MJ'), 360);
  assert.equal(convertFlowUnit(2.5, 't', 'kg'), 2500);
});

test('carbon finance computes eligible credits and positive 5-year revenue when abating emissions', () => {
  const copper = METAL_PROJECTS[1];
  const result = calculateCarbonFinance({
    project: copper,
    baselineCarbonKgPerT: 4200,
    currentCarbonKgPerT: 1900,
    carbonPriceUsdPerT: 50,
    verificationDiscountPct: 10
  });

  assert.equal(result.abatementKgPerT, 2300);
  assert.ok(result.eligibleCreditsYr > 0);
  assert.ok(result.fiveYearTotalNetUsd > 0);
  assert.equal(result.cashflow5Yr.length, 5);
});
