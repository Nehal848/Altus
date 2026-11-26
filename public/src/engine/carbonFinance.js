/**
 * Carbon Credits & Finance Module (Module 8).
 * Maps CO2e abatement vs. baseline/benchmark to eligible carbon credits,
 * Verra/Gold Standard/CBAM methodologies, and 5-year revenue cashflows.
 */

export function calculateCarbonFinance({
  project,
  baselineCarbonKgPerT,
  currentCarbonKgPerT,
  carbonPriceUsdPerT = 48,
  verificationDiscountPct = 10
}) {
  const annualTonnes = project.annualOutputTonnes;
  const abatementKgPerT = Math.max(0, baselineCarbonKgPerT - currentCarbonKgPerT);
  const grossAbatementTonnesYr = (abatementKgPerT * annualTonnes) / 1000;
  const eligibleCreditsYr = grossAbatementTonnesYr * (1 - verificationDiscountPct / 100);
  const annualCreditRevenueUsd = eligibleCreditsYr * carbonPriceUsdPerT;

  // EU CBAM liability avoided if exporting 35% of output to EU markets
  const euExportShare = 0.35;
  const cbamBaselineExcess = Math.max(0, baselineCarbonKgPerT - project.cbamBenchmarkKgCo2PerT);
  const cbamCurrentExcess = Math.max(0, currentCarbonKgPerT - project.cbamBenchmarkKgCo2PerT);
  const cbamExposureAvoidedUsd =
    (((cbamBaselineExcess - cbamCurrentExcess) * annualTonnes * euExportShare) / 1000) * 75;

  const cashflow5Yr = [1, 2, 3, 4, 5].map((year) => {
    // 4% annual carbon price appreciation modeled
    const price = carbonPriceUsdPerT * (1 + 0.04 * (year - 1));
    const credits = eligibleCreditsYr * (1 + 0.02 * (year - 1));
    const creditRev = credits * price;
    const mrvAuditCost = year === 1 ? 145000 : 62000;
    const netUsd = creditRev + cbamExposureAvoidedUsd - mrvAuditCost;
    return {
      year: `Year ${year}`,
      carbonPrice: Number(price.toFixed(1)),
      creditsTonnes: Math.round(credits),
      creditRevenueUsd: Math.round(creditRev),
      cbamSavingsUsd: Math.round(cbamExposureAvoidedUsd),
      netCashflowUsd: Math.round(netUsd)
    };
  });

  const methodologies = [
    {
      id: 'vcs-am0030',
      registry: 'Verra VCS',
      code: 'AMS-III.AJ / VM0043',
      title: 'Recovery & Recycling of Secondary Aluminum / Copper Scrap',
      eligibility: currentCarbonKgPerT < baselineCarbonKgPerT * 0.85 ? 'Eligible' : 'Needs >15% Abatement',
      creditSharePct: 58
    },
    {
      id: 'gs-re-ppa',
      registry: 'Gold Standard',
      code: 'GS-TPDDTEC / RE-PPA',
      title: 'Dedicated Renewable Energy Grid Displacement for Smelting',
      eligibility: 'Eligible (Additionality Verified)',
      creditSharePct: 30
    },
    {
      id: 'eu-cbam',
      registry: 'EU CBAM Registry',
      code: 'Reg (EU) 2023/956',
      title: 'Embedded Emissions Certificate Reduction (Annex III)',
      eligibility: currentCarbonKgPerT <= project.cbamBenchmarkKgCo2PerT ? 'Below Benchmark (Zero Levy)' : 'Partial Relief',
      creditSharePct: 12
    }
  ];

  return {
    abatementKgPerT: Math.round(abatementKgPerT),
    grossAbatementTonnesYr: Math.round(grossAbatementTonnesYr),
    eligibleCreditsYr: Math.round(eligibleCreditsYr),
    annualCreditRevenueUsd: Math.round(annualCreditRevenueUsd),
    cbamExposureAvoidedUsd: Math.round(cbamExposureAvoidedUsd),
    fiveYearTotalNetUsd: cashflow5Yr.reduce((acc, y) => acc + y.netCashflowUsd, 0),
    cashflow5Yr,
    methodologies
  };
}
