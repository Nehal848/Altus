/**
 * AI / ML Layer (Layer 4: Intelligence Engine).
 * Simulates Missing Data Estimation with confidence intervals & SHAP explanations,
 * Anomaly Detection on live telemetry, and Hybrid Recommendation ranking.
 */

export function imputeMissingFlows(flows, project) {
  return flows.map((flow) => {
    if (!flow.missing) return flow;

    const basePrediction =
      flow.suggestedValue ??
      (flow.stage === 'transport' ? 620 : flow.stage === 'processing' ? 0.085 : 3.5);

    // Deterministic slight plant-specific adjustment so values feel authentic
    const predictedValue = Number((basePrediction * (project.id.includes('cu') ? 1.02 : 0.98)).toFixed(3));
    const stdDev = Number((predictedValue * 0.085).toFixed(3));

    const shapFactors = buildShapFactors(flow);

    return {
      ...flow,
      quantity: predictedValue,
      imputed: true,
      missing: false,
      stdDev,
      confidence: 0.91,
      modelVersion: 'imputer-v1.2.4',
      shapFactors
    };
  });
}

export function buildShapFactors(flow) {
  if (flow.stage === 'transport') {
    return [
      { feature: 'Supplier Port Distance (km)', impactPct: 44, direction: '+' },
      { feature: 'Historical Rail/Road Split', impactPct: 31, direction: '-' },
      { feature: 'Ore Moisture Content (%)', impactPct: 16, direction: '+' },
      { feature: 'Seasonal Fleet Load Factor', impactPct: 9, direction: '-' }
    ];
  }
  if (flow.category === 'Process Emissions') {
    return [
      { feature: 'Potline Voltage Instability (mV)', impactPct: 48, direction: '+' },
      { feature: 'Alumina Feed Under-dosing Rate', impactPct: 29, direction: '+' },
      { feature: 'Cell Temperature Variance (°C)', impactPct: 15, direction: '+' },
      { feature: 'Anode Change Cycle Interval', impactPct: 8, direction: '-' }
    ];
  }
  return [
    { feature: 'Batch Throughput (t/hr)', impactPct: 41, direction: '+' },
    { feature: 'Cross-Site Plant Benchmark', impactPct: 32, direction: '-' },
    { feature: 'Ambient Wet-Bulb Humidity', impactPct: 17, direction: '+' },
    { feature: 'Shift Furnace Age Index', impactPct: 10, direction: '+' }
  ];
}

export function generateRecommendations(project, currentResult) {
  const scrapPct = currentResult.scenario.recycledScrapPct;
  const renPct = currentResult.scenario.renewableEnergyPct;
  const heatPct = currentResult.scenario.wasteHeatRecoveryPct || 0;
  const inertPct = currentResult.scenario.inertAnodePct || 0;

  const annualT = project.annualOutputTonnes;

  const recs = [
    {
      id: 'rec-scrap',
      title: `Scale Secondary ${project.metal.split(' ')[0]} Scrap Loop to 65%+`,
      category: 'Circular Economy',
      targetNode: 'casthouse-remelt',
      co2ReductionPerT: Math.round(currentResult.totals.carbonKg * 0.42 * (1 - scrapPct / 100)),
      annualSavingsUsd: Math.round(annualT * 96 * (1 - scrapPct / 100)),
      capexUsd: 14500000,
      paybackYears: 2.1,
      confidence: 0.94,
      aiReason: 'Avoids energy-intensive primary extraction & electrolysis; highest abatement per dollar.',
      applyPatch: { recycledScrapPct: Math.min(85, Math.max(65, scrapPct + 30)) }
    },
    {
      id: 'rec-ppa',
      title: 'Execute Solar + Hydro PPA for Smelter Power Bus',
      category: 'Clean Energy',
      targetNode: 'smelter-potline-1',
      co2ReductionPerT: Math.round(currentResult.totals.carbonKg * 0.34 * (1 - renPct / 100)),
      annualSavingsUsd: Math.round(annualT * 42 * (1 - renPct / 100)),
      capexUsd: 8200000,
      paybackYears: 2.8,
      confidence: 0.92,
      aiReason: 'Electricity accounts for the dominant Scope 2 hotspot in primary refining.',
      applyPatch: { renewableEnergyPct: Math.min(95, Math.max(75, renPct + 40)) }
    },
    {
      id: 'rec-heat',
      title: 'Install ORC Waste Heat Recovery on Off-Gas Ducts',
      category: 'Process Efficiency',
      targetNode: 'anode-baking-furnace',
      co2ReductionPerT: Math.round(currentResult.totals.carbonKg * 0.08 * (1 - heatPct / 100)),
      annualSavingsUsd: Math.round(annualT * 24),
      capexUsd: 4900000,
      paybackYears: 1.9,
      confidence: 0.89,
      aiReason: 'Captures 320°C–480°C exhaust heat to generate 14 MW captive baseload power.',
      applyPatch: { wasteHeatRecoveryPct: Math.min(50, Math.max(35, heatPct + 20)) }
    },
    {
      id: 'rec-inert',
      title: 'Retrofit Inert Anode / AI Potline Voltage Control',
      category: 'Deep Decarbonization',
      targetNode: 'smelter-potline-2',
      co2ReductionPerT: Math.round(currentResult.totals.carbonKg * 0.14 * (1 - inertPct / 100)),
      annualSavingsUsd: Math.round(annualT * 31),
      capexUsd: 21000000,
      paybackYears: 4.4,
      confidence: 0.83,
      aiReason: 'Eliminates carbon anode consumption and suppresses CF4/C2F6 anode effect spikes.',
      applyPatch: { inertAnodePct: Math.min(80, Math.max(50, inertPct + 40)), smelterEfficiencyGainPct: 8 }
    }
  ];

  return recs
    .map((r) => ({
      ...r,
      annualCo2AbatedTonnes: Math.round((r.co2ReductionPerT * annualT) / 1000)
    }))
    .sort((a, b) => b.annualCo2AbatedTonnes - a.annualCo2AbatedTonnes);
}

export function detectTelemetryAnomalies(telemetrySeries) {
  const values = telemetrySeries.map((p) => p.powerKwh);
  const mean = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / Math.max(1, values.length);
  const std = Math.sqrt(variance) || 1;

  return telemetrySeries.map((point) => {
    const zScore = (point.powerKwh - mean) / std;
    const isAnomaly = Math.abs(zScore) > 1.75 || point.pfcSpike;
    return {
      ...point,
      zScore: Number(zScore.toFixed(2)),
      isAnomaly,
      severity: Math.abs(zScore) > 2.2 || point.pfcSpike ? 'high' : isAnomaly ? 'medium' : 'normal'
    };
  });
}
