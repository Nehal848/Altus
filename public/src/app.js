/**
 * Application Controller for AI-Driven Metallurgy LCA Platform.
 * Manages landing page, authentication gate, live SCADA telemetry ticks,
 * role context, CSV parsing, exports, notifications drawer, and multi-view rendering.
 */

import {
  IMPACT_FACTOR_DATABASES,
  LCIA_METHODS,
  METAL_PROJECTS,
  SAMPLE_CSV_TEMPLATE,
  USER_ROLES
} from './data/metalProjects.js';
import {
  buildScenarioComparison,
  runDeterministicLca
} from './engine/lcaEngine.js';
import {
  detectTelemetryAnomalies,
  generateRecommendations,
  imputeMissingFlows
} from './engine/aiLayer.js';
import { calculateCarbonFinance } from './engine/carbonFinance.js';
import { escapeHtml } from './components/charts.js';
import { renderLandingView } from './views/landingView.js';
import { ROLE_PRESETS, renderLoginView } from './views/loginView.js';
import { renderDashboardView } from './views/dashboardView.js';
import { renderIngestionView } from './views/ingestionView.js';
import { renderScenariosView } from './views/scenariosView.js';
import { renderAiLayerView } from './views/aiLayerView.js';
import { renderCarbonView } from './views/carbonView.js';
import { renderReportsView } from './views/reportsView.js';
import { renderArchitectureView } from './views/architectureView.js';

import {
  destroyCircuLca3D,
  initCircuLca3D,
  show3DCanvas
} from './components/circulca3d.js';

function cloneFlows(flows) {
  return flows.map((f) => ({ ...f }));
}

function createInitialTelemetry(project) {
  const basePower = project.id.includes('cu') ? 3150 : project.id.includes('ni') ? 11800 : 14250;
  const labels = ['10:00', '10:15', '10:30', '10:45', '11:00', '11:15', '11:30', '11:45', '12:00', '12:15', '12:30', '12:45'];
  return labels.map((time, idx) => {
    const jitter = Math.sin(idx * 1.1) * (basePower * 0.015);
    const spike = idx === 7 ? basePower * 0.085 : 0;
    return {
      time,
      powerKwh: Math.round(basePower + jitter + spike),
      pfcSpike: idx === 7
    };
  });
}

const initialProject = METAL_PROJECTS[0];

const state = {
  // Navigation & Auth flow: 'landing' | 'login' | 'workspace'
  screen: 'landing',
  userSession: null,

  // Landing Page interactive state
  landingMetalId: initialProject.id,
  landingScrapPct: 45,
  landingCleanGrid: true,
  landingStageIdx: 2,

  // Login Page interactive state
  loginMode: 'signin',
  loginRoleId: 'analyst',
  loginPlantId: initialProject.id,
  loginEmail: ROLE_PRESETS.analyst.email,
  loginPassword: 'plant-lca-demo-key',
  loginShowPassword: false,
  loginRemember: true,
  loginError: '',

  // Authenticated Workspace state
  activeTab: 'dashboard',
  projectId: initialProject.id,
  roleId: 'analyst',
  methodId: 'recipe2016',
  factorDb: 'ecoinvent-4.1',
  boundary: 'cradle-to-cradle',
  unitMode: 'standard',
  scenarioMetric: 'carbonKg',
  activeApiEndpoint: 'assess',
  telemetryLive: true,
  drawerOpen: false,
  carbonPriceUsd: 48,
  verificationDiscountPct: 10,
  approvedRecs: [],
  lastUploadSummary: '',
  retrainingNote: '',
  projectFlows: Object.fromEntries(METAL_PROJECTS.map((p) => [p.id, cloneFlows(p.inventoryFlows)])),
  projectScenarios: Object.fromEntries(METAL_PROJECTS.map((p) => [p.id, { ...p.defaultScenario }])),
  telemetrySeriesByProject: Object.fromEntries(METAL_PROJECTS.map((p) => [p.id, createInitialTelemetry(p)])),
  toasts: [],
  auditLogs: [
    {
      timestamp: '2026-11-26 21:58:12',
      actor: 'SCADA MQTT Worker',
      action: 'Ingested 1,240 potline sensor readings into TimescaleDB',
      detail: 'topic: plant-alpha/potline-1 · schema_valid=true'
    },
    {
      timestamp: '2026-11-26 22:01:04',
      actor: 'Sustainability Analyst',
      action: 'Initialized Ecoinvent 4.1 & ReCiPe 2016 baseline workspace',
      detail: 'snapshot: s3://lca-audit-artifacts/al-alpha/init.json'
    }
  ]
};

