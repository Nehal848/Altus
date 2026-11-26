import {
  escapeHtml,
  renderStageSankeySvg,
  renderTelemetrySvg
} from '../components/charts.js';

export function renderDashboardView(state) {
  const {
    project,
    lcaResult,
    virginResult,
    carbonFinance,
    annotatedTelemetry,
    telemetryLive,
    recommendations,
    flows
  } = state;

  const missingCount = flows.filter((f) => f.missing && !f.imputed).length;
  const carbonSavedPct = Math.round(
    ((virginResult.totals.carbonKg - lcaResult.totals.carbonKg) / Math.max(1, virginResult.totals.carbonKg)) * 100
  );
  const anomalyCount = annotatedTelemetry.filter((t) => t.isAnomaly).length;
  const topHotspot = lcaResult.hotspots[0];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Executive Sustainability & LCA Telemetry</h1>
        <p class="page-subtitle">
          ${escapeHtml(project.name)} · Functional Unit: <strong>${escapeHtml(project.functionalUnit)}</strong> · Boundary: <strong>${escapeHtml(lcaResult.boundary)}</strong>
        </p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" data-action="navigate" data-tab="scenarios">Compare Virgin vs. Recycled</button>
        ${missingCount > 0
          ? `<button class="btn btn-copper" data-action="run-imputation">AI Impute ${missingCount} Missing Flow(s)</button>`
          : `<button class="btn btn-primary" data-action="run-assessment">Run Deterministic LCA</button>`}
      </div>
    </div>

    ${missingCount > 0 ? `
      <div class="role-strip" style="background:#fffbeb;border-color:#fde68a;">
        <div>
          <strong>Data Completeness Alert (${lcaResult.dataCompletenessPct}%):</strong>
          ${missingCount} inventory flow(s) missing sensor/manifest readings. Current CI widened to
          <span class="mono">${lcaResult.totals.carbonCi[0].toLocaleString()}–${lcaResult.totals.carbonCi[1].toLocaleString()} kg CO₂e/t</span>.
        </div>
        <button class="btn btn-sm btn-copper" data-action="run-imputation">Auto-Estimate via XGBoost Imputer</button>
      </div>
    ` : ''}

    <!-- Hero KPI Strip -->
    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">
          <span>Carbon Footprint</span>
          <span class="pill ${carbonSavedPct > 15 ? 'emerald' : 'amber'}">${carbonSavedPct > 0 ? `-${carbonSavedPct}% vs Virgin` : 'Baseline'}</span>
        </div>
        <div class="kpi-value tabular-nums">${lcaResult.totals.carbonKg.toLocaleString()}<span class="kpi-unit">kg CO₂e/t</span></div>
        <div class="kpi-foot">
          <span>95% CI: ${lcaResult.totals.carbonCi[0].toLocaleString()}–${lcaResult.totals.carbonCi[1].toLocaleString()}</span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span>Energy Consumption</span>
          <span class="pill blue">${(lcaResult.totals.energyMj / 1000).toFixed(1)} GJ/t</span>
        </div>
        <div class="kpi-value tabular-nums">${lcaResult.totals.energyKwh.toLocaleString()}<span class="kpi-unit">kWh/t</span></div>
        <div class="kpi-foot">
          <span>Renewable Share: <strong>${lcaResult.scenario.renewableEnergyPct}%</strong></span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span>Water & Air Emissions</span>
          <span class="pill">${lcaResult.totals.airKg} kg SO₂/NOₓ</span>
        </div>
        <div class="kpi-value tabular-nums">${lcaResult.totals.waterL.toLocaleString()}<span class="kpi-unit">L/t</span></div>
        <div class="kpi-foot">
          <span>Waste: <strong>${lcaResult.totals.wasteKg.toLocaleString()} kg/t</strong></span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span>Circularity & Resource</span>
          <span class="pill emerald">${lcaResult.scenario.recycledScrapPct}% Scrap</span>
        </div>
        <div class="kpi-value tabular-nums">${lcaResult.totals.resourceSb}<span class="kpi-unit">kg Sb eq</span></div>
        <div class="kpi-foot">
          <span>Top Hotspot: <strong>${escapeHtml(topHotspot?.nodeId || 'smelter')}</strong></span>
        </div>
      </div>

      <div class="kpi-card">
        <div class="kpi-label">
          <span>Carbon Credit Opportunity</span>
          <span class="pill emerald">Verra / CBAM</span>
        </div>
        <div class="kpi-value tabular-nums">$${(carbonFinance.annualCreditRevenueUsd / 1_000_000).toFixed(2)}M<span class="kpi-unit">/yr</span></div>
        <div class="kpi-foot">
          <span class="delta-good">${carbonFinance.eligibleCreditsYr.toLocaleString()} tCO₂e eligible</span>
        </div>
      </div>
    </div>

    <!-- 5 Life Cycle Stages Pipeline -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Life Cycle Stages Breakdown (Layer 5: LCA Calculation Engine)</h2>
          <p class="card-subtitle">Cradle-to-gate & end-of-life circularity flows mapped across 5 metallurgy stages</p>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn btn-sm ${lcaResult.boundary === 'cradle-to-gate' ? 'btn-primary' : ''}" data-action="set-boundary" data-boundary="cradle-to-gate">Cradle-to-Gate</button>
          <button class="btn btn-sm ${lcaResult.boundary === 'cradle-to-cradle' ? 'btn-primary' : ''}" data-action="set-boundary" data-boundary="cradle-to-cradle">Cradle-to-Cradle</button>
        </div>
      </div>
      <div class="stage-pipeline">
        ${project.stages.map((st, idx) => {
          const val = Math.round(lcaResult.stageTotals[st.id]?.carbon || 0);
          const disabled = lcaResult.boundary === 'cradle-to-gate' && (st.id === 'use' || st.id === 'eol');
          return `
            <div class="stage-node" style="${disabled ? 'opacity:0.45;' : ''}">
              <div class="stage-node-title">${idx + 1}. ${escapeHtml(st.label)}</div>
              <div class="stage-node-val tabular-nums" style="color:${val < 0 ? 'var(--emerald-dark)' : 'var(--text-primary)'}">
                ${disabled ? 'Excluded' : `${val > 0 ? '+' : ''}${val.toLocaleString()} kg`}
              </div>
              <div class="stage-node-desc">${escapeHtml(st.desc)}</div>
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <!-- Sankey + Hotspot Ranking -->
    <div class="grid-12-7-5">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Interactive Carbon Flow & Stage Attribution</h2>
            <p class="card-subtitle">Hover any stream for deterministic kg CO₂e/t contribution (${escapeHtml(lcaResult.methodName)})</p>
          </div>
          <span class="pill emerald">${escapeHtml(lcaResult.factorDb)}</span>
        </div>
        ${renderStageSankeySvg(project, lcaResult)}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Emission & Energy Hotspots</h2>
            <p class="card-subtitle">Process nodes ranked by share of gross carbon footprint</p>
          </div>
          <button class="btn btn-sm" data-action="navigate" data-tab="ai">View AI Fixes</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:11px;">
          ${lcaResult.hotspots.slice(0, 5).map((h, i) => `
            <div>
              <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
                <span><strong>${i + 1}. ${escapeHtml(h.name)}</strong> <span class="mono" style="color:var(--text-muted)">(${escapeHtml(h.nodeId)})</span></span>
                <span class="tabular-nums"><strong>${h.contribPct}%</strong> · ${h.carbon.toLocaleString()} kg</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill ${h.contribPct > 30 ? 'copper' : ''}" style="width:${Math.min(100, Math.max(3, h.contribPct))}%"></div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    </div>

    <!-- Live SCADA Telemetry + Top Recommendations -->
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Real-Time SCADA Power & AI Anomaly Stream</h2>
            <p class="card-subtitle">Streaming via Kafka/MQTT · Isolation Forest detector (${anomalyCount} anomaly flagged)</p>
          </div>
          <button class="btn btn-sm" data-action="toggle-telemetry">${telemetryLive ? 'Pause Stream' : 'Resume Stream'}</button>
        </div>
        ${renderTelemetrySvg(annotatedTelemetry)}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Top AI Sustainability Recommendations</h2>
            <p class="card-subtitle">Hybrid domain rules + LambdaMART ROI ranking</p>
          </div>
          <button class="btn btn-sm" data-action="navigate" data-tab="ai">All ${recommendations.length} Actions</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:10px;">
          ${recommendations.slice(0, 3).map((rec) => `
            <div style="border:1px solid var(--border-hairline);border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
              <div>
                <div style="font-weight:700;font-size:13px;">${escapeHtml(rec.title)}</div>
                <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">
                  Abates <strong>${rec.annualCo2AbatedTonnes.toLocaleString()} tCO₂e/yr</strong> · Saves <strong>$${(rec.annualSavingsUsd / 1_000_000).toFixed(2)}M/yr</strong> · Payback ${rec.paybackYears} yrs
                </div>
              </div>
              <button class="btn btn-sm btn-primary" data-action="apply-recommendation" data-rec-id="${escapeHtml(rec.id)}">Simulate</button>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}
