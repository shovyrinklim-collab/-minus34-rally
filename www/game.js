/* ==========================================================================
   MAGANDA SİMÜLATÖR — MERCEDES-AMG E63 BRABUS 800 EDITION
   Часть 1: Мир Каппадокии, 4-полосное шоссе, АЗС MAGANDA PETROL,
   соперник Player8930, попутный трафик, салон с четками, телефоном и сигаретой
   ========================================================================== */

(() => {
'use strict';

const STORAGE_KEY = 'maganda_e63_settings_v1';

const defaultSettings = {
  seatX: -0.37,
  seatY: 1.09,
  seatZ: -0.22,
  camFov: 68,
  camPitch: -0.08,
  drawDist: 460,
  gfx: 'ultra',
  soundEnabled: true,
  thirdPerson: false,
  bestScore: 0,
  coins: 0
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaultSettings, ...JSON.parse(raw) } : { ...defaultSettings };
  } catch (e) {
    return { ...defaultSettings };
  }
}

const saved = loadSettings();

function saveSettings() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      seatX: state.seatX,
      seatY: state.seatY,
      seatZ: state.seatZ,
      camFov: state.camFov,
      camPitch: state.camPitch,
      drawDist: state.drawDist,
      gfx: state.gfx,
      soundEnabled: state.soundEnabled,
      thirdPerson: state.thirdPerson,
      bestScore: state.bestScore,
      coins: state.coins
    }));
  } catch (e) {}
}

const state = {
  started: false,
  paused: true,
  drawerOpen: false,
  isNight: false,
  gfx: saved.gfx || 'ultra',
  soundEnabled: saved.soundEnabled !== false,
  thirdPerson: Boolean(saved.thirdPerson),
  seatX: saved.seatX,
  seatY: saved.seatY,
  seatZ: saved.seatZ,
  camFov: saved.camFov,
  camPitch: saved.camPitch,
  drawDist: saved.drawDist || 460,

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
  x: 2.1,
  y: 0,
  z: 0,
  heading: 0,
  rpm: 950,
  gear: 1,
  throttle: 0,
  brake: 0,
  handbrake: 0,
  distance: 0,
  score: 0,
  bestScore: saved.bestScore || 0,
  coins: saved.coins || 0,
  combo: 1,
  comboTimer: 0,
  crashCooldown: 0,
  glassCracked: false,

  // Интерактив в салоне
  smoking: false,
  phoneOpen: false,
  highBeam: false,
  charmAngle: 0,
  charmVel: 0,

  // Соперник 1 на 1 (Player8930)
  rivalZ: -18,
  rivalX: -2.1,
  rivalTargetX: -2.1,
  rivalSpeed: 34,

  // Задания
  missionIndex: 0,
  missionProgress: 0,
  missionTimer: 0
};

const controls = { left: false, right: false, gas: false, brake: false, handbrake: false };

// --- ИНИЦИАЛИЗАЦИЯ ШКАЛЫ ОБОРОТОВ В HUD ---
const rpmTicksEl = document.getElementById('rpmTicks');
const rpmTickNodes = [];
if (rpmTicksEl) {
  for (let i = 0; i < 20; i++) {
    const d = document.createElement('div');
    d.className = 'rpm-tick' + (i >= 15 ? ' red' : '');
    rpmTicksEl.appendChild(d);
    rpmTickNodes.push(d);
  }
}

// --- РЕНДЕРЕР THREE.JS ---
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
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();

// --- СВОБОДНЫЙ ОБЗОР ПАЛЬЦЕМ ---
let lookTouchId = null;
let lastTouchX = 0;
let lastTouchY = 0;
let lastTapTime = 0;

function isUiTarget(t) {
  return Boolean(t && t.closest && t.closest('button, input, label, #cockpitDrawer, #menuModal, .mission-box'));
}

canvas.addEventListener('touchstart', (e) => {
  if (state.paused || state.drawerOpen || lookTouchId !== null) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (!isUiTarget(t.target)) {
      const now = performance.now();
      if (now - lastTapTime < 280) {
        state.lookYaw = 0;
        state.lookPitch = 0;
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
      const maxYaw = state.thirdPerson ? 3.14 : 2.3;
      state.lookYaw = Math.max(-maxYaw, Math.min(maxYaw, state.lookYaw - (t.clientX - lastTouchX) * 0.0055));
      state.lookPitch = Math.max(-0.85, Math.min(0.85, state.lookPitch - (t.clientY - lastTouchY) * 0.0055));
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      state.lookReturnDelay = 1.2;
      break;
    }
  }
}, { passive: true });

function endLook(e) {
  if (lookTouchId === null) return;
  for (let i = 0; i < e.changedTouches.length; i++) {
    if (e.changedTouches[i].identifier === lookTouchId) {
      lookTouchId = null;
      state.isLooking = false;
      break;
    }
  }
}
canvas.addEventListener('touchend', endLook, { passive: true });
canvas.addEventListener('touchcancel', endLook, { passive: true });

