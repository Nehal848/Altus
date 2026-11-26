import { escapeHtml } from '../components/charts.js';
import { ML_MODELS } from '../data/metalProjects.js';

export function renderAiLayerView(state) {
  const {
    project,
    flows,
    recommendations,
    approvedRecs,
    annotatedTelemetry,
    retrainingNote
  } = state;

  const imputedFlows = flows.filter((f) => f.imputed || f.missing);
  const anomalies = annotatedTelemetry.filter((t) => t.isAnomaly);

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">AI / ML Intelligence Engine & Model Ops</h1>
        <p class="page-subtitle">
          Layer 4 — Missing Data Estimation (SHAP), Anomaly Detection, Hybrid Recommendation Ranker & MLflow Registry
        </p>
      </div>
      <div style="display:flex;gap:8px;">
        <button class="btn" data-action="retrain-models">Trigger Canary Retrain</button>
        <button class="btn btn-primary" data-action="run-imputation">Run Imputation Pipeline</button>
      </div>
    </div>

    ${retrainingNote ? `
      <div class="role-strip">
        <div><strong>MLOps Pipeline:</strong> ${escapeHtml(retrainingNote)}</div>
      </div>
    ` : ''}

    <!-- Model Registry Cards -->
    <div class="grid-2">
      ${ML_MODELS.map((m) => `
        <div class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">${escapeHtml(m.name)}</h2>
              <p class="card-subtitle">${escapeHtml(m.algorithm)} · <span class="mono">${escapeHtml(m.version)}</span></p>
            </div>
            <span class="pill ${m.driftStatus.includes('Watch') ? 'amber' : 'emerald'}">${escapeHtml(m.driftStatus)}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;background:var(--bg-subtle);padding:10px;border-radius:8px;font-size:12px;">
            <div><span style="color:var(--text-muted)">${escapeHtml(m.metricLabel)}</span><div style="font-weight:800;font-size:15px;">${escapeHtml(m.metricValue)}</div></div>
            <div><span style="color:var(--text-muted)">Error / Rate</span><div style="font-weight:800;font-size:15px;">${escapeHtml(m.mape)}</div></div>
            <div><span style="color:var(--text-muted)">Last Trained</span><div style="font-weight:700;">${escapeHtml(m.lastTrained)}</div></div>
          </div>
        </div>
      `).join('')}
    </div>

    <!-- SHAP Explainability + Anomaly Log -->
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">SHAP Feature Explanations (Imputed Flows)</h2>
            <p class="card-subtitle">Transparent attribution for estimated missing inventory flows</p>
          </div>
        </div>
        ${imputedFlows.length === 0 ? `
          <div style="color:var(--text-muted);font-size:12.5px;">All flows were directly metered. Simulate a sensor dropout in Data Ingestion to test SHAP imputation.</div>
        ` : imputedFlows.map((f) => `
          <div style="border:1px solid var(--border-hairline);border-radius:8px;padding:11px;margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
              <strong>${escapeHtml(f.name)}</strong>
              <span class="pill ${f.imputed ? 'emerald' : 'amber'}">
                ${f.imputed ? `Predicted: ${f.quantity} ± ${f.stdDev} ${escapeHtml(f.unit)}` : 'Pending Imputation'}
              </span>
            </div>
            ${(f.shapFactors || []).map((sf) => `
              <div style="margin-bottom:5px;">
                <div style="display:flex;justify-content:space-between;font-size:11.5px;">
                  <span>${escapeHtml(sf.feature)}</span>
                  <span class="mono">${sf.direction}${sf.impactPct}%</span>
                </div>
                <div class="bar-track" style="height:6px;">
                  <div class="bar-fill ${sf.direction === '+' ? 'copper' : 'blue'}" style="width:${sf.impactPct}%"></div>
                </div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Pattern Recognition & Anomaly Detection</h2>
            <p class="card-subtitle">Isolation Forest flags on ${escapeHtml(project.metal)} potline & scrubber telemetry</p>
          </div>
          <span class="pill ${anomalies.length > 0 ? 'red' : 'emerald'}">${anomalies.length} Active Alert(s)</span>
        </div>
        ${anomalies.length === 0 ? `
          <div style="padding:14px;background:var(--emerald-soft);border-radius:8px;font-size:12.5px;">
            All streaming telemetry windows within ±1.75σ normal operating envelope.
          </div>
        ` : `
          <div style="display:flex;flex-direction:column;gap:9px;">
            ${anomalies.map((a) => `
              <div style="border-left:4px solid var(--red);background:var(--red-soft);padding:10px 12px;border-radius:6px;">
                <div style="display:flex;justify-content:space-between;font-weight:700;font-size:12.5px;">
                  <span>${escapeHtml(a.time)} · Potline Energy Excursion</span>
                  <span class="mono">z = ${a.zScore}</span>
                </div>
                <div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">
                  Measured <strong>${a.powerKwh.toLocaleString()} kWh/t</strong> (${a.pfcSpike ? 'Elevated anode effect PFC voltage detected' : 'Thermal load spike'}).
                  Recommended check: alumina point-feeder interval.
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    </div>

    <!-- Prioritized Recommendations Engine -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Hybrid Sustainability Recommendation Engine</h2>
          <p class="card-subtitle">Ranked by annual CO₂e abatement, CAPEX payback & model confidence</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Intervention & AI Rationale</th>
              <th>Category</th>
              <th>Annual CO₂e Abated</th>
              <th>CAPEX / Annual Savings</th>
              <th>Payback</th>
              <th>Confidence</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${recommendations.map((rec) => {
              const isApproved = approvedRecs.includes(rec.id);
              return `
                <tr>
                  <td>
                    <strong>${escapeHtml(rec.title)}</strong>
                    <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px;">${escapeHtml(rec.aiReason)}</div>
                  </td>
                  <td><span class="pill">${escapeHtml(rec.category)}</span></td>
                  <td class="tabular-nums"><strong>${rec.annualCo2AbatedTonnes.toLocaleString()}</strong> t/yr</td>
                  <td class="tabular-nums">
                    $${(rec.capexUsd / 1_000_000).toFixed(1)}M CAPEX
                    <div style="font-size:11px;color:var(--emerald-dark);font-weight:700;">+$${(rec.annualSavingsUsd / 1_000_000).toFixed(2)}M/yr OPEX</div>
                  </td>
                  <td class="tabular-nums">${rec.paybackYears} yrs</td>
                  <td class="tabular-nums">${Math.round(rec.confidence * 100)}%</td>
                  <td>
                    <div style="display:flex;gap:6px;">
                      <button class="btn btn-sm btn-primary" data-action="apply-recommendation" data-rec-id="${escapeHtml(rec.id)}">Simulate</button>
                      <button class="btn btn-sm" data-action="toggle-approve-rec" data-rec-id="${escapeHtml(rec.id)}">${isApproved ? 'Approved ✓' : 'Approve'}</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
