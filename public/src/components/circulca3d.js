/**
 * CircuLCA 3D WebGL Engine & Interactive Controller.
 * Extracted & componentized from circulca-3d shade.html.
 * Renders 14 morphing aluminium & copper ingots, orbital rings,
 * particle fields, scroll-driven stage transitions, mouse tilt & glow.
 */

let animId = null;
let isInitialized = false;
let resizeHandler = null;
let pointerHandler = null;
let scrollHandler = null;

let rd = null;
let sc = null;
let cam = null;
let outer = null;
let inner = null;
let ms = [];
let rg = [];
let pts = null;
let envD = null;
let envL = null;
let S = [];
let rows = [5, 4, 3, 2];
let N = 14;

let mx = 0;
let my = 0;
let spin = 0;
let last = 0;
let ys = [];

export function show3DCanvas(visible) {
  const gl = document.getElementById('gl');
  const glow = document.getElementById('glow');
  const pr = document.getElementById('pr');
  const tls = document.querySelectorAll('.tl');
  const ld = document.getElementById('ld');

  const display = visible ? '' : 'none';
  if (gl) gl.style.display = display;
  if (glow) glow.style.display = display;
  if (pr) pr.style.display = display;
  tls.forEach((t) => { t.style.display = display; });
  if (ld && !visible) ld.style.display = 'none';

  if (visible) {
    document.body.classList.add('circulca-active');
  } else {
    document.body.classList.remove('circulca-active');
  }
}

