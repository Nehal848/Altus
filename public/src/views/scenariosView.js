import {
  escapeHtml,
  renderParetoSvg,
  renderScenarioComparisonSvg
} from '../components/charts.js';

export function renderScenariosView(state) {
  const { project, scenario, scenariosComparison, scenarioMetric } = state;
  const virgin = scenariosComparison.find((s) => s.key === 'virgin');
  const current = scenariosComparison.find((s) => s.key === 'current');
  const recycled = scenariosComparison.find((s) => s.key === 'recycled');
  const optimized = scenariosComparison.find((s) => s.key === 'optimized');

  const deltaVsVirgin = Math.round(
    ((virgin.result.totals.carbonKg - current.result.totals.carbonKg) / Math.max(1, virgin.result.totals.carbonKg)) * 100
  );

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Scenario Simulator & Multi-Objective Optimizer</h1>
        <p class="page-subtitle">
          Compare Virgin vs. Recycled vs. AI-Optimized pathways across all 6 LCA impact categories & unit production cost
        </p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" data-action="reset-scenario">Reset to Plant Baseline</button>
        <button class="btn btn-primary" data-action="apply-ai-optimal">Load AI-Optimized Net-Zero Config</button>
      </div>
    </div>

    <div class="grid-12-7-5">
      <!-- Interactive Parameter Levers -->
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">What-If Decarbonization Levers (Current Config)</h2>
            <p class="card-subtitle">Real-time deterministic recalculation: <strong>${deltaVsVirgin}% CO₂e reduction</strong> vs. 100% Virgin baseline</p>
          </div>
          <span class="pill emerald">${current.result.totals.carbonKg.toLocaleString()} kg CO₂e/t</span>
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Recycled Scrap Feed Ratio</span>
            <span class="mono">${scenario.recycledScrapPct}%</span>
          </div>
          <input type="range" min="0" max="90" value="${scenario.recycledScrapPct}" data-scenario-key="recycledScrapPct" />
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Renewable Electricity Grid / PPA Share</span>
            <span class="mono">${scenario.renewableEnergyPct}%</span>
          </div>
          <input type="range" min="0" max="100" value="${scenario.renewableEnergyPct}" data-scenario-key="renewableEnergyPct" />
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Inert Anode / Zero-Carbon Reductant Adoption</span>
            <span class="mono">${scenario.inertAnodePct || 0}%</span>
          </div>
          <input type="range" min="0" max="100" value="${scenario.inertAnodePct || 0}" data-scenario-key="inertAnodePct" />
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Off-Gas Waste Heat Recovery</span>
            <span class="mono">${scenario.wasteHeatRecoveryPct || 0}%</span>
          </div>
          <input type="range" min="0" max="55" value="${scenario.wasteHeatRecoveryPct || 0}" data-scenario-key="wasteHeatRecoveryPct" />
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Electrified Rail Freight Share</span>
            <span class="mono">${scenario.transportRailPct || 35}%</span>
          </div>
          <input type="range" min="0" max="100" value="${scenario.transportRailPct || 35}" data-scenario-key="transportRailPct" />
        </div>

        <div class="slider-row">
          <div class="slider-head">
            <span>Smelter AI Voltage & Potline Efficiency Gain</span>
            <span class="mono">${scenario.smelterEfficiencyGainPct || 0}%</span>
          </div>
          <input type="range" min="0" max="18" value="${scenario.smelterEfficiencyGainPct || 0}" data-scenario-key="smelterEfficiencyGainPct" />
        </div>
      </div>

      <!-- Comparison Charts -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Virgin vs. Recycled vs. Optimized</h2>
              <p class="card-subtitle">Select any impact category to compare across pathways</p>
            </div>
            <select id="scenarioMetricSelect">
              <option value="carbonKg" ${scenarioMetric === 'carbonKg' ? 'selected' : ''}>Carbon (kg CO₂e/t)</option>
              <option value="energyKwh" ${scenarioMetric === 'energyKwh' ? 'selected' : ''}>Energy (kWh/t)</option>
              <option value="waterL" ${scenarioMetric === 'waterL' ? 'selected' : ''}>Water (L/t)</option>
              <option value="wasteKg" ${scenarioMetric === 'wasteKg' ? 'selected' : ''}>Waste (kg/t)</option>
              <option value="airKg" ${scenarioMetric === 'airKg' ? 'selected' : ''}>Air Emissions (kg/t)</option>
            </select>
          </div>
          ${renderScenarioComparisonSvg(scenariosComparison, scenarioMetric)}
        </div>

        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Cost vs. Emissions Pareto Trade-Off</h2>
              <p class="card-subtitle">NSGA-II multi-objective frontier for ${escapeHtml(project.metal)}</p>
            </div>
          </div>
          ${renderParetoSvg(scenariosComparison)}
        </div>
      </div>
    </div>

    <!-- Detailed Matrix Table -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">6-Impact Matrix Comparison Table</h2>
          <p class="card-subtitle">Side-by-side LCIA outputs per metric ton of ${escapeHtml(project.metal)}</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Scenario Pathway</th>
              <th>Carbon Footprint</th>
              <th>Energy Consumption</th>
              <th>Water Consumption</th>
              <th>Air Emissions</th>
              <th>Waste Generation</th>
              <th>Resource Depletion</th>
              <th>Est. Unit Cost</th>
            </tr>
          </thead>
          <tbody>
            ${[virgin, current, recycled, optimized].map((s) => `
              <tr>
                <td>
                  <span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${s.color};margin-right:6px;"></span>
                  <strong>${escapeHtml(s.label)}</strong>
                  <div style="font-size:11px;color:var(--text-muted)">${s.result.scenario.recycledScrapPct}% scrap · ${s.result.scenario.renewableEnergyPct}% clean power</div>
                </td>
                <td class="tabular-nums"><strong>${s.result.totals.carbonKg.toLocaleString()}</strong> kg CO₂e</td>
                <td class="tabular-nums">${s.result.totals.energyKwh.toLocaleString()} kWh</td>
                <td class="tabular-nums">${s.result.totals.waterL.toLocaleString()} L</td>
                <td class="tabular-nums">${s.result.totals.airKg} kg</td>
                <td class="tabular-nums">${s.result.totals.wasteKg.toLocaleString()} kg</td>
                <td class="tabular-nums">${s.result.totals.resourceSb} kg Sb eq</td>
                <td class="tabular-nums"><strong>$${s.result.costPerTonne.toLocaleString()}</strong>/t</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
