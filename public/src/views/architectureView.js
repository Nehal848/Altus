import { escapeHtml } from '../components/charts.js';

export function renderArchitectureView(state) {
  const { project, lcaResult, activeApiEndpoint } = state;

  const endpoints = [
    {
      id: 'assess',
      method: 'POST',
      path: `/api/v1/projects/${project.id}/assess`,
      desc: 'Run deterministic LCA calculation with AI-imputed missing flows',
      payload: {
        assessment_id: lcaResult.assessmentId,
        project_id: lcaResult.projectId,
        timestamp: lcaResult.timestamp,
        impact_factors_version: lcaResult.factorDb,
        method: lcaResult.methodName,
        boundary: lcaResult.boundary,
        results: {
          GWP: { value: lcaResult.totals.carbonKg, unit: 'kgCO2e', ci: lcaResult.totals.carbonCi },
          Energy: { value: lcaResult.totals.energyMj, unit: 'MJ' },
          Water: { value: lcaResult.totals.waterL, unit: 'L' }
        },
        hotspots: lcaResult.hotspots.slice(0, 3).map((h) => ({ node_id: h.nodeId, contrib_pct: h.contribPct })),
        provenance: lcaResult.provenance
      }
    },
    {
      id: 'simulate',
      method: 'POST',
      path: `/api/v1/assessments/${lcaResult.assessmentId}/simulate`,
      desc: 'Execute Virgin vs Recycled what-if scenario comparator',
      payload: {
        scenario: lcaResult.scenario,
        estimated_cost_per_tonne_usd: lcaResult.costPerTonne,
        stage_carbon_breakdown_kg: Object.fromEntries(
          Object.entries(lcaResult.stageTotals).map(([k, v]) => [k, Math.round(v.carbon)])
        )
      }
    },
    {
      id: 'recommendations',
      method: 'GET',
      path: `/api/v1/recommendations/${lcaResult.assessmentId}`,
      desc: 'Return hybrid rule + ML-ranked sustainability actions & ROI',
      payload: state.recommendations.slice(0, 3).map((r) => ({
        id: r.id,
        title: r.title,
        annual_co2_abated_t: r.annualCo2AbatedTonnes,
        annual_savings_usd: r.annualSavingsUsd,
        payback_years: r.paybackYears,
        confidence: r.confidence
      }))
    }
  ];

  const selectedEp = endpoints.find((e) => e.id === activeApiEndpoint) || endpoints[0];

  const layers = [
    {
      num: '1. Users & Data Sources',
      badge: 'Inputs & Connectors',
      chips: ['Sustainability Analysts', 'Plant Operators', 'Decision Makers', 'Auditors', 'Manual Web Forms', 'Excel/CSV Upload', 'IoT / SCADA MQTT', 'SAP ERP OData', 'MES OPC-UA', 'Ecoinvent / GaBi']
    },
    {
      num: '2. Frontend (Presentation Layer)',
      badge: 'Active UI',
      chips: ['Executive Dashboard', 'Data Input Forms', 'File Upload ETL', 'Scenario Manager', 'ISO Reports', 'Role-Based Auth', 'WebSocket Live Stream']
    },
    {
      num: '3. Backend / Application Layer',
      badge: 'FastAPI + Orchestrator',
      chips: ['API Gateway', 'Input Validation (Pydantic)', 'Data Preprocessing', 'Unit Conversion', 'Data Enrichment', 'Workflow Manager', 'Calculation Orchestrator', 'Report Generator']
    },
    {
      num: '4. AI / ML Layer (Intelligence Engine)',
      badge: 'MLflow + Serving',
      chips: ['Missing Data Estimation (XGBoost)', 'Pattern Recognition', 'Impact Prediction', 'Anomaly Detection (Isolation Forest)', 'Recommendation Ranker', 'SHAP Explanations']
    },
    {
      num: '5. LCA Engine (Calculation Layer)',
      badge: 'Deterministic Core',
      chips: ['Extraction -> Transport -> Processing -> Use -> EoL', 'Carbon Footprint (kg CO₂e)', 'Energy (kWh/MJ)', 'Water (L)', 'Air (SO₂/NOₓ/PM)', 'Waste (kg)', 'Resource (kg Sb eq)', 'ReCiPe / IPCC / CML / TRACI']
    },
    {
      num: '6. Database Layer (Data Management)',
      badge: 'Postgres + TSDB + S3',
      chips: ['User & Role Data', 'Industrial Inventory', 'TimescaleDB Sensor Stream', 'Emission Factors DB', 'LCA Results DB', 'AI Model Registry & Logs', 'Audit Trail & S3 Snapshots']
    },
    {
      num: '7. External Data & Knowledge Bases',
      badge: 'Reference Feeds',
      chips: ['Ecoinvent 4.1', 'GaBi / ELCD', 'Government / EU CBAM', 'Industry Benchmarks', 'ISO 14040/44', 'GHG Protocol & IPCC']
    },
    {
      num: '8. Output & Visualization Layer',
      badge: 'Decision Outputs',
      chips: ['Real-time KPIs & Sankey', 'Virgin vs Recycled Comparator', 'Hotspot Pareto', 'AI Recommendations', 'Carbon Credit & Finance', 'PDF/CSV/JSON Exports', 'Alerts & Notifications']
    }
  ];

  return `
    <div class="page-header">
      <div>
        <h1 class="page-title">System Architecture Blueprint & Live API Contracts</h1>
        <p class="page-subtitle">
          End-to-end 8-layer production architecture mapped directly to live interactive modules in this platform
        </p>
      </div>
      <span class="pill emerald">Gateway Healthy · 99.9% SLA Topology</span>
    </div>

    <div class="grid-2">
      ${layers.map((layer) => `
        <div class="arch-layer">
          <div class="arch-layer-title">
            <span>${escapeHtml(layer.num)}</span>
            <span class="pill blue">${escapeHtml(layer.badge)}</span>
          </div>
          <div class="arch-chips">
            ${layer.chips.map((c) => `<span class="arch-chip">${escapeHtml(c)}</span>`).join('')}
          </div>
        </div>
      `).join('')}
    </div>

    <!-- Live API Contract Inspector -->
    <div class="card">
      <div class="card-header">
        <div>
          <h2 class="card-title">Live Backend API Contract Inspector (FastAPI Endpoints)</h2>
          <p class="card-subtitle">Inspect real-time JSON responses generated from the active project & scenario state</p>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${endpoints.map((ep) => `
            <button class="btn btn-sm ${ep.id === selectedEp.id ? 'btn-primary' : ''}" data-action="select-api" data-api="${ep.id}">
              ${ep.method} ${ep.id}
            </button>
          `).join('')}
        </div>
      </div>

      <div style="margin-bottom:10px;display:flex;align-items:center;gap:10px;">
        <span class="pill emerald mono">${selectedEp.method}</span>
        <span class="mono" style="font-weight:700;">${escapeHtml(selectedEp.path)}</span>
        <span style="color:var(--text-secondary);font-size:12px;">— ${escapeHtml(selectedEp.desc)}</span>
      </div>

      <pre class="mono" style="background:#0f172a;color:#e2e8f0;padding:14px;border-radius:9px;overflow-x:auto;font-size:12px;line-height:1.5;margin:0;">${escapeHtml(JSON.stringify(selectedEp.payload, null, 2))}</pre>
    </div>
  `;
}
