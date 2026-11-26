import { escapeHtml } from '../components/charts.js';
import { METAL_PROJECTS, USER_ROLES } from '../data/metalProjects.js';

const ROLE_PRESETS = {
  analyst: { name: 'Nehal Kulkarni', email: 'nehal.k@metallca-ops.io', clearance: 'LCIA Modeler · Read/Write LCI, Run Imputation & ISO Exports', defaultPlant: 'proj-al-alpha' },
  operator: { name: 'Arjun Deshmukh', email: 'arjun.d@plant-alpha.io', clearance: 'Potline Control · SCADA Telemetry, Anomaly Triage & Shift Logs', defaultPlant: 'proj-al-alpha' },
  executive: { name: 'Meera Nair', email: 'meera.nair@metallca-ops.io', clearance: 'VP Sustainability · CAPEX Approvals, Carbon Credits & CBAM', defaultPlant: 'proj-cu-beta' },
  auditor: { name: 'Dr. Henrik Lindqvist', email: 'h.lindqvist@verifylca.org', clearance: 'External Verifier · Read-Only Provenance & Audit Logs', defaultPlant: 'proj-al-alpha' }
};

const ROLE_COLORS = {
  analyst: '#22d3a4',
  operator: '#f59e0b',
  executive: '#6366f1',
  auditor: '#94a3b8'
};