// --- НЕБО КАППАДОКИИ (ЗАКАТ И НОЧЬ) + ОТРАЖЕНИЯ PMREM ---
function createSkyTexture(isNight) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (isNight) {
    g.addColorStop(0.0, '#060914');
    g.addColorStop(0.5, '#121c33');
    g.addColorStop(0.85, '#253554');
    g.addColorStop(1.0, '#3b4d6e');
  } else {
    g.addColorStop(0.0, '#6c7ca8');
    g.addColorStop(0.38, '#c9886b');
    g.addColorStop(0.68, '#f4a261');
    g.addColorStop(0.88, '#ffd180');
    g.addColorStop(1.0, '#ffe8b3');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  if (!isNight) {
    const sunGrad = ctx.createRadialGradient(256, 178, 4, 256, 178, 65);
    sunGrad.addColorStop(0, 'rgba(255, 252, 230, 0.95)');
    sunGrad.addColorStop(0.35, 'rgba(255, 210, 125, 0.45)');
    sunGrad.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(180, 110, 152, 136);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const skySunsetTex = createSkyTexture(false);
const skyNightTex = createSkyTexture(true);
const pmrem = new THREE.PMREMGenerator(renderer);
pmrem.compileEquirectangularShader();
const envSunsetRT = pmrem.fromEquirectangular(skySunsetTex);
const envNightRT = pmrem.fromEquirectangular(skyNightTex);

// --- ТЕКСТУРЫ 4-ПОЛОСНОГО ШОССЕ, ПУСТЫНИ И ТАБЛИЧЕК ANTALYA / MAGANDA PETROL ---
function createHighwayTexture() {
  const w = 1024;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2d2b30';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 12000; i++) {
    const v = 36 + Math.floor(Math.random() * 22);
    ctx.fillStyle = `rgb(${v},${v - 2},${v + 3})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  // Желтая сплошная линия слева и белая справа (как на турецких трассах)
  ctx.fillStyle = '#facc15';
  ctx.fillRect(48, 0, 14, h);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(w - 62, 0, 14, h);

  // 3 пунктирные линии (4 полосы движения)
  ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
  const lanes = [w * 0.28, w * 0.50, w * 0.72];
  for (let y = 24; y < h; y += 160) {
    lanes.forEach((lx) => ctx.fillRect(lx - 6, y, 12, 82));
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createDesertGroundTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c88a55';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(235, 175, 115, 0.25)' : 'rgba(135, 82, 42, 0.25)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 3);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createHighwaySignTexture(topText, subText) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(topText, 34, 96);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(subText, 34, 178);

  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createMagandaPetrolBanner() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 82, 512, 14);
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAGANDA PETROL', 256, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createMagandaTotem() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAGANDA', 128, 60);
  ctx.fillText('PETROL', 128, 98);

  const fuels = [
    ['BENZİN', '43,90'],
    ['MAZOT', '44,75'],
    ['LPG', '22,40']
  ];
  fuels.forEach((f, idx) => {
    const y = 150 + idx * 110;
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(16, y, 224, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(f[0], 26, y + 52);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(f[1], 230, y + 54);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const roadMat = new THREE.MeshStandardMaterial({ map: createHighwayTexture(), roughness: 0.62, metalness: 0.06 });
const desertMat = new THREE.MeshStandardMaterial({ map: createDesertGroundTexture(), roughness: 0.92 });
const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.4, metalness: 0.65 });
const rockMat = new THREE.MeshStandardMaterial({ color: 0xb87646, roughness: 0.9 });
const rockCapMat = new THREE.MeshStandardMaterial({ color: 0x8c532d, roughness: 0.85 });
const antalyaSignTex = createHighwaySignTexture('ANTALYA 160', 'Manavgat • Alanya');
const sahilSignTex = createHighwaySignTexture('SAHİL YOLU', 'Plaj • Marina ↗');
const petrolBannerTex = createMagandaPetrolBanner();
const petrolTotemTex = createMagandaTotem();

// --- ГЕОМЕТРИЯ 4-ПОЛОСНОГО ШОССЕ ---
const ROAD_HALF_WIDTH = 7.4;
const SEGMENT_LEN = 40;
const trackSegments = [];

function getRoadCenterX(z) {
  return Math.sin(z * 0.0018) * 38 + Math.cos(z * 0.0009) * 22;
}

function getRoadSlopeX(z) {
  return 0.0018 * 38 * Math.cos(z * 0.0018) - 0.0009 * 22 * Math.sin(z * 0.0009);
}

function getRoadHeightY(z) {
  return Math.sin(z * 0.0028) * 2.6;
}

function getRoadSlopeY(z) {
  return 0.0028 * 2.6 * Math.cos(z * 0.0028);
}

function createFairyChimney() {
  const g = new THREE.Group();
  const h = 5 + Math.random() * 7;
  const r = 1.4 + Math.random() * 1.4;
  const body = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
  body.position.y = h * 0.5;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 1.4, 7), rockCapMat);
  cap.position.y = h + 0.4;
  g.add(body, cap);
  return g;
}

function createMagandaPetrolStation() {
  const st = new THREE.Group();
  const pad = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, 56), new THREE.MeshStandardMaterial({ color: 0x333842, roughness: 0.7 }));
  pad.position.set(14.5, -0.02, 0);
  st.add(pad);

  const shop = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 18), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  shop.position.set(19.5, 2.1, -2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.5, 1.2, 24), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 }));
  roof.position.set(12.2, 5.1, 2);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(23.5, 1.15), new THREE.MeshBasicMaterial({ map: petrolBannerTex }));
  banner.rotation.y = -Math.PI / 2;
  banner.position.set(6.42, 5.1, 2);
  st.add(shop, roof, banner);

  [-5, 9].forEach((zOff) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.6, 0.55), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    col.position.set(11.5, 2.3, zOff);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.7, 0.7), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    pump.position.set(11.5, 0.85, zOff + 1.8);
    st.add(col, pump);
  });

  const totem = new THREE.Mesh(new THREE.BoxGeometry(0.4, 8.2, 2.0), new THREE.MeshBasicMaterial({ map: petrolTotemTex }));
  totem.position.set(9.2, 4.1, 22);
  st.add(totem);

  return st;
}

function buildSegmentMesh(segIndex) {
  const zStart = -segIndex * SEGMENT_LEN;
  const zEnd = zStart - SEGMENT_LEN;
  const zMid = (zStart + zEnd) * 0.5;
  const cx = getRoadCenterX(zMid);
  const cy = getRoadHeightY(zMid);
  const yaw = Math.atan2(-getRoadSlopeX(zMid), -1);

  const group = new THREE.Group();

  const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2, 0.24, SEGMENT_LEN + 0.6), roadMat);
  road.position.set(cx, cy - 0.12, zMid);
  road.rotation.y = yaw;
  group.add(road);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(280, SEGMENT_LEN + 2), desertMat);
  ground.position.set(cx, cy - 0.22, zMid);
  ground.rotation.order = 'YXZ';
  ground.rotation.y = yaw;
  ground.rotation.x = -Math.PI / 2;
  group.add(ground);

  const isPetrolSeg = segIndex > 0 && segIndex % 22 === 12;

  [-1, 1].forEach((side) => {
    if (isPetrolSeg && side === 1) return;
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, SEGMENT_LEN + 0.5), railMat);
    rail.position.set(cx + side * (ROAD_HALF_WIDTH + 0.55), cy + 0.55, zMid);
    rail.rotation.y = yaw;
    group.add(rail);
  });

  if (isPetrolSeg) {
    const azs = createMagandaPetrolStation();
    azs.position.set(cx, cy, zMid);
    azs.rotation.y = yaw;
    group.add(azs);
  }

  // Скалы-грибы Каппадокии по обочинам
  for (let i = 0; i < 3; i++) {
    const side = (segIndex + i) % 2 === 0 ? 1 : -1;
    if (isPetrolSeg && side === 1) continue;
    const rock = createFairyChimney();
    rock.position.set(
      cx + side * (ROAD_HALF_WIDTH + 10 + ((segIndex * 13 + i * 19) % 35)),
      cy - 0.2,
      zStart - (i + 0.5) * (SEGMENT_LEN / 3)
    );
    group.add(rock);
  }

  // Дорожные арки и указатели ANTALYA / SAHİL YOLU
  if (segIndex > 0 && segIndex % 9 === 0) {
    const arch = new THREE.Group();
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.4, 8), railMat);
    pL.position.set(-ROAD_HALF_WIDTH - 0.6, 3.2, 0);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.4, 8), railMat);
    pR.position.set(ROAD_HALF_WIDTH + 0.6, 3.2, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 1.4, 0.22, 0.22), railMat);
    beam.position.set(0, 6.2, 0);

    const sign1 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.1), new THREE.MeshBasicMaterial({ map: sahilSignTex }));
    sign1.position.set(-2.6, 5.4, 0.15);
    const sign2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.1), new THREE.MeshBasicMaterial({ map: antalyaSignTex }));
    sign2.position.set(2.6, 5.4, 0.15);

    arch.add(pL, pR, beam, sign1, sign2);
    arch.position.set(cx, cy, zMid);
    arch.rotation.y = yaw;
    group.add(arch);
  }

  return group;
}

function updateHighway() {
  const curSeg = Math.floor(-state.z / SEGMENT_LEN);
  const minSeg = curSeg - 3;
  const maxSeg = curSeg + Math.ceil(state.drawDist / SEGMENT_LEN) + 2;

  for (let i = trackSegments.length - 1; i >= 0; i--) {
    if (trackSegments[i].segIndex < minSeg || trackSegments[i].segIndex > maxSeg) {
      scene.remove(trackSegments[i].mesh);
      trackSegments.splice(i, 1);
    }
  }

  const existing = new Set(trackSegments.map((s) => s.segIndex));
  for (let s = minSeg; s <= maxSeg; s++) {
    if (!existing.has(s)) {
      const mesh = buildSegmentMesh(s);
      scene.add(mesh);
      trackSegments.push({ segIndex: s, mesh });
    }
  }
}

function initHighway() {
  while (trackSegments.length > 0) {
    scene.remove(trackSegments.pop().mesh);
  }
  updateHighway();
}

// --- ОСВЕЩЕНИЕ И ТУМАН ---
const ambientLight = new THREE.AmbientLight(0xffcfa8, 0.85);
scene.add(ambientLight);

const sunLight = new THREE.DirectionalLight(0xffb478, 1.35);
sunLight.position.set(25, 42, -55);
scene.add(sunLight);

const fog = new THREE.FogExp2(0xe39a68, 0.0022);
scene.fog = fog;

function applyAtmosphere() {
  scene.background = state.isNight ? skyNightTex : skySunsetTex;
  scene.environment = state.isNight ? envNightRT.texture : envSunsetRT.texture;
  if (state.isNight) {
    ambientLight.color.setHex(0x6b87b5);
    ambientLight.intensity = 0.72;
    sunLight.color.setHex(0x9ec5fe);
    sunLight.intensity = 0.65;
    fog.color.setHex(0x0a1120);
  } else {
    ambientLight.color.setHex(0xffd4ad);
    ambientLight.intensity = 0.92;
    sunLight.color.setHex(0xffb570);
    sunLight.intensity = 1.35;
    fog.color.setHex(0xdf9866);
  }
  fog.density = Math.max(0.0008, Math.min(0.0065, 0.95 / state.drawDist));
}
applyAtmosphere();

// --- ТВОЙ MERCEDES-AMG E63 BRABUS 800 + ФИШКИ САЛОНА MAGANDA ---
const carRoot = new THREE.Group();
scene.add(carRoot);
const carBodyGroup = new THREE.Group();
carBodyGroup.rotation.order = 'YXZ';
carRoot.add(carBodyGroup);

const headLightL = new THREE.SpotLight(0xfff6e5, 2.2, 95, 0.56, 0.45, 1.0);
headLightL.position.set(-0.74, 0.78, -2.05);
headLightL.target.position.set(-1.0, 0.1, -28);
carBodyGroup.add(headLightL, headLightL.target);

const headLightR = new THREE.SpotLight(0xfff6e5, 2.2, 95, 0.56, 0.45, 1.0);
headLightR.position.set(0.74, 0.78, -2.05);
headLightR.target.position.set(1.0, 0.1, -28);
carBodyGroup.add(headLightR, headLightR.target);

// Подвеска на зеркало заднего вида (четки с глазом Nazar Boncuğu)
const charmPivot = new THREE.Group();
charmPivot.position.set(0.02, 1.33, -0.52);
const beadsMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35 });
for (let i = 0; i < 7; i++) {
  const bead = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), beadsMat);
  bead.position.y = -i * 0.022;
  charmPivot.add(bead);
}
const nazarEye = new THREE.Mesh(
  new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16),
  new THREE.MeshBasicMaterial({ color: 0x1d4ed8 })
);
nazarEye.rotation.x = Math.PI / 2;
nazarEye.position.y = -0.17;
const nazarCenter = new THREE.Mesh(
  new THREE.CylinderGeometry(0.011, 0.011, 0.01, 12),
  new THREE.MeshBasicMaterial({ color: 0xffffff })
);
nazarCenter.rotation.x = Math.PI / 2;
nazarCenter.position.y = -0.17;
charmPivot.add(nazarEye, nazarCenter);
carBodyGroup.add(charmPivot);

// Правая рука с телефоном (стрим CANLI 170) или сигаретой
const rightPropGroup = new THREE.Group();
rightPropGroup.position.set(-0.08, 0.94, -0.46);
carBodyGroup.add(rightPropGroup);

function createLiveStreamTexture() {
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 280;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 160, 280);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(10, 12, 56, 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('CANLI 170', 14, 27);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(14, 52, 132, 46);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('SAHİL YOLU ↑', 24, 80);

  ctx.fillStyle = 'rgba(0,0,0,0.65)';
  ctx.fillRect(10, 175, 140, 92);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText('Bursa\'dan selam abi!', 16, 198);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('E63 fena gidiyor 🔥', 16, 218);
  ctx.fillText('Makas at abi 👏', 16, 238);
  return new THREE.CanvasTexture(c);
}

const phoneMesh = new THREE.Group();
const phoneBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.085, 0.165, 0.012),
  new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 })
);
const phoneScreen = new THREE.Mesh(
  new THREE.PlaneGeometry(0.078, 0.155),
  new THREE.MeshBasicMaterial({ map: createLiveStreamTexture() })
);
phoneScreen.position.z = 0.007;
phoneMesh.add(phoneBody, phoneScreen);
phoneMesh.visible = false;
rightPropGroup.add(phoneMesh);

const cigMesh = new THREE.Group();
const cigStick = new THREE.Mesh(
  new THREE.CylinderGeometry(0.0045, 0.0045, 0.085, 8),
  new THREE.MeshBasicMaterial({ color: 0xf8fafc })
);
cigStick.rotation.x = 0.65;
const cigTip = new THREE.Mesh(
  new THREE.SphereGeometry(0.0055, 8, 8),
  new THREE.MeshBasicMaterial({ color: 0xf97316 })
);
cigTip.position.set(0, 0.032, -0.026);
cigMesh.add(cigStick, cigTip);
cigMesh.visible = false;
rightPropGroup.add(cigMesh);
// --- ЗАГРУЗКА ТВОЕГО MERCEDES-AMG E63 BRABUS 800 И НАСТРОЙКА РУЛЯ ---
let steeringWheelPivot = null;
const allWheelMeshes = [];

function setupSteeringWheelPivot(carModel) {
  carBodyGroup.updateMatrixWorld(true);
  let foundWheel = null;
  const nameRegex = /(steer|wheel_s|steering|rul|volant|lenkrad|baranka)/i;

  carModel.traverse((obj) => {
    if (foundWheel) return;
    if (obj.name && nameRegex.test(obj.name) && !/(tire|tyre|rim|disk|brake|caliper|fl|fr|rl|rr)/i.test(obj.name)) {
      foundWheel = obj;
    }
  });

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

function createFallbackE63() {
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, metalness: 0.75, roughness: 0.2 });
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.76, 4.9), bodyMat);
  chassis.position.y = 0.64;
  carBodyGroup.add(chassis);
}

function loadE63Model() {
  const statusEl = document.getElementById('modelStatus');
  if (!THREE.GLTFLoader) {
    createFallbackE63();
    return;
  }
  const loader = new THREE.GLTFLoader();
  const paths = ['e63.glb', 'mercedes-benz_amg_e63_brabus_800.glb', './e63.glb'];

  function tryLoad(idx) {
    if (idx >= paths.length) {
      createFallbackE63();
      if (statusEl) statusEl.textContent = 'Mercedes E63 (резервная модель)';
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
        model.rotation.y = Math.PI;
        model.updateMatrixWorld(true);

        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = scaledBox.getCenter(new THREE.Vector3());
        model.position.set(-center.x, -scaledBox.min.y, -center.z);
        model.updateMatrixWorld(true);

        model.traverse((child) => {
          if (!child.isMesh || !child.material) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          mats.forEach((m) => {
            if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
              m.envMapIntensity = 1.85;
              m.needsUpdate = true;
            }
          });
          if (child.name && /(wheel|tire|tyre|rim)/i.test(child.name) && !/steer/i.test(child.name)) {
            allWheelMeshes.push(child);
          }
        });

        carBodyGroup.add(model);
        setupSteeringWheelPivot(model);
        if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 Brabus 800 готов ✓';
      },
      undefined,
      () => tryLoad(idx + 1)
    );
  }
  tryLoad(0);
}
loadE63Model();

// --- СОПЕРНИК 1 НА 1 (PLAYER8930 СО СПОЙЛЕРОМ КАК НА СКРИНШОТАХ) ---
function createLowPolyCar(bodyHex, hasSpoiler, isVan) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.35, metalness: 0.3 });
  const darkGlass = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2 });
  const w = isVan ? 2.15 : 1.88;
  const h = isVan ? 1.55 : 0.68;
  const l = isVan ? 5.4 : 4.45;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), bodyMat);
  base.position.y = h * 0.5 + 0.28;
  g.add(base);

  if (!isVan) {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.84, 0.54, l * 0.48), darkGlass);
    cabin.position.set(0, 1.18, 0.15);
    g.add(cabin);
  }

  if (hasSpoiler) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.08, 0.28), bodyMat);
    wing.position.set(0, 1.32, l * 0.45);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.18), darkGlass);
    legL.position.set(-w * 0.34, 1.12, l * 0.45);
    const legR = legL.clone();
    legR.position.x = w * 0.34;
    g.add(wing, legL, legR);
  }

  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.06), tailMat);
  tailL.position.set(-w * 0.32, 0.72, l * 0.5 + 0.02);
  const tailR = tailL.clone();
  tailR.position.x = w * 0.32;
  g.add(tailL, tailR);

  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
  [
    [-w * 0.48, 0.34, -l * 0.32],
    [w * 0.48, 0.34, -l * 0.32],
    [-w * 0.48, 0.34, l * 0.32],
    [w * 0.48, 0.34, l * 0.32]
  ].forEach((p) => {
    const wh = new THREE.Mesh(wheelGeo, wheelMat);
    wh.position.set(p[0], p[1], p[2]);
    g.add(wh);
  });

  return g;
}

const rivalCar = createLowPolyCar(0xec4899, true, false);
scene.add(rivalCar);

// --- ПОПУТНЫЙ ТРАФИК И СИСТЕМА «ШАШЕК» (MAKAS) ---
const trafficCars = [];
const LANE_OFFSETS = [-5.4, -1.8, 1.8, 5.4];
const TRAFFIC_COLORS = [0xf8fafc, 0xfacc15, 0x38bdf8, 0xef4444, 0x94a3b8, 0x22c55e];

function spawnTrafficCar(zPos) {
  const isVan = Math.random() < 0.25;
  const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
  const mesh = createLowPolyCar(color, false, isVan);
  const lane = LANE_OFFSETS[Math.floor(Math.random() * LANE_OFFSETS.length)];
  const speed = 15 + Math.random() * 11;
  scene.add(mesh);
  trafficCars.push({
    mesh,
    z: zPos,
    laneOffset: lane,
    speed,
    halfW: isVan ? 1.15 : 1.0,
    halfD: isVan ? 2.75 : 2.3,
    makasAwarded: false
  });
}

function resetTraffic() {
  while (trafficCars.length > 0) {
    scene.remove(trafficCars.pop().mesh);
  }
  for (let i = 1; i <= 14; i++) {
    spawnTrafficCar(-i * 34 - 25);
  }
}

const makasBannerEl = document.getElementById('makasBanner');
const makasTitleEl = document.getElementById('makasTitle');
const makasSubEl = document.getElementById('makasSub');
let makasBannerTimer = 0;

function showMakasToast(title, sub) {
  if (!makasBannerEl) return;
  if (makasTitleEl) makasTitleEl.textContent = title;
  if (makasSubEl) makasSubEl.textContent = sub;
  makasBannerEl.classList.add('show');
  makasBannerTimer = 1.6;
}

// --- ЗАДАНИЯ СВЕРХУ (MAKAS / FREN / HIZ) ---
const MISSIONS = [
  { title: 'MAKAS', desc: 'Пройди впритирку мимо 3 машин', target: 3, type: 'makas' },
  { title: 'FREN', desc: 'Разгонись >120 и затормози ниже 90 км/ч', target: 1, type: 'brake' },
  { title: 'HIZ', desc: 'Продержи скорость выше 165 км/ч (3 сек)', target: 3, type: 'speed' }
];
let hadHighSpeedForBrake = false;

function updateMissionUI() {
  const m = MISSIONS[state.missionIndex % MISSIONS.length];
  const tEl = document.getElementById('missionTitle');
  const dEl = document.getElementById('missionDesc');
  if (tEl) tEl.textContent = m.title;
  if (dEl) dEl.textContent = m.desc;

  for (let i = 0; i < 3; i++) {
    const stepEl = document.getElementById('mStep' + i);
    if (!stepEl) continue;
    const filled = Math.floor((state.missionProgress / m.target) * 3) > i;
    stepEl.classList.toggle('done', filled);
  }
}

function advanceMissionProgress(amount) {
  const m = MISSIONS[state.missionIndex % MISSIONS.length];
  state.missionProgress += amount;
  if (state.missionProgress >= m.target) {
    state.coins += 50;
    state.score += 300;
    showMakasToast('ЗАДАНИЕ ВЫПОЛНЕНО!', '+50 ₺ МОНЕТ И +300 ОЧКОВ');
    state.missionIndex = (state.missionIndex + 1) % MISSIONS.length;
    state.missionProgress = 0;
    hadHighSpeedForBrake = false;
    saveSettings();
  }
  updateMissionUI();
}

const btnSkipMission = document.getElementById('btnSkipMission');
if (btnSkipMission) {
  btnSkipMission.addEventListener('click', () => {
    state.missionIndex = (state.missionIndex + 1) % MISSIONS.length;
    state.missionProgress = 0;
    hadHighSpeedForBrake = false;
    updateMissionUI();
  });
}

// --- ОБНОВЛЕНИЕ ТРАФИКА, СОПЕРНИКА И СТОЛКНОВЕНИЙ ---
function updateTrafficAndRival(dt) {
  const kmh = Math.abs(state.speed) * 3.6;

  // Проверка заданий на скорость и торможение
  const curM = MISSIONS[state.missionIndex % MISSIONS.length];
  if (curM.type === 'brake') {
    if (kmh > 120) hadHighSpeedForBrake = true;
    if (hadHighSpeedForBrake && kmh < 90 && kmh > 10) {
      advanceMissionProgress(1);
    }
  } else if (curM.type === 'speed') {
    if (kmh >= 165) {
      advanceMissionProgress(dt);
    }
  }

  // Соперник Player8930 адаптирует темп, чтобы гонка была плотной
  const gap = state.z - state.rivalZ; // >0 значит соперник впереди
  const targetRivalSpeed = gap > 65 ? 28 : gap < -45 ? 48 : 37;
  state.rivalSpeed += (targetRivalSpeed - state.rivalSpeed) * Math.min(1, dt * 1.5);
  state.rivalZ -= state.rivalSpeed * dt;

  // Уклонение соперника от трафика
  for (let i = 0; i < trafficCars.length; i++) {
    const tc = trafficCars[i];
    if (Math.abs(tc.z - state.rivalZ) < 16 && Math.abs(tc.laneOffset - state.rivalTargetX) < 2.2) {
      state.rivalTargetX = LANE_OFFSETS[(LANE_OFFSETS.indexOf(state.rivalTargetX) + 1) % LANE_OFFSETS.length];
    }
  }
  state.rivalX += (state.rivalTargetX - state.rivalX) * Math.min(1, dt * 4);
  const rWorldX = getRoadCenterX(state.rivalZ) + state.rivalX;
  const rWorldY = getRoadHeightY(state.rivalZ);
  rivalCar.position.set(rWorldX, rWorldY, state.rivalZ);
  rivalCar.rotation.y = Math.atan2(-getRoadSlopeX(state.rivalZ), -1);

  // Попутный трафик
  for (let i = 0; i < trafficCars.length; i++) {
    const tc = trafficCars[i];
    tc.z -= tc.speed * dt;

    if (tc.z > state.z + 35) {
      tc.z = state.z - 360 - Math.random() * 140;
      tc.laneOffset = LANE_OFFSETS[Math.floor(Math.random() * LANE_OFFSETS.length)];
      tc.makasAwarded = false;
    }

    const wx = getRoadCenterX(tc.z) + tc.laneOffset;
    const wy = getRoadHeightY(tc.z);
    tc.mesh.position.set(wx, wy, tc.z);
    tc.mesh.rotation.y = Math.atan2(-getRoadSlopeX(tc.z), -1);

    const dx = Math.abs(state.x - wx);
    const dz = Math.abs(state.z - tc.z);

    // Столкновение с машиной трафика
    if (dx < 0.96 + tc.halfW && dz < 2.38 + tc.halfD) {
      state.speed *= 0.35;
      state.vx *= 0.25;
      state.vz *= 0.25;
      state.z += state.z >= tc.z ? 1.6 : -1.6;
      state.combo = 1;
      if (state.crashCooldown <= 0) {
        state.crashCooldown = 0.8;
        state.glassCracked = true;
        const crackEl = document.getElementById('windshieldCrack');
        if (crackEl) crackEl.classList.add('active');
        playHornOrCrashSound(true);
        showMakasToast('УДАР!', 'ЛОБОВОЕ СТЕКЛО ТРЕСНУЛО');
      }
    } else if (!tc.makasAwarded && kmh >= 85 && dz < 3.4 && dx < 0.96 + tc.halfW + 1.45) {
      // Опасный обгон впритирку (MAKAS!)
      tc.makasAwarded = true;
      const pts = 100 * state.combo;
      state.score += pts;
      state.coins += 10 * state.combo;
      state.combo = Math.min(10, state.combo + 1);
      state.comboTimer = 4.5;
      showMakasToast(`MAKAS! +${pts}`, `ОПАСНЫЙ ОБГОН • x${state.combo}`);
      if (curM.type === 'makas') {
        advanceMissionProgress(1);
      }
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  if (makasBannerTimer > 0) {
    makasBannerTimer -= dt;
    if (makasBannerTimer <= 0 && makasBannerEl) {
      makasBannerEl.classList.remove('show');
    }
  }
}

// --- КАМЕРА (1-Е И 3-Е ЛИЦО) ---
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

  camera.fov = state.camFov + Math.min(10, Math.abs(state.speed) * 0.12);
  camera.updateProjectionMatrix();

  if (state.thirdPerson) {
    const dist = 5.6 + Math.min(1.4, Math.abs(state.speed) * 0.02);
    camRig.position.set(
      Math.sin(state.lookYaw) * dist,
      2.05 - Math.sin(state.lookPitch) * 2.0,
      Math.cos(state.lookYaw) * dist
    );
    camera.rotation.order = 'YXZ';
    camera.rotation.y = state.lookYaw;
    camera.rotation.x = -0.14 + state.lookPitch;
    camera.rotation.z = 0;
  } else {
    camRig.position.set(state.seatX, state.seatY, state.seatZ);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = state.lookYaw;
    camera.rotation.x = state.camPitch + state.lookPitch;
    camera.rotation.z = -state.yawRate * 0.028;
  }
}

// --- WEBAUDIO V8 BITURBO + КЛАКСОН + УДАР ---
let audioCtx = null;
let engineOsc1 = null;
let engineOsc2 = null;
let engineGain = null;
let engineFilter = null;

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

function playHornOrCrashSound(isCrash) {
  initAudio();
  if (!audioCtx || !state.soundEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  if (isCrash) {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.25);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  } else {
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.setValueAtTime(520, now + 0.12);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.33);
  }
}

function updateAudio() {
  if (!audioCtx || !engineGain) return;
  if (!state.soundEnabled || state.paused) {
    engineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.06);
    return;
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const now = audioCtx.currentTime;
  const baseFreq = 28 + (state.rpm / 7200) * 124;
  engineOsc1.frequency.setTargetAtTime(baseFreq, now, 0.04);
  engineOsc2.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.04);
  engineFilter.frequency.setTargetAtTime(200 + state.throttle * 540 + (state.rpm / 7200) * 340, now, 0.05);
  engineGain.gain.setTargetAtTime(0.055 + state.throttle * 0.08, now, 0.05);
}

// --- ФИЗИКА MERCEDES E63 И РАСКАЧКА ЧЕТОК НА ЗЕРКАЛЕ ---
function updatePhysics(dt) {
  if (state.crashCooldown > 0) state.crashCooldown = Math.max(0, state.crashCooldown - dt);

  state.throttle += ((controls.gas ? 1 : 0) - state.throttle) * Math.min(1, dt * 9);
  state.brake += ((controls.brake ? 1 : 0) - state.brake) * Math.min(1, dt * 11);
  state.handbrake += ((controls.handbrake ? 1 : 0) - state.handbrake) * Math.min(1, dt * 14);

  const steerIn = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
  const speedSteerScale = Math.max(0.35, 1 - Math.abs(state.speed) / 100);
  state.steer += (steerIn - state.steer) * Math.min(1, dt * (steerIn !== 0 ? 3.5 * speedSteerScale : 5.2));
  state.steerVisual += (state.steer - state.steerVisual) * Math.min(1, dt * 12);

  if (steeringWheelPivot) {
    steeringWheelPivot.rotation.z = state.steerVisual * 2.15;
  }

  const sinH = Math.sin(state.heading);
  const cosH = Math.cos(state.heading);
  let forwardSpeed = -state.vx * sinH - state.vz * cosH;
  let lateralSpeed = state.vx * cosH - state.vz * sinH;

  forwardSpeed += state.throttle * 31.5 * dt;
  if (state.brake > 0.05) {
    forwardSpeed -= state.brake * (forwardSpeed > 1.2 ? 38.0 : 15.0) * dt;
  }
  if (state.handbrake > 0.05) {
    forwardSpeed *= Math.max(0, 1 - state.handbrake * 1.4 * dt);
  }

  forwardSpeed *= Math.max(0, 1 - (0.18 + 0.0038 * Math.abs(forwardSpeed)) * dt);
  forwardSpeed = Math.max(-24, Math.min(92, forwardSpeed));

  const targetYaw = state.steer * Math.min(1, Math.abs(forwardSpeed) / 6.0) * (forwardSpeed >= -0.2 ? 1.72 : -1.35);
  state.yawRate += (targetYaw - state.yawRate) * Math.min(1, dt * 8.0);
  state.heading += state.yawRate * dt;

  const lateralGrip = 5.2 * (1 - state.handbrake * 0.72);
  lateralSpeed *= Math.max(0, 1 - lateralGrip * dt);

  const nSin = Math.sin(state.heading);
  const nCos = Math.cos(state.heading);
  state.vx = -forwardSpeed * nSin + lateralSpeed * nCos;
  state.vz = -forwardSpeed * nCos - lateralSpeed * nSin;

  state.x += state.vx * dt;
  state.z += state.vz * dt;

  // Упругий отбойник по краям 4-полосного шоссе
  const roadCenter = getRoadCenterX(state.z);
  const maxOffset = ROAD_HALF_WIDTH - 0.85;
  if (state.x - roadCenter > maxOffset) {
    state.x = roadCenter + maxOffset;
    state.vx *= -0.35;
  } else if (state.x - roadCenter < -maxOffset) {
    state.x = roadCenter - maxOffset;
    state.vx *= -0.35;
  }

  state.speed = forwardSpeed;
  state.distance += Math.abs(forwardSpeed) * dt;
  if (forwardSpeed > 8) {
    state.score += forwardSpeed * dt * 1.4 * state.combo;
  }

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
  const targetRpm = 1050 + ratio * 5750 + state.throttle * 420;
  state.rpm += (Math.min(7200, targetRpm) - state.rpm) * Math.min(1, dt * 10);

  carRoot.position.set(state.x, state.y, state.z);
  carRoot.rotation.y = state.heading;
  carBodyGroup.rotation.z = -lateralSpeed * 0.015;
  carBodyGroup.rotation.x = -slopePitch + (state.brake - state.throttle * 0.5) * 0.016;

  // Физика маятника для четок с глазом на зеркале заднего вида
  const targetCharm = -state.yawRate * 0.45;
  state.charmVel += (targetCharm - state.charmAngle) * 28 * dt;
  state.charmVel *= Math.max(0, 1 - 4.2 * dt);
  state.charmAngle += state.charmVel * dt;
  charmPivot.rotation.z = state.charmAngle;
  charmPivot.rotation.x = (state.brake - state.throttle) * 0.25;

  state.wheelSpinAngle += state.speed * dt * 2.85;
  for (let i = 0; i < allWheelMeshes.length; i++) {
    allWheelMeshes[i].rotation.x = state.wheelSpinAngle;
  }
}

// --- ОБНОВЛЕНИЕ HUD И ЛИДЕРБОРДА 1 НА 1 ---
function updateHud() {
  const kmh = Math.round(Math.abs(state.speed) * 3.6);
  const scoreInt = Math.floor(state.score);
  if (scoreInt > state.bestScore) state.bestScore = scoreInt;

  const speedEl = document.getElementById('speedVal');
  const gearEl = document.getElementById('gearVal');
  const scoreEl = document.getElementById('scoreVal');
  const distEl = document.getElementById('distVal');
  const multiEl = document.getElementById('multiVal');
  const coinEl = document.getElementById('coinVal');
  const styleEl = document.getElementById('styleTag');

  if (speedEl) speedEl.textContent = `${kmh}`;
  if (gearEl) gearEl.textContent = state.gear === -1 ? 'R' : `${state.gear}`;
  if (scoreEl) scoreEl.textContent = `${scoreInt}`;
  if (distEl) distEl.textContent = `${(state.distance / 1000).toFixed(1)}`;
  if (multiEl) multiEl.textContent = `x${state.combo}`;
  if (coinEl) coinEl.textContent = `${state.coins}`;
  if (styleEl) {
    styleEl.textContent = kmh > 150 ? 'MAGANDA • БЕЗУМНАЯ ЕЗДА' : kmh > 95 ? 'SERİ • БЫСТРЫЙ ТЕМП' : 'USLU • КАППАДОКИЯ';
  }

  // Шкала тахометра
  const litCount = Math.round((state.rpm / 7200) * rpmTickNodes.length);
  for (let i = 0; i < rpmTickNodes.length; i++) {
    rpmTickNodes[i].classList.toggle('lit', i < litCount);
  }

  // Лидерборд 1 на 1 (SEN vs Player8930)
  const diffMeters = Math.round(state.rivalZ - state.z); // >0 значит мы впереди
  const row1 = document.getElementById('rowFirst');
  const row2 = document.getElementById('rowSecond');
  const name1 = document.getElementById('nameFirst');
  const name2 = document.getElementById('nameSecond');
  const gap1 = document.getElementById('gapFirst');
  const gap2 = document.getElementById('gapSecond');

  if (row1 && row2 && name1 && name2 && gap1 && gap2) {
    if (diffMeters >= 0) {
      row1.classList.add('me');
      row2.classList.remove('me');
      name1.textContent = 'SEN (E63)';
      gap1.textContent = '';
      name2.textContent = 'Player8930';
      gap2.textContent = `-${diffMeters} m`;
    } else {
      row1.classList.remove('me');
      row2.classList.add('me');
      name1.textContent = 'Player8930';
      gap1.textContent = '';
      name2.textContent = 'SEN (E63)';
      gap2.textContent = `${diffMeters} m`;
    }
  }
}

// --- ПРИВЯЗКА ВСЕХ КНОПОК УПРАВЛЕНИЯ, САЛОНА И МЕНЮ ---
function bindHold(id, key) {
  const el = document.getElementById(id);
  if (!el) return;
  const down = (e) => {
    if (e.cancelable) e.preventDefault();
    controls[key] = true;
    el.classList.add('active');
    initAudio();
  };
  const up = (e) => {
    if (e && e.cancelable) e.preventDefault();
    controls[key] = false;
    el.classList.remove('active');
  };
  el.addEventListener('touchstart', down, { passive: false });
  el.addEventListener('touchend', up, { passive: false });
  el.addEventListener('touchcancel', up, { passive: false });
  el.addEventListener('mousedown', down);
  window.addEventListener('mouseup', up);
}
bindHold('btnLeft', 'left');
bindHold('btnRight', 'right');
bindHold('btnGas', 'gas');
bindHold('btnBrake', 'brake');
bindHold('btnHandbrake', 'handbrake');

// Кнопки интерактива в салоне (Сигарета, Сигнал, Дальний свет, Телефон)
const btnSmoke = document.getElementById('btnSmoke');
const btnPhone = document.getElementById('btnPhone');
const btnHighBeam = document.getElementById('btnHighBeam');
const btnHorn = document.getElementById('btnHorn');

if (btnSmoke) {
  btnSmoke.addEventListener('click', () => {
    state.smoking = !state.smoking;
    if (state.smoking) state.phoneOpen = false;
    cigMesh.visible = state.smoking;
    phoneMesh.visible = state.phoneOpen;
    btnSmoke.classList.toggle('active', state.smoking);
    if (btnPhone) btnPhone.classList.remove('active');
  });
}

if (btnPhone) {
  btnPhone.addEventListener('click', () => {
    state.phoneOpen = !state.phoneOpen;
    if (state.phoneOpen) state.smoking = false;
    phoneMesh.visible = state.phoneOpen;
    cigMesh.visible = state.smoking;
    btnPhone.classList.toggle('active', state.phoneOpen);
    if (btnSmoke) btnSmoke.classList.remove('active');
  });
}

if (btnHighBeam) {
  btnHighBeam.addEventListener('click', () => {
    state.highBeam = !state.highBeam;
    headLightL.intensity = state.highBeam ? 5.5 : 2.2;
    headLightR.intensity = state.highBeam ? 5.5 : 2.2;
    btnHighBeam.classList.toggle('active', state.highBeam);
  });
}

if (btnHorn) {
  btnHorn.addEventListener('click', () => playHornOrCrashSound(false));
}

// Верхние кнопки (Камера, День/Ночь, Настройка посадки, Меню)
const btnCamView = document.getElementById('btnCamView');
if (btnCamView) {
  btnCamView.addEventListener('click', () => {
    state.thirdPerson = !state.thirdPerson;
    state.lookYaw = 0;
    state.lookPitch = 0;
    saveSettings();
  });
}

const btnDayNight = document.getElementById('btnDayNight');
if (btnDayNight) {
  btnDayNight.addEventListener('click', () => {
    state.isNight = !state.isNight;
    btnDayNight.textContent = state.isNight ? '🌙' : '🌅';
    applyAtmosphere();
  });
}

const cockpitDrawer = document.getElementById('cockpitDrawer');
const btnCockpit = document.getElementById('btnCockpit');
const btnCloseDrawer = document.getElementById('btnCloseDrawer');
if (btnCockpit && cockpitDrawer) {
  btnCockpit.addEventListener('click', () => {
    state.drawerOpen = !state.drawerOpen;
    cockpitDrawer.classList.toggle('hidden', !state.drawerOpen);
  });
}
if (btnCloseDrawer && cockpitDrawer) {
  btnCloseDrawer.addEventListener('click', () => {
    state.drawerOpen = false;
    cockpitDrawer.classList.add('hidden');
  });
}

[
  { id: 'seatX', key: 'seatX', valId: 'valSeatX', fmt: (v) => v.toFixed(2) },
  { id: 'seatY', key: 'seatY', valId: 'valSeatY', fmt: (v) => v.toFixed(2) },
  { id: 'seatZ', key: 'seatZ', valId: 'valSeatZ', fmt: (v) => v.toFixed(2) },
  { id: 'camFov', key: 'camFov', valId: 'valFov', fmt: (v) => `${Math.round(v)}°` },
  { id: 'camPitch', key: 'camPitch', valId: 'valPitch', fmt: (v) => v.toFixed(2) }
].forEach((s) => {
  const inp = document.getElementById(s.id);
  const lbl = document.getElementById(s.valId);
  if (!inp) return;
  inp.value = String(state[s.key]);
  if (lbl) lbl.textContent = s.fmt(state[s.key]);
  inp.addEventListener('input', (e) => {
    state[s.key] = parseFloat(e.target.value);
    if (lbl) lbl.textContent = s.fmt(state[s.key]);
    saveSettings();
  });
});

// Меню, Старт (OYNA), Рестарт, Починка стекла, Графика и Звук
const menuModal = document.getElementById('menuModal');
const btnStart = document.getElementById('btnStart');
const btnPause = document.getElementById('btnPause');
const btnRestart = document.getElementById('btnRestart');
const btnRepairGlass = document.getElementById('btnRepairGlass');
const btnToggleGfx = document.getElementById('btnToggleGfx');
const btnToggleSound = document.getElementById('btnToggleSound');

function syncMenuStats() {
  const bEl = document.getElementById('bestScoreVal');
  const cEl = document.getElementById('menuCoinsVal');
  if (bEl) bEl.textContent = `${state.bestScore}`;
  if (cEl) cEl.textContent = `${state.coins}`;
}

function resetRace() {
  state.z = 0;
  state.x = getRoadCenterX(0) + 2.1;
  state.y = getRoadHeightY(0);
  state.heading = Math.atan2(-getRoadSlopeX(0), -1);
  state.vx = 0;
  state.vz = 0;
  state.speed = 0;
  state.yawRate = 0;
  state.distance = 0;
  state.score = 0;
  state.combo = 1;
  state.rivalZ = -18;
  state.rivalX = -2.1;
  state.glassCracked = false;
  const crackEl = document.getElementById('windshieldCrack');
  if (crackEl) crackEl.classList.remove('active');
  initHighway();
  resetTraffic();
  updateMissionUI();
}

if (btnStart) {
  btnStart.addEventListener('click', () => {
    if (!state.started) {
      resetRace();
      state.started = true;
    }
    state.paused = false;
    if (menuModal) menuModal.classList.add('hidden');
    initAudio();
  });
}

if (btnPause) {
  btnPause.addEventListener('click', () => {
    state.paused = true;
    saveSettings();
    syncMenuStats();
    if (menuModal) menuModal.classList.remove('hidden');
  });
}

if (btnRestart) {
  btnRestart.addEventListener('click', () => {
    resetRace();
    state.started = true;
    state.paused = false;
    if (menuModal) menuModal.classList.add('hidden');
  });
}

if (btnRepairGlass) {
  btnRepairGlass.addEventListener('click', () => {
    state.glassCracked = false;
    const crackEl = document.getElementById('windshieldCrack');
    if (crackEl) crackEl.classList.remove('active');
  });
}

if (btnToggleGfx) {
  const modes = ['ultra', 'high', 'med'];
  const labels = { ultra: 'Графика: УЛЬТРА', high: 'Графика: ВЫСОК', med: 'Графика: СРЕДН' };
  btnToggleGfx.textContent = labels[state.gfx] || labels.ultra;
  btnToggleGfx.addEventListener('click', () => {
    const next = modes[(modes.indexOf(state.gfx) + 1) % modes.length];
    state.gfx = next;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, next === 'ultra' ? 2.5 : next === 'high' ? 1.8 : 1.2));
    btnToggleGfx.textContent = labels[next];
    saveSettings();
  });
}

if (btnToggleSound) {
  btnToggleSound.textContent = state.soundEnabled ? 'Звук V8: ВКЛ' : 'Звук V8: ВЫКЛ';
  btnToggleSound.classList.toggle('active', state.soundEnabled);
  btnToggleSound.addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    btnToggleSound.textContent = state.soundEnabled ? 'Звук V8: ВКЛ' : 'Звук V8: ВЫКЛ';
    btnToggleSound.classList.toggle('active', state.soundEnabled);
    if (state.soundEnabled) initAudio();
    saveSettings();
  });
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- ПЕРВИЧНАЯ СБОРКА МИРА И ГЛАВНЫЙ ЦИКЛ ---
resetRace();
syncMenuStats();
updateCamera(0.016);

let lastTime = performance.now();
let fpsFrames = 0;
let fpsTimer = lastTime;
const fpsBadge = document.getElementById('fpsBadge');

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  fpsFrames++;
  if (now - fpsTimer >= 500 && fpsBadge) {
    fpsBadge.textContent = `${Math.round((fpsFrames * 1000) / (now - fpsTimer))} FPS`;
    fpsFrames = 0;
    fpsTimer = now;
  }

  if (!state.paused) {
    updatePhysics(dt);
    updateHighway();
    updateTrafficAndRival(dt);
    updateAudio();
    updateHud();
  }

  updateCamera(dt);
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
})();
