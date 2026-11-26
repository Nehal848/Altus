import { escapeHtml } from '../components/charts.js';
import { METAL_PROJECTS, USER_ROLES } from '../data/metalProjects.js';
import { runDeterministicLca } from '../engine/lcaEngine.js';
import { calculateCarbonFinance } from '../engine/carbonFinance.js';

const FEATURES = [
  {
    icon: '⚡',
    num: '01',
    title: 'Real-Time SCADA Stream',
    body: '1,240 potline readings per minute piped from MQTT sensors. Isolation Forest anomaly detection catches PFC voltage spikes before they skew your carbon accounting.'
  },
  {
    icon: '🧠',
    num: '02',
    title: 'XGBoost Missing-Data Imputer',
    body: 'Transport legs, assay readings, fugitive emissions — gaps happen. Our Bayesian model fills them in seconds with SHAP explanations and ±95% confidence bands.'
  },
  {
    icon: '♻️',
    num: '03',
    title: 'Virgin vs. Circular Comparator',
    body: 'Drag a single slider to swap primary electrolysis for secondary scrap remelt across all 6 LCIA impact categories simultaneously. NSGA-II finds the Pareto-optimal frontier.'
  },
  {
    icon: '💰',
    num: '04',
    title: 'Carbon Credit Revenue Engine',
    body: 'Verra VCS, Gold Standard & EU CBAM eligibility mapped automatically. 5-year cashflow projection with 4% annual price escalation and MRV audit package export.'
  },
  {
    icon: '🏭',
    num: '05',
    title: 'ISO 14040/44 Report Export',
    body: 'One-click PDF, CSV and JSON verification packages with immutable S3 input snapshots, Ecoinvent 4.1 factor versioning and role-scoped audit trail.'
  },
  {
    icon: '🛡️',
    num: '06',
    title: 'RBAC + Federated SSO',
    body: 'Analyst, Operator, Executive, Auditor roles with Entra ID, Okta OIDC, and plant mTLS certificate authentication. Every session is logged to governance ledger.'
  }
];

const STAT_TICKERS = [
  { val: '6', label: 'LCIA Impact Modules' },
  { val: '±91%', label: 'AI Imputation CI' },
  { val: '1,240/m', label: 'SCADA Records' },
  { val: 'ISO 14044', label: 'Compliant Output' },
  { val: 'Ecoinvent 4.1', label: 'Factor Database' },
  { val: 'Verra & CBAM', label: 'Credit Registries' }
];

