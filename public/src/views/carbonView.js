import { escapeHtml, renderCashflowSvg } from '../components/charts.js';

export function renderCarbonView(state) {
  const { project, lcaResult, virginResult, carbonFinance, carbonPriceUsd, verificationDiscountPct } = state;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Carbon Credits, CBAM Exposure & ESG Finance</h1>
        <p class="page-subtitle">
          Module 8 — Baseline abatement vs. 100% Virgin production, methodology mapping & 5-year revenue cashflow
        </p>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn btn-primary" data-action="export-verification-package">Download Verification Package (JSON)</button>
      </div>
    </div>

    <!-- Carbon Finance KPIs -->
    <div class="kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));">
      <div class="kpi-card">
        <div class="kpi-label"><span>Gross Abatement</span><span class="pill emerald">${carbonFinance.abatementKgPerT} kg/t</span></div>
        <div class="kpi-value tabular-nums">${carbonFinance.grossAbatementTonnesYr.toLocaleString()}<span class="kpi-unit">tCO₂e/yr</span></div>
        <div class="kpi-foot"><span>Across ${project.annualOutputTonnes.toLocaleString()} t annual output</span></div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label"><span>Eligible Carbon Credits</span><span class="pill blue">-${verificationDiscountPct}% Buffer</span></div>
        <div class="kpi-value tabular-nums">${carbonFinance.eligibleCreditsYr.toLocaleString()}<span class="kpi-unit">tCO₂e/yr</span></div>
        <div class="kpi-foot"><span>Verra VCS + Gold Standard pool</span></div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label"><span>Annual Credit Revenue</span><span class="pill emerald">@ $${carbonPriceUsd}/t</span></div>
        <div class="kpi-value tabular-nums">$${(carbonFinance.annualCreditRevenueUsd / 1_000_000).toFixed(2)}M<span class="kpi-unit">/yr</span></div>
        <div class="kpi-foot"><span>CBAM relief: <strong>$${(carbonFinance.cbamExposureAvoidedUsd / 1_000_000).toFixed(2)}M/yr</strong></span></div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label"><span>5-Year Net Carbon Value</span><span class="pill emerald">After MRV</span></div>
        <div class="kpi-value tabular-nums">$${(carbonFinance.fiveYearTotalNetUsd / 1_000_000).toFixed(2)}M</div>
        <div class="kpi-foot"><span>4% annual carbon price escalation</span></div>
      </div>
    </div>

    <div class="grid-12-7-5">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">5-Year Carbon Credit & CBAM Cashflow Projection</h2>
            <p class="card-subtitle">Net revenue after third-party MRV & registry issuance costs</p>
          </div>
        </div>
        ${renderCashflowSvg(carbonFinance.cashflow5Yr)}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Market & Verification Assumptions</h2>
            <p class="card-subtitle">Adjust voluntary/compliance carbon pricing & buffer pool</p>
          </div>
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Carbon Credit Price ($ / tCO₂e)</span>
            <span class="mono">$${carbonPriceUsd}/t</span>
          </div>
          <input type="range" min="15" max="120" value="${carbonPriceUsd}" id="carbonPriceSlider" />
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Registry Buffer & Leakage Discount</span>
            <span class="mono">${verificationDiscountPct}%</span>
          </div>
          <input type="range" min="5" max="25" value="${verificationDiscountPct}" id="discountSlider" />
        </div>

        <div style="margin-top:12px;padding:11px;background:var(--bg-subtle);border-radius:8px;font-size:12px;">
          <div><strong>Baseline (100% Virgin):</strong> ${virginResult.totals.carbonKg.toLocaleString()} kg CO₂e/t</div>
          <div style="margin-top:4px;"><strong>Active Scenario:</strong> ${lcaResult.totals.carbonKg.toLocaleString()} kg CO₂e/t</div>
          <div style="margin-top:4px;"><strong>EU CBAM Benchmark:</strong> ${project.cbamBenchmarkKgCo2PerT.toLocaleString()} kg CO₂e/t</div>
        </div>
      </div>
    </div>

    <!-- Registry Methodology Mapper -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Carbon Credit Methodology & Registry Mapper</h2>
          <p class="card-subtitle">Automated mapping of metallurgical reductions to Verra VCS, Gold Standard & EU CBAM</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Registry</th>
              <th>Methodology Code</th>
              <th>Eligible Activity Description</th>
              <th>Status</th>
              <th>Credit Allocation</th>
            </tr>
          </thead>
          <tbody>
            ${carbonFinance.methodologies.map((m) => `
              <tr>
                <td><strong>${escapeHtml(m.registry)}</strong></td>
                <td class="mono">${escapeHtml(m.code)}</td>
                <td>${escapeHtml(m.title)}</td>
                <td><span class="pill ${m.eligibility.includes('Eligible') || m.eligibility.includes('Below') ? 'emerald' : 'amber'}">${escapeHtml(m.eligibility)}</span></td>
                <td class="tabular-nums"><strong>${m.creditSharePct}%</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
