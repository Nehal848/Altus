import { escapeHtml } from '../components/charts.js';
import { DATA_CONNECTORS, SAMPLE_CSV_TEMPLATE } from '../data/metalProjects.js';

export function renderIngestionView(state) {
  const { project, flows, lcaResult, unitMode, lastUploadSummary } = state;
  const missingCount = flows.filter((f) => f.missing && !f.imputed).length;
  const imputedCount = flows.filter((f) => f.imputed).length;

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">Data Ingestion, ETL Validation & AI Imputation</h1>
        <p class="page-subtitle">
          Layers 1, 3 & 4 — External Connectors (ERP/MES/SCADA), CSV/Manual Forms, Unit Conversion & Missing Data Estimation
        </p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="btn" data-action="toggle-unit-mode">Units: ${unitMode === 'standard' ? 'Standard (t, kWh, L)' : 'Converted (kg, MJ, m³)'}</button>
        <button class="btn" data-action="download-csv-template">Download Sample CSV</button>
        <button class="btn btn-primary" data-action="run-imputation">Run AI Imputation (${missingCount} missing)</button>
      </div>
    </div>

    <!-- External Connectors Grid -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">External Systems & Connectors (Layer 1)</h2>
          <p class="card-subtitle">Adapter status for SCADA MQTT/OPC-UA, SAP OData, MES Lab & Ecoinvent 4.1 APIs</p>
        </div>
        <span class="pill emerald">TLS 1.3 / OAuth2 Active</span>
      </div>
      <div class="grid-2">
        ${DATA_CONNECTORS.map((c) => `
          <div style="border:1px solid var(--border-hairline);border-radius:9px;padding:12px;display:flex;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;">
                <strong style="font-size:13px;">${escapeHtml(c.name)}</strong>
                <span class="pill ${c.status === 'connected' ? 'emerald' : 'amber'}">${c.status === 'connected' ? 'Connected' : 'High Latency'}</span>
              </div>
              <div class="mono" style="font-size:11px;color:var(--text-muted);margin-top:4px;">${escapeHtml(c.protocol)} · ${escapeHtml(c.endpoint)}</div>
              <div style="font-size:11.5px;color:var(--text-secondary);margin-top:3px;">
                ${c.recordsPerMin} rec/min · ${c.latencyMs} ms · Last sync: ${escapeHtml(c.lastSync)}
              </div>
            </div>
            <button class="btn btn-sm" data-action="sync-connector" data-connector="${escapeHtml(c.id)}">Sync Now</button>
          </div>
        `).join('')}
      </div>
    </div>

    <!-- File Upload + Manual Entry -->
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Excel / CSV Batch Ingestion (ETL Pipeline)</h2>
            <p class="card-subtitle">Upload plant LCI CSV to validate schema, convert units, and flag missing fields</p>
          </div>
        </div>
        <label class="dropzone" style="display:block;">
          <input type="file" accept=".csv,.txt" id="csvFileInput" style="display:none;" />
          <div style="font-weight:700;font-size:13.5px;">Click to upload LCI CSV file</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px;">
            Columns: <span class="mono">node_id, stage, category, flow_name, quantity, unit, source</span>
          </div>
          <div style="margin-top:10px;display:flex;justify-content:center;gap:8px;">
            <button type="button" class="btn btn-sm" data-action="load-sample-csv">Load Sample CSV into ETL</button>
          </div>
        </label>
        ${lastUploadSummary ? `
          <div style="margin-top:10px;padding:9px 11px;background:var(--emerald-soft);border:1px solid #a7f3d0;border-radius:7px;font-size:12px;">
            ${escapeHtml(lastUploadSummary)}
          </div>
        ` : ''}
      </div>

      <div class="card">
        <div class="card-header">
          <div>
            <h2 class="card-title">Manual Process Flow Entry (Web Form)</h2>
            <p class="card-subtitle">Add raw material, energy, water, or scrap flows directly into normalized Postgres</p>
          </div>
        </div>
        <form id="manualFlowForm" style="display:grid;grid-template-columns:1fr 1fr;gap:9px;">
          <input type="text" name="name" placeholder="Flow name (e.g. Lime Flux)" required />
          <select name="stage">
            ${project.stages.map((s) => `<option value="${escapeHtml(s.id)}">${escapeHtml(s.label)}</option>`).join('')}
          </select>
          <input type="number" step="any" name="quantity" placeholder="Quantity (blank = missing)" />
          <input type="text" name="unit" value="t/t metal" placeholder="Unit (e.g. kWh/t)" required />
          <input type="text" name="nodeId" placeholder="Process node (e.g. kiln-2)" value="smelter-aux-1" />
          <button type="submit" class="btn btn-primary">Validate & Ingest Flow</button>
        </form>
      </div>
    </div>

    <!-- Normalized Inventory Table -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Normalized LCI Flow Table & AI Missing Data Status</h2>
          <p class="card-subtitle">
            Completeness: <strong>${lcaResult.dataCompletenessPct}%</strong> · Missing: <strong>${missingCount}</strong> · AI-Imputed: <strong>${imputedCount}</strong>
          </p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm" data-action="simulate-missing">Simulate Sensor Dropout</button>
          <button class="btn btn-sm btn-primary" data-action="run-imputation">Impute Missing</button>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Process Node</th>
              <th>Stage</th>
              <th>Flow Name</th>
              <th>Quantity</th>
              <th>Unit</th>
              <th>Source</th>
              <th>Validation / AI Status</th>
              <th>Carbon Factor</th>
            </tr>
          </thead>
          <tbody>
            ${flows.map((f) => {
              const converted = unitMode === 'converted' && f.conversionFactor
                ? Number((Number(f.quantity || 0) * f.conversionFactor).toFixed(2))
                : f.quantity;
              const displayUnit = unitMode === 'converted' && f.alternateUnit ? f.alternateUnit : f.unit;
              const rowClass = f.missing ? 'row-missing' : f.imputed ? 'row-imputed' : '';

              return `
                <tr class="${rowClass}">
                  <td class="mono">${escapeHtml(f.nodeId)}</td>
                  <td>${escapeHtml(f.stage)}</td>
                  <td><strong>${escapeHtml(f.name)}</strong><div style="font-size:11px;color:var(--text-muted)">${escapeHtml(f.category)}</div></td>
                  <td class="tabular-nums">
                    ${f.missing
                      ? '<span style="color:var(--copper);font-weight:700;">MISSING</span>'
                      : `<strong>${Number(converted).toLocaleString()}</strong>${f.stdDev ? `<div style="font-size:10.5px;color:var(--text-muted)">± ${f.stdDev}</div>` : ''}`}
                  </td>
                  <td>${escapeHtml(displayUnit)}</td>
                  <td>${escapeHtml(f.source)}</td>
                  <td>
                    ${f.missing
                      ? `<span class="pill amber">Needs Imputation</span>`
                      : f.imputed
                        ? `<span class="pill emerald">AI Imputed (${Math.round(f.confidence * 100)}% CI)</span>`
                        : `<span class="pill blue">Verified (${Math.round(f.confidence * 100)}%)</span>`}
                  </td>
                  <td class="tabular-nums">${f.efCarbon} kg CO₂e</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export { SAMPLE_CSV_TEMPLATE };