export function renderLandingView(state) {
  const { landingMetalId, landingScrapPct, landingCleanGrid } = state;
  const project = METAL_PROJECTS.find(p => p.id === landingMetalId) || METAL_PROJECTS[0];

  const simFlows = project.inventoryFlows.map(f =>
    f.missing ? { ...f, missing: false, imputed: true, quantity: f.suggestedValue || 1 } : f
  );
  const simScenario = {
    ...project.defaultScenario,
    recycledScrapPct: landingScrapPct,
    renewableEnergyPct: landingCleanGrid ? 85 : 18
  };
  const virginScenario = { ...project.defaultScenario, recycledScrapPct: 0, renewableEnergyPct: 12 };

  const simRes = runDeterministicLca({ project, flows: simFlows, scenario: simScenario, methodId: 'recipe2016', boundary: 'cradle-to-cradle', factorDb: 'ecoinvent-4.1' });
  const virginRes = runDeterministicLca({ project, flows: simFlows, scenario: virginScenario, methodId: 'recipe2016', boundary: 'cradle-to-cradle', factorDb: 'ecoinvent-4.1' });
  const finance = calculateCarbonFinance({ project, baselineCarbonKgPerT: virginRes.totals.carbonKg, currentCarbonKgPerT: simRes.totals.carbonKg, carbonPriceUsdPerT: 48, verificationDiscountPct: 10 });

  const reductionPct = Math.max(0, Math.round(((virginRes.totals.carbonKg - simRes.totals.carbonKg) / Math.max(1, virginRes.totals.carbonKg)) * 100));

  // Build an SVG mini-gauge ring for carbon reduction percentage
  const r = 44, circ = 2 * Math.PI * r;
  const filled = circ * (reductionPct / 100);

  return `
<div class="lp-root">

  <!-- ░░ NAVBAR ░░ -->
  <nav class="lp-nav">
    <div class="lp-nav-inner">
      <div class="lp-logo" data-action="go-landing">
        <div class="lp-logo-hex">
          <svg width="36" height="36" viewBox="0 0 36 36"><polygon points="18,2 33,10 33,26 18,34 3,26 3,10" fill="none" stroke="#22d3a4" stroke-width="2"/><text x="18" y="23" text-anchor="middle" font-size="13" font-weight="800" fill="#22d3a4">M</text></svg>
        </div>
        <div>
          <span class="lp-logo-word">MetalLCA</span>
          <span class="lp-logo-tag">AI · ISO 14040</span>
        </div>
      </div>

      <div class="lp-nav-links">
        <a href="#howitworks">How it Works</a>
        <a href="#live-sim">Live Demo</a>
        <a href="#features">Features</a>
        <a href="#roles">Access Roles</a>
      </div>

      <div class="lp-nav-cta">
        <button class="lp-btn-ghost" data-action="go-login">Sign In</button>
        <button class="lp-btn-cta" data-action="enter-demo">Get Started →</button>
      </div>
    </div>
  </nav>

  <!-- ░░ HERO ░░ -->
  <section class="lp-hero">
    <!-- Animated background grid -->
    <div class="lp-bg-grid"></div>
    <!-- Glow orbs -->
    <div class="lp-orb lp-orb-1"></div>
    <div class="lp-orb lp-orb-2"></div>

    <div class="lp-hero-inner">
      <div class="lp-hero-left">
        <div class="lp-eyebrow">
          <span class="lp-live-dot"></span>
          <span>Live engine — no demo smoke &amp; mirrors</span>
        </div>

        <h1 class="lp-hero-h1">
          Carbon intelligence<br/>
          <span class="lp-gradient-text">for heavy metals.</span>
        </h1>

        <p class="lp-hero-p">
          MetalLCA connects SCADA potlines, SAP ERP, and Ecoinvent 4.1 into one deterministic life-cycle engine — with AI gap-filling, real-time anomaly alerts, and instant Verra carbon-credit calculations.
        </p>

        <div class="lp-hero-actions">
          <button class="lp-btn-primary" data-action="go-login">
            Enter Plant Workspace
          </button>
          <button class="lp-btn-secondary" data-action="enter-demo">
            ▶ Launch Interactive Demo
          </button>
        </div>

        <!-- Stat ticker strip -->
        <div class="lp-ticker-strip">
          ${STAT_TICKERS.map(s => `
            <div class="lp-ticker-cell">
              <span class="lp-ticker-val">${escapeHtml(s.val)}</span>
              <span class="lp-ticker-label">${escapeHtml(s.label)}</span>
            </div>
          `).join('<div class="lp-ticker-sep"></div>')}
        </div>
      </div>

      <!-- Live Widget -->
      <div class="lp-widget-wrap">
        <div class="lp-widget-glow"></div>
        <div class="lp-widget">
          <div class="lp-widget-topbar">
            <div class="lp-widget-dots"><span></span><span></span><span></span></div>
            <span class="lp-mono" style="font-size:11px;color:#94a3b8;">LIVE · LCA CALCULATION ENGINE</span>
            <div style="display:flex;gap:5px;">
              <div class="lp-status-pill green"><span class="lp-live-dot" style="width:6px;height:6px;"></span>SCADA</div>
              <div class="lp-status-pill blue">ISO</div>
            </div>
          </div>

          <!-- Metal selector tabs -->
          <div class="lp-metal-tabs">
            ${METAL_PROJECTS.map(mp => `
              <button class="lp-metal-tab ${mp.id === landingMetalId ? 'active' : ''}"
                data-action="landing-select-metal" data-metal-id="${escapeHtml(mp.id)}">
                ${escapeHtml(mp.metal)}
              </button>
            `).join('')}
          </div>

          <!-- Carbon gauge + readouts -->
          <div class="lp-gauge-row">
            <div class="lp-gauge-wrap">
              <svg width="110" height="110" viewBox="0 0 110 110">
                <circle cx="55" cy="55" r="${r}" fill="none" stroke="#1e293b" stroke-width="8"/>
                <circle cx="55" cy="55" r="${r}" fill="none" stroke="#22d3a4" stroke-width="8"
                  stroke-dasharray="${filled.toFixed(1)} ${(circ - filled).toFixed(1)}"
                  stroke-dashoffset="${(circ / 4).toFixed(1)}"
                  stroke-linecap="round"/>
                <text x="55" y="50" text-anchor="middle" font-size="20" font-weight="800" fill="#ffffff">${reductionPct}%</text>
                <text x="55" y="68" text-anchor="middle" font-size="10" fill="#94a3b8">CO₂ SAVED</text>
              </svg>
            </div>
            <div class="lp-readouts">
              <div class="lp-readout-row">
                <span class="lp-readout-label">Carbon Intensity</span>
                <span class="lp-readout-val lp-mono">${simRes.totals.carbonKg.toLocaleString()} <small>kg CO₂e/t</small></span>
              </div>
              <div class="lp-readout-row">
                <span class="lp-readout-label">Energy Demand</span>
                <span class="lp-readout-val lp-mono">${(simRes.totals.energyKwh / 1000).toFixed(1)} <small>MWh/t</small></span>
              </div>
              <div class="lp-readout-row" style="border-bottom:none;">
                <span class="lp-readout-label">Credit Revenue</span>
                <span class="lp-readout-val lp-mono" style="color:#22d3a4;">$${(finance.annualCreditRevenueUsd / 1_000_000).toFixed(2)}M <small>/yr</small></span>
              </div>
            </div>
          </div>

          <!-- Controls -->
          <div class="lp-ctrl-block">
            <div class="lp-ctrl-row">
              <div class="lp-ctrl-label">
                <span>♻ Recycled Scrap Feed</span>
                <span class="lp-mono lp-accent">${landingScrapPct}%</span>
              </div>
              <input type="range" min="0" max="85" value="${landingScrapPct}" id="landingScrapSlider" class="lp-slider" />
            </div>
            <div class="lp-ctrl-row" style="border-bottom:none;padding-bottom:0;">
              <div class="lp-ctrl-label"><span>⚡ Grid Energy Source</span></div>
              <div class="lp-toggle-row">
                <button class="lp-toggle ${!landingCleanGrid ? 'active' : ''}" data-action="landing-toggle-grid" data-clean="false">Coal Grid</button>
                <button class="lp-toggle ${landingCleanGrid ? 'active' : ''}" data-action="landing-toggle-grid" data-clean="true">Solar / Hydro PPA</button>
              </div>
            </div>
          </div>

          <!-- Stage ribbon -->
          <div class="lp-stage-ribbon">
            ${['Extraction','Transport','Smelting','Use','Recycling'].map((s, i) => `
              <div class="lp-stage-chip ${i === 2 ? 'hot' : ''}">
                <span class="lp-mono" style="font-size:9px;opacity:.6;">0${i+1}</span>
                ${escapeHtml(s)}
              </div>
            `).join('<div class="lp-stage-arrow">›</div>')}
          </div>

          <button class="lp-btn-enter" data-action="launch-with-landing-config">
            Inspect Full SHAP Breakdown →
          </button>
        </div>
      </div>
    </div>
  </section>

  <!-- ░░ HOW IT WORKS — visual pipeline ░░ -->
  <section class="lp-section" id="howitworks">
    <div class="lp-container">
      <div class="lp-section-label lp-mono">HOW IT WORKS</div>
      <h2 class="lp-section-title">From raw SCADA signal to carbon credit — in one platform.</h2>

      <div class="lp-pipeline-visual">
        ${[
          { icon: '📡', title: 'Live Data Ingestion', sub: 'SCADA MQTT · SAP OData · CSV Upload · Lab Webhooks' },
          { icon: '🔬', title: 'ETL + AI Imputation', sub: 'Schema validate · Unit convert · XGBoost gap-fill' },
          { icon: '⚗️', title: 'Deterministic LCA', sub: 'ISO 14040 · Ecoinvent 4.1 · 5-stage cradle-to-cradle' },
          { icon: '🤖', title: 'AI Scenario Engine', sub: 'NSGA-II optimiser · What-if levers · SHAP explanations' },
          { icon: '📊', title: 'Decisions + Credits', sub: 'ESG dashboards · Verra / CBAM revenue · PDF exports' },
        ].map((step, i) => `
          <div class="lp-pipe-step">
            <div class="lp-pipe-icon">${step.icon}</div>
            <div class="lp-pipe-step-num lp-mono">0${i + 1}</div>
            <div class="lp-pipe-step-title">${escapeHtml(step.title)}</div>
            <div class="lp-pipe-step-sub">${escapeHtml(step.sub)}</div>
          </div>
          ${i < 4 ? '<div class="lp-pipe-connector"><div class="lp-pipe-line"></div><div class="lp-pipe-arrow">›</div></div>' : ''}
        `).join('')}
      </div>
    </div>
  </section>

  <!-- ░░ LIVE TERMINAL SECTION ░░ -->
  <section class="lp-section lp-dark-section" id="live-sim">
    <div class="lp-container">
      <div class="lp-terminal-layout">
        <div class="lp-terminal-copy">
          <div class="lp-section-label lp-mono" style="color:#22d3a4;">WHAT'S RUNNING RIGHT NOW</div>
          <h2 class="lp-section-title" style="color:#f0fdf4;">Real data. Real engine. No mock numbers.</h2>
          <p style="color:#94a3b8;font-size:15px;line-height:1.65;">
            The number you see in the simulator above is not a graphic — it's computed live
            in your browser by the same deterministic LCIA calculation engine that
            powers the authenticated plant workspace.
          </p>
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:22px;">
            ${[
              ['5 life-cycle stages', 'Extraction → Transport → Smelting → Use → End-of-Life'],
              ['6 LCIA impact modules', 'GWP · Energy · Water · Air · Waste · Resource Depletion'],
              ['4 comparison pathways', 'Virgin · Current plant · High-scrap circular · AI Net-Zero'],
            ].map(([title, body]) => `
              <div class="lp-check-row">
                <div class="lp-check-icon">✓</div>
                <div><strong style="color:#f0fdf4;">${escapeHtml(title)}</strong><br/><span style="color:#64748b;font-size:13px;">${escapeHtml(body)}</span></div>
              </div>
            `).join('')}
          </div>
          <button class="lp-btn-primary" style="margin-top:26px;" data-action="enter-demo">Open Full Workspace →</button>
        </div>

        <div class="lp-terminal-window">
          <div class="lp-term-bar">
            <div class="lp-widget-dots"><span></span><span></span><span></span></div>
            <span class="lp-mono" style="font-size:11px;color:#64748b;">lca-core-engine · ISO-14040 · ReCiPe 2016</span>
          </div>
          <pre class="lp-term-code lp-mono">{
  <span class="tc-key">"assessment_id"</span>: <span class="tc-str">"${escapeHtml(simRes.assessmentId)}"</span>,
  <span class="tc-key">"impact_factors_version"</span>: <span class="tc-str">"ecoinvent-4.1"</span>,
  <span class="tc-key">"results"</span>: {
    <span class="tc-key">"GWP"</span>: {
      <span class="tc-key">"value"</span>: <span class="tc-num">${simRes.totals.carbonKg.toLocaleString()}</span>,
      <span class="tc-key">"unit"</span>: <span class="tc-str">"kgCO₂e/t"</span>,
      <span class="tc-key">"ci_95"</span>: [<span class="tc-num">${simRes.totals.carbonCi[0].toLocaleString()}</span>, <span class="tc-num">${simRes.totals.carbonCi[1].toLocaleString()}</span>]
    },
    <span class="tc-key">"Energy"</span>: { <span class="tc-key">"value"</span>: <span class="tc-num">${simRes.totals.energyMj.toLocaleString()}</span>, <span class="tc-key">"unit"</span>: <span class="tc-str">"MJ/t"</span> }
  },
  <span class="tc-key">"hotspots"</span>: [
    { <span class="tc-key">"node"</span>: <span class="tc-str">"${escapeHtml(simRes.hotspots[0]?.nodeId || 'smelter')}"</span>, <span class="tc-key">"contrib_pct"</span>: <span class="tc-num">${simRes.hotspots[0]?.contribPct || 48}</span> },
    { <span class="tc-key">"node"</span>: <span class="tc-str">"${escapeHtml(simRes.hotspots[1]?.nodeId || 'anode')}"</span>, <span class="tc-key">"contrib_pct"</span>: <span class="tc-num">${simRes.hotspots[1]?.contribPct || 22}</span> }
  ],
  <span class="tc-key">"carbon_credit_revenue_usd"</span>: <span class="tc-num">${finance.annualCreditRevenueUsd.toLocaleString()}</span>,
  <span class="tc-key">"provenance"</span>: {
    <span class="tc-key">"model_versions"</span>: { <span class="tc-str">"imputer"</span>: <span class="tc-str">"v1.2.4"</span>, <span class="tc-str">"predictor"</span>: <span class="tc-str">"v3.0.1"</span> }
  }
}</pre>
        </div>
      </div>
    </div>
  </section>

  <!-- ░░ FEATURE GRID ░░ -->
  <section class="lp-section" id="features">
    <div class="lp-container">
      <div class="lp-section-label lp-mono">PLATFORM CAPABILITIES</div>
      <h2 class="lp-section-title">Every module built for smelters, mines &amp; refineries.</h2>

      <div class="lp-feat-grid">
        ${FEATURES.map((f, i) => `
          <div class="lp-feat-card ${i === 0 || i === 3 ? 'lp-feat-dark' : ''}">
            <div class="lp-feat-num lp-mono">${escapeHtml(f.num)}</div>
            <div class="lp-feat-icon">${f.icon}</div>
            <h3 class="lp-feat-title">${escapeHtml(f.title)}</h3>
            <p class="lp-feat-body">${escapeHtml(f.body)}</p>
          </div>
        `).join('')}
      </div>
    </div>
  </section>

  <!-- ░░ ROLE ACCESS ░░ -->
  <section class="lp-section lp-dark-section" id="roles">
    <div class="lp-container">
      <div class="lp-section-label lp-mono" style="color:#22d3a4;">ACCESS CONTROL</div>
      <h2 class="lp-section-title" style="color:#f0fdf4;">Select your clearance. Enter your workspace.</h2>

      <div class="lp-roles-grid">
        ${USER_ROLES.map((role, i) => `
          <div class="lp-role-card">
            <div class="lp-role-num lp-mono">0${i+1}</div>
            <h3 class="lp-role-title">${escapeHtml(role.label)}</h3>
            <div class="lp-role-badge lp-mono">${escapeHtml(role.badge)}</div>
            <p class="lp-role-body">${escapeHtml(role.focus)}</p>
            <button class="lp-role-btn" data-action="login-as-role" data-role-id="${escapeHtml(role.id)}">
              Enter as ${escapeHtml(role.label.split(' ')[0])} →
            </button>
          </div>
        `).join('')}
      </div>
    </div>
  </section>

  <!-- ░░ FOOTER ░░ -->
  <footer class="lp-footer">
    <div class="lp-container lp-footer-inner">
      <div class="lp-logo" style="gap:8px;">
        <div class="lp-logo-hex">
          <svg width="28" height="28" viewBox="0 0 36 36"><polygon points="18,2 33,10 33,26 18,34 3,26 3,10" fill="none" stroke="#22d3a4" stroke-width="2"/><text x="18" y="23" text-anchor="middle" font-size="13" font-weight="800" fill="#22d3a4">M</text></svg>
        </div>
        <span style="font-weight:800;color:#f0fdf4;">MetalLCA AI</span>
      </div>
      <div class="lp-mono" style="font-size:11px;color:#334155;">ISO 14040/44 · GHG Protocol · Ecoinvent 4.1 · Verra VCS · EU CBAM · ReCiPe 2016</div>
      <div style="display:flex;gap:12px;">
        <button class="lp-btn-ghost" data-action="enter-demo" style="color:#94a3b8;border-color:transparent;font-size:12px;">Demo</button>
        <button class="lp-btn-cta" data-action="go-login" style="font-size:12px;padding:7px 14px;">Sign In</button>
      </div>
    </div>
  </footer>
</div>
  `;
}