export function initCircuLca3D() {
  const cv = document.getElementById('gl');
  const glow = document.getElementById('glow');
  if (!cv || typeof window.THREE === 'undefined') return;

  show3DCanvas(true);

  // Initialize interactive UI hooks (Tilt, Sliders, Chat, Scroll)
  initInteractiveUi();

  // If WebGL is already set up, just recalculate sizes and resume loop
  if (isInitialized && rd && sc && cam) {
    updateSectionPositions();
    if (!animId) {
      last = performance.now();
      animId = requestAnimationFrame(frame);
    }
    return;
  }

  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    rd = new window.THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  } catch (err) {
    console.warn('WebGL init error:', err);
    return;
  }

  rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  rd.toneMapping = window.THREE.ACESFilmicToneMapping;
  rd.toneMappingExposure = 1.15;

  sc = new window.THREE.Scene();
  cam = new window.THREE.PerspectiveCamera(40, 1, 0.1, 100);
  cam.position.set(0, 0.4, 13);

  // Equirectangular environment maps (Dark & Light)
  const pm = new window.THREE.PMREMGenerator(rd);

  // Dark Environment Map
  const cDark = document.createElement('canvas');
  cDark.width = 512;
  cDark.height = 256;
  const gDark = cDark.getContext('2d');
  const grDark = gDark.createLinearGradient(0, 0, 0, 256);
  grDark.addColorStop(0, '#2a3a4a');
  grDark.addColorStop(0.5, '#0c1118');
  grDark.addColorStop(1, '#1a0f08');
  gDark.fillStyle = grDark;
  gDark.fillRect(0, 0, 512, 256);
  gDark.fillStyle = '#fff';
  gDark.fillRect(50, 36, 150, 54);
  gDark.fillRect(330, 20, 90, 40);
  gDark.fillStyle = '#ffb27a';
  gDark.fillRect(250, 90, 70, 90);
  gDark.fillStyle = '#b7a6ff';
  gDark.fillRect(440, 100, 36, 100);
  const txDark = new window.THREE.CanvasTexture(cDark);
  txDark.mapping = window.THREE.EquirectangularReflectionMapping;
  envD = pm.fromEquirectangular(txDark).texture;

  // Light Environment Map
  const cLight = document.createElement('canvas');
  cLight.width = 512;
  cLight.height = 256;
  const gLight = cLight.getContext('2d');
  const grLight = gLight.createLinearGradient(0, 0, 0, 256);
  grLight.addColorStop(0, '#ffffff');
  grLight.addColorStop(0.55, '#d9cfc0');
  grLight.addColorStop(1, '#7d6a55');
  gLight.fillStyle = grLight;
  gLight.fillRect(0, 0, 512, 256);
  gLight.fillStyle = '#fff';
  gLight.fillRect(40, 30, 170, 60);
  gLight.fillRect(320, 20, 120, 50);
  gLight.fillStyle = '#ffd2b0';
  gLight.fillRect(250, 95, 70, 80);
  gLight.fillStyle = '#d6ccff';
  gLight.fillRect(440, 100, 40, 90);
  const txLight = new window.THREE.CanvasTexture(cLight);
  txLight.mapping = window.THREE.EquirectangularReflectionMapping;
  envL = pm.fromEquirectangular(txLight).texture;

  sc.environment = envD;

  const dl = new window.THREE.DirectionalLight(0xffe2c8, 1.2);
  dl.position.set(4, 6, 6);
  sc.add(dl);

  // Extruded Ingot Geometry (Aluminium & Copper)
  const sh = new window.THREE.Shape();
  sh.moveTo(-1.2, 0);
  sh.lineTo(1.2, 0);
  sh.lineTo(0.9, 0.7);
  sh.lineTo(-0.9, 0.7);
  sh.closePath();
  const ge = new window.THREE.ExtrudeGeometry(sh, {
    depth: 1.1,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.07,
    bevelSegments: 4
  });
  ge.center();

  const mAl = new window.THREE.MeshStandardMaterial({ color: 0xe3e9ee, metalness: 1, roughness: 0.20 });
  const mCu = new window.THREE.MeshStandardMaterial({ color: 0xd9703f, metalness: 1, roughness: 0.27 });

  outer = new window.THREE.Group();
  inner = new window.THREE.Group();
  outer.add(inner);
  sc.add(outer);

  // Ingot Layout Presets
  const A = [];
  const B = [];
  const C = [];
  ms = [];

  rows.forEach((n, r) => {
    for (let k = 0; k < n; k++) {
      A.push([(k - (n - 1) / 2) * 2.1, r * 0.6 - 0.9, 0, 0]);
      C.push([(r - 1.5) * 2.8, k * 0.6 - 1.2, 0, 0]);
    }
  });

  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    B.push([Math.cos(a) * 4.6, 0, Math.sin(a) * 4.6, -a + Math.PI / 2]);
  }

  for (let i = 0; i < N; i++) {
    const m = new window.THREE.Mesh(ge, i % 3 === 1 ? mCu : mAl);
    m.scale.setScalar(0.8);
    m.position.set(A[i][0], A[i][1] - 8, A[i][2]);
    inner.add(m);
    ms.push(m);
  }

  // Torus Orbit Rings
  function createRing(r, col, sp, tilt) {
    const p = new window.THREE.Group();
    p.rotation.x = tilt;
    const t = new window.THREE.Mesh(
      new window.THREE.TorusGeometry(r, 0.014, 8, 200),
      new window.THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.55 })
    );
    t.rotation.x = Math.PI / 2;
    p.add(t);
    const d = new window.THREE.Mesh(new window.THREE.SphereGeometry(0.1, 16, 16), new window.THREE.MeshBasicMaterial({ color: col }));
    const pv = new window.THREE.Group();
    d.position.x = r;
    pv.add(d);
    p.add(pv);
    p.userData = { pv, sp };
    inner.add(p);
    return p;
  }
  rg = [createRing(5.8, 0x4df0c0, 0.50, 0.0), createRing(7.0, 0xb7a6ff, -0.35, 0.25)];

  // Particle Starfield
  const pn = 1100;
  const pa = new Float32Array(pn * 3);
  const pc = new Float32Array(pn * 3);
  const col = new window.THREE.Color();
  for (let i = 0; i < pn; i++) {
    const rr = 6 + Math.random() * 16;
    const th = Math.random() * 6.283;
    const ph = Math.acos(2 * Math.random() - 1);
    pa[i * 3] = rr * Math.sin(ph) * Math.cos(th);
    pa[i * 3 + 1] = (rr * Math.cos(ph)) * 0.8;
    pa[i * 3 + 2] = rr * Math.sin(ph) * Math.sin(th) - 4;
    col.set([0xff9a5c, 0x5ef2c0, 0xb7a6ff][Math.floor(Math.random() * 3)]);
    pc[i * 3] = col.r;
    pc[i * 3 + 1] = col.g;
    pc[i * 3 + 2] = col.b;
  }
  const pg = new window.THREE.BufferGeometry();
  pg.setAttribute('position', new window.THREE.BufferAttribute(pa, 3));
  pg.setAttribute('color', new window.THREE.BufferAttribute(pc, 3));
  pts = new window.THREE.Points(
    pg,
    new window.THREE.PointsMaterial({
      size: 0.05,
      vertexColors: true,
      transparent: true,
      opacity: 0.8,
      blending: window.THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  sc.add(pts);

  // Scroll section stage positions
  S = [
    { l: A, x:  3.3, z:  0,  s: 1.15, t: 0.20, sp: 0.35 },
    { l: B, x:  0,   z: -1,  s: 1.00, t: 0.50, sp: 0.18 },
    { l: B, x:  0,   z: -8,  s: 1.30, t: 0.90, sp: 0.12 },
    { l: C, x:  3.4, z:  0,  s: 1.00, t: 0.12, sp: 0.00 },
    { l: A, x: -3.6, z:  0,  s: 0.95, t: 0.20, sp: 0.30 },
    { l: C, x:  3.4, z: -2,  s: 0.90, t: 0.25, sp: 0.10 },
    { l: B, x:  0,   z: -3,  s: 0.90, t: 0.60, sp: 0.20 }
  ];

  pointerHandler = function (e) {
    mx = e.clientX / window.innerWidth - 0.5;
    my = e.clientY / window.innerHeight - 0.5;
    if (glow) {
      glow.style.transform = `translate(${e.clientX}px,${e.clientY}px)`;
    }
  };
  window.addEventListener('pointermove', pointerHandler);

  resizeHandler = function () {
    if (!rd || !cam) return;
    rd.setSize(window.innerWidth, window.innerHeight, false);
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
    updateSectionPositions();
  };
  window.addEventListener('resize', resizeHandler);
  resizeHandler();

  isInitialized = true;
  last = performance.now();
  animId = requestAnimationFrame(frame);
}

function updateSectionPositions() {
  const secs = [].slice.call(document.querySelectorAll('[data-sec]'));
  ys = secs.map((e) => e.offsetTop + e.offsetHeight / 2);
}

function frame(ts) {
  if (!rd || !sc || !cam) return;
  const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tls = [].slice.call(document.querySelectorAll('.tl'));
  const de = document.documentElement;

  const dt = Math.min((ts - last) / 1000, 0.05);
  last = ts;

  const y = window.scrollY + window.innerHeight / 2;
  let j = 0;
  while (j < ys.length - 1 && y > ys[j + 1]) j++;

  const k2 = Math.min(j + 1, S.length - 1);
  let f = (y - ys[j]) / ((ys[k2] - ys[j]) || 1);
  f = Math.max(0, Math.min(1, f));
  f = f * f * (3 - 2 * f); // smoothstep

  const p = S[j] || S[0];
  const q = S[k2] || S[0];
  const L = (u, v) => u + (v - u) * f;
  const mob = window.innerWidth < 900;
  const smMob = window.innerWidth < 520;
  const d = RM ? 1 : 0.07;

  const tx2 = mob ? 0 : L(p.x, q.x);
  const tz = L(p.z, q.z) - (smMob ? 4.5 : mob ? 3 : 0);
  const ts2 = L(p.s, q.s) * (smMob ? 0.48 : mob ? 0.65 : 1);

  outer.position.x += (tx2 - outer.position.x) * d * 0.8;
  outer.position.z += (tz - outer.position.z) * d * 0.8;
  const sc2 = outer.scale.x + (ts2 - outer.scale.x) * d;
  outer.scale.setScalar(sc2);

  for (let n = 0; n < N; n++) {
    const u = p.l[n];
    const v = q.l[n];
    const m2 = ms[n];
    if (m2 && u && v) {
      m2.position.x += (L(u[0], v[0]) - m2.position.x) * d;
      m2.position.y += (L(u[1], v[1]) - m2.position.y) * d;
      m2.position.z += (L(u[2], v[2]) - m2.position.z) * d;
      m2.rotation.y += (L(u[3], v[3]) - m2.rotation.y) * d;
    }
  }

  if (!RM) spin += dt * L(p.sp, q.sp);
  inner.rotation.y = spin + mx * 0.5;
  inner.rotation.x += ((L(p.t, q.t) + my * 0.25) - inner.rotation.x) * d;

  rg.forEach((r) => {
    r.userData.pv.rotation.y += RM ? 0 : dt * r.userData.sp;
  });

  if (pts) {
    pts.rotation.y = RM ? 0 : ts * 0.00002;
    pts.position.y = window.scrollY * 0.0008;
  }

  cam.position.x += (mx * 1.2 - cam.position.x) * 0.04;
  cam.lookAt(0, 0, 0);

  // 3-D tooltip positioning above 4 scenario columns
  const sh2 = j === 3 ? 1 - f : (j === 2 ? f : 0);
  outer.updateMatrixWorld(true);
  for (let c2 = 0; c2 < 4; c2++) {
    if (tls[c2]) {
      if (mob) {
        tls[c2].style.opacity = '0';
        continue;
      }
      const v3 = new window.THREE.Vector3((c2 - 1.5) * 2.8, rows[c2] * 0.6 - 0.75, 0);
      inner.localToWorld(v3);
      v3.project(cam);
      tls[c2].style.opacity = sh2 > 0.15 ? sh2 : 0;
      tls[c2].style.transform = `translate(${((v3.x * 0.5 + 0.5) * window.innerWidth)}px,${((-v3.y * 0.5 + 0.5) * window.innerHeight - 30)}px) translateX(-50%)`;
    }
  }

  const lt = de.getAttribute('data-theme') === 'light';
  sc.environment = lt ? envL : envD;
  rd.toneMappingExposure = lt ? 1 : 1.15;
  if (pts) pts.visible = !lt;

  rd.render(sc, cam);
  animId = requestAnimationFrame(frame);
}

export function destroyCircuLca3D() {
  if (animId) {
    cancelAnimationFrame(animId);
    animId = null;
  }
  show3DCanvas(false);
}

function initInteractiveUi() {
  // Tilt 3D cards
  document.querySelectorAll('.tilt').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(900px) rotateY(${((x - 0.5) * 14)}deg) rotateX(${((0.5 - y) * 14)}deg) translateZ(12px)`;
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });

  // IntersectionObserver for entrance reveals
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) e.target.classList.add('in');
    });
  }, { threshold: 0.18 });
  document.querySelectorAll('.rv').forEach((e) => io.observe(e));

  // Scroll Progress Bar
  const pr = document.getElementById('pr');
  if (pr) {
    const updateProgress = () => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      pr.style.transform = `scaleX(${h > 0 ? window.scrollY / h : 0})`;
    };
    window.addEventListener('scroll', updateProgress, { passive: true });
    updateProgress();
  }

  // Magnetic button hover effect
  document.querySelectorAll('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${((e.clientX - r.left - r.width / 2) * 0.2)}px,${((e.clientY - r.top - r.height / 2) * 0.3)}px)`;
    });
    b.addEventListener('pointerleave', () => {
      b.style.transform = '';
    });
  });

  // What-if live sliders
  const ri = document.getElementById('ri');
  const ei = document.getElementById('ei');
  if (ri && ei) {
    const liveUpdate = () => {
      const r = Number(ri.value);
      const e = Number(ei.value);
      const rvv = document.getElementById('rvv');
      const evv = document.getElementById('evv');
      const mi = document.getElementById('mi');
      const mc = document.getElementById('mc');
      const mk = document.getElementById('mk');

      if (rvv) rvv.textContent = `${r}%`;
      if (evv) evv.textContent = `${e}%`;
      if (mi) mi.style.width = `${Math.max(12, Math.round(100 - r * 0.5 - e * 0.32))}%`;
      if (mc) mc.style.width = `${Math.round(Math.min(92, Math.max(30, 64 - r * 0.14 + e * 0.1)))}%`;
      if (mk) mk.style.width = `${Math.round(Math.min(98, 18 + r * 0.72 + e * 0.08))}%`;
    };
    ri.addEventListener('input', liveUpdate);
    ei.addEventListener('input', liveUpdate);
    liveUpdate();
  }

  // Light / Dark Theme Toggle
  const th = document.getElementById('th');
  const de = document.documentElement;
  if (th) {
    const setTheme = (isLight) => {
      de.setAttribute('data-theme', isLight ? 'light' : 'dark');
      th.textContent = isLight ? 'Dark' : 'Light';
    };
    // Default to current theme or light
    if (!de.getAttribute('data-theme')) {
      setTheme(window.matchMedia('(prefers-color-scheme: light)').matches);
    } else {
      th.textContent = de.getAttribute('data-theme') === 'light' ? 'Dark' : 'Light';
    }
    th.onclick = () => {
      setTheme(de.getAttribute('data-theme') !== 'light');
    };
  }

  // Loader dismiss
  const ld = document.getElementById('ld');
  if (ld) {
    const hideLoader = () => { ld.classList.add('x'); };
    setTimeout(hideLoader, 600);
  }
}
