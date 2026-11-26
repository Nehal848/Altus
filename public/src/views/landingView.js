import { escapeHtml } from '../components/charts.js';
import { METAL_PROJECTS, USER_ROLES } from '../data/metalProjects.js';
import { runDeterministicLca } from '../engine/lcaEngine.js';
import { calculateCarbonFinance } from '../engine/carbonFinance.js';

const FEATURES = [
  {
    icon: '⚡',
    num: '01',
    tone: 'mint',
    iconBg: '#dff7ee',
    title: 'Real-Time SCADA Stream',
    body: '1,240 potline readings per minute ingested over MQTT & OPC-UA. Isolation Forest models detect anode-effect PFC spikes before carbon ledgers drift.'
  },
  {
    icon: '🧠',
    num: '02',
    tone: 'lav',
    iconBg: '#ebe6ff',
    title: 'XGBoost Imputation + SHAP',
    body: 'Missing freight manifests or slag lab assays? Our Bayesian imputer estimates gaps in seconds with SHAP attribution drivers and ±95% confidence bounds.'
  },
  {
    icon: '♻️',
    num: '03',
    tone: 'peach',
    iconBg: '#ffe9d9',
    title: 'Virgin vs. Circular Matrix',
    body: 'Compare primary smelting against recycled remelt across 6 ISO impact modules simultaneously, revealing NSGA-II cost-vs-carbon Pareto frontiers.'
  },
  {
    icon: '💶',
    num: '04',
    tone: 'sky',
    iconBg: '#dff0ff',
    title: 'Carbon Credits & EU CBAM',
    body: 'Maps every abated tonne directly to Verra VCS, Gold Standard & EU CBAM Annex III benchmarks with 5-year cashflow escalation modeling.'
  },
  {
    icon: '📋',
    num: '05',
    tone: 'blush',
    iconBg: '#fde4ef',
    title: 'ISO 14040 / 14044 Packages',
    body: 'Export audit-ready CSV, print reports, and cryptographic JSON snapshots pinned to exact Ecoinvent 4.1 factor versions and RBAC activity logs.'
  },
  {
    icon: '🛡️',
    num: '06',
    tone: 'mint',
    iconBg: '#dff7ee',
    title: 'Role-Scoped Governance',
    body: 'Separate lenses for Sustainability Analysts, Plant Operators, Executives, and Third-Party Verifiers powered by Entra ID, Google Workspace, and Okta SSO.'
  }
];

const STAGE_LEVERS = [
  'Replace high-strip open-pit ore with pre-sorted industrial scrap feed',
  'Shift heavy bulk haulage from diesel corridor trucks to electrified rail',
  'Adopt renewable PPAs, inert anodes & waste-heat potline recovery',
  'Quantify downstream alloy lightweighting carbon avoidance credits',
  'Maximize closed-loop post-consumer dross recovery & remelt efficiency'
];

const ROLE_STYLES = {
  analyst:   { bg: '#dff7ee', ink: '#0f7b5c', icon: '🧪' },
  operator:  { bg: '#ebe6ff', ink: '#5a48b8', icon: '⚙️' },
  executive: { bg: '#ffe9d9', ink: '#c9582a', icon: '📊' },
  auditor:   { bg: '#dff0ff', ink: '#2463c4', icon: '🛡️' }
};

const MARQUEE_ITEMS = [
  { text: 'SCADA Potline Stream · 1,240 pts/min', color: '#47c9a2' },
  { text: 'Ecoinvent 4.1 · ReCiPe 2016 · IPCC AR6', color: '#8e7ef0' },
  { text: 'Aluminum · Copper · Battery-Grade Nickel', color: '#f5946b' },
  { text: 'EU CBAM Annex III Compliant', color: '#63a7f7' },
  { text: 'Verra VCS & Gold Standard MRV', color: '#ee7bb1' },
  { text: 'XGBoost Imputer · SHAP Explainability', color: '#47c9a2' }
];

