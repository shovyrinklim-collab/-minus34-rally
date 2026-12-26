/* ==========================================================================
-34° RALLY — MERCEDES-AMG E63 BRABUS 800 (v26 — ULTRA GRAPHICS EDITION)
Честный MSAA antialias + Retina DPR до 3.0 + PMREM отражения неба на кузове
HD-текстуры дороги 1024x1024 с блеском льда и снега 512x512 с фактурой наста
Глухое чёрное стартовое меню без просвечивания HUD + натуральные снежные колеи
4 сети АЗС (РОСНЕФТЬ, ЛУКОЙЛ, ГАЗПРОМНЕФТЬ, ТАТНЕФТЬ) + физика Black Russia
========================================================================== */

(() => {
'use strict';

const STORAGE_KEY = 'minus34_rally_settings_v26';

const defaultSettings = {
  seatX: -0.37,
  seatY: 1.09,
  seatZ: -0.22,
  camFov: 68,
  camPitch: -0.09,
  drawDist: 420,
  gfx: 'ultra',
  showFps: true,
  soundEnabled: true,
  thirdPerson: false
};

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultSettings };
    return { ...defaultSettings, ...JSON.parse(raw) };
  } catch (e) {
    return { ...defaultSettings };
  }
}

function saveSettings() {
  try {
    const toSave = {
      seatX: state.seatX,
      seatY: state.seatY,
      seatZ: state.seatZ,
      camFov: state.camFov,
      camPitch: state.camPitch,
      drawDist: state.drawDist,
      gfx: state.gfx,
      showFps: state.showFps,
      soundEnabled: state.soundEnabled,
      thirdPerson: state.thirdPerson
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch (e) {}
}

const saved = loadSavedSettings();

const state = {
  started: false,
  paused: true,
  drawerOpen: false,
  isNight: true,
  snowHeavy: true,
  showFps: saved.showFps,
  gfx: saved.gfx,
  soundEnabled: saved.soundEnabled,
  thirdPerson: Boolean(saved.thirdPerson),
  seatX: saved.seatX,
  seatY: saved.seatY,
  seatZ: saved.seatZ,
  camFov: saved.camFov,
  camPitch: saved.camPitch,
  drawDist: Math.max(100, Math.min(1000, saved.drawDist || 420)),

  lookYaw: 0,
  lookPitch: 0,
  isLooking: false,
  lookReturnDelay: 0,

  speed: 0,
  vx: 0,
  vz: 0,
  yawRate: 0,
  steer: 0,
  steerVisual: 0,
  wheelSpinAngle: 0,
  driftAngle: 0,
  x: 2.3,
  y: 0,
  z: 0,
  heading: 0,
  rpm: 950,
  gear: 1,
  throttle: 0,
  brake: 0,
  handbrake: 0,
  snowDepth: 0,
  distance: 0,
  elapsedTime: 0,
  crashCooldown: 0,
  e63Loaded: false
};

const controls = {
  left: false,
  right: false,
  gas: false,
  brake: false,
  handbrake: false
};

// --- ГЛУХОЕ ЧЁРНОЕ СТАРТОВОЕ МЕНЮ (БЕЗ ПРОСВЕЧИВАНИЯ ПЕДАЛЕЙ И HUD) ---
const menuModalEl = document.getElementById('menuModal');

function syncStartMenuOverlay() {
  if (!menuModalEl) return;
  const hudNodes = document.querySelectorAll(
    '.hud-top, .hud-bottom, .controls-layer, #pacenoteBox, .pacenote-box, .dash-box, #speedGauge, .hud-group'
  );
  if (!state.started && state.paused) {
    menuModalEl.style.background = '#000000';
    menuModalEl.style.backdropFilter = 'none';
    menuModalEl.webkitBackdropFilter = 'none';
    menuModalEl.style.zIndex = '950';
    hudNodes.forEach((el) => { el.style.visibility = 'hidden'; });
  } else {
    menuModalEl.style.background = 'rgba(5, 7, 11, 0.92)';
    hudNodes.forEach((el) => { el.style.visibility = 'visible'; });
  }
}
syncStartMenuOverlay();

// --- THREE.JS РЕНДЕРЕР С ЧЕСТНЫМ MSAA СГЛАЖИВАНИЕМ ---
const canvas = document.getElementById('gameCanvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

const scene = new THREE.Scene();

// --- СИСТЕМА AABB КОЛЛИЗИЙ ---
const collidersBySegment = new Map();

function addSegmentCollider(segIndex, cx, cz, halfW, halfD) {
  if (!collidersBySegment.has(segIndex)) {
    collidersBySegment.set(segIndex, []);
  }
  collidersBySegment.get(segIndex).push({ cx, cz, halfW, halfD });
}

function removeSegmentColliders(segIndex) {
  collidersBySegment.delete(segIndex);
}

// --- СВОБОДНЫЙ ОБЗОР ПАЛЬЦЕМ (1-Е И 3-Е ЛИЦО) ---
let lookTouchId = null;
let lastTouchX = 0;
let lastTouchY = 0;
let lastTapTime = 0;

function isInteractiveTarget(target) {
  if (!target || !target.closest) return false;
  return Boolean(
    target.closest('.ctrl-btn, .top-btn, .hud-pill, #cockpitDrawer, #menuModal, #btnCamView, button, input, label')
  );
}

canvas.addEventListener('touchstart', (e) => {
  if (state.paused || state.drawerOpen) return;
  if (lookTouchId !== null) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (!isInteractiveTarget(t.target)) {
      const now = performance.now();
      if (now - lastTapTime < 280) {
        state.lookYaw = 0;
        state.lookPitch = 0;
        state.lookReturnDelay = 0;
      }
      lastTapTime = now;

      lookTouchId = t.identifier;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      state.isLooking = true;
      state.lookReturnDelay = 1.2;
      break;
    }
  }
}, { passive: true });

canvas.addEventListener('touchmove', (e) => {
  if (lookTouchId === null) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === lookTouchId) {
      const dx = t.clientX - lastTouchX;
      const dy = t.clientY - lastTouchY;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      const sens = 0.0055;
      const maxYaw = state.thirdPerson ? 3.14 : 2.35;
      state.lookYaw = Math.max(-maxYaw, Math.min(maxYaw, state.lookYaw - dx * sens));
      state.lookPitch = Math.max(-0.85, Math.min(0.85, state.lookPitch - dy * sens));
      state.lookReturnDelay = 1.2;
      break;
    }
  }
}, { passive: true });

function endLookTouch(e) {
  if (lookTouchId === null) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === lookTouchId) {
      lookTouchId = null;
      state.isLooking = false;
      break;
    }
  }
}

canvas.addEventListener('touchend', endLookTouch, { passive: true });
canvas.addEventListener('touchcancel', endLookTouch, { passive: true });

let mouseLooking = false;
canvas.addEventListener('mousedown', (e) => {
  if (state.paused || state.drawerOpen || isInteractiveTarget(e.target)) return;
  mouseLooking = true;
  lastTouchX = e.clientX;
  lastTouchY = e.clientY;
  state.isLooking = true;
  state.lookReturnDelay = 1.2;
});
window.addEventListener('mousemove', (e) => {
  if (!mouseLooking) return;
  const dx = e.clientX - lastTouchX;
  const dy = e.clientY - lastTouchY;
  lastTouchX = e.clientX;
  lastTouchY = e.clientY;
  const maxYaw = state.thirdPerson ? 3.14 : 2.35;
  state.lookYaw = Math.max(-maxYaw, Math.min(maxYaw, state.lookYaw - dx * 0.0055));
  state.lookPitch = Math.max(-0.85, Math.min(0.85, state.lookPitch - dy * 0.0055));
  state.lookReturnDelay = 1.2;
});
window.addEventListener('mouseup', () => {
  if (mouseLooking) {
    mouseLooking = false;
    state.isLooking = false;
  }
});

