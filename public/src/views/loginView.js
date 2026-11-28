import { escapeHtml } from '../components/charts.js';
import { METAL_PROJECTS, USER_ROLES } from '../data/metalProjects.js';

export const ROLE_PRESETS = {
  admin: {
    name: 'Root Administrator (Nehal)',
    email: 'admin@metallca-ops.io',
    clearance: 'Root Administrator · All Facilities, Raw Database Ingestion, Telemetry Overrides & Model Retraining',
    defaultPlant: 'proj-al-alpha'
  },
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
  }
};

const ROLE_THEMES = {
  admin:     { accent: '#b81440', bg: '#ffe5ed', icon: '⚡', short: 'Admin' },
  analyst:   { accent: '#0f7b5c', bg: '#dff7ee', icon: '🧪', short: 'Analyst' },
  operator:  { accent: '#5a48b8', bg: '#ebe6ff', icon: '⚙️', short: 'Operator' },
  executive: { accent: '#c9582a', bg: '#ffe9d9', icon: '📊', short: 'Executive' },
  auditor:   { accent: '#2463c4', bg: '#dff0ff', icon: '🛡️', short: 'Auditor' }
};

export function renderLoginView(state) {
  const {
    loginMode = 'signin',
    loginRoleId = 'analyst',
    loginPlantId = METAL_PROJECTS[0].id,
    loginEmail = ROLE_PRESETS.analyst.email,
    loginPassword = '',
    loginShowPassword = false,
    loginError = '',
    loginRemember = true
  } = state;

  const isSignIn = loginMode !== 'register';
  const selectedRole = USER_ROLES.find((r) => r.id === loginRoleId) || USER_ROLES[0];
  const selectedPlant = METAL_PROJECTS.find((p) => p.id === loginPlantId) || METAL_PROJECTS[0];
  const preset = ROLE_PRESETS[selectedRole.id] || ROLE_PRESETS.analyst;
  const rt = ROLE_THEMES[selectedRole.id] || ROLE_THEMES.analyst;

  return `
<div class="auth-shell">
  <!-- ░░ LEFT: SOFT PASTEL CLEARANCE SHOWCASE ░░ -->
  <aside class="auth-left" style="--role-color:${rt.accent};--role-bg:${rt.bg};">
    <div class="auth-left-aura"></div>

    <div class="auth-left-content">
      <button type="button" class="auth-back" data-action="go-landing">
        ← Back to Overview
      </button>

      <div>
        <div class="auth-orbit-badge">
          <div class="auth-orbit-ring">
            <div class="auth-orbit-core">${rt.icon}</div>
          </div>
          <div>
            <div class="lp-mono" style="font-size:10.5px;font-weight:700;color:${rt.accent};letter-spacing:0.1em;">
              RBAC PERSONA GATE
            </div>
            <div style="font-size:18px;font-weight:800;letter-spacing:-0.02em;">
              Metal<em class="lp-serif" style="color:${rt.accent};">LCA</em> Workspace
            </div>
          </div>
        </div>

        <h2 class="auth-left-title" style="margin-top:14px;">
          Plant-grade <em>sustainable</em> intelligence starts here.
        </h2>
      </div>

      <!-- Active Clearance Card -->
      <div class="auth-clearance-card">
        <div class="auth-clearance-head">
          <span class="lp-mono" style="font-size:10.5px;font-weight:700;color:${rt.accent};">ACTIVE CLEARANCE</span>
          <span class="lp-pill" style="background:${rt.bg};color:${rt.accent};font-size:11px;padding:3px 10px;">
            ${escapeHtml(selectedRole.badge)}
          </span>
        </div>

        <div class="auth-clearance-row">
          <span>Identity</span>
          <strong>${escapeHtml(preset.name)}</strong>
        </div>
        <div class="auth-clearance-row">
          <span>Plant Facility</span>
          <strong>${escapeHtml(selectedPlant.metal)} · ${escapeHtml(selectedPlant.location.split('/')[0].trim())}</strong>
        </div>
        <div class="auth-clearance-row" style="border-bottom:none;">
          <span>Scope</span>
          <strong style="font-weight:600;color:var(--p-ink-soft);font-size:11.5px;max-width:230px;">
            ${escapeHtml(preset.clearance)}
          </strong>
        </div>
      </div>

      <!-- Live Telemetry Status -->
      <div class="auth-telemetry-strip">
        <span style="display:inline-flex;align-items:center;gap:6px;">
          <span class="lp-live-dot"></span> SCADA 140ms
        </span>
        <span>LCA ISO-OK</span>
        <span>MLflow v1.2.4</span>
      </div>

      <div class="auth-left-foot">
        <span>TLS 1.3 · OIDC / SAML 2.0</span>
        <span>ECOINVENT 4.1</span>
      </div>
    </div>
  </aside>

  <!-- ░░ RIGHT: PASTEL CARD SIGN-IN FORM ░░ -->
  <main class="auth-right">
    <div class="auth-card">
      <h1 class="auth-card-title">
        ${isSignIn ? 'Sign in to <em>Workspace</em>' : 'Request <em>Plant Access</em>'}
      </h1>
      <p class="auth-card-sub">
        ${isSignIn
          ? 'Authenticate with enterprise SSO or test immediately with role presets.'
          : 'Provision a new plant sustainability workspace account with role clearance.'}
      </p>

      <!-- Direct Admin Quick Entry -->
      <div class="auth-admin-banner">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:32px;height:32px;border-radius:10px;background:#ffe0e8;display:flex;align-items:center;justify-content:center;font-size:16px;">⚡</div>
          <div>
            <div style="font-size:12.5px;font-weight:800;color:#b81440;letter-spacing:-0.01em;">Direct Admin Entry</div>
            <div style="font-size:11px;color:var(--p-ink-soft);">Bypass persona gate with Root SuperAdmin clearance</div>
          </div>
        </div>
        <button type="button" class="auth-admin-btn" data-action="admin-quick-login">
          Enter as Admin →
        </button>
      </div>

      <!-- Mode Switcher -->
      <div class="auth-tabs">
        <button
          type="button"
          class="auth-tab ${isSignIn ? 'active' : ''}"
          data-action="set-login-mode"
          data-mode="signin">
          Sign In
        </button>
        <button
          type="button"
          class="auth-tab ${!isSignIn ? 'active' : ''}"
          data-action="set-login-mode"
          data-mode="register">
          Request Access
        </button>
      </div>

      <!-- SSO Providers -->
      <div class="auth-sso-grid">
        <button type="button" class="auth-sso-btn" data-action="sso-login" data-provider="Microsoft Entra ID">
          <span>🟦</span> Entra ID
        </button>
        <button type="button" class="auth-sso-btn" data-action="sso-login" data-provider="Google Workspace">
          <span>🌈</span> Google
        </button>
        <button type="button" class="auth-sso-btn" data-action="sso-login" data-provider="Okta OIDC">
          <span>🔐</span> Okta SSO
        </button>
      </div>

      <div class="auth-divider"><span>or sign in with role clearance</span></div>

      <!-- Role Selector Chips -->
      <div class="auth-role-grid">
        ${USER_ROLES.map((r) => {
          const theme = ROLE_THEMES[r.id] || ROLE_THEMES.analyst;
          const active = r.id === selectedRole.id;
          return `
            <button
              type="button"
              class="auth-role-chip ${active ? 'active' : ''}"
              style="${active ? `background:${theme.bg};border-color:${theme.accent};color:${theme.accent};` : ''}"
              data-action="select-login-role"
              data-role-id="${escapeHtml(r.id)}">
              <div>${theme.icon}</div>
              <div>${theme.short}</div>
            </button>
          `;
        }).join('')}
      </div>

      ${loginError ? `<div class="auth-error-box">⚠ ${escapeHtml(loginError)}</div>` : ''}

      <form id="loginForm">
        <div class="auth-field">
          <div class="auth-label-row">
            <label for="loginPlantSelect">Plant / Facility</label>
          </div>
          <select id="loginPlantSelect" name="plantId" class="auth-input">
            ${METAL_PROJECTS.map(
              (p) => `
              <option value="${escapeHtml(p.id)}" ${p.id === selectedPlant.id ? 'selected' : ''}>
                ${escapeHtml(p.name)}
              </option>`
            ).join('')}
          </select>
        </div>

        ${
          !isSignIn
            ? `
          <div class="auth-field">
            <div class="auth-label-row">
              <label for="loginFullName">Full Name</label>
            </div>
            <input
              id="loginFullName"
              name="fullName"
              type="text"
              class="auth-input"
              placeholder="${escapeHtml(preset.name)}"
              autocomplete="name" />
          </div>
        `
            : ''
        }

        <div class="auth-field">
          <div class="auth-label-row">
            <label for="loginEmailInput">Corporate Email</label>
            <button type="button" class="auth-link-btn" data-action="fill-demo-creds">
              Auto-fill Demo Key
            </button>
          </div>
          <input
            id="loginEmailInput"
            name="email"
            type="email"
            class="auth-input"
            value="${escapeHtml(loginEmail)}"
            placeholder="name@plant-ops.io"
            autocomplete="email" />
        </div>

        <div class="auth-field">
          <div class="auth-label-row">
            <label for="loginPasswordInput">Access Key / Password</label>
          </div>
          <div class="auth-pass-wrap">
            <input
              id="loginPasswordInput"
              name="password"
              type="${loginShowPassword ? 'text' : 'password'}"
              class="auth-input"
              value="${escapeHtml(loginPassword)}"
              placeholder="Enter password (min 6 chars)"
              autocomplete="current-password" />
            <button
              type="button"
              class="auth-eye-btn"
              data-action="toggle-password-vis"
              aria-label="Toggle password visibility">
              ${loginShowPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div class="auth-remember-row">
          <label>
            <input type="checkbox" id="loginRememberCheck" ${loginRemember ? 'checked' : ''} />
            <span>Keep workspace session active</span>
          </label>
          <span class="lp-mono" style="font-size:11px;color:var(--p-mint-ink);">RBAC Enforced</span>
        </div>

        <button type="submit" class="auth-submit-btn">
          ${isSignIn ? `Enter as ${rt.short} →` : `Provision ${rt.short} Access →`}
        </button>
      </form>

      <div class="auth-quick-row">
        <div class="auth-quick-title">One-click persona switcher:</div>
        <div class="auth-quick-btns">
          ${USER_ROLES.map((r) => {
            const theme = ROLE_THEMES[r.id] || ROLE_THEMES.analyst;
            return `
              <button
                type="button"
                class="auth-quick-btn"
                style="background:${theme.bg};color:${theme.accent};"
                data-action="login-as-role"
                data-role-id="${escapeHtml(r.id)}">
                ${theme.icon} ${theme.short}
              </button>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  </main>
</div>
`;
}
