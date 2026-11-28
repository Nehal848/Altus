/**
 * CircuLCA 3D WebGL Login Controller & Scene.
 * Implements the exact interactive Three.js scene, form validation,
 * password strength indicator, shake feedback, and launch transition
 * from circulca-login (1).html, wired to the SPA workspace router.
 */

let animId = null;
let rd = null;
let resizeHandler = null;
let pointerHandler = null;
let timers = [];

function clearAllTimers() {
  timers.forEach((id) => clearTimeout(id));
  timers = [];
}

export function destroyCircuLcaLogin() {
  clearAllTimers();
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }
  if (pointerHandler) {
    window.removeEventListener('pointermove', pointerHandler);
    pointerHandler = null;
  }
  if (rd) {
    try {
      rd.dispose();
    } catch {
      // ignore disposal errors on torn-down canvas
    }
    rd = null;
  }
}

export function initCircuLcaLogin({ state, rolePresets, onCompleteSignIn, onGoLanding }) {
  destroyCircuLcaLogin();

  const rootEl = document.querySelector('.circulca-login');
  if (!rootEl) return;

  const $ = (s) => rootEl.querySelector(s);
  const de = document.documentElement;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const th = $('#th');
  const setTheme = (isLight) => {
    de.setAttribute('data-theme', isLight ? 'light' : 'dark');
    if (th) th.textContent = isLight ? 'Dark' : 'Light';
  };
  if (th) {
    if (!de.getAttribute('data-theme')) {
      setTheme(window.matchMedia('(prefers-color-scheme: light)').matches);
    } else {
      th.textContent = de.getAttribute('data-theme') === 'light' ? 'Dark' : 'Light';
    }
    th.onclick = () => setTheme(de.getAttribute('data-theme') !== 'light');
  }

  const em = $('#em');
  const pw = $('#pw');
  const nm = $('#nm');
  const msg = $('#msg');
  const go = $('#go');
  const card = $('#card');
  const winEl = $('#win');
  const rm = $('#rm');
  const sb = $('#sb');

  let mode = state.loginMode === 'register' ? 'up' : 'in';
  let foc = 0;
  let dialT = 0;
  let err = 0;
  let win = 0;
  let winGo = 0;
  let mx = 0;
  let my = 0;

  const note = (text, ok = false) => {
    if (!msg) return;
    msg.textContent = text;
    msg.className = ok ? 'n' : '';
  };

  const setMode = (nextMode) => {
    mode = nextMode;
    state.loginMode = nextMode === 'up' ? 'register' : 'signin';
    rootEl.querySelectorAll('.tab').forEach((t) => {
      t.setAttribute('aria-selected', String(t.dataset.m === nextMode));
    });
    rootEl.classList.toggle('reg', nextMode === 'up');
    if (nm) nm.required = nextMode === 'up';
    const ttl = $('#ttl');
    const sub = $('#sub');
    const rl = $('#rl');
    if (ttl) {
      ttl.innerHTML = nextMode === 'up' ? 'Create your <em>workspace.</em>' : 'Welcome <em>back.</em>';
    }
    if (sub) {
      sub.textContent = nextMode === 'up'
        ? 'Set up an account to collect data, estimate gaps and compare scenarios.'
        : 'Pick up your scenarios, hotspots and Circularity Scores where you left off.';
    }
    if (rl) rl.textContent = nextMode === 'up' ? 'I am a' : 'Sign in as';
    if (go && go.firstElementChild) {
      go.firstElementChild.textContent = nextMode === 'up' ? 'Create account' : 'Sign in';
    }
    if (pw) pw.autocomplete = nextMode === 'up' ? 'new-password' : 'current-password';
    note('');
  };

  rootEl.querySelectorAll('.tab').forEach((tab) => {
    tab.onclick = () => setMode(tab.dataset.m);
  });

  // Back to Overview via brand logo
  const brandLink = $('.lg');
  if (brandLink && onGoLanding) {
    brandLink.onclick = (e) => {
      e.preventDefault();
      onGoLanding();
    };
  }

  // Sync role chips with state and preset email
  const presetEmails = new Set(Object.values(rolePresets).map((p) => p.email));
  rootEl.querySelectorAll('input[name="role"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const rId = radio.value;
      const preset = rolePresets[rId] || rolePresets.analyst;
      state.loginRoleId = rId;
      state.loginPlantId = preset.defaultPlant;
      if (em && (!em.value.trim() || presetEmails.has(em.value.trim()))) {
        em.value = preset.email;
        state.loginEmail = preset.email;
      }
      note('');
    });
  });

  // Password visibility toggle
  const eye = $('#eye');
  if (eye && pw) {
    eye.onclick = () => {
      const show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      eye.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    };
  }

  // Forgot password note
  const fg = $('#fg');
  if (fg) {
    fg.onclick = () => note('Use the pre-filled demo key or contact your plant administrator.', true);
  }

  // Password strength meter & state sync
  const updateStrength = () => {
    if (!pw || !sb) return;
    const v = pw.value;
    state.loginPassword = v;
    let s = 0;
    if (v.length >= 8) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/\d/.test(v)) s++;
    if (/[^A-Za-z0-9]/.test(v)) s++;
    sb.style.width = `${v ? Math.max(12, s * 25) : 0}%`;
    sb.style.background = s < 2 ? 'var(--err)' : s < 3 ? 'var(--cu)' : 'var(--aq)';
  };

  if (pw) {
    pw.addEventListener('input', updateStrength);
    updateStrength();
  }
  if (em) {
    em.addEventListener('input', () => {
      state.loginEmail = em.value;
    });
  }
  if (rm) {
    rm.addEventListener('change', () => {
      state.loginRemember = rm.checked;
    });
  }

  // Track focus and typing for 3D ingot pose + dial tick speed
  [em, pw].forEach((el, idx) => {
    if (!el) return;
    el.addEventListener('focus', () => { foc = idx + 1; });
    el.addEventListener('blur', () => { foc = 0; });
    el.addEventListener('input', () => { dialT += 0.2; });
  });

  pointerHandler = (e) => {
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
  };
  window.addEventListener('pointermove', pointerHandler);

  const fail = (text) => {
    note(text);
    err = 1;
    if (card) {
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
    }
  };

  const launchIntoWorkspace = ({ email, fullName, roleId, roleLabel, authMethod }) => {
    clearAllTimers();
    note('');
    if (go) go.classList.add('ld');

    const rawName = (fullName && fullName.trim()) || email.split('@')[0].replace(/[._-]+/g, ' ');
    const firstWord = rawName.split(' ')[0] || 'Friend';
    const displayName = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);

    const t1 = setTimeout(() => {
      const wh = $('#wh');
      const wr = $('#wr');
      if (wh) {
        wh.innerHTML = 'Welcome, <em></em>';
        wh.lastElementChild.textContent = `${displayName}.`;
      }
      if (wr) {
        wr.textContent = `${mode === 'up' ? 'Account created' : 'Access granted'} / ${roleLabel}`;
      }
      winGo = 1;

      const t2 = setTimeout(() => {
        if (winEl) winEl.classList.add('on');
        const t3 = setTimeout(() => {
          const preset = rolePresets[roleId] || rolePresets.analyst;
          destroyCircuLcaLogin();
          onCompleteSignIn({
            email,
            name: (fullName && fullName.trim()) || preset.name,
            roleId,
            plantId: state.loginPlantId || preset.defaultPlant,
            authMethod
          });
        }, 1900);
        timers.push(t3);
      }, 650);
      timers.push(t2);
    }, 450);
    timers.push(t1);
  };

  // Primary Form Submit
  const form = $('#f');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nameVal = nm ? nm.value.trim() : '';
      const emailVal = em ? em.value.trim() : '';
      const pwVal = pw ? pw.value : '';

      if (mode === 'up' && !nameVal) return fail('Please enter your name.');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailVal)) return fail('Enter a valid work email.');
      if (pwVal.length < (mode === 'up' ? 8 : 6)) {
        return fail(mode === 'up' ? 'Use at least 8 characters.' : 'Password must be at least 6 characters.');
      }

      const checkedRadio = rootEl.querySelector('input[name="role"]:checked');
      const roleId = checkedRadio ? checkedRadio.value : state.loginRoleId;
      const roleLabel = checkedRadio?.dataset.roleLabel || roleId;

      launchIntoWorkspace({
        email: emailVal,
        fullName: mode === 'up' ? nameVal : '',
        roleId,
        roleLabel,
        authMethod: mode === 'up' ? 'Created Account' : 'Password Auth'
      });
    });
  }

  // SSO Buttons (Google / Microsoft)
  rootEl.querySelectorAll('.sso button').forEach((btn) => {
    btn.onclick = () => {
      const provider = btn.dataset.s || 'SSO';
      const checkedRadio = rootEl.querySelector('input[name="role"]:checked');
      const roleId = checkedRadio ? checkedRadio.value : state.loginRoleId;
      const roleLabel = checkedRadio?.dataset.roleLabel || roleId;
      const preset = rolePresets[roleId] || rolePresets.analyst;
      const emailVal = (em && em.value.trim()) || preset.email;

      launchIntoWorkspace({
        email: emailVal,
        fullName: preset.name,
        roleId,
        roleLabel,
        authMethod: `SSO (${provider})`
      });
    };
  });

  // Cancel / sign out during transition overlay
  const so = $('#so');
  if (so) {
    so.onclick = () => {
      clearAllTimers();
      if (winEl) winEl.classList.remove('on');
      winGo = 0;
      if (go) go.classList.remove('ld');
      if (sb) sb.style.width = '0';
    };
  }

  // ── Three.js 3D WebGL Stack Scene (exact port of circulca-login (1).html) ──
  const cv = $('#login-gl');
  if (!cv || typeof window.THREE === 'undefined') return;

  try {
    rd = new window.THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  } catch (ex) {
    console.warn('Login WebGL init error:', ex);
    return;
  }

  const THREE = window.THREE;
  rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  rd.toneMapping = THREE.ACESFilmicToneMapping;

  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const pm = new THREE.PMREMGenerator(rd);

  function buildEnv(a, b, c2, boxes) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, a);
    gr.addColorStop(0.5, b);
    gr.addColorStop(1, c2);
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 256);
    boxes.forEach((q) => {
      g.fillStyle = q[0];
      g.fillRect(q[1], q[2], q[3], q[4]);
    });
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping;
    return pm.fromEquirectangular(t).texture;
  }

  const eD = buildEnv('#2a3a4a', '#0c1118', '#1a0f08', [
    ['#fff', 50, 36, 150, 54],
    ['#fff', 330, 20, 90, 40],
    ['#ffb27a', 250, 90, 70, 90],
    ['#b7a6ff', 440, 100, 36, 100]
  ]);
  const eL = buildEnv('#ffffff', '#d9cfc0', '#7d6a55', [
    ['#fff', 40, 30, 170, 60],
    ['#fff', 320, 20, 120, 50],
    ['#ffd2b0', 250, 95, 70, 80],
    ['#d6ccff', 440, 100, 40, 90]
  ]);

  const dl = new THREE.DirectionalLight(0xffe2c8, 1.2);
  dl.position.set(4, 6, 6);
  sc.add(dl);

  const sh = new THREE.Shape();
  sh.moveTo(-1.2, 0);
  sh.lineTo(1.2, 0);
  sh.lineTo(0.9, 0.7);
  sh.lineTo(-0.9, 0.7);
  sh.closePath();

  const ge = new THREE.ExtrudeGeometry(sh, {
    depth: 1.1,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 4
  });
  ge.center();

  const mA = new THREE.MeshStandardMaterial({ color: 0xe3e9ee, metalness: 1, roughness: 0.2 });
  const mC = new THREE.MeshStandardMaterial({ color: 0xd9703f, metalness: 1, roughness: 0.27 });

  const outer = new THREE.Group();
  const stack = new THREE.Group();
  outer.add(stack);
  sc.add(outer);

  [[mA, -0.85, 1.15], [mC, 0, 1.0], [mA, 0.85, 0.85]].forEach((d) => {
    const m = new THREE.Mesh(ge, d[0]);
    m.position.y = d[1];
    m.scale.setScalar(d[2]);
    stack.add(m);
  });

  const rings = [];
  [
    [3.3, 0x5ef2c0, 'x', 0.5, [1.2, 0, 0]],
    [4.1, 0xb7a6ff, 'y', -0.4, [0, 0, 1.05]],
    [4.9, 0xff9a5c, 'z', 0.3, [1, 0.7, 0]]
  ].forEach((d) => {
    const g = new THREE.Group();
    const mt = new THREE.MeshBasicMaterial({ color: d[1], transparent: true, opacity: 0.6 });
    const t = new THREE.Mesh(new THREE.TorusGeometry(d[0], 0.012, 8, 160), mt);
    const dt = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 16), new THREE.MeshBasicMaterial({ color: d[1] }));
    dt.position.x = d[0];
    g.add(t);
    g.add(dt);
    g.rotation.set(d[4][0], d[4][1], d[4][2]);
    g.userData = { ax: d[2], sp: d[3], mt };
    outer.add(g);
    rings.push(g);
  });

  const dial = new THREE.Group();
  const tm = new THREE.MeshBasicMaterial({ color: 0xff9a5c });
  dial.rotation.x = 0.3;
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * 6.283;
    const L = i % 5 === 0 ? 0.34 : 0.16;
    const tk = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, L), tm);
    tk.position.set(Math.cos(a) * 2.7, 0, Math.sin(a) * 2.7);
    tk.rotation.y = -a;
    dial.add(tk);
  }
  outer.add(dial);

  const pn = 700;
  const pa = new Float32Array(pn * 3);
  const pc = new Float32Array(pn * 3);
  const cl = new THREE.Color();
  const cs = [0xff9a5c, 0x5ef2c0, 0xb7a6ff];
  for (let i = 0; i < pn; i++) {
    const rr = 5 + Math.random() * 14;
    const th2 = Math.random() * 6.283;
    const ph = Math.acos(2 * Math.random() - 1);
    pa[i * 3] = rr * Math.sin(ph) * Math.cos(th2);
    pa[i * 3 + 1] = rr * Math.cos(ph) * 0.8;
    pa[i * 3 + 2] = rr * Math.sin(ph) * Math.sin(th2) - 4;
    cl.set(cs[i % 3]);
    pc[i * 3] = cl.r;
    pc[i * 3 + 1] = cl.g;
    pc[i * 3 + 2] = cl.b;
  }

  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
  const pts = new THREE.Points(
    pg,
    new THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sc.add(pts);

  resizeHandler = () => {
    if (!rd) return;
    rd.setSize(window.innerWidth, window.innerHeight, false);
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
  };
  resizeHandler();
  window.addEventListener('resize', resizeHandler);

  const pose = [0, 0.6, -0.6];
  let pc2 = 0;
  let sp = 0;
  let last = performance.now();
  let dr = 0;

  const frame = (ts) => {
    if (!rd) return;
    const dt = Math.min((ts - last) / 1000, 0.05);
    last = ts;

    const lt = de.getAttribute('data-theme') === 'light';
    const mob = window.innerWidth < 900;
    const k = RM ? 1 : 0.08;

    sc.environment = lt ? eL : eD;
    rd.toneMappingExposure = lt ? 1 : 1.15;
    pts.visible = !lt;

    win += ((winGo ? 1 : 0) - win) * (winGo ? 0.03 : 0.06);
    const tx = mob ? 0 : 3.3;
    const ty = mob ? 2.1 : 0;
    const s = mob ? 0.62 : 1;

    outer.position.x += (tx - outer.position.x) * 0.08;
    outer.position.y += (ty - outer.position.y) * 0.08;
    outer.scale.setScalar(s * (1 + win * 0.25));

    pc2 += (pose[foc] - pc2) * k;
    if (!RM) sp += dt * (0.3 + win * 9);
    err *= 0.92;

    stack.rotation.y = sp + pc2 + mx * 0.5;
    stack.rotation.x = my * 0.25;
    stack.rotation.z = Math.sin(ts * 0.05) * err * 0.18;
    stack.position.y = Math.sin(ts * 0.001) * 0.12 + win * win * 3.2;

    rings.forEach((r) => {
      if (!RM) r.rotation[r.userData.ax] += dt * r.userData.sp * (1 + win * 6 + (foc === 2 ? 1.5 : 0));
      r.userData.mt.opacity = 0.6 * (1 - win);
      r.scale.setScalar(1 + win * 1.8);
    });

    dr += (dialT - dr) * 0.12;
    dial.rotation.y = dr;
    dial.scale.setScalar(1 + win * 1.2);
    tm.color.set(pw && pw.value.length >= 8 ? 0x5ef2c0 : 0xff9a5c);

    pts.rotation.y = RM ? 0 : ts * 0.00003;
    pts.scale.setScalar(1 + win);

    cam.position.z = 12 - win * 3.5;
    cam.position.x += (mx * 1.1 - cam.position.x) * 0.04;
    cam.lookAt(0, 0, 0);

    rd.render(sc, cam);
    animId = requestAnimationFrame(frame);
  };

  animId = requestAnimationFrame(frame);
}