export function renderLoginView(state) {
  const { loginMode, loginRoleId, loginPlantId, loginEmail, loginPassword, loginShowPassword, loginError, loginRemember } = state;
  const selectedRole = USER_ROLES.find(r => r.id === loginRoleId) || USER_ROLES[0];
  const selectedPlant = METAL_PROJECTS.find(p => p.id === loginPlantId) || METAL_PROJECTS[0];
  const preset = ROLE_PRESETS[selectedRole.id] || ROLE_PRESETS.analyst;
  const roleColor = ROLE_COLORS[selectedRole.id] || '#22d3a4';

  return `
<div class="auth-shell">
  <!-- Left: dark atmospheric panel -->
  <div class="auth-left" style="--role-color: ${roleColor};">
    <!-- Animated mesh background -->
    <div class="auth-mesh"></div>

    <div class="auth-left-content">
      <button class="auth-back" data-action="go-landing">
        <span>←</span> Back to Overview
      </button>

      <div style="flex:1;display:flex;flex-direction:column;justify-content:center;">
        <div class="auth-left-brand">
          <div class="lp-logo-hex" style="width:40px;height:40px;">
            <svg width="40" height="40" viewBox="0 0 36 36">
              <polygon points="18,2 33,10 33,26 18,34 3,26 3,10" fill="none" stroke="${roleColor}" stroke-width="2"/>
              <text x="18" y="23" text-anchor="middle" font-size="13" font-weight="800" fill="${roleColor}">M</text>
            </svg>
          </div>
          <span style="font-size:18px;font-weight:800;color:#f0fdf4;">MetalLCA Workspace</span>
        </div>

        <h2 class="auth-left-title">
          Plant-grade carbon accounting starts here.
        </h2>

        <!-- Role clearance display card -->
        <div class="auth-clearance-card" style="border-color:${roleColor}30;">
          <div class="auth-clearance-head" style="border-color:${roleColor}20;">
            <span class="lp-mono" style="font-size:10px;color:${roleColor};">ACTIVE CLEARANCE</span>
            <div class="auth-clearance-badge" style="background:${roleColor}20;color:${roleColor};">${escapeHtml(selectedRole.badge)}</div>
          </div>
          <div class="auth-clearance-row">
            <span>Identity</span>
            <strong style="color:#f0fdf4;">${escapeHtml(preset.name)}</strong>
          </div>
          <div class="auth-clearance-row">
            <span>Plant Facility</span>
            <strong style="color:#f0fdf4;">${escapeHtml(selectedPlant.metal)} · ${escapeHtml(selectedPlant.location.split('/')[0].trim())}</strong>
          </div>
          <div class="auth-clearance-row" style="border-bottom:none;">
            <span>Scope</span>
            <span style="color:#94a3b8;font-size:12px;text-align:right;">${escapeHtml(preset.clearance)}</span>
          </div>
        </div>

        <!-- Live telemetry mini-strip -->
        <div class="auth-live-strip lp-mono">
          <div class="auth-live-item"><span class="lp-live-dot" style="width:6px;height:6px;background:${roleColor};box-shadow:0 0 0 3px ${roleColor}30;"></span>SCADA 140ms</div>
          <div class="auth-live-sep"></div>
          <div class="auth-live-item">LCA Engine ISO-OK</div>
          <div class="auth-live-sep"></div>
          <div class="auth-live-item">MLflow v1.2.4</div>
        </div>
      </div>

      <div class="auth-left-foot lp-mono">
        <span>TLS 1.3 · OIDC / SAML 2.0</span>
        <span style="color:#334155;">PORT 4173</span>
      </div>
    </div>
  </div>

  <!-- Right: clean auth form -->
  <div class="auth-right">
    <div class="auth-card">

      <!-- Mode tabs -->
      <div class="auth-tabs">
        <button class="auth-tab ${loginMode === 'signin' ? 'active' : ''}" data-action="set-login-mode" data-mode="signin">Sign In</button>
        <button class="auth-tab ${loginMode === 'register' ? 'active' : ''}" data-action="set-login-mode" data-mode="register">Request Access</button>
      </div>

      <div class="auth-card-title">
        ${loginMode === 'signin' ? 'Welcome back.' : 'Provision plant access.'}
      </div>
      <div class="auth-card-sub">
        Select your role to pre-fill credentials, then sign in.
      </div>

      <!-- Role selector grid -->
      <div class="auth-role-grid">
        ${USER_ROLES.map(role => {
          const col = ROLE_COLORS[role.id] || '#22d3a4';
          const isActive = role.id === loginRoleId;
          return `
            <button class="auth-role-btn ${isActive ? 'active' : ''}"
              style="${isActive ? `border-color:${col};background:${col}12;` : ''}"
              data-action="select-login-role" data-role-id="${escapeHtml(role.id)}">
              <span class="auth-role-name">${escapeHtml(role.label.split(' ')[0])}</span>
              <span class="auth-role-badge lp-mono" style="${isActive ? `color:${col};` : ''}">${escapeHtml(role.badge.split(' ')[0])}</span>
            </button>
          `;
        }).join('')}
      </div>

      ${loginError ? `<div class="auth-error">${escapeHtml(loginError)}</div>` : ''}

      <form id="loginForm" class="auth-form">
        ${loginMode === 'register' ? `
          <div class="auth-field">
            <label>Full Name</label>
            <input type="text" name="fullName" value="${escapeHtml(preset.name)}" placeholder="Your full name" required />
          </div>
        ` : ''}

        <div class="auth-field">
          <label>Work Email</label>
          <input type="email" id="loginEmailInput" name="email" value="${escapeHtml(loginEmail)}" placeholder="you@plant.io" required />
        </div>

        <div class="auth-field">
          <label>Plant / Facility</label>
          <select id="loginPlantSelect" name="plantId">
            ${METAL_PROJECTS.map(p => `<option value="${escapeHtml(p.id)}" ${p.id === loginPlantId ? 'selected' : ''}>${escapeHtml(p.name)}</option>`).join('')}
          </select>
        </div>

        <div class="auth-field">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <label>Password / Access Key</label>
            <button type="button" class="auth-link-btn" data-action="toggle-password-vis">${loginShowPassword ? 'Hide' : 'Show'}</button>
          </div>
          <input type="${loginShowPassword ? 'text' : 'password'}" id="loginPasswordInput" name="password" value="${escapeHtml(loginPassword)}" placeholder="Enter access key" required />
        </div>

        <div class="auth-options-row">
          <label class="auth-checkbox-label">
            <input type="checkbox" id="loginRememberCheck" ${loginRemember ? 'checked' : ''} />
            Keep session active
          </label>
          <button type="button" class="auth-link-btn" data-action="fill-demo-creds">Use demo key</button>
        </div>

        <button type="submit" class="auth-submit-btn">
          ${loginMode === 'signin' ? `Enter Workspace →` : 'Provision & Enter →'}
        </button>
      </form>

      <div class="auth-sso-divider"><span>OR ENTERPRISE SSO</span></div>

      <div class="auth-sso-row">
        <button class="auth-sso-btn" data-action="sso-login" data-provider="Microsoft Entra ID">
          <svg width="16" height="16" viewBox="0 0 16 16"><rect x="0" y="0" width="7.5" height="7.5" fill="#f25022"/><rect x="8.5" y="0" width="7.5" height="7.5" fill="#7fba00"/><rect x="0" y="8.5" width="7.5" height="7.5" fill="#00a4ef"/><rect x="8.5" y="8.5" width="7.5" height="7.5" fill="#ffb900"/></svg>
          Entra ID
        </button>
        <button class="auth-sso-btn" data-action="sso-login" data-provider="Okta OIDC">
          <svg width="16" height="16" viewBox="0 0 100 100"><circle cx="50" cy="50" r="50" fill="#007dc1"/><circle cx="50" cy="50" r="22" fill="#fff"/></svg>
          Okta OIDC
        </button>
        <button class="auth-sso-btn" data-action="sso-login" data-provider="Plant mTLS Key">
          <svg width="16" height="16" viewBox="0 0 24 24"><rect x="3" y="11" width="18" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="currentColor" stroke-width="2"/></svg>
          mTLS Card
        </button>
      </div>
    </div>
  </div>
</div>
  `;
}

export { ROLE_PRESETS };
