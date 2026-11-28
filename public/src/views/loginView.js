import { escapeHtml } from '../components/charts.js';

export const ROLE_PRESETS = {
  analyst: {
    name: 'Nehal Kulkarni',
    email: 'nehal.k@metallca-ops.io',
    clearance: 'LCIA Modeler · Read/Write LCI, AI Imputation & ISO Exports',
    defaultPlant: 'proj-al-alpha'
  },
  operator: {
    name: 'Arjun Deshmukh',
    email: 'arjun.d@plant-alpha.io',
    clearance: 'Potline Control · SCADA Telemetry, Anomaly Triage & Shift Logs',
    defaultPlant: 'proj-al-alpha'
  },
  executive: {
    name: 'Meera Nair',
    email: 'meera.nair@metallca-ops.io',
    clearance: 'VP Sustainability · CAPEX Approvals, Carbon Credits & CBAM',
    defaultPlant: 'proj-cu-beta'
  },
  auditor: {
    name: 'Dr. Henrik Lindqvist',
    email: 'h.lindqvist@verifylca.org',
    clearance: 'External Verifier · Read-Only Provenance & Audit Trail',
    defaultPlant: 'proj-ni-gamma'
  },
  admin: {
    name: 'Root Administrator (Nehal)',
    email: 'admin@metallca-ops.io',
    clearance: 'Root Administrator · All Facilities, Raw Database Ingestion, Telemetry Overrides & Model Retraining',
    defaultPlant: 'proj-al-alpha'
  }
};

const LOGIN_ROLES = [
  { id: 'analyst', label: 'Sustainability Analyst' },
  { id: 'operator', label: 'Plant Operator' },
  { id: 'executive', label: 'Decision Maker' },
  { id: 'auditor', label: 'Consultant / Auditor' },
  { id: 'admin', label: 'Admin' }
];

export function renderLoginView(state) {
  const {
    loginMode = 'signin',
    loginRoleId = 'analyst',
    loginEmail = ROLE_PRESETS.analyst.email,
    loginPassword = 'plant-lca-demo-key',
    loginRemember = true
  } = state;

  const isUp = loginMode === 'register';

  return `
<div class="circulca-login ${isUp ? 'reg' : ''}">
  <canvas id="login-gl"></canvas>
  <div class="shell">
    <main class="form" id="card">
      <div class="top">
        <a class="lg" href="#" data-action="go-landing" title="Back to CircuLCA Overview"><i></i>CircuLCA</a>
        <button id="th" class="tg" type="button" aria-label="Toggle light or dark theme">Light</button>
      </div>

      <div class="tabs" role="tablist">
        <button class="tab" role="tab" aria-selected="${!isUp ? 'true' : 'false'}" data-m="in" type="button">Sign in</button>
        <button class="tab" role="tab" aria-selected="${isUp ? 'true' : 'false'}" data-m="up" type="button">Create account</button>
      </div>

      <h1 id="ttl">${isUp ? 'Create your <em>workspace.</em>' : 'Welcome <em>back.</em>'}</h1>
      <p class="sub" id="sub">
        ${isUp
          ? 'Set up an account to collect data, estimate gaps and compare scenarios.'
          : 'Pick up your scenarios, hotspots and Circularity Scores where you left off.'}
      </p>

      <form id="f" novalidate>
        <span class="lab" id="rl">${isUp ? 'I am a' : 'Sign in as'}</span>
        <div class="roles" role="radiogroup" aria-labelledby="rl">
          ${LOGIN_ROLES.map((r) => `
            <label class="chip">
              <input
                type="radio"
                name="role"
                value="${escapeHtml(r.id)}"
                data-role-label="${escapeHtml(r.label)}"
                ${r.id === loginRoleId ? 'checked' : ''} />
              <span>${escapeHtml(r.label)}</span>
            </label>
          `).join('')}
        </div>

        <div class="fld rg">
          <input id="nm" type="text" placeholder=" " autocomplete="name" ${isUp ? 'required' : ''} />
          <label for="nm">Full name</label>
        </div>

        <div class="fld">
          <input id="em" type="email" placeholder=" " autocomplete="email" value="${escapeHtml(loginEmail)}" required />
          <label for="em">Work email</label>
        </div>

        <div class="fld">
          <input
            id="pw"
            type="password"
            placeholder=" "
            autocomplete="${isUp ? 'new-password' : 'current-password'}"
            value="${escapeHtml(loginPassword)}"
            required />
          <label for="pw">Password</label>
          <button class="eye" id="eye" type="button" aria-label="Show password">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>

        <div class="str" aria-hidden="true"><span id="sb"></span></div>

        <div class="opts">
          <label><input type="checkbox" id="rm" ${loginRemember ? 'checked' : ''} />Keep me signed in</label>
          <button class="lnk" id="fg" type="button">Forgot password?</button>
        </div>

        <button id="go" type="submit">
          <span>${isUp ? 'Create account' : 'Sign in'}</span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>

        <div id="msg" role="alert" aria-live="polite"></div>
      </form>

      <div class="or">or</div>

      <div class="sso">
        <button type="button" data-s="Google"><i style="background:#4285F4"></i>Google</button>
        <button type="button" data-s="Microsoft"><i style="background:#F25022"></i>Microsoft</button>
      </div>

      <p class="fine">Role-based access with activity logs. This is a front-end demo, so no real account is created.</p>
    </main>

    <aside class="vis">
      <div class="gl g1"><b>Role-based access</b>Analyst to admin</div>
      <div class="gl g2"><b>Activity logs</b>Every change recorded</div>
      <div class="gl g3"><b>Scenario workspace</b>Ready when you are</div>
    </aside>
  </div>

  <div id="win" role="status">
    <div class="k" id="wr">Access granted</div>
    <h2 id="wh">Welcome, <em>friend.</em></h2>
    <p>Preparing your workspace...</p>
    <div class="bar"><i></i></div>
    <button class="lnk" id="so" type="button">Sign out of demo</button>
  </div>
</div>
`;
}