function addAudit(actor, action, detail) {
  const now = new Date();
  const stamp = now.toISOString().replace('T', ' ').slice(0, 19);
  state.auditLogs.unshift({ timestamp: stamp, actor, action, detail });
  if (state.auditLogs.length > 25) state.auditLogs.pop();
}

function pushToast(message) {
  const id = Date.now() + Math.random();
  state.toasts.push({ id, message });
  render();
  setTimeout(() => {
    state.toasts = state.toasts.filter((t) => t.id !== id);
    render();
  }, 3600);
}

function completeSignIn({ email, name, roleId, plantId, authMethod }) {
  const role = USER_ROLES.find((r) => r.id === roleId) || USER_ROLES[0];
  state.roleId = role.id;
  state.projectId = plantId || state.projectId;
  state.userSession = {
    name: name || ROLE_PRESETS[role.id]?.name || 'Plant Engineer',
    email,
    authMethod
  };
  state.screen = 'workspace';
  state.activeTab = 'dashboard';
  state.loginError = '';
  addAudit(role.label, `Signed in via ${authMethod}`, `${email} -> ${state.projectId}`);
  pushToast(`Signed in as ${state.userSession.name} (${role.label}).`);
  render();
}

function computeDerivedState() {
  const project = METAL_PROJECTS.find((p) => p.id === state.projectId) || METAL_PROJECTS[0];
  const currentRole = USER_ROLES.find((r) => r.id === state.roleId) || USER_ROLES[0];
  const flows = state.projectFlows[project.id];
  const scenario = state.projectScenarios[project.id];

  const lcaResult = runDeterministicLca({
    project,
    flows,
    scenario,
    methodId: state.methodId,
    boundary: state.boundary,
    factorDb: state.factorDb
  });

  const scenariosComparison = buildScenarioComparison(
    project,
    flows,
    scenario,
    state.methodId,
    state.boundary,
    state.factorDb
  );

  const virginResult = scenariosComparison.find((s) => s.key === 'virgin').result;
  const recommendations = generateRecommendations(project, lcaResult);
  const carbonFinance = calculateCarbonFinance({
    project,
    baselineCarbonKgPerT: virginResult.totals.carbonKg,
    currentCarbonKgPerT: lcaResult.totals.carbonKg,
    carbonPriceUsdPerT: state.carbonPriceUsd,
    verificationDiscountPct: state.verificationDiscountPct
  });
  const annotatedTelemetry = detectTelemetryAnomalies(state.telemetrySeriesByProject[project.id]);

  return {
    ...state,
    project,
    currentRole,
    flows,
    scenario,
    lcaResult,
    virginResult,
    scenariosComparison,
    recommendations,
    carbonFinance,
    annotatedTelemetry
  };
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function parseCsvAndIngest(csvText, derived) {
  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) {
    pushToast('CSV file had no data rows.');
    return;
  }
  const rows = lines.slice(1);
  let added = 0;
  let missingFlagged = 0;
  const currentFlows = state.projectFlows[derived.project.id];

  for (const line of rows) {
    const parts = line.split(',').map((s) => s.trim());
    if (parts.length < 6) continue;
    const [nodeId, stageRaw, category, name, qtyRaw, unit, source] = parts;
    const validStage = derived.project.stages.some((s) => s.id === stageRaw) ? stageRaw : 'processing';
    const isMissing = qtyRaw === '' || Number.isNaN(Number(qtyRaw));
    if (isMissing) missingFlagged++;

    const newFlow = {
      id: `csv-${Date.now()}-${added}`,
      nodeId: nodeId || 'csv-node',
      stage: validStage,
      category: category || 'Imported Flow',
      name: name || 'Imported Material',
      quantity: isMissing ? null : Number(qtyRaw),
      unit: unit || 't/t metal',
      efCarbon: validStage === 'eol' ? 480 : validStage === 'transport' ? 0.55 : 42,
      efEnergy: 120,
      efWater: 180,
      efAir: 0.4,
      efWaste: 60,
      efResource: 1.5,
      source: source || 'CSV Upload',
      missing: isMissing,
      imputed: false,
      suggestedValue: isMissing ? 0.08 : undefined,
      confidence: isMissing ? 0.85 : 0.96,
      stdDev: isMissing ? 0.01 : 0.05
    };

    const existingIdx = currentFlows.findIndex((f) => f.name.toLowerCase() === newFlow.name.toLowerCase());
    if (existingIdx >= 0) {
      currentFlows[existingIdx] = { ...currentFlows[existingIdx], ...newFlow, id: currentFlows[existingIdx].id };
    } else {
      currentFlows.push(newFlow);
    }
    added++;
  }

  state.lastUploadSummary = `Ingested ${added} rows via ETL validator (${missingFlagged} missing value(s) flagged for AI Imputation).`;
  addAudit(derived.currentRole.label, 'Uploaded LCI batch CSV dataset', state.lastUploadSummary);
  pushToast(state.lastUploadSummary);
  render();
}

