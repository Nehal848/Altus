import { escapeHtml } from '../components/charts.js';

export function renderReportsView(state) {
  const { project, lcaResult, virginResult, carbonFinance, auditLogs, currentRole } = state;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">ISO 14040/14044 Reports, Provenance & Audit Trail</h1>
        <p class="page-subtitle">
          Compliance reporting templates, immutable S3 input snapshots, model versioning & role-based verification exports
        </p>
      </div>
      <div class="no-print" style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" data-action="export-csv">Export LCI & Results (CSV)</button>
        <button class="btn" data-action="export-json">Export Assessment Payload (JSON)</button>
        <button class="btn btn-primary" data-action="print-report">Print / Save ISO PDF Report</button>
      </div>
    </div>

    <!-- Printable ISO 14040 Summary Sheet -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">ISO 14040 / 14044 Compliant Assessment Summary</h2>
          <p class="card-subtitle">Generated for ${escapeHtml(currentRole.label)} · Assessment ID: <span class="mono">${escapeHtml(lcaResult.assessmentId)}</span></p>
        </div>
        <span class="pill emerald">ISO 14040/44 Ready</span>
      </div>

      <div class="grid-3" style="margin-bottom:14px;">
        <div style="background:var(--bg-subtle);padding:11px;border-radius:8px;font-size:12px;">
          <div style="color:var(--text-muted);font-weight:700;">GOAL & SCOPE</div>
          <div style="margin-top:4px;"><strong>Plant:</strong> ${escapeHtml(project.name)}</div>
          <div><strong>Functional Unit:</strong> ${escapeHtml(project.functionalUnit)}</div>
          <div><strong>System Boundary:</strong> ${escapeHtml(lcaResult.boundary)}</div>
        </div>
        <div style="background:var(--bg-subtle);padding:11px;border-radius:8px;font-size:12px;">
          <div style="color:var(--text-muted);font-weight:700;">LCIA & FACTORS</div>
          <div style="margin-top:4px;"><strong>Method:</strong> ${escapeHtml(lcaResult.methodName)}</div>
          <div><strong>Factor DB:</strong> ${escapeHtml(lcaResult.factorDb)}</div>
          <div><strong>Completeness:</strong> ${lcaResult.dataCompletenessPct}% metered/imputed</div>
        </div>
        <div style="background:var(--bg-subtle);padding:11px;border-radius:8px;font-size:12px;">
          <div style="color:var(--text-muted);font-weight:700;">PROVENANCE & MODELS</div>
          <div class="mono" style="font-size:11px;margin-top:4px;word-break:break-all;">${escapeHtml(lcaResult.provenance.inputsSnapshot)}</div>
          <div style="margin-top:3px;"><strong>Models:</strong> imputer ${escapeHtml(lcaResult.provenance.modelVersions.imputer)}, predictor ${escapeHtml(lcaResult.provenance.modelVersions.predictor)}</div>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Impact Category</th>
              <th>Active Result</th>
              <th>100% Virgin Baseline</th>
              <th>Variance vs. Virgin</th>
              <th>Unit</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>Global Warming Potential (GWP100)</strong></td>
              <td class="tabular-nums"><strong>${lcaResult.totals.carbonKg.toLocaleString()}</strong></td>
              <td class="tabular-nums">${virginResult.totals.carbonKg.toLocaleString()}</td>
              <td class="delta-good">-${Math.round(((virginResult.totals.carbonKg - lcaResult.totals.carbonKg) / virginResult.totals.carbonKg) * 100)}%</td>
              <td>kg CO₂e / t</td>
            </tr>
            <tr>
              <td><strong>Cumulative Energy Demand</strong></td>
              <td class="tabular-nums"><strong>${lcaResult.totals.energyKwh.toLocaleString()}</strong></td>
              <td class="tabular-nums">${virginResult.totals.energyKwh.toLocaleString()}</td>
              <td class="delta-good">-${Math.round(((virginResult.totals.energyKwh - lcaResult.totals.energyKwh) / virginResult.totals.energyKwh) * 100)}%</td>
              <td>kWh / t (${lcaResult.totals.energyMj.toLocaleString()} MJ)</td>
            </tr>
            <tr>
              <td><strong>Water Consumption</strong></td>
              <td class="tabular-nums"><strong>${lcaResult.totals.waterL.toLocaleString()}</strong></td>
              <td class="tabular-nums">${virginResult.totals.waterL.toLocaleString()}</td>
              <td class="delta-good">-${Math.round(((virginResult.totals.waterL - lcaResult.totals.waterL) / virginResult.totals.waterL) * 100)}%</td>
              <td>Litres / t</td>
            </tr>
            <tr>
              <td><strong>Criteria Air Emissions (SO₂, NOₓ, PM)</strong></td>
              <td class="tabular-nums"><strong>${lcaResult.totals.airKg}</strong></td>
              <td class="tabular-nums">${virginResult.totals.airKg}</td>
              <td class="delta-good">-${Math.round(((virginResult.totals.airKg - lcaResult.totals.airKg) / virginResult.totals.airKg) * 100)}%</td>
              <td>kg eq / t</td>
            </tr>
            <tr>
              <td><strong>Solid Waste (Red Mud / Slag / Tailings)</strong></td>
              <td class="tabular-nums"><strong>${lcaResult.totals.wasteKg.toLocaleString()}</strong></td>
              <td class="tabular-nums">${virginResult.totals.wasteKg.toLocaleString()}</td>
              <td class="delta-good">-${Math.round(((virginResult.totals.wasteKg - lcaResult.totals.wasteKg) / virginResult.totals.wasteKg) * 100)}%</td>
              <td>kg / t</td>
            </tr>
            <tr>
              <td><strong>Abiotic Resource Depletion</strong></td>
              <td class="tabular-nums"><strong>${lcaResult.totals.resourceSb}</strong></td>
              <td class="tabular-nums">${virginResult.totals.resourceSb}</td>
              <td class="delta-good">-${Math.round(((virginResult.totals.resourceSb - lcaResult.totals.resourceSb) / Math.max(1, virginResult.totals.resourceSb)) * 100)}%</td>
              <td>kg Sb eq / t</td>
            </tr>
            <tr>
              <td><strong>Annual Eligible Carbon Credits</strong></td>
              <td class="tabular-nums"><strong>${carbonFinance.eligibleCreditsYr.toLocaleString()}</strong></td>
              <td class="tabular-nums">0</td>
              <td class="delta-good">+$${(carbonFinance.annualCreditRevenueUsd / 1_000_000).toFixed(2)}M/yr</td>
              <td>tCO₂e / yr</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Audit Trail -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Immutable Governance & Audit Trail (Layer 6: Audit Logs DB)</h2>
          <p class="card-subtitle">Tracks every dataset ingestion, AI imputation, scenario run, and user role action</p>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Role / Actor</th>
              <th>Action</th>
              <th>Version / Provenance</th>
            </tr>
          </thead>
          <tbody>
            ${auditLogs.map((log) => `
              <tr>
                <td class="mono">${escapeHtml(log.timestamp)}</td>
                <td><strong>${escapeHtml(log.actor)}</strong></td>
                <td>${escapeHtml(log.action)}</td>
                <td class="mono" style="font-size:11.5px;color:var(--text-secondary);">${escapeHtml(log.detail)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