// --- МОРОЗНОЕ НЕБО И КАРТА ОТРАЖЕНИЙ ОКРУЖЕНИЯ (PMREM) ДЛЯ КУЗОВА E63 ---
function createWinterSkyTexture(isNight) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  if (isNight) {
    grad.addColorStop(0.0, '#050912');
    grad.addColorStop(0.45, '#101a2c');
    grad.addColorStop(0.75, '#1f304a');
    grad.addColorStop(0.92, '#334866');
    grad.addColorStop(1.0, '#445b7a');
  } else {
    grad.addColorStop(0.0, '#5a7ca3');
    grad.addColorStop(0.45, '#8fb0d1');
    grad.addColorStop(0.78, '#c5d8eb');
    grad.addColorStop(1.0, '#e6eff8');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  for (let i = 0; i < 18; i++) {
    const rx = Math.random() * 512;
    const ry = 40 + Math.random() * 140;
    const rw = 60 + Math.random() * 140;
    const rh = 10 + Math.random() * 25;
    const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rw * 0.5);
    g.addColorStop(0, isNight ? 'rgba(130, 175, 230, 0.14)' : 'rgba(255, 255, 255, 0.35)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(rx - rw * 0.5, ry - rh, rw, rh * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const skyDayTex = createWinterSkyTexture(false);
const skyNightTex = createWinterSkyTexture(true);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const envDayRT = pmremGenerator.fromEquirectangular(skyDayTex);
const envNightRT = pmremGenerator.fromEquirectangular(skyNightTex);

function applySkyAndEnv() {
  scene.background = state.isNight ? skyNightTex : skyDayTex;
  scene.environment = state.isNight ? envNightRT.texture : envDayRT.texture;
}
applySkyAndEnv();

// --- HD-ТЕКСТУРЫ ДОРОГИ (1024x1024), СНЕГА (512x512), СЛЕДОВ И 4 СЕТЕЙ АЗС ---
function createWinterRoadAssets() {
  const w = 1024;
  const h = 1024;

  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = w;
  mapCanvas.height = h;
  const ctx = mapCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d');

  ctx.fillStyle = '#242933';
  ctx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#c8c8c8';
  rCtx.fillRect(0, 0, w, h);

  for (let i = 0; i < 14000; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const v = 28 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 4},${v + 12})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const drawSnowStrip = (cx, width, alpha) => {
    const g = ctx.createLinearGradient(cx - width, 0, cx + width, 0);
    g.addColorStop(0, 'rgba(216, 228, 242, 0)');
    g.addColorStop(0.5, `rgba(222, 234, 248, ${alpha})`);
    g.addColorStop(1, 'rgba(216, 228, 242, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(cx - width, 0, width * 2, h);

    const rg = rCtx.createLinearGradient(cx - width, 0, cx + width, 0);
    rg.addColorStop(0, 'rgba(240, 240, 240, 0)');
    rg.addColorStop(0.5, 'rgba(245, 245, 245, 0.92)');
    rg.addColorStop(1, 'rgba(240, 240, 240, 0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(cx - width, 0, width * 2, h);
  };

  drawSnowStrip(0, 125, 0.92);
  drawSnowStrip(w, 125, 0.92);
  drawSnowStrip(w * 0.5, 66, 0.55);

  const ruts = [w * 0.24, w * 0.39, w * 0.61, w * 0.76];
  ruts.forEach((rx) => {
    const g = ctx.createLinearGradient(rx - 44, 0, rx + 44, 0);
    g.addColorStop(0, 'rgba(18, 24, 34, 0)');
    g.addColorStop(0.5, 'rgba(24, 34, 48, 0.68)');
    g.addColorStop(1, 'rgba(18, 24, 34, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(rx - 44, 0, 88, h);

    const rg = rCtx.createLinearGradient(rx - 40, 0, rx + 40, 0);
    rg.addColorStop(0, 'rgba(200, 200, 200, 0)');
    rg.addColorStop(0.5, 'rgba(36, 36, 36, 0.94)');
    rg.addColorStop(1, 'rgba(200, 200, 200, 0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(rx - 40, 0, 80, h);
  });

  ctx.fillStyle = 'rgba(235, 240, 248, 0.78)';
  ctx.fillRect(92, 0, 14, h);
  ctx.fillRect(w - 106, 0, 14, h);

  ctx.fillStyle = 'rgba(240, 244, 250, 0.72)';
  for (let y = 32; y < h; y += 170) {
    ctx.fillRect(w * 0.5 - 7, y, 14, 88);
  }

  const mapTex = new THREE.CanvasTexture(mapCanvas);
  mapTex.wrapS = THREE.RepeatWrapping;
  mapTex.wrapT = THREE.RepeatWrapping;
  mapTex.anisotropy = 8;
  mapTex.encoding = THREE.sRGBEncoding;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.wrapS = THREE.RepeatWrapping;
  roughTex.wrapT = THREE.RepeatWrapping;
  roughTex.anisotropy = 8;

  return { mapTex, roughTex };
}

function createSnowGroundAssets() {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dde7f3';
  ctx.fillRect(0, 0, s, s);

  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,255,0.38)' : 'rgba(175,194,218,0.32)';
    ctx.fillRect(x, y, 3, 2);
  }

  for (let i = 0; i < 45; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const rw = 40 + Math.random() * 90;
    const g = ctx.createRadialGradient(x, y, 2, x, y, rw);
    g.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rw, y - 14, rw * 2, 28);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createSignTexture(bgHex, borderOrTextHex, topText, subText) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 256);

  if (subText === '') {
    ctx.strokeStyle = borderOrTextHex;
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(128, 128, 102, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 96px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(topText, 128, 134);
  } else {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, 232, 232);

    ctx.fillStyle = borderOrTextHex;
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(topText, 128, 118);

    ctx.font = 'bold 42px sans-serif';
    ctx.fillText(subText, 128, 188);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createSnowflakeTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(235,245,255,0.7)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

function createTireTrackTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 64, 0);
  g.addColorStop(0.0, 'rgba(95, 118, 148, 0)');
  g.addColorStop(0.25, 'rgba(95, 118, 148, 0.42)');
  g.addColorStop(0.5, 'rgba(72, 94, 125, 0.56)');
  g.addColorStop(0.75, 'rgba(95, 118, 148, 0.42)');
  g.addColorStop(1.0, 'rgba(95, 118, 148, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 128);

  ctx.fillStyle = 'rgba(55, 76, 106, 0.35)';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(12, y + 2, 16, 6);
    ctx.fillRect(36, y + 8, 16, 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const snowflakeTex = createSnowflakeTexture();
const tireTrackTex = createTireTrackTexture();

function createGasTotemTexture(brand) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = brand.primary;
  ctx.fillRect(10, 10, 236, 118);
  ctx.fillStyle = brand.accent;
  ctx.fillRect(10, 116, 236, 12);

  ctx.fillStyle = brand.headerText;
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(brand.name, 128, 76);

  const rows = [
    { label: 'АИ-100', price: brand.p100 },
    { label: 'АИ-95', price: brand.p95 },
    { label: 'ДТ ЗИМА', price: brand.pDt }
  ];

  rows.forEach((row, idx) => {
    const y = 165 + idx * 105;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(18, y, 220, 84);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(row.label, 28, y + 50);

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(row.price, 228, y + 53);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createGasBannerTexture(brand) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = brand.primary;
  ctx.fillRect(0, 0, 512, 64);
  ctx.fillStyle = brand.accent;
  ctx.fillRect(0, 52, 512, 12);
  ctx.fillStyle = brand.headerText;
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${brand.name} • АИ-100 • АИ-95 • ДТ`, 256, 38);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const brandAssets = [
  { name: 'РОСНЕФТЬ', primary: '#facc15', accent: '#ea580c', headerText: '#111827', p100: '76.90', p95: '61.40', pDt: '68.80' },
  { name: 'ЛУКОЙЛ', primary: '#dc2626', accent: '#ffffff', headerText: '#ffffff', p100: '78.50', p95: '62.90', pDt: '70.20' },
  { name: 'ГАЗПРОМНЕФТЬ', primary: '#0284c7', accent: '#38bdf8', headerText: '#ffffff', p100: '77.40', p95: '61.85', pDt: '69.30' },
  { name: 'ТАТНЕФТЬ', primary: '#16a34a', accent: '#ef4444', headerText: '#ffffff', p100: '76.20', p95: '60.95', pDt: '68.10' }
].map((b) => ({
  ...b,
  totemTex: createGasTotemTexture(b),
  bannerTex: createGasBannerTexture(b),
  trimMat: new THREE.MeshStandardMaterial({ color: b.primary, roughness: 0.4, metalness: 0.2 }),
  pumpMat: new THREE.MeshStandardMaterial({ color: b.accent, roughness: 0.42, metalness: 0.25 })
}));
function createShopWindowTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffe4a3');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);
  ctx.fillStyle = '#111827';
  ctx.fillRect(260, 36, 216, 56);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('КОФЕ • КАССА', 368, 72);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

function createWoodWallTexture(baseHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(0, y, 256, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, y + 5, 256, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8;
  return tex;
}

const roadAssets = createWinterRoadAssets();
const snowTex = createSnowGroundAssets();
const speedLimitTex = createSignTexture('#ffffff', '#dc2626', '90', '');
const gasAheadTex = createSignTexture('#1d4ed8', '#ffffff', 'АЗС', '500 м');
const shopWindowTex = createShopWindowTexture();

const houseWallMats = [
  new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#6e4730'), roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#854632'), roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#4b5869'), roughness: 0.82 }),
  new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#7a5838'), roughness: 0.85 })
];

const roadMat = new THREE.MeshStandardMaterial({
  map: roadAssets.mapTex,
  roughnessMap: roadAssets.roughTex,
  roughness: 0.55,
  metalness: 0.08
});

const snowMat = new THREE.MeshStandardMaterial({
  map: snowTex,
  color: 0xd8e4f2,
  roughness: 0.88,
  metalness: 0.02
});

const metalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.65 });
const pineMat = new THREE.MeshStandardMaterial({ color: 0x162b26, roughness: 0.9 });
const treeSnowMat = new THREE.MeshStandardMaterial({ color: 0xe4edf8, roughness: 0.85 });

const sharedTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 6);
const sharedTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.92 });
const sharedCone1 = new THREE.ConeGeometry(2.1, 3.0, 6);
const sharedCone2 = new THREE.ConeGeometry(1.65, 2.6, 6);
const sharedCone3 = new THREE.ConeGeometry(1.15, 2.2, 6);
const sharedSnow1 = new THREE.ConeGeometry(1.85, 1.65, 6);
const sharedSnow2 = new THREE.ConeGeometry(1.45, 1.43, 6);
const sharedSnow3 = new THREE.ConeGeometry(1.01, 1.21, 6);

const sharedPoleGeo = new THREE.CylinderGeometry(0.09, 0.14, 7.6, 6);
const sharedArmGeo = new THREE.BoxGeometry(2.1, 0.1, 0.1);
const sharedBulbGeo = new THREE.BoxGeometry(0.55, 0.14, 0.28);
const sharedBulbMat = new THREE.MeshBasicMaterial({ color: 0xffcf87 });

// --- ГЕОМЕТРИЯ МАГИСТРАЛИ И РАЗНЫЕ АЗС КАЖДЫЕ ~1000 М ---
const ROAD_HALF_WIDTH = 5.8;
const SEGMENT_LEN = 36;
const BACK_SEGMENTS = 5;
const trackSegments = [];

function getForwardSegmentsCount() {
  return Math.max(5, Math.min(30, Math.ceil(state.drawDist / SEGMENT_LEN) + 2));
}

function getGasInfoForBucket(bucket) {
  const jitter = ((Math.abs(bucket * 7 + 3) % 5) - 2);
  const segIndex = bucket * 28 + 25 + jitter;
  const side = Math.abs(bucket) % 2 === 0 ? 1 : -1;
  const brandIndex = ((bucket % brandAssets.length) + brandAssets.length) % brandAssets.length;
  return { segIndex, side, brand: brandAssets[brandIndex] };
}

function getGasStationAtSegment(segIndex) {
  const approxBucket = Math.round((segIndex - 25) / 28);
  for (let b = approxBucket - 1; b <= approxBucket + 1; b++) {
    const info = getGasInfoForBucket(b);
    if (info.segIndex === segIndex) return info;
  }
  return null;
}

function getNextGasStation(curSeg) {
  const approxBucket = Math.floor((curSeg - 25) / 28);
  let best = null;
  for (let b = approxBucket - 1; b <= approxBucket + 3; b++) {
    const info = getGasInfoForBucket(b);
    if (info.segIndex >= curSeg - 1) {
      if (!best || info.segIndex < best.segIndex) best = info;
    }
  }
  return best;
}

function getRoadCenterX(z) {
  return (
    Math.sin(z * 0.0022) * 44 +
    Math.sin(z * 0.0055 + 1.1) * 16 +
    Math.cos(z * 0.0012) * 24
  );
}

function getRoadSlopeX(z) {
  return (
    0.0022 * 44 * Math.cos(z * 0.0022) +
    0.0055 * 16 * Math.cos(z * 0.0055 + 1.1) -
    0.0012 * 24 * Math.sin(z * 0.0012)
  );
}

function getRoadHeightY(z) {
  return (
    Math.sin(z * 0.0036) * 4.2 +
    Math.cos(z * 0.0080 + 0.5) * 1.6
  );
}

function getRoadSlopeY(z) {
  return (
    0.0036 * 4.2 * Math.cos(z * 0.0036) -
    0.0080 * 1.6 * Math.sin(z * 0.0080 + 0.5)
  );
}

function createPineTree() {
  const tree = new THREE.Group();
  const trunk = new THREE.Mesh(sharedTrunkGeo, sharedTrunkMat);
  trunk.position.y = 0.9;
  tree.add(trunk);

  const g1 = new THREE.Mesh(sharedCone1, pineMat); g1.position.y = 2.6;
  const s1 = new THREE.Mesh(sharedSnow1, treeSnowMat); s1.position.y = 3.32;
  const g2 = new THREE.Mesh(sharedCone2, pineMat); g2.position.y = 4.3;
  const s2 = new THREE.Mesh(sharedSnow2, treeSnowMat); s2.position.y = 4.92;
  const g3 = new THREE.Mesh(sharedCone3, pineMat); g3.position.y = 5.8;
  const s3 = new THREE.Mesh(sharedSnow3, treeSnowMat); s3.position.y = 6.32;

  tree.add(g1, s1, g2, s2, g3, s3);
  return tree;
}

const sharedRoofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 });
const sharedWinMat = new THREE.MeshBasicMaterial({ color: 0xffd782 });

function createVillageHouse(variant) {
  const house = new THREE.Group();
  const wallMat = houseWallMats[Math.abs(variant) % houseWallMats.length];
  const width = 7.0;
  const depth = 8.6;
  const height = 3.6;

  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
  body.position.y = height / 2;
  house.add(body);

  const roofGeo = new THREE.ConeGeometry(6.4, 2.5, 4);
  const roof = new THREE.Mesh(roofGeo, sharedRoofMat);
  roof.position.y = height + 1.2;
  roof.rotation.y = Math.PI / 4;
  house.add(roof);

  const snowRoof = new THREE.Mesh(roofGeo, treeSnowMat);
  snowRoof.scale.set(1.03, 0.96, 1.03);
  snowRoof.position.y = height + 1.34;
  snowRoof.rotation.y = Math.PI / 4;
  house.add(snowRoof);

  [-1.7, 1.7].forEach((zOff) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.35), sharedWinMat);
    win.rotation.y = -Math.PI / 2;
    win.position.set(-width / 2 - 0.05, 1.95, zOff);
    house.add(win);
  });

  return house;
}

function createStreetLamp(sideSign) {
  const lamp = new THREE.Group();
  const pole = new THREE.Mesh(sharedPoleGeo, metalMat);
  pole.position.y = 3.8;
  lamp.add(pole);

  const arm = new THREE.Mesh(sharedArmGeo, metalMat);
  arm.position.set(-sideSign * 0.95, 7.5, 0);
  lamp.add(arm);

  const bulb = new THREE.Mesh(sharedBulbGeo, sharedBulbMat);
  bulb.position.set(-sideSign * 1.8, 7.42, 0);
  lamp.add(bulb);

  return lamp;
}

function createGasStation(sideSign, brand) {
  const s = sideSign === -1 ? -1 : 1;
  const azs = new THREE.Group();

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(21, 0.18, 62),
    new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.5, metalness: 0.1 })
  );
  apron.position.set(s * 13.0, -0.02, 0);
  azs.add(apron);

  const shop = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 4.3, 16.5),
    new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.6 })
  );
  shop.position.set(s * 18.6, 2.15, -3.5);
  azs.add(shop);

  const shopTrim = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.55, 17.0),
    brand.trimMat
  );
  shopTrim.position.set(s * 18.6, 4.25, -3.5);
  azs.add(shopTrim);

  const shopSnow = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.32, 16.8), treeSnowMat);
  shopSnow.position.set(s * 18.6, 4.62, -3.5);
  azs.add(shopSnow);

  const windowGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(13.2, 2.6),
    new THREE.MeshBasicMaterial({ map: shopWindowTex })
  );
  windowGlow.rotation.y = s === 1 ? -Math.PI / 2 : Math.PI / 2;
  windowGlow.position.set(s * 14.36, 1.88, -3.5);
  azs.add(windowGlow);

  const canopyMain = new THREE.Mesh(
    new THREE.BoxGeometry(9.8, 1.08, 22.0),
    new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.45, metalness: 0.3 })
  );
  canopyMain.position.set(s * 10.2, 5.25, 2);
  azs.add(canopyMain);

  const canopyCeiling = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 21.2),
    new THREE.MeshBasicMaterial({ color: 0xfff3d6, side: THREE.DoubleSide })
  );
  canopyCeiling.rotation.x = Math.PI / 2;
  canopyCeiling.position.set(s * 10.2, 4.70, 2);
  azs.add(canopyCeiling);

  const bannerMat = new THREE.MeshBasicMaterial({ map: brand.bannerTex });
  const roadSideBanner = new THREE.Mesh(new THREE.PlaneGeometry(21.6, 1.05), bannerMat);
  roadSideBanner.rotation.y = s === 1 ? -Math.PI / 2 : Math.PI / 2;
  roadSideBanner.position.set(s * 5.28, 5.25, 2);
  azs.add(roadSideBanner);

  const canopySnow = new THREE.Mesh(new THREE.BoxGeometry(9.9, 0.34, 22.1), treeSnowMat);
  canopySnow.position.set(s * 10.2, 5.92, 2);
  azs.add(canopySnow);

  const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.5, metalness: 0.35 });

  [-5.2, 9.2].forEach((zOff) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.56, 4.8, 0.56), pillarMat);
    pillar.position.set(s * 10.2, 2.4, zOff);
    azs.add(pillar);

    const band = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.62), brand.trimMat);
    band.position.set(s * 10.2, 1.5, zOff);
    azs.add(band);

    const pumpZ = zOff + (zOff < 0 ? 2.0 : -2.0);
    const pumpLow = new THREE.Mesh(new THREE.BoxGeometry(1.08, 1.8, 0.72), brand.pumpMat);
    pumpLow.position.set(s * 10.2, 0.9, pumpZ);
    azs.add(pumpLow);
  });

  const totemGroup = new THREE.Group();
  const totemFaceMat = new THREE.MeshBasicMaterial({ map: brand.totemTex });
  const faceFront = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 8.15), totemFaceMat);
  faceFront.position.z = 0.28;
  const faceBack = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 8.15), totemFaceMat);
  faceBack.rotation.y = Math.PI;
  faceBack.position.z = -0.28;
  totemGroup.add(faceFront, faceBack);
  totemGroup.position.set(s * 7.2, 4.1, 24.5);
  totemGroup.rotation.y = s === 1 ? -0.22 : 0.22;
  azs.add(totemGroup);

  return azs;
}
function createRoadSign(tex, sideSign) {
  const signGroup = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 6), metalMat);
  post.position.y = 1.35;
  signGroup.add(post);

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
  );
  plate.position.y = 2.45;
  signGroup.add(plate);

  signGroup.position.x = sideSign * (ROAD_HALF_WIDTH + 1.35);
  return signGroup;
}

function buildTrackSegmentMesh(zStart, zEnd, segIndex) {
  const group = new THREE.Group();
  const steps = 4;
  const stepLen = (zEnd - zStart) / steps;

  const gasHere = getGasStationAtSegment(segIndex);
  const gasPrev = getGasStationAtSegment(segIndex - 1);
  const gasNext = getGasStationAtSegment(segIndex + 1);

  for (let s = 0; s < steps; s++) {
    const z0 = zStart + s * stepLen;
    const z1 = z0 + stepLen;
    const zMid = (z0 + z1) * 0.5;

    const x0 = getRoadCenterX(z0);
    const x1 = getRoadCenterX(z1);
    const y0 = getRoadHeightY(z0);
    const y1 = getRoadHeightY(z1);

    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz) + 0.45;

    const yaw = Math.atan2(-dx, -dz);
    const pitch = Math.atan2(dy, Math.hypot(dx, dz));

    const roadPiece = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2, 0.22, len), roadMat);
    roadPiece.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.11, zMid);
    roadPiece.rotation.order = 'YXZ';
    roadPiece.rotation.y = yaw;
    roadPiece.rotation.x = pitch;
    group.add(roadPiece);

    const groundPiece = new THREE.Mesh(new THREE.PlaneGeometry(240, len + 1.4), snowMat);
    groundPiece.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.22, zMid);
    groundPiece.rotation.order = 'YXZ';
    groundPiece.rotation.y = yaw;
    groundPiece.rotation.x = -Math.PI / 2 + pitch;
    group.add(groundPiece);

    [-1, 1].forEach((side) => {
      if (gasHere && gasHere.side === side) return;
      const bank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, len + 0.35), snowMat);
      bank.position.set(
        (x0 + x1) * 0.5 + side * (ROAD_HALF_WIDTH + 1.9),
        (y0 + y1) * 0.5 + 0.12,
        zMid
      );
      bank.rotation.order = 'YXZ';
      bank.rotation.y = yaw;
      bank.rotation.x = pitch;
      group.add(bank);
    });
  }

  const zMidSeg = (zStart + zEnd) * 0.5;
  const cx = getRoadCenterX(zMidSeg);
  const cy = getRoadHeightY(zMidSeg);
  const yawSeg = Math.atan2(-getRoadSlopeX(zMidSeg), -1);

  const isNearGasSide = (side) => {
    if (gasHere && gasHere.side === side) return true;
    if (gasPrev && gasPrev.side === side) return true;
    if (gasNext && gasNext.side === side) return true;
    return false;
  };

  [-1, 1].forEach((side) => {
    if (gasHere && gasHere.side === side) return;

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, SEGMENT_LEN + 0.4), metalMat);
    rail.position.set(cx + side * (ROAD_HALF_WIDTH + 0.65), cy + 0.58, zMidSeg);
    rail.rotation.y = yawSeg;
    group.add(rail);

    const reflector = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.12, 0.25),
      new THREE.MeshBasicMaterial({ color: side === 1 ? 0xef4444 : 0xfbbf24 })
    );
    reflector.position.set(cx + side * (ROAD_HALF_WIDTH + 0.64), cy + 0.62, zMidSeg);
    group.add(reflector);
  });

  if (gasHere) {
    const s = gasHere.side === -1 ? -1 : 1;
    const azs = createGasStation(s, gasHere.brand);
    azs.position.set(cx, cy, zMidSeg);
    azs.rotation.y = yawSeg;
    group.add(azs);

    const cosA = Math.cos(yawSeg);
    const sinA = Math.sin(yawSeg);
    const toWorldAZS = (lx, lz) => ({
      x: cx + lx * cosA + lz * sinA,
      z: zMidSeg - lx * sinA + lz * cosA
    });

    const shopW = toWorldAZS(s * 18.6, -3.5);
    addSegmentCollider(segIndex, shopW.x, shopW.z, 4.3, 8.3);

    [-5.2, 9.2].forEach((zOff) => {
      const pW = toWorldAZS(s * 10.2, zOff);
      addSegmentCollider(segIndex, pW.x, pW.z, 0.85, 2.2);
    });

    const totW = toWorldAZS(s * 7.2, 24.5);
    addSegmentCollider(segIndex, totW.x, totW.z, 1.0, 0.55);
  }

  const gas500m = getGasStationAtSegment(segIndex + 14);
  if (gas500m) {
    const s = gas500m.side;
    const sign = createRoadSign(gasAheadTex, s);
    sign.position.set(cx + s * (ROAD_HALF_WIDTH + 1.4), cy, zMidSeg);
    sign.rotation.y = yawSeg;
    group.add(sign);
  }

  if (segIndex !== 0 && segIndex % 11 === 0) {
    const sign = createRoadSign(speedLimitTex, 1);
    sign.position.set(cx + (ROAD_HALF_WIDTH + 1.4), cy, zMidSeg);
    sign.rotation.y = yawSeg;
    group.add(sign);
  }

  const mod9 = ((segIndex % 9) + 9) % 9;
  const houseSide = mod9 === 6 ? -1 : 1;
  const hasHouses = !isNearGasSide(houseSide) && (mod9 === 2 || mod9 === 3 || mod9 === 6);
  if (hasHouses) {
    const house = createVillageHouse(segIndex);
    const hx = cx + houseSide * (ROAD_HALF_WIDTH + 14.0);
    const hRot = houseSide === 1 ? yawSeg : yawSeg + Math.PI;
    house.position.set(hx, cy - 0.1, zMidSeg);
    house.rotation.y = hRot;
    group.add(house);

    const cH = Math.abs(Math.cos(hRot));
    const sH = Math.abs(Math.sin(hRot));
    addSegmentCollider(segIndex, hx, zMidSeg, (7.0 * cH + 8.6 * sH) * 0.5, (7.0 * sH + 8.6 * cH) * 0.5);
  }

  if (segIndex % 2 === 0) {
    const side = (segIndex / 2) % 2 === 0 ? 1 : -1;
    if (!(gasHere && gasHere.side === side)) {
      const lamp = createStreetLamp(side);
      lamp.position.set(cx + side * (ROAD_HALF_WIDTH + 1.15), cy, zMidSeg);
      lamp.rotation.y = yawSeg;
      group.add(lamp);
    }
  }

  const treeCount = 5;
  for (let t = 0; t < treeCount; t++) {
    const side = t % 2 === 0 ? 1 : -1;
    if (isNearGasSide(side)) continue;
    if (hasHouses && houseSide === side) continue;

    const tz = zStart + (t / treeCount) * SEGMENT_LEN;
    const tx = getRoadCenterX(tz) + side * (ROAD_HALF_WIDTH + 11.5 + ((Math.abs(t * 7 + segIndex * 3)) % 24));
    const ty = getRoadHeightY(tz) - 0.2;

    const tree = createPineTree();
    const s = 0.85 + ((Math.abs(segIndex + t)) % 5) * 0.22;
    tree.scale.setScalar(s);
    tree.position.set(tx, ty, tz);
    group.add(tree);

    addSegmentCollider(segIndex, tx, tz, 0.35 * s, 0.35 * s);
  }

  return group;
}

let minGeneratedSeg = -BACK_SEGMENTS;
let maxGeneratedSeg = getForwardSegmentsCount() - 1;

function initHighway() {
  trackSegments.forEach((s) => scene.remove(s.mesh));
  trackSegments.length = 0;
  collidersBySegment.clear();

  const fwdCount = getForwardSegmentsCount();
  const curSeg = Math.floor(-state.z / SEGMENT_LEN);
  minGeneratedSeg = curSeg - BACK_SEGMENTS;
  maxGeneratedSeg = curSeg + fwdCount - 1;

  for (let idx = minGeneratedSeg; idx <= maxGeneratedSeg; idx++) {
    const zStart = -idx * SEGMENT_LEN;
    const zEnd = -(idx + 1) * SEGMENT_LEN;
    const mesh = buildTrackSegmentMesh(zStart, zEnd, idx);
    scene.add(mesh);
    trackSegments.push({ index: idx, zStart, zEnd, mesh });
  }
}

function updateHighway() {
  const currentSegIdx = Math.floor(-state.z / SEGMENT_LEN);
  const fwdCount = getForwardSegmentsCount();

  while (maxGeneratedSeg < currentSegIdx + fwdCount - 1) {
    maxGeneratedSeg++;
    const zStart = -maxGeneratedSeg * SEGMENT_LEN;
    const zEnd = -(maxGeneratedSeg + 1) * SEGMENT_LEN;
    const mesh = buildTrackSegmentMesh(zStart, zEnd, maxGeneratedSeg);
    scene.add(mesh);
    trackSegments.push({ index: maxGeneratedSeg, zStart, zEnd, mesh });
  }

  while (minGeneratedSeg > currentSegIdx - BACK_SEGMENTS) {
    minGeneratedSeg--;
    const zStart = -minGeneratedSeg * SEGMENT_LEN;
    const zEnd = -(minGeneratedSeg + 1) * SEGMENT_LEN;
    const mesh = buildTrackSegmentMesh(zStart, zEnd, minGeneratedSeg);
    scene.add(mesh);
    trackSegments.unshift({ index: minGeneratedSeg, zStart, zEnd, mesh });
  }

  while (trackSegments.length > 0 && trackSegments[0].index < currentSegIdx - BACK_SEGMENTS - 1) {
    const old = trackSegments.shift();
    scene.remove(old.mesh);
    removeSegmentColliders(old.index);
    minGeneratedSeg = old.index + 1;
  }

  while (trackSegments.length > 0 && trackSegments[trackSegments.length - 1].index > currentSegIdx + fwdCount + 1) {
    const old = trackSegments.pop();
    scene.remove(old.mesh);
    removeSegmentColliders(old.index);
    maxGeneratedSeg = old.index - 1;
  }
}

initHighway();
state.x = getRoadCenterX(0) + 2.3;
state.y = getRoadHeightY(0);
state.heading = Math.atan2(-getRoadSlopeX(0), -1);

const modelStatusEl = document.getElementById('modelStatus');
const btnStartEl = document.getElementById('btnStart');

function updateModelStatus() {
  if (!modelStatusEl) return;
  if (state.e63Loaded) {
    modelStatusEl.style.color = '#34d399';
    modelStatusEl.textContent = 'E63 Brabus 800 и трасса -34° готовы';
  } else {
    modelStatusEl.style.color = '#fbbf24';
    modelStatusEl.textContent = 'Загрузка Mercedes-AMG E63...';
  }
}
updateModelStatus();

// --- ОБЪЁМНАЯ ЗИМНЯЯ МЕТЕЛЬ ---
function createSnowLayer(count, size, areaX, areaZ) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * areaX;
    pos[i * 3 + 1] = Math.random() * 11;
    pos[i * 3 + 2] = (Math.random() - 0.5) * areaZ;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0xffffff,
    map: snowflakeTex,
    size: size,
    transparent: true,
    opacity: 0.85,
    depthWrite: false
  });
  return new THREE.Points(geo, mat);
}

const snowNear = createSnowLayer(850, 0.14, 22, 32);
const snowFar = createSnowLayer(1050, 0.22, 52, 62);
scene.add(snowNear);
scene.add(snowFar);

// --- НАТУРАЛЬНЫЕ СЛЕДЫ ВДАВЛЕННОГО СНЕГА С ПЛАВНЫМ РАСТВОРЕНИЕМ ---
const MAX_TRACK_QUADS = 560;
const trackPositions = new Float32Array(MAX_TRACK_QUADS * 6 * 3);
const trackUVs = new Float32Array(MAX_TRACK_QUADS * 6 * 2);
const trackColors = new Float32Array(MAX_TRACK_QUADS * 6 * 3);
const trackBirthTimes = new Float32Array(MAX_TRACK_QUADS);

const trackGeo = new THREE.BufferGeometry();
trackGeo.setAttribute('position', new THREE.BufferAttribute(trackPositions, 3));
trackGeo.setAttribute('uv', new THREE.BufferAttribute(trackUVs, 2));
trackGeo.setAttribute('color', new THREE.BufferAttribute(trackColors, 3));

const trackMat = new THREE.MeshBasicMaterial({
  map: tireTrackTex,
  transparent: true,
  opacity: 0.56,
  vertexColors: true,
  depthWrite: false,
  polygonOffset: true,
  polygonOffsetFactor: -2,
  side: THREE.DoubleSide
});

const snowTracksMesh = new THREE.Mesh(trackGeo, trackMat);
snowTracksMesh.frustumCulled = false;
scene.add(snowTracksMesh);

let trackQuadCursor = 0;
const wheelLocalOffsets = [
  new THREE.Vector3(-0.84, 0, -1.48),
  new THREE.Vector3(0.84, 0, -1.48),
  new THREE.Vector3(-0.84, 0, 1.48),
  new THREE.Vector3(0.84, 0, 1.48)
];
const prevWheelWorld = [null, null, null, null];
const wheelVCoords = [0, 0, 0, 0];
const tmpWheelPos = new THREE.Vector3();

function isPointOnSnow(wx, wz) {
  const segIdx = Math.floor(-wz / SEGMENT_LEN);
  const gasSeg = getGasStationAtSegment(segIdx) || getGasStationAtSegment(segIdx - 1) || getGasStationAtSegment(segIdx + 1);
  const roadCenter = getRoadCenterX(wz);
  const offset = wx - roadCenter;
  let halfW = ROAD_HALF_WIDTH - 0.12;
  if (gasSeg) {
    if ((gasSeg.side === 1 && offset > 0) || (gasSeg.side === -1 && offset < 0)) {
      halfW = ROAD_HALF_WIDTH + 16.5;
    }
  }
  return Math.abs(offset) > halfW;
}

function getSnowSurfaceY(wx, wz) {
  const roadCenter = getRoadCenterX(wz);
  const distFromCenter = Math.abs(wx - roadCenter);
  const baseY = getRoadHeightY(wz);
  if (distFromCenter >= ROAD_HALF_WIDTH + 0.15 && distFromCenter <= ROAD_HALF_WIDTH + 3.65) {
    return baseY + 0.455;
  }
  return baseY - 0.185;
}

function addSnowTrackSegment(wheelIdx, p0, p1, halfWidth, nowSec) {
  const dx = p1.x - p0.x;
  const dz = p1.z - p0.z;
  const len = Math.hypot(dx, dz);
  if (len < 0.08 || len > 3.5) return;

  const nx = (-dz / len) * halfWidth;
  const nz = (dx / len) * halfWidth;

  const y0 = getSnowSurfaceY(p0.x, p0.z);
  const y1 = getSnowSurfaceY(p1.x, p1.z);

  const v0 = wheelVCoords[wheelIdx];
  const v1 = v0 + len * 0.95;
  wheelVCoords[wheelIdx] = v1;

  const q = trackQuadCursor;
  const base = q * 18;
  const uvBase = q * 12;

  trackPositions[base]      = p0.x - nx; trackPositions[base + 1]  = y0; trackPositions[base + 2]  = p0.z - nz;
  trackPositions[base + 3]  = p0.x + nx; trackPositions[base + 4]  = y0; trackPositions[base + 5]  = p0.z + nz;
  trackPositions[base + 6]  = p1.x + nx; trackPositions[base + 7]  = y1; trackPositions[base + 8]  = p1.z + nz;

  trackPositions[base + 9]  = p0.x - nx; trackPositions[base + 10] = y0; trackPositions[base + 11] = p0.z - nz;
  trackPositions[base + 12] = p1.x + nx; trackPositions[base + 13] = y1; trackPositions[base + 14] = p1.z + nz;
  trackPositions[base + 15] = p1.x - nx; trackPositions[base + 16] = y1; trackPositions[base + 17] = p1.z - nz;

  trackUVs[uvBase]      = 0; trackUVs[uvBase + 1]  = v0;
  trackUVs[uvBase + 2]  = 1; trackUVs[uvBase + 3]  = v0;
  trackUVs[uvBase + 4]  = 1; trackUVs[uvBase + 5]  = v1;

  trackUVs[uvBase + 6]  = 0; trackUVs[uvBase + 7]  = v0;
  trackUVs[uvBase + 8]  = 1; trackUVs[uvBase + 9]  = v1;
  trackUVs[uvBase + 10] = 0; trackUVs[uvBase + 11] = v1;

  for (let k = 0; k < 18; k++) trackColors[base + k] = 1.0;
  trackBirthTimes[q] = nowSec;

  trackQuadCursor = (trackQuadCursor + 1) % MAX_TRACK_QUADS;
}

function updateSnowTracks() {
  const nowSec = performance.now() * 0.001;
  const cosH = Math.cos(state.heading);
  const sinH = Math.sin(state.heading);

  for (let i = 0; i < 4; i++) {
    const off = wheelLocalOffsets[i];
    const wx = state.x + off.x * cosH + off.z * sinH;
    const wz = state.z - off.x * sinH + off.z * cosH;

    if (isPointOnSnow(wx, wz)) {
      tmpWheelPos.set(wx, 0, wz);
      if (prevWheelWorld[i]) {
        const dist = Math.hypot(wx - prevWheelWorld[i].x, wz - prevWheelWorld[i].z);
        if (dist >= 0.25) {
          const trackHalfW = 0.17 + Math.min(0.14, Math.abs(state.driftAngle) * 0.22);
          addSnowTrackSegment(i, prevWheelWorld[i], tmpWheelPos, trackHalfW, nowSec);
          prevWheelWorld[i].copy(tmpWheelPos);
        }
      } else {
        prevWheelWorld[i] = tmpWheelPos.clone();
      }
    } else {
      prevWheelWorld[i] = null;
    }
  }

  for (let q = 0; q < MAX_TRACK_QUADS; q++) {
    const born = trackBirthTimes[q];
    if (born <= 0) continue;
    const age = nowSec - born;
    const base = q * 18;
    if (age > 11.0) {
      for (let k = 0; k < 6; k++) trackPositions[base + k * 3 + 1] = -999;
      trackBirthTimes[q] = 0;
    } else if (age > 5.5) {
      const fade = Math.max(0.12, 1.0 - (age - 5.5) / 5.5);
      for (let k = 0; k < 18; k++) trackColors[base + k] = fade;
    }
  }

  trackGeo.attributes.position.needsUpdate = true;
  trackGeo.attributes.uv.needsUpdate = true;
  trackGeo.attributes.color.needsUpdate = true;
}

function clearSnowTracks() {
  trackPositions.fill(0);
  trackBirthTimes.fill(0);
  trackQuadCursor = 0;
  for (let i = 0; i < 4; i++) {
    prevWheelWorld[i] = null;
    wheelVCoords[i] = 0;
  }
  trackGeo.attributes.position.needsUpdate = true;
}
// --- ОСВЕЩЕНИЕ СЦЕНЫ И ТУМАН ---
const ambientLight = new THREE.AmbientLight(0x6e8ab8, 0.72);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xbfd9ff, 0.85);
sunLight.position.set(35, 60, 25);
scene.add(sunLight);

const fog = new THREE.FogExp2(0x09111f, 0.0028);
scene.fog = fog;

function applyEnvironmentAndAtmosphere() {
  applySkyAndEnv();

  if (state.isNight) {
    ambientLight.color.setHex(0x6b87b5);
    ambientLight.intensity = 0.72;
    sunLight.color.setHex(0x9ec5fe);
    sunLight.intensity = 0.65;
    fog.color.setHex(0x08101d);
  } else {
    ambientLight.color.setHex(0xcbe0f5);
    ambientLight.intensity = 1.15;
    sunLight.color.setHex(0xffffff);
    sunLight.intensity = 1.35;
    fog.color.setHex(0xbcd1e6);
  }

  fog.density = Math.max(0.0007, Math.min(0.0095, 1.12 / state.drawDist));

  if (typeof carBodyGroup !== 'undefined') {
    carBodyGroup.traverse((obj) => {
      if (obj.isMesh && obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
            m.envMapIntensity = state.isNight ? 2.1 : 1.55;
            m.needsUpdate = true;
          }
        });
      }
    });
  }
}

// --- MERCEDES-AMG E63 BRABUS 800, ДВОЙНОЙ ПОИСК РУЛЯ И КОНТАКТНАЯ ТЕНЬ ---
const carRoot = new THREE.Group();
carRoot.position.set(state.x, state.y, state.z);
carRoot.rotation.order = 'YXZ';
carRoot.rotation.y = state.heading;
scene.add(carRoot);

const carBodyGroup = new THREE.Group();
carBodyGroup.rotation.order = 'YXZ';
carRoot.add(carBodyGroup);

function createContactShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 256, 24, 128, 256, 124);
  g.addColorStop(0.0, 'rgba(0, 0, 0, 0.82)');
  g.addColorStop(0.62, 'rgba(0, 0, 0, 0.44)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.scale(1, 2.0);
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

const contactShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(2.48, 5.32),
  new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1
  })
);
contactShadow.rotation.x = -Math.PI / 2;
contactShadow.position.y = 0.025;
carRoot.add(contactShadow);

// Светодиодные фары E63 (светим вперёд по -Z)
const headLightL = new THREE.SpotLight(0xeef6ff, 2.8, 95, 0.56, 0.48, 1.1);
headLightL.position.set(-0.74, 0.78, -2.05);
headLightL.target.position.set(-1.1, 0.1, -26);
carBodyGroup.add(headLightL, headLightL.target);

const headLightR = new THREE.SpotLight(0xeef6ff, 2.8, 95, 0.56, 0.48, 1.1);
headLightR.position.set(0.74, 0.78, -2.05);
headLightR.target.position.set(1.1, 0.1, -26);
carBodyGroup.add(headLightR, headLightR.target);

let steeringWheelPivot = null;
const allWheelMeshes = [];

function setupSteeringWheelPivot(carModel) {
  carBodyGroup.updateMatrixWorld(true);
  let foundWheel = null;
  const nameRegex = /(steer|wheel_s|steering|rul|volant|lenkrad|baranka)/i;

  // 1. Поиск по имени узла в иерархии e63.glb
  carModel.traverse((obj) => {
    if (foundWheel) return;
    if (obj.name && nameRegex.test(obj.name) && !/(tire|tyre|rim|disk|brake|caliper|fl|fr|rl|rr)/i.test(obj.name)) {
      foundWheel = obj;
    }
  });

  // 2. Поиск по координатам водительской зоны салона (нос смотрит на -Z, водитель слева X < 0)
  if (!foundWheel) {
    const box = new THREE.Box3();
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    let bestScore = Infinity;

    carModel.traverse((obj) => {
      if (!obj.isMesh) return;
      box.setFromObject(obj);
      if (box.isEmpty()) return;
      box.getCenter(center);
      box.getSize(size);
      carBodyGroup.worldToLocal(center);

      const maxDim = Math.max(size.x, size.y, size.z);
      const minDim = Math.min(size.x, size.y, size.z);
      const inDriverX = center.x > -0.64 && center.x < -0.14;
      const inDriverY = center.y > 0.70 && center.y < 1.22;
      const inDriverZ = center.z > -0.95 && center.z < -0.15;

      if (inDriverX && inDriverY && inDriverZ && maxDim > 0.24 && maxDim < 0.52 && minDim < 0.28) {
        const dist = Math.hypot(center.x + 0.37, center.y - 0.92, center.z + 0.52);
        if (dist < bestScore) {
          bestScore = dist;
          foundWheel = obj;
        }
      }
    });
  }

  if (foundWheel && foundWheel.parent) {
    carBodyGroup.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(foundWheel);
    const centerWorld = box.getCenter(new THREE.Vector3());
    const parent = foundWheel.parent;
    const centerLocal = parent.worldToLocal(centerWorld.clone());

    const pivot = new THREE.Group();
    pivot.position.copy(centerLocal);
    pivot.rotation.x = 0.38;
    parent.add(pivot);

    if (typeof pivot.attach === 'function') {
      pivot.attach(foundWheel);
    } else {
      parent.remove(foundWheel);
      foundWheel.position.sub(centerLocal);
      foundWheel.rotation.x -= 0.38;
      pivot.add(foundWheel);
    }
    steeringWheelPivot = pivot;
  }
}

function enhanceE63Materials(carModel) {
  carModel.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
        m.envMapIntensity = state.isNight ? 2.1 : 1.55;
        if (m.metalness > 0.32 || m.roughness < 0.35) {
          m.roughness = Math.min(m.roughness, 0.20);
          m.envMapIntensity = state.isNight ? 2.35 : 1.8;
        }
        m.needsUpdate = true;
      }
    });

    if (child.name && /(wheel|tire|tyre|rim)/i.test(child.name) && !/steer/i.test(child.name)) {
      allWheelMeshes.push(child);
    }
  });
}

function createFallbackE63() {
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    metalness: 0.74,
    roughness: 0.18,
    envMapIntensity: 2.2
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.2,
    roughness: 0.1,
    transparent: true,
    opacity: 0.3
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.76, 4.9), bodyMat);
  chassis.position.y = 0.64;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.35), glassMat);
  cabin.position.set(0, 1.24, 0.15);

  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.37, 0.96, -0.58);
  wheelPivot.rotation.x = 0.38;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.022, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 })
  );
  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.035, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.25 })
  );
  wheelPivot.add(ring, spoke);
  steeringWheelPivot = wheelPivot;

  carBodyGroup.add(chassis, cabin, wheelPivot);
  state.e63Loaded = true;
  updateModelStatus();
}

function loadE63Model() {
  if (!THREE.GLTFLoader) {
    createFallbackE63();
    return;
  }
  const loader = new THREE.GLTFLoader();
  const paths = ['e63.glb', 'mercedes-benz_amg_e63_brabus_800.glb', './e63.glb'];

  function tryLoad(idx) {
    if (idx >= paths.length) {
      createFallbackE63();
      return;
    }
    loader.load(
      paths[idx],
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        model.scale.setScalar(4.92 / maxDim);

        // Разворачиваем модель носом по -Z (в оригинальном GLB нос смотрит в +Z)
        model.rotation.y = Math.PI;
        model.updateMatrixWorld(true);

        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = scaledBox.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -scaledBox.min.y, -center.z);
        model.updateMatrixWorld(true);

        enhanceE63Materials(model);
        carBodyGroup.add(model);
        setupSteeringWheelPivot(model);

        state.e63Loaded = true;
        updateModelStatus();
      },
      undefined,
      () => tryLoad(idx + 1)
    );
  }

  tryLoad(0);
}
loadE63Model();

// --- КАМЕРА (1-Е ЛИЦО САЛОН И 3-Е ЛИЦО) ---
const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.12, 1100);
const camRig = new THREE.Group();
carBodyGroup.add(camRig);
camRig.add(camera);

function updateCamera(dt) {
  if (!state.isLooking && state.lookReturnDelay > 0) {
    state.lookReturnDelay = Math.max(0, state.lookReturnDelay - dt);
  } else if (!state.isLooking && (Math.abs(state.lookYaw) > 0.001 || Math.abs(state.lookPitch) > 0.001)) {
    const k = Math.min(1, dt * 5.5);
    state.lookYaw += (0 - state.lookYaw) * k;
    state.lookPitch += (0 - state.lookPitch) * k;
  }

  camera.fov = state.camFov;
  camera.updateProjectionMatrix();

  if (state.thirdPerson) {
    const dist = 5.65 + Math.min(1.5, Math.abs(state.speed) * 0.025);
    const height = 2.08;
    const yaw = state.lookYaw;
    const pitch = state.lookPitch;

    camRig.position.set(
      Math.sin(yaw) * dist,
      height - Math.sin(pitch) * 2.1,
      Math.cos(yaw) * dist
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.y = yaw;
    camera.rotation.x = -0.14 + pitch;
    camera.rotation.z = 0;
  } else {
    camRig.position.set(state.seatX, state.seatY, state.seatZ);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = state.lookYaw;
    camera.rotation.x = state.camPitch + state.lookPitch;
    camera.rotation.z = -state.yawRate * 0.032;
  }
}

// --- НАТИВНЫЙ WEBAUDIO V8 (БЕЗ SCRIPTPROCESSOR, ОТСТРЕЛЫ И БЛОУ-ОФФ) ---
let audioCtx = null;
let engineOsc1 = null;
let engineOsc2 = null;
let engineGain = null;
let engineFilter = null;
let lastThrottle = 0;

function initAudio() {
  if (audioCtx || !state.soundEnabled) return;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;

  audioCtx = new AudioCtx();
  engineOsc1 = audioCtx.createOscillator();
  engineOsc2 = audioCtx.createOscillator();
  engineFilter = audioCtx.createBiquadFilter();
  engineGain = audioCtx.createGain();

  engineOsc1.type = 'sawtooth';
  engineOsc2.type = 'triangle';
  engineFilter.type = 'lowpass';
  engineFilter.frequency.value = 260;
  engineGain.gain.value = 0.0001;

  engineOsc1.connect(engineFilter);
  engineOsc2.connect(engineFilter);
  engineFilter.connect(engineGain);
  engineGain.connect(audioCtx.destination);

  engineOsc1.start();
  engineOsc2.start();
}

function triggerExhaustPopAndBlowoff() {
  if (!audioCtx || !state.soundEnabled || audioCtx.state !== 'running') return;
  const now = audioCtx.currentTime;

  const popOsc = audioCtx.createOscillator();
  const popGain = audioCtx.createGain();
  popOsc.type = 'triangle';
  popOsc.frequency.setValueAtTime(140 + Math.random() * 65, now);
  popOsc.frequency.exponentialRampToValueAtTime(34, now + 0.14);
  popGain.gain.setValueAtTime(0.17, now);
  popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
  popOsc.connect(popGain);
  popGain.connect(audioCtx.destination);
  popOsc.start(now);
  popOsc.stop(now + 0.16);

  const turboOsc = audioCtx.createOscillator();
  const turboGain = audioCtx.createGain();
  turboOsc.type = 'sine';
  turboOsc.frequency.setValueAtTime(2400, now);
  turboOsc.frequency.exponentialRampToValueAtTime(750, now + 0.18);
  turboGain.gain.setValueAtTime(0.035, now);
  turboGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.19);
  turboOsc.connect(turboGain);
  turboGain.connect(audioCtx.destination);
  turboOsc.start(now);
  turboOsc.stop(now + 0.2);
}

function updateAudio() {
  if (!audioCtx || !engineGain) return;
  if (!state.soundEnabled || state.paused) {
    engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
    return;
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }

  const now = audioCtx.currentTime;
  const baseFreq = 26 + (state.rpm / 7200) * 118;
  engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
  engineOsc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.04);
  engineFilter.frequency.setTargetAtTime(180 + state.throttle * 520 + (state.rpm / 7200) * 320, now, 0.05);
  engineGain.gain.setTargetAtTime(0.055 + state.throttle * 0.08, now, 0.05);

  if (lastThrottle > 0.65 && state.throttle < 0.15 && state.rpm > 4100 && Math.random() < 0.48) {
    triggerExhaustPopAndBlowoff();
  }
  lastThrottle = state.throttle;
}

// --- ФИЗИКА ТЯЖЁЛОГО СЕДАНА BLACK RUSSIA И КОЛЛИЗИИ AABB ---
function resolveAABBCollisions() {
  const curSeg = Math.floor(-state.z / SEGMENT_LEN);
  const carHalfW = 0.96;
  const carHalfD = 2.38;

  for (let s = curSeg - 1; s <= curSeg + 1; s++) {
    const list = collidersBySegment.get(s);
    if (!list) continue;

    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const dx = state.x - c.cx;
      const dz = state.z - c.cz;
      const overlapX = carHalfW + c.halfW - Math.abs(dx);
      const overlapZ = carHalfD + c.halfD - Math.abs(dz);

      if (overlapX > 0 && overlapZ > 0) {
        if (overlapX < overlapZ) {
          state.x += dx >= 0 ? overlapX : -overlapX;
          state.vx *= -0.35;
        } else {
          state.z += dz >= 0 ? overlapZ : -overlapZ;
          state.vz *= -0.35;
        }
        state.speed *= 0.62;
        if (state.crashCooldown <= 0) {
          state.crashCooldown = 0.65;
          triggerExhaustPopAndBlowoff();
        }
      }
    }
  }
}

function updatePhysics(dt) {
  if (state.crashCooldown > 0) state.crashCooldown = Math.max(0, state.crashCooldown - dt);

  const tGas = controls.gas ? 1 : 0;
  const tBrake = controls.brake ? 1 : 0;
  const tHand = controls.handbrake ? 1 : 0;

  state.throttle += (tGas - state.throttle) * Math.min(1, dt * 9);
  state.brake += (tBrake - state.brake) * Math.min(1, dt * 11);
  state.handbrake += (tHand - state.handbrake) * Math.min(1, dt * 14);

  const steerIn = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
  const speedSteerScale = Math.max(0.32, 1 - Math.abs(state.speed) / 96);
  const steerResp = steerIn !== 0 ? 3.2 * speedSteerScale : 4.8;
  state.steer += (steerIn - state.steer) * Math.min(1, dt * steerResp);

  state.steerVisual += (state.steer - state.steerVisual) * Math.min(1, dt * 12);
  if (steeringWheelPivot) {
    steeringWheelPivot.rotation.z = state.steerVisual * 2.15;
  }

  const sinH = Math.sin(state.heading);
  const cosH = Math.cos(state.heading);

  let forwardSpeed = -state.vx * sinH - state.vz * cosH;
  let lateralSpeed = state.vx * cosH - state.vz * sinH;

  const roadCenter = getRoadCenterX(state.z);
  const offRoadDist = Math.max(0, Math.abs(state.x - roadCenter) - (ROAD_HALF_WIDTH - 0.35));
  state.snowDepth = Math.min(1, offRoadDist / 4.5);

  forwardSpeed += state.throttle * 29.5 * (1 - state.snowDepth * 0.28) * dt;

  if (state.brake > 0.05) {
    if (forwardSpeed > 1.2) {
      forwardSpeed -= state.brake * 36.0 * dt;
    } else {
      forwardSpeed -= state.brake * 15.5 * dt;
    }
  }

  if (state.handbrake > 0.05) {
    forwardSpeed *= Math.max(0, 1 - state.handbrake * 1.4 * dt);
  }

  const rollingDrag = 0.22 + state.snowDepth * 0.95;
  const aeroDrag = 0.0042 * Math.abs(forwardSpeed);
  forwardSpeed *= Math.max(0, 1 - (rollingDrag + aeroDrag) * dt);
  forwardSpeed = Math.max(-24, Math.min(86, forwardSpeed));

  const grip = (1 - state.snowDepth * 0.34) * (1 - state.handbrake * 0.58);
  const targetYaw = state.steer * Math.min(1, Math.abs(forwardSpeed) / 6.5) * (forwardSpeed >= -0.2 ? 1.65 : -1.35);
  state.yawRate += (targetYaw - state.yawRate) * Math.min(1, dt * (6.5 * grip + 1.8));
  state.heading += state.yawRate * dt;

  const lateralGrip = (4.6 - state.snowDepth * 1.6) * (1 - state.handbrake * 0.72);
  lateralSpeed *= Math.max(0, 1 - lateralGrip * dt);

  const nSin = Math.sin(state.heading);
  const nCos = Math.cos(state.heading);
  state.vx = -forwardSpeed * nSin + lateralSpeed * nCos;
  state.vz = -forwardSpeed * nCos - lateralSpeed * nSin;

  state.x += state.vx * dt;
  state.z += state.vz * dt;
  state.speed = forwardSpeed;
  state.driftAngle = Math.atan2(lateralSpeed, Math.abs(forwardSpeed) + 1.0);
  state.distance += Math.abs(forwardSpeed) * dt;
  state.elapsedTime += dt;

  resolveAABBCollisions();

  const groundY = getRoadHeightY(state.z);
  state.y = groundY;
  const slopePitch = Math.atan2(getRoadSlopeY(state.z), 1);

  const kmh = Math.abs(state.speed) * 3.6;
  const thresholds = [0, 52, 92, 136, 184, 235, 285, 340];
  let gear = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (kmh > thresholds[i]) gear = Math.min(7, i + 1);
  }
  state.gear = state.speed < -0.5 ? -1 : gear;

  const p0 = thresholds[Math.max(0, gear - 1)];
  const p1 = thresholds[Math.min(7, gear)];
  const ratio = Math.max(0, Math.min(1, (kmh - p0) / Math.max(20, p1 - p0)));
  const targetRpm = state.speed < -0.5
    ? 1100 + (kmh / 85) * 4500
    : 1050 + ratio * 5650 + state.throttle * 450;
  state.rpm += (Math.min(7200, targetRpm) - state.rpm) * Math.min(1, dt * 10);

  carRoot.position.set(state.x, state.y, state.z);
  carRoot.rotation.y = state.heading;
  carBodyGroup.rotation.z = -lateralSpeed * 0.016;
  carBodyGroup.rotation.x = -slopePitch + (state.brake - state.throttle * 0.55) * 0.018;

  state.wheelSpinAngle += state.speed * dt * 2.85;
  for (let i = 0; i < allWheelMeshes.length; i++) {
    allWheelMeshes[i].rotation.x = state.wheelSpinAngle;
  }
}

// --- СНЕГОПАД (ДВА СЛОЯ ЧАСТИЦ) ---
function updateSnowfall(dt) {
  snowNear.visible = state.snowHeavy;
  snowFar.visible = state.snowHeavy;
  if (!state.snowHeavy) return;

  const updateLayer = (points, fallSpeed, driftSpeed, rangeX, rangeZ) => {
    const pos = points.geometry.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] -= dt * driftSpeed;
      pos[i + 1] -= dt * fallSpeed;
      if (
        pos[i + 1] < state.y - 0.5 ||
        Math.abs(pos[i] - state.x) > rangeX * 0.6 ||
        Math.abs(pos[i + 2] - state.z) > rangeZ * 0.6
      ) {
        pos[i] = state.x + (Math.random() - 0.5) * rangeX;
        pos[i + 1] = state.y + 7 + Math.random() * 6;
        pos[i + 2] = state.z + (Math.random() - 0.5) * rangeZ;
      }
    }
    points.geometry.attributes.position.needsUpdate = true;
  };

  updateLayer(snowNear, 4.9, 1.6, 24, 34);
  updateLayer(snowFar, 3.6, 1.1, 54, 64);
}

// --- ОБНОВЛЕНИЕ HUD, ШТУРМАНА И ПРЕСЕТОВ ГРАФИКИ ---
const speedEl = document.getElementById('speedVal') || document.getElementById('speedGauge');
const gearEl = document.getElementById('gearVal');
const rpmEl = document.getElementById('rpmVal');
const fpsEl = document.getElementById('fpsCounter');
const distEl = document.getElementById('distVal') || document.getElementById('distanceVal');
const timeEl = document.getElementById('timeVal') || document.getElementById('timerVal');
const pacenoteEl = document.getElementById('pacenoteBox') || document.querySelector('.pacenote-box');

function updateHudAndPacenotes() {
  const kmh = Math.round(Math.abs(state.speed) * 3.6);
  if (speedEl) speedEl.textContent = `${kmh}`;
  if (gearEl) gearEl.textContent = state.gear === -1 ? 'R' : `${state.gear}`;
  if (rpmEl) rpmEl.textContent = `${Math.round(state.rpm)}`;
  if (distEl) distEl.textContent = `${(state.distance / 1000).toFixed(2)} км`;
  if (timeEl) {
    const mins = Math.floor(state.elapsedTime / 60);
    const secs = (state.elapsedTime % 60).toFixed(2).padStart(5, '0');
    timeEl.textContent = `${mins}:${secs}`;
  }

  if (pacenoteEl) {
    const curSeg = Math.floor(-state.z / SEGMENT_LEN);
    const nextGas = getNextGasStation(curSeg);
    if (nextGas) {
      const distM = Math.max(0, Math.round((nextGas.segIndex - curSeg) * SEGMENT_LEN));
      const sideLabel = nextGas.side > 0 ? 'СПРАВА' : 'СЛЕВА';
      if (distM <= 650) {
        pacenoteEl.textContent = `АЗС ${nextGas.brand.name} • ${distM} м ${sideLabel}`;
      } else if (state.snowDepth > 0.35) {
        pacenoteEl.textContent = 'ОБОЧИНА И СНЕГ — ВОЗВРАЩАЙСЯ В КОЛЕЮ';
      } else if (Math.abs(state.driftAngle) > 0.22) {
        pacenoteEl.textContent = 'ЗАНОС НА ЛЬДУ — КОРРЕКЦИЯ ГАЗОМ';
      } else {
        pacenoteEl.textContent = `ТРАССА -34° • АЗС ${nextGas.brand.name} ЧЕРЕЗ ${distM} м`;
      }
    }
  }
}

function applyGraphicsPreset(preset) {
  state.gfx = preset;
  const dprCap = preset === 'min' ? 1.0 : preset === 'med' ? 1.5 : preset === 'high' ? 2.0 : 2.5;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  renderer.setSize(window.innerWidth, window.innerHeight);

  if (preset === 'min') state.drawDist = Math.min(state.drawDist, 180);
  if (preset === 'ultra' && state.drawDist < 380) state.drawDist = 420;

  updateSettingsButtonsHighlight();
  applyEnvironmentAndAtmosphere();
  saveSettings();
}

// --- АВТО-СОЗДАНИЕ КНОПКИ «ВИД / 3-Е ЛИЦО» И ПРИВЯЗКА ВСЕХ КНОПОК НАСТРОЕК ---
let btnCamView = document.getElementById('btnCamView');
if (!btnCamView) {
  const weatherBtn = document.getElementById('btnWeather');
  if (weatherBtn && weatherBtn.parentElement) {
    btnCamView = document.createElement('button');
    btnCamView.id = 'btnCamView';
    btnCamView.type = 'button';
    btnCamView.className = weatherBtn.className || 'top-btn';
    btnCamView.style.padding = '0 12px';
    btnCamView.style.fontWeight = '700';
    btnCamView.style.fontSize = '13px';
    weatherBtn.parentElement.insertBefore(btnCamView, weatherBtn);
  }
}

function syncCamButtonLabel() {
  if (btnCamView) {
    btnCamView.textContent = state.thirdPerson ? '3-е лицо' : 'Салон';
  }
}
syncCamButtonLabel();

if (btnCamView) {
  btnCamView.addEventListener('click', () => {
    state.thirdPerson = !state.thirdPerson;
    state.lookYaw = 0;
    state.lookPitch = 0;
    syncCamButtonLabel();
    saveSettings();
  });
}

function bindHoldControl(id, key) {
  const el = document.getElementById(id);
  if (!el) return;
  const onDown = (e) => {
    if (e.cancelable) e.preventDefault();
    controls[key] = true;
    el.classList.add('active');
    initAudio();
  };
  const onUp = (e) => {
    if (e && e.cancelable) e.preventDefault();
    controls[key] = false;
    el.classList.remove('active');
  };
  el.addEventListener('touchstart', onDown, { passive: false });
  el.addEventListener('touchend', onUp, { passive: false });
  el.addEventListener('touchcancel', onUp, { passive: false });
  el.addEventListener('mousedown', onDown);
  window.addEventListener('mouseup', onUp);
}

bindHoldControl('btnLeft', 'left');
bindHoldControl('btnRight', 'right');
bindHoldControl('btnGas', 'gas');
bindHoldControl('btnBrake', 'brake');
bindHoldControl('btnHandbrake', 'handbrake');

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') controls.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') controls.right = true;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') controls.gas = true;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') controls.brake = true;
  if (e.code === 'Space') controls.handbrake = true;
  if (e.code === 'KeyC') {
    state.thirdPerson = !state.thirdPerson;
    syncCamButtonLabel();
    saveSettings();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') controls.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') controls.right = false;
  if (e.code === 'ArrowUp' || e.code === 'KeyW') controls.gas = false;
  if (e.code === 'ArrowDown' || e.code === 'KeyS') controls.brake = false;
  if (e.code === 'Space') controls.handbrake = false;
});

function closeSettingsModal() {
  state.started = true;
  state.paused = false;
  if (menuModalEl) menuModalEl.style.display = 'none';
  const settingsModal = document.getElementById('settingsModal');
  if (settingsModal) settingsModal.style.display = 'none';
  syncStartMenuOverlay();
  initAudio();
}

function resetRacePosition() {
  state.z = 0;
  state.x = getRoadCenterX(0) + 2.3;
  state.y = getRoadHeightY(0);
  state.heading = Math.atan2(-getRoadSlopeX(0), -1);
  state.vx = 0;
  state.vz = 0;
  state.speed = 0;
  state.yawRate = 0;
  state.distance = 0;
  state.elapsedTime = 0;
  clearSnowTracks();
  initHighway();
}

if (btnStartEl) {
  btnStartEl.addEventListener('click', closeSettingsModal);
}

const btnMenu = document.getElementById('btnMenu') || document.getElementById('btnPause');
if (btnMenu) {
  btnMenu.addEventListener('click', () => {
    state.paused = !state.paused;
    const settingsModal = document.getElementById('settingsModal');
    const targetModal = settingsModal || menuModalEl;
    if (targetModal) targetModal.style.display = state.paused ? 'flex' : 'none';
    syncStartMenuOverlay();
  });
}

// Панель настройки посадки «Настроить» (#cockpitDrawer)
const cockpitDrawer = document.getElementById('cockpitDrawer');
const btnCockpit = document.getElementById('btnCockpit') || document.getElementById('btnCustomize');
const btnCloseCockpit = document.getElementById('btnCloseCockpit') || document.getElementById('closeCockpit');

if (btnCockpit && cockpitDrawer) {
  btnCockpit.addEventListener('click', () => {
    state.drawerOpen = !state.drawerOpen;
    cockpitDrawer.classList.toggle('open', state.drawerOpen);
    cockpitDrawer.style.display = state.drawerOpen ? 'block' : '';
  });
}
if (btnCloseCockpit && cockpitDrawer) {
  btnCloseCockpit.addEventListener('click', () => {
    state.drawerOpen = false;
    cockpitDrawer.classList.remove('open');
    cockpitDrawer.style.display = '';
  });
}

// Универсальная привязка всех кнопок в модалке НАСТРОЙКИ
function updateSettingsButtonsHighlight() {
  const gfxLabelMap = {
    'мин': 'min',
    'средн': 'med',
    'высок': 'high',
    'макс': 'max',
    'ультра': 'ultra'
  };

  document.querySelectorAll('button').forEach((btn) => {
    const txt = (btn.textContent || '').trim().toLowerCase();
    const attrGfx = btn.getAttribute('data-gfx') || gfxLabelMap[txt];
    if (attrGfx && ['min', 'med', 'high', 'max', 'ultra'].includes(attrGfx)) {
      btn.classList.toggle('active', state.gfx === attrGfx);
    }

    const parentTxt = (btn.parentElement && btn.parentElement.parentElement
      ? btn.parentElement.parentElement.textContent
      : '').toLowerCase();

    if (parentTxt.includes('fps')) {
      if (txt === 'вкл') btn.classList.toggle('active', state.showFps);
      if (txt === 'выкл') btn.classList.toggle('active', !state.showFps);
    }
    if (parentTxt.includes('звук') || parentTxt.includes('v8')) {
      if (txt === 'вкл') btn.classList.toggle('active', state.soundEnabled);
      if (txt === 'выкл') btn.classList.toggle('active', !state.soundEnabled);
    }
  });

  if (fpsEl) fpsEl.style.display = state.showFps ? '' : 'none';
}

document.querySelectorAll('button').forEach((btn) => {
  const txt = (btn.textContent || '').trim().toLowerCase();
  const id = btn.id || '';

  if (txt === 'продолжить' || txt === '×' || txt === '✕' || id === 'btnResume' || id === 'btnCloseSettings') {
    btn.addEventListener('click', closeSettingsModal);
  }

  if (txt.includes('рестарт') || id === 'btnRestart') {
    btn.addEventListener('click', () => {
      resetRacePosition();
      closeSettingsModal();
    });
  }

  const gfxMap = { 'мин': 'min', 'средн': 'med', 'высок': 'high', 'макс': 'max', 'ультра': 'ultra' };
  const preset = btn.getAttribute('data-gfx') || gfxMap[txt];
  if (preset) {
    btn.addEventListener('click', () => applyGraphicsPreset(preset));
  }

  const parentTxt = (btn.parentElement && btn.parentElement.parentElement
    ? btn.parentElement.parentElement.textContent
    : '').toLowerCase();

  if (parentTxt.includes('fps') && (txt === 'вкл' || txt === 'выкл')) {
    btn.addEventListener('click', () => {
      state.showFps = txt === 'вкл';
      updateSettingsButtonsHighlight();
      saveSettings();
    });
  }

  if ((parentTxt.includes('звук') || parentTxt.includes('v8')) && (txt === 'вкл' || txt === 'выкл')) {
    btn.addEventListener('click', () => {
      state.soundEnabled = txt === 'вкл';
      if (state.soundEnabled) initAudio();
      updateSettingsButtonsHighlight();
      saveSettings();
    });
  }

  if (txt === 'настроить' && cockpitDrawer && !btnCockpit) {
    btn.addEventListener('click', () => {
      state.drawerOpen = !state.drawerOpen;
      cockpitDrawer.classList.toggle('open', state.drawerOpen);
      cockpitDrawer.style.display = state.drawerOpen ? 'block' : '';
    });
  }
});

const btnWeather = document.getElementById('btnWeather');
if (btnWeather) {
  btnWeather.addEventListener('click', () => {
    state.snowHeavy = !state.snowHeavy;
  });
}

const btnDayNight = document.getElementById('btnDayNight') || document.getElementById('btnTime');
if (btnDayNight) {
  btnDayNight.addEventListener('click', () => {
    state.isNight = !state.isNight;
    applyEnvironmentAndAtmosphere();
  });
}

const drawDistSlider = document.getElementById('drawDistRange') || document.getElementById('drawDist');
const drawDistVal = document.getElementById('drawDistVal');
if (drawDistSlider) {
  drawDistSlider.value = String(state.drawDist);
  if (drawDistVal) drawDistVal.textContent = `${state.drawDist} м`;
  drawDistSlider.addEventListener('input', (e) => {
    state.drawDist = Math.max(100, Math.min(1000, Number(e.target.value) || 420));
    if (drawDistVal) drawDistVal.textContent = `${state.drawDist} м`;
    applyEnvironmentAndAtmosphere();
    saveSettings();
  });
}

const seatSliders = [
  { id: 'seatX', key: 'seatX', valId: 'seatXVal', fmt: (v) => v.toFixed(2) },
  { id: 'seatY', key: 'seatY', valId: 'seatYVal', fmt: (v) => v.toFixed(2) },
  { id: 'seatZ', key: 'seatZ', valId: 'seatZVal', fmt: (v) => v.toFixed(2) },
  { id: 'camFov', key: 'camFov', valId: 'camFovVal', fmt: (v) => `${Math.round(v)}°` },
  { id: 'camPitch', key: 'camPitch', valId: 'camPitchVal', fmt: (v) => v.toFixed(2) }
];

seatSliders.forEach((item) => {
  const inp = document.getElementById(item.id);
  const lbl = document.getElementById(item.valId);
  if (!inp) return;
  inp.value = String(state[item.key]);
  if (lbl) lbl.textContent = item.fmt(state[item.key]);
  inp.addEventListener('input', (e) => {
    state[item.key] = parseFloat(e.target.value);
    if (lbl) lbl.textContent = item.fmt(state[item.key]);
    saveSettings();
  });
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- СТАРТОВЫЙ РЕНДЕР И ГЛАВНЫЙ ЦИКЛ ---
applyGraphicsPreset(state.gfx);
updateCamera(0.016);

let lastTime = performance.now();
let fpsFrames = 0;
let fpsTimer = lastTime;

function animate(now) {
  requestAnimationFrame(animate);

  const rawDt = (now - lastTime) / 1000;
  lastTime = now;
  const dt = Math.min(0.05, Math.max(0.001, rawDt));

  if (state.showFps && fpsEl) {
    fpsFrames++;
    if (now - fpsTimer >= 500) {
      const fps = Math.round((fpsFrames * 1000) / (now - fpsTimer));
      fpsEl.textContent = `${fps} FPS`;
      fpsFrames = 0;
      fpsTimer = now;
    }
  }

  if (!state.paused) {
    updatePhysics(dt);
    updateHighway();
    updateSnowTracks();
    updateSnowfall(dt);
    updateAudio();
    updateHudAndPacenotes();
  }

  updateCamera(dt);
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
})();