function renderNav(derived) {
  const missingCount = derived.flows.filter((f) => f.missing && !f.imputed).length;
  const anomalyCount = derived.annotatedTelemetry.filter((t) => t.isAnomaly).length;

  const navItems = [
    { id: 'dashboard', label: 'Executive Dashboard', badge: null },
    { id: 'ingestion', label: 'Data Ingestion & ETL', badge: missingCount > 0 ? `${missingCount} miss` : null, warn: true },
    { id: 'scenarios', label: 'Scenario Simulator', badge: null },
    { id: 'ai', label: 'AI / ML Intelligence', badge: anomalyCount > 0 ? `${anomalyCount} alert` : null, warn: true },
    { id: 'carbon', label: 'Carbon Credits & Finance', badge: null },
    { id: 'reports', label: 'ISO Reports & Audit', badge: null },
    { id: 'architecture', label: 'System Architecture', badge: '8 layers' }
  ];

  return `
    <aside class="sidebar">
      <div class="brand" style="cursor:pointer;" data-action="go-landing" title="Back to Landing Overview">
        <div class="brand-mark">M</div>
        <div>
          <div class="brand-title">MetalLCA AI</div>
          <div class="brand-sub">Sustainable Metallurgy Suite</div>
        </div>
      </div>

      <div class="nav-section-label">Platform Modules</div>
      <nav class="nav-list">
        ${navItems.map((item) => `
          <button class="nav-item ${state.activeTab === item.id ? 'active' : ''}" data-action="navigate" data-tab="${item.id}">
            <span class="nav-item-left">${escapeHtml(item.label)}</span>
            ${item.badge ? `<span class="nav-badge ${item.warn ? 'warn' : ''}">${escapeHtml(item.badge)}</span>` : ''}
          </button>
        `).join('')}
      </nav>

      <div class="sidebar-footer">
        <div class="system-health-card">
          <div style="display:flex;align-items:center;justify-content:space-between;font-weight:700;">
            <span>Pipeline Status</span>
            <span><span class="pulse-dot"></span> Live</span>
          </div>
          <div class="health-row"><span>Kafka / SCADA</span><span class="mono">140ms</span></div>
          <div class="health-row"><span>LCA Core Engine</span><span class="mono">ISO-OK</span></div>
          <div class="health-row"><span>MLflow Imputer</span><span class="mono">v1.2.4</span></div>
        </div>
      </div>
    </aside>
  `;
}