export function renderLandingView(state) {
  const {
    landingMetalId,
    landingScrapPct,
    landingCleanGrid,
    landingStageIdx = 0
  } = state;

  const project = METAL_PROJECTS.find((p) => p.id === landingMetalId) || METAL_PROJECTS[0];

  // Use imputed flows for realistic live interactive preview
  const simFlows = project.inventoryFlows.map((f) =>
    f.missing ? { ...f, missing: false, imputed: true, quantity: f.suggestedValue || 1 } : f
  );

  const simScenario = {
    ...project.defaultScenario,
    recycledScrapPct: landingScrapPct,
    renewableEnergyPct: landingCleanGrid ? 85 : 18
  };
  const virginScenario = {
    ...project.defaultScenario,
    recycledScrapPct: 0,
    renewableEnergyPct: 12
  };

  const simRes = runDeterministicLca({
    project,
    flows: simFlows,
    scenario: simScenario,
    methodId: 'recipe2016',
    boundary: 'cradle-to-cradle',
    factorDb: 'ecoinvent-4.1'
  });
  const virginRes = runDeterministicLca({
    project,
    flows: simFlows,
    scenario: virginScenario,
    methodId: 'recipe2016',
    boundary: 'cradle-to-cradle',
    factorDb: 'ecoinvent-4.1'
  });
  const finance = calculateCarbonFinance({
    project,
    baselineCarbonKgPerT: virginRes.totals.carbonKg,
    currentCarbonKgPerT: simRes.totals.carbonKg,
    carbonPriceUsdPerT: 48,
    verificationDiscountPct: 10
  });

  const reductionPct = Math.max(
    0,
    Math.min(
      95,
      Math.round(((virginRes.totals.carbonKg - simRes.totals.carbonKg) / Math.max(1, virginRes.totals.carbonKg)) * 100)
    )
  );

  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - reductionPct / 100);

  const energyGj = (simRes.totals.energyMj / 1000).toFixed(1);
  const netValue5Yr = finance.fiveYearTotalNetUsd >= 1000000
    ? `$${(finance.fiveYearTotalNetUsd / 1000000).toFixed(1)}M`
    : `$${Math.max(0, Math.round(finance.fiveYearTotalNetUsd / 1000))}k`;

  const stages = project.stages || [];
  const safeStageIdx = Math.max(0, Math.min(stages.length - 1, landingStageIdx));
  const activeStage = stages[safeStageIdx] || stages[0];
  const stageStats = simRes.stageTotals[activeStage?.id] || { carbon: 0, energy: 0, water: 0, waste: 0 };

  const sampleJsonPreview = escapeHtml(
    JSON.stringify(
      {
        assessmentId: simRes.assessmentId,
        metal: project.metal,
        boundary: simRes.boundary,
        carbonKgPerTonne: simRes.totals.carbonKg,
        confidence95CI: simRes.totals.carbonCi,
        abatementVsVirginPct: reductionPct,
        eligibleCreditsPerYr: finance.eligibleCreditsYr,
        factorDb: simRes.factorDb
      },
      null,
      2
    )
  );

  const marqueeLoop = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS]
    .map(
      (item) => `
      <span class="lp-marquee-item">
        <span class="lp-marquee-dot" style="background:${item.color};"></span>
        <span>${escapeHtml(item.text)}</span>
      </span>`
    )
    .join('');

  return `
<div class="lp-root">
  <div class="lp-paper-grid"></div>
  <div class="lp-blob lp-blob-mint"></div>
  <div class="lp-blob lp-blob-lav"></div>
  <div class="lp-blob lp-blob-peach"></div>
  <div class="lp-blob lp-blob-sky"></div>

  <!-- ░░ HEADER ░░ -->
  <header class="lp-nav">
    <div class="lp-nav-inner">
      <button type="button" class="lp-brand" data-action="go-landing">
        <span class="lp-brand-badge"><span class="lp-brand-glyph">◈</span></span>
        <span class="lp-brand-word">Metal<em>LCA</em></span>
        <span class="lp-brand-rev">ISO 14044 · AI</span>
      </button>

      <nav class="lp-nav-links">
        <a href="#lifecycle-lab">Lifecycle Lab</a>
        <a href="#capabilities">Capabilities</a>
        <a href="#roles">Team Roles</a>
      </nav>

      <div class="lp-nav-actions">
        <button type="button" class="lp-btn lp-btn-outline" data-action="go-login">Sign In</button>
        <button type="button" class="lp-btn lp-btn-primary" data-action="enter-demo">Open Workspace →</button>
      </div>
    </div>
  </header>

  <!-- ░░ HERO + INTERACTIVE LIVE CALCULATOR ░░ -->
  <section class="lp-hero">
    <div class="lp-hero-left">
      <div class="lp-eyebrow-row">
        <span class="lp-pill lp-pill-mint"><span class="lp-live-dot"></span> Live Calculation Engine</span>
        <span class="lp-pill lp-pill-lav">Circular Metallurgy · Al · Cu · Ni</span>
      </div>

      <h1 class="lp-hero-title">
        Measure <span class="lp-serif-accent">every</span> tonne.<br />
        Decarbonize <span class="lp-hero-underline">with clarity.</span>
      </h1>

      <p class="lp-hero-sub">
        Traditional mining &amp; smelting LCAs take months of spreadsheets.
        <strong>MetalLCA</strong> streams live SCADA plant telemetry, imputes missing flows with explainable AI, compares virgin vs. recycled routes in real time, and prices carbon credit revenue automatically.
      </p>

      <div class="lp-hero-cta">
        <button type="button" class="lp-btn lp-btn-primary lp-btn-lg" data-action="enter-demo">
          Launch Interactive Demo →
        </button>
        <button type="button" class="lp-btn lp-btn-pastel lp-btn-lg" data-action="launch-with-landing-config">
          Load This Mix in Simulator
        </button>
      </div>

      <div class="lp-hero-chips">
        <div class="lp-mini-chip">
          <div class="lp-mini-chip-val">94.6%</div>
          <div class="lp-mini-chip-lbl">XGBoost validation R²</div>
        </div>
        <div class="lp-mini-chip">
          <div class="lp-mini-chip-val">6 Modules</div>
          <div class="lp-mini-chip-lbl">CO₂, Energy, Water, Air, Waste</div>
        </div>
        <div class="lp-mini-chip">
          <div class="lp-mini-chip-val">${escapeHtml(netValue5Yr)}</div>
          <div class="lp-mini-chip-lbl">Est. 5-yr Carbon + CBAM</div>
        </div>
      </div>
    </div>

    <div class="lp-hero-right">
      <div class="lp-float-note">✦ Drag slider — recalculates ISO model live</div>

      <div class="lp-sim-card">
        <div class="lp-sim-head">
          <div class="lp-sim-head-title">
            <span class="lp-live-dot"></span>
            <span>Interactive Circularity Twin</span>
          </div>
          <span class="lp-sim-unit">${escapeHtml(project.functionalUnit)}</span>
        </div>

        <!-- Metal Switcher -->
        <div class="lp-metal-pills">
          ${METAL_PROJECTS.map((p) => {
            const shortName = p.metal.split('(')[0].trim();
            const sym = p.metal.match(/\((.*?)\)/)?.[1] || '';
            return `
              <button
                type="button"
                class="lp-metal-btn ${p.id === project.id ? 'active' : ''}"
                data-action="landing-select-metal"
                data-metal-id="${escapeHtml(p.id)}">
                ${escapeHtml(shortName)} (${escapeHtml(sym)})
              </button>
            `;
          }).join('')}
        </div>

        <!-- Gauge + Controls -->
        <div class="lp-sim-top-grid">
          <div class="lp-gauge-wrap">
            <svg class="lp-gauge-svg" width="116" height="116" viewBox="0 0 116 116">
              <defs>
                <linearGradient id="pastelGaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stop-color="#47c9a2" />
                  <stop offset="55%" stop-color="#63a7f7" />
                  <stop offset="100%" stop-color="#8e7ef0" />
                </linearGradient>
              </defs>
              <circle cx="58" cy="58" r="${radius}" fill="none" stroke="#ece9e1" stroke-width="10" />
              <circle
                class="lp-gauge-arc"
                cx="58"
                cy="58"
                r="${radius}"
                fill="none"
                stroke="url(#pastelGaugeGrad)"
                stroke-width="10"
                stroke-linecap="round"
                stroke-dasharray="${circumference.toFixed(1)}"
                stroke-dashoffset="${dashOffset.toFixed(1)}" />
            </svg>
            <div class="lp-gauge-center">
              <div class="lp-gauge-pct">-${reductionPct}%</div>
              <div class="lp-gauge-lbl">vs Virgin</div>
            </div>
          </div>

          <div class="lp-sim-controls">
            <div>
              <div class="lp-slider-head">
                <span>Recycled Scrap Feed</span>
                <span class="lp-slider-val">${landingScrapPct}% scrap</span>
              </div>
              <input
                id="landingScrapSlider"
                class="lp-range"
                type="range"
                min="0"
                max="90"
                value="${landingScrapPct}"
                aria-label="Recycled scrap percentage" />
            </div>

            <div>
              <div class="lp-slider-head">
                <span>Smelter Power Source</span>
                <span class="lp-mono" style="font-size:11px;color:var(--p-mint-ink);">
                  ${landingCleanGrid ? '85% Clean PPA' : '18% Baseline'}
                </span>
              </div>
              <div class="lp-grid-toggle">
                <button
                  type="button"
                  class="lp-grid-btn ${!landingCleanGrid ? 'active' : ''}"
                  data-action="landing-toggle-grid"
                  data-clean="false">
                  ⚡ Grid Baseline
                </button>
                <button
                  type="button"
                  class="lp-grid-btn ${landingCleanGrid ? 'active' : ''}"
                  data-action="landing-toggle-grid"
                  data-clean="true">
                  ☀️ Clean PPA (85%)
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- 4 Real Engine Outputs -->
        <div class="lp-kpis-4">
          <div class="lp-kpi-tile mint">
            <div class="lp-kpi-label">Carbon Footprint</div>
            <div class="lp-kpi-num">${simRes.totals.carbonKg.toLocaleString()} <small style="font-size:12px;font-weight:600;">kg CO₂e/t</small></div>
            <div class="lp-kpi-note">Virgin: ${virginRes.totals.carbonKg.toLocaleString()} kg</div>
          </div>
          <div class="lp-kpi-tile lav">
            <div class="lp-kpi-label">Energy Intensity</div>
            <div class="lp-kpi-num">${energyGj} <small style="font-size:12px;font-weight:600;">GJ/t</small></div>
            <div class="lp-kpi-note">${simRes.totals.energyKwh.toLocaleString()} kWh/t</div>
          </div>
          <div class="lp-kpi-tile peach">
            <div class="lp-kpi-label">5-Yr Carbon Value</div>
            <div class="lp-kpi-num">${escapeHtml(netValue5Yr)}</div>
            <div class="lp-kpi-note">${finance.eligibleCreditsYr.toLocaleString()} credits/yr</div>
          </div>
          <div class="lp-kpi-tile sky">
            <div class="lp-kpi-label">Production Cost</div>
            <div class="lp-kpi-num">$${simRes.costPerTonne.toLocaleString()}<small style="font-size:12px;font-weight:600;">/t</small></div>
            <div class="lp-kpi-note">Baseline: $${project.baselineCostPerTonne.toLocaleString()}/t</div>
          </div>
        </div>

        <button type="button" class="lp-btn lp-btn-primary lp-sim-foot-btn" data-action="launch-with-landing-config">
          Open ${escapeHtml(project.metal.split('(')[0].trim())} (${landingScrapPct}% Scrap) in Simulator →
        </button>
      </div>
    </div>
  </section>

  <!-- ░░ KINETIC PASTEL TICKER ░░ -->
  <div class="lp-marquee-wrap" aria-label="Platform standards ticker">
    <div class="lp-marquee-track">${marqueeLoop}</div>
  </div>

  <!-- ░░ SECTION 01: INTERACTIVE CRADLE-TO-CRADLE LAB ░░ -->
  <section class="lp-section" id="lifecycle-lab">
    <div class="lp-sec-head">
      <div class="lp-sec-head-left">
        <div class="lp-ghost-num">01</div>
        <div>
          <div class="lp-sec-kicker">Interactive Lifecycle Explorer</div>
          <h2 class="lp-sec-title">Inspect all 5 stages for <em>${escapeHtml(project.metal)}</em></h2>
        </div>
      </div>
      <p class="lp-sec-note">
        Click any life-cycle stage below to inspect live emissions and optimization levers synced to your hero configuration.
      </p>
    </div>

    <div class="lp-stage-lab">
      <div class="lp-stage-rail">
        ${stages
          .map((st, idx) => {
            const stCarbon = Math.round(simRes.stageTotals[st.id]?.carbon || 0);
            return `
              <button
                type="button"
                class="lp-stage-tab ${idx === safeStageIdx ? 'active' : ''}"
                data-action="landing-select-stage"
                data-stage-idx="${idx}">
                <span class="lp-stage-idx">STAGE 0${idx + 1}</span>
                <span class="lp-stage-name">${escapeHtml(st.label)}</span>
                <span class="lp-stage-co2">${stCarbon >= 0 ? `${stCarbon.toLocaleString()} kg CO₂e/t` : `${stCarbon.toLocaleString()} kg credit`}</span>
              </button>
            `;
          })
          .join('')}
      </div>

      ${
        activeStage
          ? `
        <div class="lp-stage-detail">
          <div>
            <span class="lp-pill lp-pill-lav">Stage 0${safeStageIdx + 1} · ${escapeHtml(project.location)}</span>
            <h3>${escapeHtml(activeStage.label)}</h3>
            <p>${escapeHtml(activeStage.desc)}</p>
            <div class="lp-stage-lever">
              <span>🌱</span>
              <span><strong>Key Decarbonization Lever:</strong> ${escapeHtml(STAGE_LEVERS[safeStageIdx] || STAGE_LEVERS[0])}</span>
            </div>
          </div>
          <div class="lp-stage-metrics">
            <div class="lp-stage-stat">
              <span>Stage Carbon Impact</span>
              <strong>${Math.round(stageStats.carbon).toLocaleString()} kg CO₂e/t</strong>
            </div>
            <div class="lp-stage-stat">
              <span>Stage Energy Load</span>
              <strong>${Math.round(stageStats.energy).toLocaleString()} kWh/t</strong>
            </div>
            <div class="lp-stage-stat">
              <span>Water Footprint</span>
              <strong>${Math.round(stageStats.water).toLocaleString()} L/t</strong>
            </div>
            <div class="lp-stage-stat">
              <span>Solid / Tailings Waste</span>
              <strong>${Math.round(stageStats.waste).toLocaleString()} kg/t</strong>
            </div>
          </div>
        </div>
      `
          : ''
      }
    </div>
  </section>

  <!-- ░░ SECTION 02: BENTO CAPABILITIES & LIVE API PEEK ░░ -->
  <section class="lp-section" id="capabilities">
    <div class="lp-sec-head">
      <div class="lp-sec-head-left">
        <div class="lp-ghost-num">02</div>
        <div>
          <div class="lp-sec-kicker">Full-Stack Architecture</div>
          <h2 class="lp-sec-title">Built for metallurgists, <em>powered</em> by AI</h2>
        </div>
      </div>
      <p class="lp-sec-note">
        From noisy plant PLC buses to boardroom Net-Zero roadmaps in one deterministic, auditable workspace.
      </p>
    </div>

    <div class="lp-bento">
      ${FEATURES.map(
        (f, i) => `
        <article class="lp-bento-card tone-${f.tone}" style="animation-delay:${i * 0.06}s;">
          <div class="lp-bento-top">
            <div class="lp-bento-icon" style="background:${f.iconBg};">${f.icon}</div>
            <span class="lp-bento-num">${f.num}</span>
          </div>
          <h3>${escapeHtml(f.title)}</h3>
          <p>${escapeHtml(f.body)}</p>
        </article>
      `
      ).join('')}
    </div>

    <div class="lp-api-peek">
      <div>
        <span class="lp-pill lp-pill-peach" style="margin-bottom:10px;">Live Engine Contract</span>
        <h3 style="margin:6px 0 8px;font-size:21px;font-weight:800;letter-spacing:-0.02em;">
          Every slider drag computes a deterministic ISO snapshot.
        </h3>
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:var(--p-ink-soft);">
          Outputs carry factor database versioning, ±95% imputation uncertainty intervals, and provenance links ready for external carbon registries.
        </p>
        <button type="button" class="lp-btn lp-btn-outline" data-action="enter-demo">
          Inspect 8-Layer Architecture →
        </button>
      </div>
      <pre class="lp-api-code">${sampleJsonPreview}</pre>
    </div>
  </section>

  <!-- ░░ SECTION 03: ROLE WORKSPACES ░░ -->
  <section class="lp-section" id="roles">
    <div class="lp-sec-head">
      <div class="lp-sec-head-left">
        <div class="lp-ghost-num">03</div>
        <div>
          <div class="lp-sec-kicker">Role-Based Access Control</div>
          <h2 class="lp-sec-title">Step in as any <em>stakeholder</em></h2>
        </div>
      </div>
      <p class="lp-sec-note">
        Click any persona to open the pre-filled authentication workspace tailored to that plant role.
      </p>
    </div>

    <div class="lp-roles-grid">
      ${USER_ROLES.map((r) => {
        const rs = ROLE_STYLES[r.id] || ROLE_STYLES.analyst;
        return `
          <button
            type="button"
            class="lp-role-card"
            data-action="login-as-role"
            data-role-id="${escapeHtml(r.id)}">
            <span class="lp-role-badge" style="background:${rs.bg};color:${rs.ink};">
              <span>${rs.icon}</span> ${escapeHtml(r.badge)}
            </span>
            <h3 class="lp-role-title">${escapeHtml(r.label)}</h3>
            <p class="lp-role-focus">${escapeHtml(r.focus)}</p>
            <span class="lp-role-cta">Sign in as ${escapeHtml(r.label)} →</span>
          </button>
        `;
      }).join('')}
    </div>
  </section>

  <!-- ░░ SECTION 04: CTA BANNER ░░ -->
  <section class="lp-section" style="padding-top:16px;">
    <div class="lp-cta-box">
      <span class="lp-pill lp-pill-mint" style="margin-bottom:14px;">Zero setup required</span>
      <h2>Turn plant emissions into <em>verified</em> circular value.</h2>
      <p>
        Launch the full workspace with live Aluminum, Copper &amp; Nickel telemetry, AI missing-data imputation, and carbon credit modeling.
      </p>
      <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
        <button type="button" class="lp-btn lp-btn-primary lp-btn-lg" data-action="enter-demo">
          Enter Interactive Workspace →
        </button>
        <button type="button" class="lp-btn lp-btn-outline lp-btn-lg" data-action="go-login">
          Role Sign-In Portal
        </button>
      </div>
    </div>
  </section>

  <!-- ░░ FOOTER ░░ -->
  <footer class="lp-footer">
    <div class="lp-footer-inner">
      <div style="display:flex;align-items:center;gap:10px;">
        <strong style="color:var(--p-ink);">◈ Metal<em class="lp-serif" style="color:var(--p-lav-ink);">LCA</em> AI</strong>
        <span>·</span>
        <span>Metallurgy &amp; Mining Sustainability Intelligence</span>
      </div>
      <div class="lp-mono" style="font-size:11.5px;">
        ISO 14040/14044 · Ecoinvent 4.1 · EU CBAM · Verra VCS
      </div>
    </div>
  </footer>
</div>
`;
}