function renderTopbar(derived) {
  return `
    <header class="topbar">
      <div class="topbar-controls">
        <div class="control-group">
          <span class="control-label">Metallurgy Project / Plant</span>
          <select id="projectSelect">
            ${METAL_PROJECTS.map((p) => `<option value="${p.id}" ${p.id === state.projectId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>

        <div class="control-group">
          <span class="control-label">LCIA Method</span>
          <select id="methodSelect">
            ${LCIA_METHODS.map((m) => `<option value="${m.id}" ${m.id === state.methodId ? 'selected' : ''}>${escapeHtml(m.shortName)}</option>`).join('')}
          </select>
        </div>

        <div class="control-group">
          <span class="control-label">Factor DB</span>
          <select id="factorDbSelect">
            ${IMPACT_FACTOR_DATABASES.map((db) => `<option value="${db.id}" ${db.id === state.factorDb ? 'selected' : ''}>${escapeHtml(db.name)}</option>`).join('')}
          </select>
        </div>

        <div class="control-group">
          <span class="control-label">User Role (RBAC)</span>
          <select id="roleSelect">
            ${USER_ROLES.map((r) => `<option value="${r.id}" ${r.id === state.roleId ? 'selected' : ''}>${escapeHtml(r.label)}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="topbar-right">
        <span class="pill emerald">${escapeHtml(derived.currentRole.badge)}</span>
        <button class="btn btn-sm" data-action="toggle-drawer">
          Alerts (${derived.annotatedTelemetry.filter((t) => t.isAnomaly).length + derived.flows.filter((f) => f.missing && !f.imputed).length})
        </button>
        <button class="btn btn-sm" data-action="go-landing">Overview</button>
        <button class="btn btn-sm" data-action="sign-out">Sign Out</button>
      </div>
    </header>
  `;
}

function renderDrawer(derived) {
  if (!state.drawerOpen) return '';
  const anomalies = derived.annotatedTelemetry.filter((t) => t.isAnomaly);
  const missingFlows = derived.flows.filter((f) => f.missing && !f.imputed);

  return `
    <div class="drawer-backdrop" data-action="close-drawer">
      <div class="drawer" onclick="event.stopPropagation()">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h2 style="margin:0;font-size:16px;">Alerts & Notifications</h2>
          <button class="btn btn-sm" data-action="close-drawer">Close</button>
        </div>

        ${missingFlows.length === 0 && anomalies.length === 0 ? `
          <div class="pill emerald" style="width:100%;justify-content:center;padding:12px;">All systems nominal — zero pending alerts</div>
        ` : ''}

        ${missingFlows.map((f) => `
          <div style="border:1px solid #fde68a;background:#fffbeb;padding:10px;border-radius:8px;margin-bottom:10px;">
            <div style="font-weight:700;font-size:12.5px;">Missing Inventory Flow: ${escapeHtml(f.name)}</div>
            <div style="font-size:11.5px;color:var(--text-secondary);margin:4px 0 8px;">Node ${escapeHtml(f.nodeId)} · Waiting for AI estimation</div>
            <button class="btn btn-sm btn-primary" data-action="run-imputation">Impute Now</button>
          </div>
        `).join('')}

        ${anomalies.map((a) => `
          <div style="border:1px solid #fecaca;background:#fef2f2;padding:10px;border-radius:8px;margin-bottom:10px;">
            <div style="font-weight:700;font-size:12.5px;">SCADA Anomaly @ ${escapeHtml(a.time)}</div>
            <div style="font-size:11.5px;color:var(--text-secondary);margin-top:4px;">
              Power surged to ${a.powerKwh.toLocaleString()} kWh/t (z=${a.zScore}). Check potline alumina feed.
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderActiveView(derived) {
  switch (state.activeTab) {
    case 'ingestion':
      return renderIngestionView(derived);
    case 'scenarios':
      return renderScenariosView(derived);
    case 'ai':
      return renderAiLayerView(derived);
    case 'carbon':
      return renderCarbonView(derived);
    case 'reports':
      return renderReportsView(derived);
    case 'architecture':
      return renderArchitectureView(derived);
    case 'dashboard':
    default:
      return renderDashboardView(derived);
  }
}

function renderToasts() {
  return `
    <div class="toast-container">
      ${state.toasts.map((t) => `<div class="toast">${escapeHtml(t.message)}</div>`).join('')}
    </div>
  `;
}

function render() {
  const root = document.getElementById('app');

  if (state.screen === 'landing') {
    root.className = 'app-public';
    root.innerHTML = `${renderLandingView(state)}${renderToasts()}`;
    show3DCanvas(true);
    initCircuLca3D();
    return;
  }

  show3DCanvas(false);
  destroyCircuLca3D();

  if (state.screen === 'login') {
    root.className = 'app-public';
    root.innerHTML = `${renderLoginView(state)}${renderToasts()}`;
    return;
  }

  const derived = computeDerivedState();
  root.className = 'app-shell';
  const sessionInfo = state.userSession
    ? `${state.userSession.name} (${state.userSession.email})`
    : derived.currentRole.label;

  root.innerHTML = `
    ${renderNav(derived)}
    <div class="main-column">
      ${renderTopbar(derived)}
      <main class="content-body">
        <div class="role-strip">
          <div>
            <strong>${escapeHtml(sessionInfo)}</strong> · ${escapeHtml(derived.currentRole.label)} — ${escapeHtml(derived.currentRole.focus)}
          </div>
          <span class="mono" style="font-size:11.5px;color:var(--text-secondary);">Assessment: ${escapeHtml(derived.lcaResult.assessmentId)}</span>
        </div>
        ${renderActiveView(derived)}
      </main>
    </div>
    ${renderDrawer(derived)}
    ${renderToasts()}
  `;
}

// Global Event Delegation
document.addEventListener('click', (e) => {
  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;

  const action = actionEl.dataset.action;
  const derived = computeDerivedState();

  // Landing & Login Navigation Actions
  if (action === 'go-landing') {
    state.screen = 'landing';
    window.location.hash = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (action === 'go-login') {
    state.screen = 'login';
    window.location.hash = 'login';
    state.loginError = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (action === 'admin-quick-login') {
    completeSignIn({
      email: ROLE_PRESETS.admin.email,
      name: ROLE_PRESETS.admin.name,
      roleId: 'admin',
      plantId: 'proj-al-alpha',
      authMethod: 'Admin Direct Entry'
    });
  } else if (action === 'enter-demo') {
    completeSignIn({
      email: ROLE_PRESETS.analyst.email,
      name: ROLE_PRESETS.analyst.name,
      roleId: 'analyst',
      plantId: state.landingMetalId,
      authMethod: 'Interactive Demo'
    });
  } else if (action === 'launch-with-landing-config') {
    state.projectId = state.landingMetalId;
    state.projectScenarios[state.landingMetalId] = {
      ...state.projectScenarios[state.landingMetalId],
      recycledScrapPct: state.landingScrapPct,
      renewableEnergyPct: state.landingCleanGrid ? 85 : 18
    };
    completeSignIn({
      email: ROLE_PRESETS.analyst.email,
      name: ROLE_PRESETS.analyst.name,
      roleId: 'analyst',
      plantId: state.landingMetalId,
      authMethod: 'Landing Simulator Transfer'
    });
    state.activeTab = 'scenarios';
    render();
  } else if (action === 'landing-select-metal') {
    state.landingMetalId = actionEl.dataset.metalId;
    render();
  } else if (action === 'landing-toggle-grid') {
    state.landingCleanGrid = actionEl.dataset.clean === 'true';
    render();
  } else if (action === 'landing-select-stage') {
    state.landingStageIdx = Number(actionEl.dataset.stageIdx);
    render();
  } else if (action === 'login-as-role') {
    const rId = actionEl.dataset.roleId;
    const preset = ROLE_PRESETS[rId] || ROLE_PRESETS.analyst;
    state.loginRoleId = rId;
    state.loginPlantId = preset.defaultPlant;
    state.loginEmail = preset.email;
    state.loginPassword = 'plant-lca-demo-key';
    state.screen = 'login';
    window.scrollTo({ top: 0, behavior: 'smooth' });
    render();
  } else if (action === 'set-login-mode') {
    state.loginMode = actionEl.dataset.mode;
    state.loginError = '';
    render();
  } else if (action === 'select-login-role') {
    const rId = actionEl.dataset.roleId;
    const preset = ROLE_PRESETS[rId] || ROLE_PRESETS.analyst;
    state.loginRoleId = rId;
    state.loginPlantId = preset.defaultPlant;
    state.loginEmail = preset.email;
    state.loginError = '';
    render();
  } else if (action === 'toggle-password-vis') {
    state.loginShowPassword = !state.loginShowPassword;
    render();
  } else if (action === 'fill-demo-creds') {
    const preset = ROLE_PRESETS[state.loginRoleId] || ROLE_PRESETS.analyst;
    state.loginEmail = preset.email;
    state.loginPassword = 'plant-lca-demo-key';
    state.loginError = '';
    render();
  } else if (action === 'sso-login') {
    const provider = actionEl.dataset.provider;
    const preset = ROLE_PRESETS[state.loginRoleId] || ROLE_PRESETS.analyst;
    completeSignIn({
      email: state.loginEmail || preset.email,
      name: preset.name,
      roleId: state.loginRoleId,
      plantId: state.loginPlantId,
      authMethod: `SSO (${provider})`
    });
  } else if (action === 'sign-out') {
    addAudit(derived.currentRole.label, 'Signed out of workspace session', state.userSession?.email || '');
    state.userSession = null;
    state.screen = 'login';
    pushToast('Signed out cleanly.');
    render();
  } else if (action === 'navigate') {
    state.activeTab = actionEl.dataset.tab;
    render();
  } else if (action === 'set-boundary') {
    state.boundary = actionEl.dataset.boundary;
    addAudit(derived.currentRole.label, `Switched LCA boundary to ${state.boundary}`, derived.project.name);
    render();
  } else if (action === 'toggle-telemetry') {
    state.telemetryLive = !state.telemetryLive;
    render();
  } else if (action === 'run-imputation') {
    const updated = imputeMissingFlows(state.projectFlows[derived.project.id], derived.project);
    state.projectFlows[derived.project.id] = updated;
    addAudit(derived.currentRole.label, 'Executed XGBoost Missing Data Imputation', 'model: imputer-v1.2.4 · 91% avg confidence');
    pushToast('AI Imputation complete — missing inventory flows filled with 95% confidence bounds & SHAP drivers.');
    render();
  } else if (action === 'run-assessment') {
    addAudit(derived.currentRole.label, `Executed deterministic LCA (${derived.lcaResult.methodName})`, `Result: ${derived.lcaResult.totals.carbonKg} kg CO2e/t`);
    pushToast(`Assessment ${derived.lcaResult.assessmentId} verified: ${derived.lcaResult.totals.carbonKg.toLocaleString()} kg CO2e/t.`);
    render();
  } else if (action === 'apply-recommendation') {
    const rec = derived.recommendations.find((r) => r.id === actionEl.dataset.recId);
    if (rec) {
      state.projectScenarios[derived.project.id] = {
        ...state.projectScenarios[derived.project.id],
        ...rec.applyPatch
      };
      state.activeTab = 'scenarios';
      addAudit(derived.currentRole.label, `Simulated AI Recommendation: ${rec.title}`, `Est. abatement ${rec.annualCo2AbatedTonnes} tCO2e/yr`);
      pushToast(`Applied "${rec.title}" into Scenario Simulator.`);
      render();
    }
  } else if (action === 'toggle-approve-rec') {
    const recId = actionEl.dataset.recId;
    if (state.approvedRecs.includes(recId)) {
      state.approvedRecs = state.approvedRecs.filter((id) => id !== recId);
    } else {
      state.approvedRecs.push(recId);
      addAudit(derived.currentRole.label, `Approved recommendation ${recId} for capital roadmap`, 'workflow: CAPEX-queue');
      pushToast('Recommendation approved and logged to governance trail.');
    }
    render();
  } else if (action === 'reset-scenario') {
    state.projectScenarios[derived.project.id] = { ...derived.project.defaultScenario };
    pushToast('Reset scenario sliders to current plant baseline.');
    render();
  } else if (action === 'apply-ai-optimal') {
    state.projectScenarios[derived.project.id] = {
      recycledScrapPct: 82,
      renewableEnergyPct: 92,
      inertAnodePct: 80,
      wasteHeatRecoveryPct: 45,
      transportRailPct: 88,
      smelterEfficiencyGainPct: 11
    };
    addAudit(derived.currentRole.label, 'Loaded NSGA-II AI-Optimized Net-Zero scenario', 'Target: 82% scrap, 92% clean power');
    pushToast('Loaded AI-Optimized Net-Zero trajectory.');
    render();
  } else if (action === 'toggle-unit-mode') {
    state.unitMode = state.unitMode === 'standard' ? 'converted' : 'standard';
    render();
  } else if (action === 'download-csv-template') {
    downloadFile('metallurgy-lci-template.csv', SAMPLE_CSV_TEMPLATE, 'text/csv');
    pushToast('Downloaded sample metallurgy LCI CSV template.');
  } else if (action === 'load-sample-csv') {
    parseCsvAndIngest(SAMPLE_CSV_TEMPLATE, derived);
  } else if (action === 'simulate-missing') {
    const flows = state.projectFlows[derived.project.id];
    if (flows.length > 2) {
      flows[2].missing = true;
      flows[2].imputed = false;
      flows[2].quantity = null;
      addAudit(derived.currentRole.label, `Simulated telemetry dropout on ${flows[2].name}`, `node: ${flows[2].nodeId}`);
      pushToast(`Simulated missing reading on ${flows[2].name}.`);
      render();
    }
  } else if (action === 'sync-connector') {
    const connId = actionEl.dataset.connector;
    addAudit(derived.currentRole.label, `Triggered manual connector sync (${connId})`, 'ETL validation: 0 schema errors');
    pushToast(`Connector ${connId} synced cleanly via ETL pipeline.`);
    render();
  } else if (action === 'retrain-models') {
    state.retrainingNote = `Canary retrain triggered at ${new Date().toLocaleTimeString()} — MLflow validation R² improved to 0.946; zero data drift regressions.`;
    addAudit(derived.currentRole.label, 'Triggered MLflow canary model retraining', 'imputer-v1.2.4 & predictor-v3.0.1');
    pushToast('MLflow canary training job completed.');
    render();
  } else if (action === 'export-csv') {
    const header = 'node_id,stage,flow_name,effective_qty,unit,carbon_kg_co2e,energy_kwh,water_l,contrib_pct\n';
    const body = derived.lcaResult.hotspots
      .map((h) => `${h.nodeId},${h.stage},"${h.name}",${h.effectiveQty},${h.unit},${h.carbon},${h.energyKwh},${h.waterL},${h.contribPct}`)
      .join('\n');
    downloadFile(`${derived.project.id}-lca-results.csv`, header + body, 'text/csv');
    addAudit(derived.currentRole.label, 'Exported LCA results CSV', `${derived.lcaResult.assessmentId}`);
    pushToast('Exported LCI & hotspot breakdown CSV.');
  } else if (action === 'export-json' || action === 'export-verification-package') {
    const pkg = {
      assessment: derived.lcaResult,
      carbonFinance: derived.carbonFinance,
      recommendations: derived.recommendations
    };
    downloadFile(`${derived.project.id}-verification-package.json`, JSON.stringify(pkg, null, 2), 'application/json');
    addAudit(derived.currentRole.label, 'Exported ISO / Carbon verification JSON package', derived.lcaResult.provenance.inputsSnapshot);
    pushToast('Downloaded auditable JSON verification package.');
  } else if (action === 'print-report') {
    window.print();
  } else if (action === 'select-api') {
    state.activeApiEndpoint = actionEl.dataset.api;
    render();
  } else if (action === 'toggle-drawer') {
    state.drawerOpen = !state.drawerOpen;
    render();
  } else if (action === 'close-drawer') {
    state.drawerOpen = false;
    render();
  }
});

document.addEventListener('change', (e) => {
  const target = e.target;
  if (target.id === 'projectSelect') {
    state.projectId = target.value;
    state.lastUploadSummary = '';
    render();
  } else if (target.id === 'methodSelect') {
    state.methodId = target.value;
    render();
  } else if (target.id === 'factorDbSelect') {
    state.factorDb = target.value;
    render();
  } else if (target.id === 'roleSelect') {
    state.roleId = target.value;
    render();
  } else if (target.id === 'scenarioMetricSelect') {
    state.scenarioMetric = target.value;
    render();
  } else if (target.id === 'loginPlantSelect') {
    state.loginPlantId = target.value;
    render();
  } else if (target.id === 'loginRememberCheck') {
    state.loginRemember = target.checked;
  } else if (target.id === 'csvFileInput' && target.files?.[0]) {
    const file = target.files[0];
    const reader = new FileReader();
    reader.onload = () => parseCsvAndIngest(String(reader.result || ''), computeDerivedState());
    reader.readAsText(file);
  }
});

document.addEventListener('input', (e) => {
  const target = e.target;
  if (target.id === 'landingScrapSlider') {
    state.landingScrapPct = Number(target.value);
    render();
  } else if (target.id === 'loginEmailInput') {
    state.loginEmail = target.value;
  } else if (target.id === 'loginPasswordInput') {
    state.loginPassword = target.value;
  } else if (target.dataset?.scenarioKey) {
    const key = target.dataset.scenarioKey;
    state.projectScenarios[state.projectId][key] = Number(target.value);
    render();
  } else if (target.id === 'carbonPriceSlider') {
    state.carbonPriceUsd = Number(target.value);
    render();
  } else if (target.id === 'discountSlider') {
    state.verificationDiscountPct = Number(target.value);
    render();
  }
});

document.addEventListener('submit', (e) => {
  if (e.target.id === 'loginForm') {
    e.preventDefault();
    const fd = new FormData(e.target);
    const email = String(fd.get('email') || '').trim();
    const password = String(fd.get('password') || '').trim();
    const fullName = String(fd.get('fullName') || '').trim();
    const plantId = String(fd.get('plantId') || state.loginPlantId);

    if (!email || !email.includes('@')) {
      state.loginError = 'Please enter a valid corporate or plant email address.';
      render();
      return;
    }
    if (password.length < 6) {
      state.loginError = 'Access key / password must be at least 6 characters.';
      render();
      return;
    }

    const preset = ROLE_PRESETS[state.loginRoleId] || ROLE_PRESETS.analyst;
    completeSignIn({
      email,
      name: fullName || preset.name,
      roleId: state.loginRoleId,
      plantId,
      authMethod: state.loginMode === 'register' ? 'Provisioned Plant Access' : 'Password Auth'
    });
    return;
  }

  if (e.target.id === 'manualFlowForm') {
    e.preventDefault();
    const fd = new FormData(e.target);
    const derived = computeDerivedState();
    const qtyStr = String(fd.get('quantity') || '').trim();
    const isMissing = qtyStr === '';

    state.projectFlows[derived.project.id].push({
      id: `manual-${Date.now()}`,
      nodeId: String(fd.get('nodeId') || 'manual-node'),
      stage: String(fd.get('stage') || 'processing'),
      category: 'Manual Entry',
      name: String(fd.get('name')),
      quantity: isMissing ? null : Number(qtyStr),
      unit: String(fd.get('unit') || 't/t metal'),
      efCarbon: 185,
      efEnergy: 220,
      efWater: 140,
      efAir: 0.45,
      efWaste: 75,
      efResource: 1.9,
      source: 'Manual Web Form',
      missing: isMissing,
      imputed: false,
      suggestedValue: isMissing ? 1.25 : undefined,
      confidence: isMissing ? 0.85 : 0.98,
      stdDev: 0.08
    });

    addAudit(derived.currentRole.label, `Manually added flow: ${fd.get('name')}`, isMissing ? 'flagged missing' : `${qtyStr} ${fd.get('unit')}`);
    pushToast(`Flow "${fd.get('name')}" validated and stored.`);
    render();
  }
});

// Real-time SCADA WebSocket Simulation Loop (every 4 seconds)
setInterval(() => {
  if (state.screen !== 'workspace' || !state.telemetryLive) return;
  const project = METAL_PROJECTS.find((p) => p.id === state.projectId) || METAL_PROJECTS[0];
  const series = state.telemetrySeriesByProject[project.id];
  const basePower = project.id.includes('cu') ? 3150 : project.id.includes('ni') ? 11800 : 14250;
  const now = new Date();
  const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
  const randomSpike = Math.random() < 0.14;
  const nextVal = Math.round(
    basePower * (1 + (Math.random() - 0.48) * 0.03 + (randomSpike ? 0.085 : 0))
  );

  series.shift();
  series.push({ time: timeLabel, powerKwh: nextVal, pfcSpike: randomSpike });

  const activeTag = document.activeElement?.tagName;
  if ((state.activeTab === 'dashboard' || state.activeTab === 'ai') && activeTag !== 'INPUT' && activeTag !== 'SELECT') {
    render();
  }
}, 4000);

function handleHashRoute() {
  const hash = (window.location.hash || '').toLowerCase();
  if (hash === '#admin') {
    completeSignIn({
      email: ROLE_PRESETS.admin.email,
      name: ROLE_PRESETS.admin.name,
      roleId: 'admin',
      plantId: 'proj-al-alpha',
      authMethod: 'Admin Direct Entry'
    });
  } else if (hash === '#login' || hash === '#signin') {
    state.screen = 'login';
    state.loginError = '';
  } else if (hash === '#workspace' || hash === '#dashboard' || hash === '#app') {
    state.screen = 'workspace';
  } else if (hash === '#landing' || hash === '#home') {
    state.screen = 'landing';
  }
}

window.addEventListener('hashchange', () => {
  handleHashRoute();
  render();
});

handleHashRoute();
render();
