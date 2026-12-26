/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800 (v19)
   Развёрнутая по ходу движения 3D-модель GLB, сочный рык 4.0 V8 Bi-Turbo
   на разгоне + турбины, 1-е и 3-е лицо, полная зимняя трасса 360°.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v19';

  const defaultSettings = {
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    camFov: 68,
    camPitch: -0.09,
    gfx: 'high',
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
    e63Loaded: false
  };

  const controls = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    handbrake: false
  };

  const menuModalEl = document.getElementById('menuModal');
  if (menuModalEl) {
    menuModalEl.style.background = '#05070b';
    menuModalEl.style.backdropFilter = 'none';
    menuModalEl.style.webkitBackdropFilter = 'none';
  }

  // --- THREE.JS РЕНДЕРЕР ---
  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();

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

  // --- МОРОЗНОЕ НЕБО И ТУМАН (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0.0, '#04070d');
      grad.addColorStop(0.58, '#0c131f');
      grad.addColorStop(0.90, '#182233');
      grad.addColorStop(1.0, '#222e42');
    } else {
      grad.addColorStop(0.0, '#6c89a8');
      grad.addColorStop(0.50, '#9cb4cc');
      grad.addColorStop(0.85, '#c7d6e6');
      grad.addColorStop(1.0, '#dce6f0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyNightTex;

  const fogColorDay = new THREE.Color(0xc7d6e6);
  const fogColorNight = new THREE.Color(0x0d131d);
  scene.fog = new THREE.FogExp2(0x0d131d, 0.0064);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 400);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ И ФАРЫ MERCEDES-AMG E63 ---
  const hemiLight = new THREE.HemisphereLight(0x8aa4c2, 0x1c2533, 0.65);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xc8dcf0, 0.55);
  dirLight.position.set(45, 70, 30);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xffdcb8, 0.72, 2.6);
  cabinLight.position.set(-0.20, 1.24, -0.35);

  const headlightLeft = new THREE.SpotLight(0xffc978, 13.5, 175, Math.PI / 3.0, 0.52, 0.78);
  const headlightRight = new THREE.SpotLight(0xffc978, 13.5, 175, Math.PI / 3.0, 0.52, 0.78);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-1.2, -0.5, -28);
  headlightRight.target.position.set(1.2, -0.5, -28);

  const fogGlowLight = new THREE.PointLight(0xffb454, 2.8, 28, 1.4);
  fogGlowLight.position.set(0, 1.15, -6.5);

  function createSnowflakeTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 246, 232, 1)');
    grad.addColorStop(0.45, 'rgba(235, 238, 245, 0.80)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  const snowflakeTex = createSnowflakeTexture();

  // --- ПРОЦЕДУРНЫЕ РЕАЛИСТИЧНЫЕ ТЕКСТУРЫ ДОРОГИ, РОСНЕФТИ И ДОМОВ ---
  function createWinterRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#242931';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 16000; i++) {
      const rx = Math.random() * 512;
      const ry = Math.random() * 512;
      const bright = Math.random() > 0.45;
      ctx.fillStyle = bright ? 'rgba(210, 225, 240, 0.08)' : 'rgba(10, 14, 20, 0.16)';
      ctx.fillRect(rx, ry, 2, 2);
    }

    const drawSnowStrip = (xCenter, width, alpha) => {
      const g = ctx.createLinearGradient(xCenter - width, 0, xCenter + width, 0);
      g.addColorStop(0, 'rgba(215, 228, 242, 0)');
      g.addColorStop(0.5, `rgba(215, 228, 242, ${alpha})`);
      g.addColorStop(1, 'rgba(215, 228, 242, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(xCenter - width, 0, width * 2, 512);
    };

    drawSnowStrip(0, 48, 0.65);
    drawSnowStrip(512, 48, 0.65);
    drawSnowStrip(256, 36, 0.28);

    ctx.fillStyle = 'rgba(15, 19, 25, 0.48)';
    ctx.fillRect(105, 0, 36, 512);
    ctx.fillRect(185, 0, 36, 512);
    ctx.fillRect(291, 0, 36, 512);
    ctx.fillRect(371, 0, 36, 512);

    ctx.fillStyle = 'rgba(225, 232, 240, 0.72)';
    ctx.fillRect(32, 0, 7, 512);
    ctx.fillRect(473, 0, 7, 512);

    ctx.fillStyle = 'rgba(235, 240, 248, 0.85)';
    ctx.fillRect(252, 30, 8, 210);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createSnowGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b4c5da';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const rx = Math.random() * 256;
      const ry = Math.random() * 256;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(120,142,170,0.14)';
      ctx.fillRect(rx, ry, 3, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }

  function createSignTexture(bgColor, borderColor, mainText, subText) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 18;
    ctx.strokeRect(14, 14, 228, 228);

    ctx.fillStyle = borderColor === '#dc2626' ? '#111827' : '#ffffff';
    ctx.font = 'bold 84px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mainText, 128, subText ? 105 : 132);

    if (subText) {
      ctx.font = 'bold 34px sans-serif';
      ctx.fillText(subText, 128, 185);
    }
    return new THREE.CanvasTexture(c);
  }

  function createRosneftTotemTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(8, 8, 240, 108);

    ctx.fillStyle = '#ea580c';
    ctx.fillRect(8, 104, 240, 14);

    ctx.save();
    ctx.translate(128, 42);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 === 0 ? '#ea580c' : '#111827';
      ctx.beginPath();
      ctx.ellipse(0, -14, 5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#111827';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('РОСНЕФТЬ', 128, 92);

    const rows = [
      { fuel: 'АИ-100', price: '79.40', bg: '#ea580c' },
      { fuel: 'АИ-95', price: '61.80', bg: '#eab308' },
      { fuel: 'АИ-92', price: '56.10', bg: '#2563eb' },
      { fuel: 'ДТ ЗИМА', price: '68.90', bg: '#16a34a' }
    ];

    rows.forEach((r, idx) => {
      const y = 136 + idx * 88;
      ctx.fillStyle = '#1a2029';
      ctx.fillRect(14, y, 228, 74);

      ctx.fillStyle = r.bg;
      ctx.fillRect(14, y, 90, 74);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.fuel, 59, y + 44);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 33px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(r.price, 232, y + 48);
    });

    return new THREE.CanvasTexture(c);
  }

  function createRosneftBannerTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 512, 128);

    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 512, 22);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(0, 106, 512, 22);

    ctx.save();
    ctx.translate(82, 64);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i % 2 === 0 ? '#facc15' : '#ea580c';
      ctx.beginPath();
      ctx.ellipse(0, -18, 6, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('РОСНЕФТЬ', 292, 65);

    return new THREE.CanvasTexture(c);
  }

  function createShopWindowTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#ffe4a3');
    grad.addColorStop(0.6, '#ffca6b');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.fillStyle = 'rgba(45, 30, 18, 0.35)';
    ctx.fillRect(24, 95, 200, 12);
    ctx.fillRect(24, 145, 200, 12);
    ctx.fillRect(24, 195, 200, 61);

    ctx.fillStyle = 'rgba(180, 50, 20, 0.45)';
    for (let x = 34; x < 210; x += 24) {
      ctx.fillRect(x, 72, 14, 23);
      ctx.fillRect(x + 4, 122, 12, 23);
    }

    ctx.fillStyle = '#111827';
    ctx.fillRect(280, 35, 195, 52);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('КОФЕ • КАССА', 377, 69);

    ctx.strokeStyle = '#1f242d';
    ctx.lineWidth = 12;
    ctx.strokeRect(0, 0, 512, 256);
    ctx.beginPath();
    ctx.moveTo(256, 0);
    ctx.lineTo(256, 256);
    ctx.stroke();

    return new THREE.CanvasTexture(c);
  }

  function createWoodWallTexture(baseHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 24) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, 256, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fillRect(0, y + 4, 256, 3);
    }
    return new THREE.CanvasTexture(c);
  }

  const roadTex = createWinterRoadTexture();
  const snowTex = createSnowGroundTexture();
  const speedLimitTex = createSignTexture('#ffffff', '#dc2626', '90', '');
  const gasAheadTex = createSignTexture('#1d4ed8', '#ffffff', 'АЗС', '500 м');
  const rosneftTotemTex = createRosneftTotemTexture();
  const rosneftBannerTex = createRosneftBannerTexture();
  const shopWindowTex = createShopWindowTexture();

  const houseWallMats = [
    new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#6e4730'), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#854632'), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#4b5869'), roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ map: createWoodWallTexture('#7a5838'), roughness: 0.85 })
  ];

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.52,
    metalness: 0.14
  });
  const snowMat = new THREE.MeshStandardMaterial({
    map: snowTex,
    color: 0xc8d7e8,
    roughness: 0.92,
    metalness: 0.02
  });
  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.45,
    metalness: 0.75
  });
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x162b26,
    roughness: 0.9
  });
  const treeSnowMat = new THREE.MeshStandardMaterial({
    color: 0xdbe6f4,
    roughness: 0.88
  });

  // --- ГЕОМЕТРИЯ МАГИСТРАЛИ (ВПЕРЁД И НАЗАД ОТ СПАВНА) ---
  const ROAD_HALF_WIDTH = 5.8;
  const SEGMENT_LEN = 36;
  const NUM_SEGMENTS = 26;
  const BACK_SEGMENTS = 10;
  const trackSegments = [];
  const gasLights = [];
  const streetLights = [];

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
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 1.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.95 })
    );
    trunk.position.y = 0.9;
    tree.add(trunk);

    const tiers = [
      { y: 2.6, r: 2.1, h: 3.0 },
      { y: 4.3, r: 1.65, h: 2.6 },
      { y: 5.8, r: 1.15, h: 2.2 }
    ];
    tiers.forEach((t) => {
      const greenCone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), pineMat);
      greenCone.position.y = t.y;
      tree.add(greenCone);

      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.88, t.h * 0.55, 7), treeSnowMat);
      snowCap.position.y = t.y + t.h * 0.24;
      tree.add(snowCap);
    });
    return tree;
  }

  function createVillageHouse(variant) {
    const house = new THREE.Group();
    const wallMat = houseWallMats[Math.abs(variant) % houseWallMats.length];

    const width = 6.8 + (Math.abs(variant) % 3) * 1.1;
    const depth = 8.2 + (Math.abs(variant) % 2) * 1.5;
    const height = 3.5;

    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(width + 0.25, 0.55, depth + 0.25),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 })
    );
    plinth.position.y = 0.27;
    house.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), wallMat);
    body.position.y = 0.5 + height / 2;
    house.add(body);

    const roofGeo = new THREE.ConeGeometry(Math.max(width, depth) * 0.80, 2.5, 4);
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 });
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 0.5 + height + 1.2;
    roof.rotation.y = Math.PI / 4;
    house.add(roof);

    const snowRoof = new THREE.Mesh(roofGeo, treeSnowMat);
    snowRoof.scale.set(1.04, 0.96, 1.04);
    snowRoof.position.y = 0.5 + height + 1.34;
    snowRoof.rotation.y = Math.PI / 4;
    house.add(snowRoof);

    const chimney = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.6, 0.65),
      new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.88 })
    );
    chimney.position.set(width * 0.22, 0.5 + height + 1.9, -depth * 0.15);
    house.add(chimney);

    const winGlassMat = new THREE.MeshBasicMaterial({ color: 0xffd782 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });

    [-1.7, 1.7].forEach((zOff) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.55, 1.35), frameMat);
      frame.position.set(-width / 2 - 0.02, 2.15, zOff);
      house.add(frame);

      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.32), winGlassMat);
      win.rotation.y = -Math.PI / 2;
      win.position.set(-width / 2 - 0.09, 2.15, zOff);
      house.add(win);
    });

    const porch = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.45, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 })
    );
    porch.position.set(-width / 2 - 0.75, 0.25, 0);
    house.add(porch);

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.05, 1.0),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.75 })
    );
    door.position.set(-width / 2 - 0.03, 1.5, 0);
    house.add(door);

    const porchLamp = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffedd5 })
    );
    porchLamp.position.set(-width / 2 - 0.35, 2.75, 0);
    house.add(porchLamp);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
    const fenceLen = depth + 6.5;
    const fence = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, fenceLen), fenceMat);
    fence.position.set(-width / 2 - 2.8, 0.68, 0);
    house.add(fence);

    const yardTree = createPineTree();
    yardTree.scale.setScalar(0.72);
    yardTree.position.set(-width / 2 - 1.2, 0, depth / 2 + 1.8);
    house.add(yardTree);

    return house;
  }

  function createStreetLamp(sideSign) {
    const lamp = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 6), metalMat);
    pole.position.y = 3.8;
    lamp.add(pole);

    const arm = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.1), metalMat);
    arm.position.set(-sideSign * 0.95, 7.5, 0);
    lamp.add(arm);

    const bulb = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.14, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xffcf87 })
    );
    bulb.position.set(-sideSign * 1.8, 7.42, 0);
    lamp.add(bulb);

    return lamp;
  }

  function createGasStation() {
    const azs = new THREE.Group();

    const apron = new THREE.Mesh(
      new THREE.BoxGeometry(19, 0.18, 52),
      new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.68, metalness: 0.12 })
    );
    apron.position.set(12.2, -0.02, 0);
    azs.add(apron);

    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 4.2, 15.5),
      new THREE.MeshStandardMaterial({ color: 0x222730, roughness: 0.65 })
    );
    shop.position.set(17.8, 2.1, -3.5);
    azs.add(shop);

    const shopTrimYellow = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 0.55, 16.0),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
    );
    shopTrimYellow.position.set(17.8, 4.15, -3.5);
    azs.add(shopTrimYellow);

    const shopTrimOrange = new THREE.Mesh(
      new THREE.BoxGeometry(8.65, 0.22, 16.05),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 })
    );
    shopTrimOrange.position.set(17.8, 3.80, -3.5);
    azs.add(shopTrimOrange);

    const shopSnow = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.3, 15.8),
      treeSnowMat
    );
    shopSnow.position.set(17.8, 4.52, -3.5);
    azs.add(shopSnow);

    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(12.6, 2.55),
      new THREE.MeshBasicMaterial({ map: shopWindowTex })
    );
    windowGlow.rotation.y = -Math.PI / 2;
    windowGlow.position.set(13.68, 1.85, -3.5);
    azs.add(windowGlow);

    const canopyMain = new THREE.Mesh(
      new THREE.BoxGeometry(9.4, 1.05, 20.5),
      new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.6 })
    );
    canopyMain.position.set(9.8, 5.15, 2);
    azs.add(canopyMain);

    const canopyCeiling = new THREE.Mesh(
      new THREE.PlaneGeometry(8.8, 19.8),
      new THREE.MeshBasicMaterial({ color: 0xfff3d6, side: THREE.DoubleSide })
    );
    canopyCeiling.rotation.x = Math.PI / 2;
    canopyCeiling.position.set(9.8, 4.61, 2);
    azs.add(canopyCeiling);

    const bannerMat = new THREE.MeshBasicMaterial({ map: rosneftBannerTex });
    const leftBanner = new THREE.Mesh(new THREE.PlaneGeometry(20.2, 1.02), bannerMat);
    leftBanner.rotation.y = -Math.PI / 2;
    leftBanner.position.set(5.08, 5.15, 2);
    azs.add(leftBanner);

    const frontBanner = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.02), bannerMat);
    frontBanner.position.set(9.8, 5.15, 12.27);
    azs.add(frontBanner);

    const canopySnow = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.32, 20.6), treeSnowMat);
    canopySnow.position.set(9.8, 5.8, 2);
    azs.add(canopySnow);

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.55 });
    const yellowBandMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
    const orangeBandMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.45 });
    const pumpBodyMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const pumpTopMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.45 });

    [-4.8, 8.8].forEach((zOff) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.7, 0.55), pillarMat);
      pillar.position.set(9.8, 2.35, zOff);
      azs.add(pillar);

      const band = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.6), yellowBandMat);
      band.position.set(9.8, 1.5, zOff);
      azs.add(band);

      const band2 = new THREE.Mesh(new THREE.BoxGeometry(0.61, 0.25, 0.61), orangeBandMat);
      band2.position.set(9.8, 1.0, zOff);
      azs.add(band2);

      const island = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 4.5), yellowBandMat);
      island.position.set(9.8, 0.12, zOff + (zOff < 0 ? 1.2 : -1.2));
      azs.add(island);

      const pumpZ = zOff + (zOff < 0 ? 1.9 : -1.9);
      const pumpLow = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.2, 0.7), pumpBodyMat);
      pumpLow.position.set(9.8, 0.82, pumpZ);
      azs.add(pumpLow);

      const pumpTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.8, 0.72), pumpTopMat);
      pumpTop.position.set(9.8, 1.8, pumpZ);
      azs.add(pumpTop);

      const pumpDisplay = new THREE.Mesh(
        new THREE.PlaneGeometry(0.82, 0.4),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      pumpDisplay.rotation.y = -Math.PI / 2;
      pumpDisplay.position.set(9.25, 1.82, pumpZ);
      azs.add(pumpDisplay);
    });

    const canopyLight = new THREE.PointLight(0xffe4ad, 3.2, 28, 1.4);
    canopyLight.position.set(9.8, 4.3, 2);
    azs.add(canopyLight);
    gasLights.push(canopyLight);

    const totem = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 7.8, 0.52),
      new THREE.MeshBasicMaterial({ map: rosneftTotemTex })
    );
    totem.position.set(6.9, 3.9, 19.5);
    totem.rotation.y = -0.22;
    azs.add(totem);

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
    const steps = 9;
    const stepLen = (zEnd - zStart) / steps;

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
      const len = Math.hypot(dx, dy, dz) + 0.35;

      const yaw = Math.atan2(-dx, -dz);
      const pitch = Math.atan2(dy, Math.hypot(dx, dz));

      const roadPiece = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2, 0.22, len), roadMat);
      roadPiece.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.11, zMid);
      roadPiece.rotation.order = 'YXZ';
      roadPiece.rotation.y = yaw;
      roadPiece.rotation.x = pitch;
      group.add(roadPiece);

      const groundPiece = new THREE.Mesh(new THREE.PlaneGeometry(240, len + 1.2), snowMat);
      groundPiece.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.22, zMid);
      groundPiece.rotation.order = 'YXZ';
      groundPiece.rotation.y = yaw;
      groundPiece.rotation.x = -Math.PI / 2 + pitch;
      group.add(groundPiece);

      [-1, 1].forEach((side) => {
        const bank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.65, len + 0.25), snowMat);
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

    const isGasSeg = segIndex > 0 && segIndex % 14 === 0;
    const isNearGasSeg = segIndex > 0 && (segIndex % 14 === 0 || (segIndex + 1) % 14 === 0 || (segIndex - 1) % 14 === 0);

    [-1, 1].forEach((side) => {
      if (side === 1 && isGasSeg) return;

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

    if (isGasSeg) {
      const azs = createGasStation();
      azs.position.set(cx, cy, zMidSeg);
      azs.rotation.y = yawSeg;
      group.add(azs);
    }

    if (segIndex > 0 && (segIndex + 4) % 14 === 0) {
      const sign = createRoadSign(gasAheadTex, 1);
      sign.position.set(cx + (ROAD_HALF_WIDTH + 1.4), cy, zMidSeg);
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
    const hasHouses = !isNearGasSeg && (mod9 === 2 || mod9 === 3 || mod9 === 6);
    if (hasHouses) {
      const houseSide = mod9 === 6 ? -1 : 1;
      const house = createVillageHouse(segIndex);
      house.position.set(cx + houseSide * (ROAD_HALF_WIDTH + 14.0), cy - 0.1, zMidSeg);
      house.rotation.y = houseSide === 1 ? yawSeg : yawSeg + Math.PI;
      group.add(house);
    }

    if (segIndex % 2 === 0) {
      const side = (segIndex / 2) % 2 === 0 ? 1 : -1;
      const lamp = createStreetLamp(side);
      lamp.position.set(cx + side * (ROAD_HALF_WIDTH + 1.15), cy, zMidSeg);
      lamp.rotation.y = yawSeg;
      group.add(lamp);

      if (segIndex % 4 === 0) {
        const light = new THREE.PointLight(0xffb866, 2.4, 24, 1.4);
        light.position.set(cx + side * (ROAD_HALF_WIDTH - 0.5), cy + 7.1, zMidSeg);
        group.add(light);
        streetLights.push(light);
      }
    }

    const treeCount = 6;
    for (let t = 0; t < treeCount; t++) {
      const side = t % 2 === 0 ? 1 : -1;
      if (side === 1 && isNearGasSeg) continue;
      if (hasHouses && ((mod9 === 6 && side === -1) || (mod9 !== 6 && side === 1))) continue;

      const tz = zStart + (t / treeCount) * SEGMENT_LEN;
      const tx = getRoadCenterX(tz) + side * (ROAD_HALF_WIDTH + 11.5 + ((Math.abs(t * 7 + segIndex * 3)) % 24));
      const ty = getRoadHeightY(tz) - 0.2;

      const tree = createPineTree();
      const s = 0.85 + ((Math.abs(segIndex + t)) % 5) * 0.22;
      tree.scale.setScalar(s);
      tree.position.set(tx, ty, tz);
      group.add(tree);
    }

    return group;
  }

  let minGeneratedSeg = -BACK_SEGMENTS;
  let maxGeneratedSeg = NUM_SEGMENTS - BACK_SEGMENTS - 1;

  function initHighway() {
    trackSegments.forEach((s) => scene.remove(s.mesh));
    trackSegments.length = 0;
    gasLights.length = 0;
    streetLights.length = 0;

    for (let idx = -BACK_SEGMENTS; idx < NUM_SEGMENTS - BACK_SEGMENTS; idx++) {
      const zStart = -idx * SEGMENT_LEN;
      const zEnd = -(idx + 1) * SEGMENT_LEN;
      const mesh = buildTrackSegmentMesh(zStart, zEnd, idx);
      scene.add(mesh);
      trackSegments.push({ index: idx, zStart, zEnd, mesh });
    }
    minGeneratedSeg = -BACK_SEGMENTS;
    maxGeneratedSeg = NUM_SEGMENTS - BACK_SEGMENTS - 1;
  }

  function updateHighway() {
    const currentSegIdx = Math.floor(-state.z / SEGMENT_LEN);

    while (maxGeneratedSeg < currentSegIdx + (NUM_SEGMENTS - BACK_SEGMENTS - 1)) {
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
      minGeneratedSeg = old.index + 1;
    }

    while (trackSegments.length > 0 && trackSegments[trackSegments.length - 1].index > currentSegIdx + NUM_SEGMENTS) {
      const old = trackSegments.pop();
      scene.remove(old.mesh);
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
      pos[i * 3 + 2] = -Math.random() * areaZ + 4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xfff5e6,
      map: snowflakeTex,
      size,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    return new THREE.Points(geo, mat);
  }

  const snowNear = createSnowLayer(650, 0.085, 22, 32);
  const snowFar = createSnowLayer(900, 0.13, 52, 62);
  scene.add(snowNear);
  scene.add(snowFar);

  // --- АВТОМОБИЛЬ MERCEDES-AMG E63 BRABUS 800 (РАЗВЁРНУТ МОРДОЙ ВПЕРЁД -Z) ---
  const carGroup = new THREE.Group();
  carGroup.add(cabinLight);
  carGroup.add(headlightLeft);
  carGroup.add(headlightLeft.target);
  carGroup.add(headlightRight);
  carGroup.add(headlightRight.target);
  carGroup.add(fogGlowLight);
  scene.add(carGroup);

  const wheelSpinGroup = new THREE.Group();
  let rpmArrowNode = null;

  function createBuiltInE63() {
    const car = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.30, metalness: 0.78, side: THREE.DoubleSide });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x222936, roughness: 0.38, metalness: 0.45, side: THREE.DoubleSide });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x181c26, roughness: 0.72, side: THREE.DoubleSide });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0b1524, roughness: 0.12, metalness: 0.85, transparent: true, opacity: 0.28, side: THREE.DoubleSide });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.9 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x121418, roughness: 0.88 });

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.92), bodyMat);
    lowerBody.position.set(0, 0.54, 0);
    car.add(lowerBody);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.10, 1.55), bodyMat);
    hood.position.set(0, 0.84, -1.52);
    hood.rotation.x = 0.05;
    car.add(hood);

    const powerDome = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 1.25), carbonMat);
    powerDome.position.set(0, 0.90, -1.48);
    powerDome.rotation.x = 0.05;
    car.add(powerDome);

    const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.14, 1.05), bodyMat);
    trunk.position.set(0, 0.86, 1.88);
    car.add(trunk);

    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.22), carbonMat);
    spoiler.position.set(0, 0.96, 2.34);
    car.add(spoiler);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.07, 1.75), bodyMat);
    roof.position.set(0, 1.46, 0.18);
    car.add(roof);

    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.34, 0.62), leatherMat);
    dash.position.set(0, 0.80, -0.78);
    car.add(dash);

    const steerPivot = new THREE.Group();
    steerPivot.position.set(-0.37, 0.93, -0.50);
    steerPivot.rotation.x = -0.32;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 10, 28), leatherMat);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), carbonMat);
    hub.rotation.x = Math.PI / 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.02), rimMat);
    steerPivot.add(rim, hub, spoke);
    car.add(steerPivot);
    wheelSpinGroup.userData.targetNode = steerPivot;

    const wheelCoords = [
      [-0.88, 0.36, -1.52],
      [0.88, 0.36, -1.52],
      [-0.88, 0.36, 1.52],
      [0.88, 0.36, 1.52]
    ];
    wheelCoords.forEach(([wx, wy, wz]) => {
      const wheel = new THREE.Group();
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.28, 20), tireMat);
      tire.rotation.z = Math.PI / 2;
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.29, 16), rimMat);
      disk.rotation.z = Math.PI / 2;
      wheel.add(tire, disk);
      wheel.position.set(wx, wy, wz);
      car.add(wheel);
    });

    return car;
  }

  const builtInCar = createBuiltInE63();
  carGroup.add(builtInCar);
  state.e63Loaded = true;
  updateModelStatus();

  function setupLoadedE63(gltf) {
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z);
    if (maxDim > 0.01) {
      model.scale.setScalar(4.98 / maxDim);
    }
    const scaledBox = new THREE.Box3().setFromObject(model);
    const center = new THREE.Vector3();
    scaledBox.getCenter(center);
    model.position.set(-center.x, -scaledBox.min.y, -center.z);

    let meshCount = 0;
    model.traverse((child) => {
      if (child.isMesh) {
        meshCount++;
        child.frustumCulled = false;
        child.visible = true;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => {
          if (!m) return;
          m.side = THREE.DoubleSide;
          const nameLow = ((child.name || '') + ' ' + (m.name || '')).toLowerCase();
          const isGlass = nameLow.includes('glass') || nameLow.includes('window') || nameLow.includes('windshield');
          if (!isGlass) {
            m.transparent = false;
            m.opacity = 1.0;
            m.depthWrite = true;
          }
          m.needsUpdate = true;
        });
      }
      const lowerName = (child.name || '').toLowerCase();
      if (lowerName === 'wheelspingroup' || lowerName.includes('steering')) {
        wheelSpinGroup.userData.targetNode = child;
      }
      if (lowerName.includes('arrow_rpm') || lowerName.includes('tach')) {
        rpmArrowNode = child;
      }
    });

    if (meshCount > 0) {
      builtInCar.visible = false;
      // Разворачиваем GLB на 180°, чтобы капот смотрел строго вперёд по -Z
      const modelPivot = new THREE.Group();
      modelPivot.rotation.y = Math.PI;
      modelPivot.add(model);
      carGroup.add(modelPivot);
    }
  }

  if (typeof THREE.GLTFLoader !== 'undefined') {
    const loader = new THREE.GLTFLoader();
    const modelCandidates = [
      './mercedes-benz_amg_e63_brabus_800%202.glb',
      './mercedes-benz_amg_e63_brabus_800 2.glb',
      './e63.glb',
      'e63.glb'
    ];

    const tryLoadModel = (idx) => {
      if (idx >= modelCandidates.length) return;
      loader.load(
        modelCandidates[idx],
        setupLoadedE63,
        undefined,
        () => tryLoadModel(idx + 1)
      );
    };

    tryLoadModel(0);
  }

  // --- ФИЗИЧЕСКАЯ МОДЕЛЬ ЗВУКА MERCEDES-AMG V8 4.0 BI-TURBO (СОЧНЫЙ БАС БЕЗ ПИСКА) ---
  let audioCtx = null;
  let masterEngineGain = null;
  let exhaustFilter = null;
  let mufflerResonance = null;
  let turboGain = null;
  let turboFilter = null;
  let tireNoiseGain = null;
  let tireFilter = null;

  let v8Phase = 0;
  let v8SubPhase = 0;
  let v8CylinderIdx = 0;
  let v8PulseEnv = 0;
  let v8SubEnv = 0;
  let v8RumbleNoise = 0;
  let v8LowNoise = 0;
  const crossPlaneIntervals = [0.85, 1.15, 0.91, 1.09, 0.87, 1.13, 0.93, 1.07];

  function makeExhaustSaturationCurve(amount) {
    const nSamples = 44100;
    const curve = new Float32Array(nSamples);
    for (let i = 0; i < nSamples; ++i) {
      const x = (i * 2) / nSamples - 1;
      curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
    }
    return curve;
  }

  function initAudio() {
    if (audioCtx || !state.soundEnabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();

    masterEngineGain = audioCtx.createGain();
    masterEngineGain.gain.value = 0.0;

    const bufferSize = 1024;
    const v8Node = audioCtx.createScriptProcessor(bufferSize, 0, 1);
    const sr = audioCtx.sampleRate;

    v8Node.onaudioprocess = (e) => {
      const out = e.outputBuffer.getChannelData(0);
      const rpm = state.rpm;
      const rpmNorm = Math.min(1, Math.max(0, (rpm - 800) / 6400));
      const load = Math.max(state.throttle, state.gear === 'R' ? 0.6 : 0);
      const baseFiringHz = (rpm / 60) * 4;

      for (let i = 0; i < bufferSize; i++) {
        const interval = crossPlaneIntervals[v8CylinderIdx];
        const step = (baseFiringHz / interval) / sr;
        v8Phase += step;
        v8SubPhase += step * 0.5;
        if (v8SubPhase >= 1.0) v8SubPhase -= 1.0;

        if (v8Phase >= 1.0) {
          v8Phase -= 1.0;
          v8CylinderIdx = (v8CylinderIdx + 1) & 7;
          const cylVar = 0.86 + ((v8CylinderIdx * 37) % 10) * 0.028;
          v8PulseEnv = cylVar;
          v8SubEnv = 1.0;
        }

        // На холостых — медленный спад (сочное бульканье), на оборотах — плотный импульс
        const decayRate = 13.5 + rpmNorm * 11.0;
        v8PulseEnv *= Math.exp(-decayRate / sr);
        v8SubEnv *= Math.exp(-(decayRate * 0.55) / sr);

        const white = Math.random() * 2 - 1;
        v8RumbleNoise = v8RumbleNoise * 0.84 + white * 0.16;
        v8LowNoise = v8LowNoise * 0.94 + v8RumbleNoise * 0.06;

        // Октавный суб-бас даёт жирный низкий рык V8 при разгоне вместо тонкого гула
        const deepOctave = Math.sin(v8SubPhase * Math.PI * 2) * (0.55 + load * 0.45) * (0.5 + v8SubEnv * 0.5);
        const primaryPulse = Math.sin(v8Phase * Math.PI * 2) * (0.42 + v8PulseEnv * 0.58) * 0.85;
        const chestPunch = Math.sin(v8Phase * Math.PI * 4) * load * 0.34 * (1 - rpmNorm * 0.35);
        const exhaustAir = v8LowNoise * (0.28 + load * 0.62) + v8RumbleNoise * v8PulseEnv * (0.35 + load * 0.45);

        out[i] = (deepOctave * 0.95 + primaryPulse + chestPunch + exhaustAir) * 0.85;
      }
    };

    const subBoost = audioCtx.createBiquadFilter();
    subBoost.type = 'lowshelf';
    subBoost.frequency.value = 110;
    subBoost.gain.value = 13.0;

    mufflerResonance = audioCtx.createBiquadFilter();
    mufflerResonance.type = 'peaking';
    mufflerResonance.frequency.value = 155;
    mufflerResonance.Q.value = 2.0;
    mufflerResonance.gain.value = 9.5;

    exhaustFilter = audioCtx.createBiquadFilter();
    exhaustFilter.type = 'lowpass';
    exhaustFilter.frequency.value = 340;
    exhaustFilter.Q.value = 1.4;

    const shaper = audioCtx.createWaveShaper();
    shaper.curve = makeExhaustSaturationCurve(3.1);

    v8Node.connect(subBoost);
    subBoost.connect(mufflerResonance);
    mufflerResonance.connect(exhaustFilter);
    exhaustFilter.connect(shaper);
    shaper.connect(masterEngineGain);
    masterEngineGain.connect(audioCtx.destination);

    // Свист двух турбин Bi-Turbo под газом
    const noiseLen = audioCtx.sampleRate * 2;
    const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;

    const turboSrc = audioCtx.createBufferSource();
    turboSrc.buffer = noiseBuf;
    turboSrc.loop = true;

    turboFilter = audioCtx.createBiquadFilter();
    turboFilter.type = 'bandpass';
    turboFilter.frequency.value = 2200;
    turboFilter.Q.value = 9.5;

    turboGain = audioCtx.createGain();
    turboGain.gain.value = 0.0;

    turboSrc.connect(turboFilter);
    turboFilter.connect(turboGain);
    turboGain.connect(audioCtx.destination);
    turboSrc.start();

    // Шум шин по льду и снегу
    const tireSrc = audioCtx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    tireSrc.loop = true;

    tireFilter = audioCtx.createBiquadFilter();
    tireFilter.type = 'lowpass';
    tireFilter.frequency.value = 420;

    tireNoiseGain = audioCtx.createGain();
    tireNoiseGain.gain.value = 0.0;
    tireSrc.connect(tireFilter);
    tireFilter.connect(tireNoiseGain);
    tireNoiseGain.connect(audioCtx.destination);
    tireSrc.start();
  }

  document.addEventListener('touchstart', initAudio, { once: true });
  document.addEventListener('mousedown', initAudio, { once: true });

  function triggerBackfire() {
    if (!audioCtx || !state.soundEnabled) return;
    const now = audioCtx.currentTime;

    const pops = 2 + Math.floor(Math.random() * 3);
    for (let p = 0; p < pops; p++) {
      const startAt = now + 0.04 + p * (0.075 + Math.random() * 0.04);
      const bufSize = Math.floor(audioCtx.sampleRate * 0.16);
      const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.03));
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buf;

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340 + Math.random() * 180;

      const popGain = audioCtx.createGain();
      popGain.gain.setValueAtTime(0.62, startAt);
      popGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.16);

      noise.connect(lp);
      lp.connect(popGain);
      popGain.connect(audioCtx.destination);
      noise.start(startAt);
    }
  }

  function triggerBlowoff() {
    if (!audioCtx || !state.soundEnabled) return;
    const now = audioCtx.currentTime;
    const bufSize = Math.floor(audioCtx.sampleRate * 0.22);
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.055));
    }
    const src = audioCtx.createBufferSource();
    src.buffer = buf;

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.exponentialRampToValueAtTime(1100, now + 0.22);
    bp.Q.value = 3.2;

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    src.connect(bp);
    bp.connect(g);
    g.connect(audioCtx.destination);
    src.start(now);
  }

  function updateAudio() {
    const rpmNorm = Math.min(1, Math.max(0, (state.rpm - 800) / 6400));
    const load = Math.max(state.throttle, state.gear === 'R' ? 0.65 : 0);

    if (!audioCtx || !state.soundEnabled || state.paused) {
      if (masterEngineGain) masterEngineGain.gain.value = 0;
      if (turboGain) turboGain.gain.value = 0;
      if (tireNoiseGain) tireNoiseGain.gain.value = 0;
      return;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    // Держим срез фильтра низким и баритоновым (максимум ~940 Гц), чтобы не было писка на верхах
    const filterFreq = 260 + rpmNorm * 440 + load * 240;
    exhaustFilter.frequency.setTargetAtTime(filterFreq, audioCtx.currentTime, 0.04);
    mufflerResonance.frequency.setTargetAtTime(125 + rpmNorm * 135, audioCtx.currentTime, 0.05);

    const engineVol = 0.50 + load * 0.32 + rpmNorm * 0.22;
    masterEngineGain.gain.setTargetAtTime(engineVol, audioCtx.currentTime, 0.04);

    // Турбина подключается только под газом при раскрутке
    const boostAmount = load * Math.max(0, rpmNorm - 0.18);
    turboFilter.frequency.setTargetAtTime(1900 + rpmNorm * 2100, audioCtx.currentTime, 0.06);
    turboGain.gain.setTargetAtTime(boostAmount * 0.055, audioCtx.currentTime, 0.06);

    const speedNorm = Math.min(1, Math.abs(state.speed) / 42);
    const driftSlip = Math.min(1, Math.abs(state.driftAngle) * 1.6);
    tireFilter.frequency.setTargetAtTime(360 + driftSlip * 260, audioCtx.currentTime, 0.05);
    const tireVol = speedNorm * (0.03 + state.snowDepth * 0.09 + driftSlip * 0.12);
    tireNoiseGain.gain.setTargetAtTime(tireVol, audioCtx.currentTime, 0.05);
  }

  // --- КНОПКА ПЕРЕКЛЮЧЕНИЯ КАМЕРЫ: 1-Е ЛИЦО / 3-Е ЛИЦО ---
  function showToast(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(() => box.classList.remove('show'), 2000);
  }

  function setupCameraToggleButton() {
    let btnCamView = document.getElementById('btnCamView');
    if (!btnCamView) {
      const refBtn = document.getElementById('btnCockpit') || document.getElementById('btnWeather');
      if (refBtn && refBtn.parentElement) {
        btnCamView = document.createElement('button');
        btnCamView.id = 'btnCamView';
        btnCamView.className = refBtn.className;
        btnCamView.style.marginLeft = '4px';
        refBtn.parentElement.insertBefore(btnCamView, refBtn);
      }
    }
    if (!btnCamView) return;

    const syncLabel = () => {
      btnCamView.textContent = state.thirdPerson ? '🚗 3-Е' : '🎥 САЛОН';
      btnCamView.classList.toggle('active-toggle', state.thirdPerson);
    };
    syncLabel();

    btnCamView.addEventListener('click', () => {
      state.thirdPerson = !state.thirdPerson;
      state.lookYaw = 0;
      state.lookPitch = 0;
      syncLabel();
      saveSettings();
      showToast(state.thirdPerson ? 'Камера: 3-е лицо' : 'Камера: из салона');
    });
  }
  setupCameraToggleButton();

  // --- УПРАВЛЕНИЕ, ВКЛАДКА "НАСТРОИТЬ", АВТОСОХРАНЕНИЕ И РЕСТАРТ ---
  function bindHoldButton(id, key) {
    const el = document.getElementById(id);
    if (!el) return;
    const setActive = (val) => {
      controls[key] = val;
      el.classList.toggle('active', val);
      if (val) initAudio();
    };
    el.addEventListener('touchstart', (e) => { e.preventDefault(); setActive(true); }, { passive: false });
    el.addEventListener('touchend', (e) => { e.preventDefault(); setActive(false); }, { passive: false });
    el.addEventListener('touchcancel', () => setActive(false));
    el.addEventListener('mousedown', () => setActive(true));
    el.addEventListener('mouseup', () => setActive(false));
    el.addEventListener('mouseleave', () => setActive(false));
  }

  bindHoldButton('btnLeft', 'left');
  bindHoldButton('btnRight', 'right');
  bindHoldButton('btnGas', 'gas');
  bindHoldButton('btnBrake', 'brake');
  bindHoldButton('btnHandbrake', 'handbrake');

  const sliderValueMap = {
    seatX: ['valSeatX', (v) => v.toFixed(2)],
    seatY: ['valSeatY', (v) => v.toFixed(2)],
    seatZ: ['valSeatZ', (v) => v.toFixed(2)],
    camFov: ['valFov', (v) => `${Math.round(v)}°`],
    camPitch: ['valPitch', (v) => v.toFixed(2)]
  };

  Object.keys(sliderValueMap).forEach((id) => {
    const slider = document.getElementById(id);
    if (!slider) return;
    slider.value = state[id];
    const [labelId, fmt] = sliderValueMap[id];
    const lbl = document.getElementById(labelId);
    if (lbl) lbl.textContent = fmt(state[id]);

    slider.addEventListener('input', () => {
      const val = parseFloat(slider.value);
      state[id] = val;
      if (lbl) lbl.textContent = fmt(val);
      if (id === 'camFov') {
        camera.fov = val;
        camera.updateProjectionMatrix();
      }
      saveSettings();
    });
  });

  const cockpitDrawer = document.getElementById('cockpitDrawer');
  const btnCockpit = document.getElementById('btnCockpit');
  const btnCloseDrawer = document.getElementById('btnCloseDrawer');
  const btnResetCam = document.getElementById('btnResetCam');
  const btnCopyCam = document.getElementById('btnCopyCam');

  if (cockpitDrawer) {
    cockpitDrawer.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        cockpitDrawer.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        cockpitDrawer.querySelectorAll('.tab-pane').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        const targetPane = document.getElementById(btn.dataset.tab);
        if (targetPane) targetPane.classList.add('active');
      });
    });
  }

  function setDrawerOpen(open) {
    state.drawerOpen = open;
    if (cockpitDrawer) cockpitDrawer.classList.toggle('hidden', !open);
    if (btnCockpit) btnCockpit.classList.toggle('active-toggle', open);
    if (open && menuModal && state.started) {
      menuModal.classList.add('hidden');
      state.paused = false;
    }
  }

  if (btnCockpit) btnCockpit.addEventListener('click', () => setDrawerOpen(!state.drawerOpen));
  if (btnCloseDrawer) btnCloseDrawer.addEventListener('click', () => setDrawerOpen(false));

  if (btnResetCam) {
    btnResetCam.addEventListener('click', () => {
      Object.keys(sliderValueMap).forEach((id) => {
        state[id] = defaultSettings[id];
        const slider = document.getElementById(id);
        const [labelId, fmt] = sliderValueMap[id];
        const lbl = document.getElementById(labelId);
        if (slider) slider.value = state[id];
        if (lbl) lbl.textContent = fmt(state[id]);
      });
      state.lookYaw = 0;
      state.lookPitch = 0;
      camera.fov = state.camFov;
      camera.updateProjectionMatrix();
      saveSettings();
      showToast('Камера сброшена');
    });
  }

  if (btnCopyCam) {
    btnCopyCam.addEventListener('click', () => {
      const txt = `seatX: ${state.seatX.toFixed(2)}, seatY: ${state.seatY.toFixed(2)}, seatZ: ${state.seatZ.toFixed(2)}, camFov: ${Math.round(state.camFov)}, camPitch: ${state.camPitch.toFixed(2)}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(() => {});
      }
      showToast('Координаты скопированы');
    });
  }

  function applyGraphicsPreset(preset) {
    state.gfx = preset;
    const dpr = window.devicePixelRatio || 1;
    if (preset === 'min') {
      renderer.setPixelRatio(0.85);
      camera.far = 210;
      snowNear.visible = false;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'med') {
      renderer.setPixelRatio(1.1);
      camera.far = 280;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = false;
    } else if (preset === 'high') {
      renderer.setPixelRatio(Math.min(dpr, 1.75));
      camera.far = 400;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'max') {
      renderer.setPixelRatio(Math.min(dpr, 2.25));
      camera.far = 480;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'ultra') {
      renderer.setPixelRatio(Math.min(dpr, 3.0));
      camera.far = 560;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    }
    camera.updateProjectionMatrix();
  }

  function applyAtmosphere() {
    const btnDN = document.getElementById('btnDayNight');
    const lblMode = document.getElementById('modeLabel');
    if (btnDN) btnDN.textContent = state.isNight ? '☀️' : '🌙';
    if (lblMode) lblMode.textContent = state.isNight ? 'НОЧЬ' : 'ДЕНЬ';

    if (state.isNight) {
      scene.background = skyNightTex;
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.0064;
      hemiLight.intensity = 0.62;
      dirLight.intensity = 0.48;
      cabinLight.intensity = 0.72;
      headlightLeft.intensity = 13.5;
      headlightRight.intensity = 13.5;
      fogGlowLight.intensity = 2.8;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0046;
      hemiLight.intensity = 1.25;
      dirLight.intensity = 1.35;
      cabinLight.intensity = 0.65;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
      fogGlowLight.intensity = 0;
    }
  }

  document.getElementById('btnDayNight').addEventListener('click', () => {
    state.isNight = !state.isNight;
    applyAtmosphere();
  });

  document.getElementById('btnWeather').addEventListener('click', () => {
    state.snowHeavy = !state.snowHeavy;
    applyGraphicsPreset(state.gfx);
  });

  const menuModal = document.getElementById('menuModal');
  const btnRestart = document.getElementById('btnRestart');

  document.getElementById('btnPause').addEventListener('click', () => {
    setDrawerOpen(false);
    state.paused = true;
    if (btnStartEl) btnStartEl.textContent = 'ПРОДОЛЖИТЬ';
    if (btnRestart) btnRestart.classList.remove('hidden');
    menuModal.classList.remove('hidden');
  });

  if (btnStartEl) {
    btnStartEl.addEventListener('click', () => {
      state.started = true;
      state.paused = false;
      menuModal.classList.add('hidden');
      initAudio();
    });
  }

  function restartRace() {
    state.speed = 0;
    state.vx = 0;
    state.vz = 0;
    state.yawRate = 0;
    state.steer = 0;
    state.steerVisual = 0;
    state.driftAngle = 0;
    state.lookYaw = 0;
    state.lookPitch = 0;

    state.z = 0;
    state.x = getRoadCenterX(0) + 2.3;
    state.y = getRoadHeightY(0);
    state.heading = Math.atan2(-getRoadSlopeX(0), -1);
    state.rpm = 950;
    state.gear = 1;
    state.throttle = 0;
    state.brake = 0;
    state.handbrake = 0;
    state.snowDepth = 0;
    state.distance = 0;
    state.elapsedTime = 0;

    initHighway();

    controls.left = false;
    controls.right = false;
    controls.gas = false;
    controls.brake = false;
    controls.handbrake = false;
    document.querySelectorAll('.ctrl-btn').forEach((b) => b.classList.remove('active'));

    state.started = true;
    state.paused = false;
    if (menuModal) menuModal.classList.add('hidden');
    updatePhysics(0.016);
    showToast('Возврат на старт!');
  }

  if (btnRestart) {
    btnRestart.addEventListener('click', restartRace);
  }

  function setupSegGroup(groupId, initialVal, callback) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.val === initialVal);
      btn.addEventListener('click', () => {
        group.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        callback(btn.dataset.val);
        saveSettings();
      });
    });
  }

  setupSegGroup('gfxGroup', state.gfx, (val) => applyGraphicsPreset(val));

  const fpsBlock = document.getElementById('fpsBlock');
  if (fpsBlock) fpsBlock.style.display = state.showFps ? 'inline' : 'none';

  setupSegGroup('fpsGroup', state.showFps ? 'on' : 'off', (val) => {
    state.showFps = val === 'on';
    if (fpsBlock) fpsBlock.style.display = state.showFps ? 'inline' : 'none';
  });

  setupSegGroup('soundGroup', state.soundEnabled ? 'on' : 'off', (val) => {
    state.soundEnabled = val === 'on';
  });

  // --- ФИЗИКА ЗИМНЕГО РАЛЛИЙНОГО ДРИФТА (-34°) И КАМЕРА 1-Е / 3-Е ЛИЦО ---
  const camLocalOffset = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();
  const camTargetPos = new THREE.Vector3();
  const gearRatios = [0, 3.85, 2.55, 1.85, 1.42, 1.14, 0.94, 0.78, 0.65];

  function updatePhysics(dt) {
    const prevThrottle = state.throttle;
    state.throttle = controls.gas ? 1 : 0;
    state.brake = controls.brake ? 1 : 0;
    state.handbrake = controls.handbrake ? 1 : 0;

    if (prevThrottle > 0.7 && state.throttle === 0 && state.rpm > 3600) {
      triggerBackfire();
    }

    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 9.5);
    state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 14);

    if (!state.isLooking) {
      if (state.lookReturnDelay > 0) {
        state.lookReturnDelay -= dt;
      } else {
        const ret = Math.min(1, dt * 5.0);
        state.lookYaw += (0 - state.lookYaw) * ret;
        state.lookPitch += (0 - state.lookPitch) * ret;
      }
    }

    const fwdX = -Math.sin(state.heading);
    const fwdZ = -Math.cos(state.heading);
    const rightX = Math.cos(state.heading);
    const rightZ = -Math.sin(state.heading);

    let forwardSpeed = state.vx * fwdX + state.vz * fwdZ;
    let lateralSpeed = state.vx * rightX + state.vz * rightZ;

    // АКПП 8 передач + R
    if (state.brake > 0 && forwardSpeed <= 0.8 && state.throttle === 0) {
      state.gear = 'R';
    } else if (state.gear === 'R' && (state.throttle > 0 || forwardSpeed > 1.2)) {
      state.gear = 1;
    }

    if (state.gear === 'R') {
      if (state.brake > 0) {
        forwardSpeed -= 14.5 * dt;
        if (forwardSpeed < -16.0) forwardSpeed = -16.0;
      } else if (state.throttle > 0) {
        forwardSpeed += 24.0 * dt;
      } else {
        forwardSpeed *= Math.max(0, 1 - dt * 2.2);
      }
      const revRpm = 950 + (Math.abs(forwardSpeed) / 16.0) * 4200 + state.brake * 650;
      state.rpm += (revRpm - state.rpm) * Math.min(1, dt * 10);
    } else {
      const ratio = gearRatios[state.gear] || 1.0;
      const wheelRpm = Math.max(0, forwardSpeed) * 58 * ratio;
      const targetRpm = Math.max(
        900 + state.throttle * 1200,
        Math.min(7200, wheelRpm + state.throttle * (350 + Math.abs(lateralSpeed) * 90))
      );
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 11);

      if (state.rpm > 6650 && state.gear < 8 && state.throttle > 0) {
        state.gear++;
        state.rpm *= 0.72;
        triggerBlowoff();
      } else if (state.rpm < 2250 && state.gear > 1) {
        state.gear--;
        state.rpm *= 1.32;
      }

      const torqueFactor = 0.55 + 0.45 * Math.sin(Math.min(1, state.rpm / 6800) * Math.PI * 0.85);
      const accel = state.throttle * (22.5 / Math.pow(state.gear, 0.42)) * torqueFactor;
      forwardSpeed += accel * dt;

      if (state.brake > 0 && forwardSpeed > 0.2) {
        forwardSpeed -= 28.0 * dt;
        if (forwardSpeed < 0) forwardSpeed = 0;
      }
      if (state.handbrake > 0) {
        forwardSpeed *= Math.max(0, 1 - dt * 2.4);
      }
    }

    // Проверка съезда на снежную обочину
    const roadCenter = getRoadCenterX(state.z);
    const distFromCenter = Math.abs(state.x - roadCenter);
    const offRoadAmount = Math.max(0, Math.min(1, (distFromCenter - (ROAD_HALF_WIDTH - 0.4)) / 3.2));
    state.snowDepth += (offRoadAmount - state.snowDepth) * Math.min(1, dt * 6);

    const drag = 0.0022 * forwardSpeed * Math.abs(forwardSpeed) + (0.14 + state.snowDepth * 1.45) * forwardSpeed;
    forwardSpeed -= drag * dt;
    if (forwardSpeed > 82.0) forwardSpeed = 82.0;

    // Зимний дрифт на льду (-34°)
    const grip = state.handbrake > 0 ? 1.35 : (3.35 - state.snowDepth * 0.85);
    lateralSpeed *= Math.max(0, 1 - grip * dt);

    const speedFactor = Math.min(1, Math.abs(forwardSpeed) / 7.5);
    const dirSign = forwardSpeed >= -0.1 ? 1 : -1;
    const driftBoost = state.handbrake > 0 ? 1.55 : (1.0 + state.throttle * 0.22);
    const targetYawRate = state.steer * 1.85 * speedFactor * dirSign * driftBoost;
    state.yawRate += (targetYawRate - state.yawRate) * Math.min(1, dt * 8.5);
    state.heading += state.yawRate * dt;

    const newFwdX = -Math.sin(state.heading);
    const newFwdZ = -Math.cos(state.heading);
    const newRightX = Math.cos(state.heading);
    const newRightZ = -Math.sin(state.heading);

    state.vx = newFwdX * forwardSpeed + newRightX * lateralSpeed;
    state.vz = newFwdZ * forwardSpeed + newRightZ * lateralSpeed;

    state.x += state.vx * dt;
    state.z += state.vz * dt;
    state.y = getRoadHeightY(state.z);
    state.speed = forwardSpeed;

    if (Math.abs(forwardSpeed) > 1.5) {
      state.driftAngle = Math.atan2(lateralSpeed, Math.abs(forwardSpeed));
    } else {
      state.driftAngle *= 0.85;
    }

    state.distance += Math.hypot(state.vx, state.vz) * dt;
    state.elapsedTime += dt;

    // Позиционирование автомобиля на дороге с учётом подъёма/спуска и крена
    const slopeY = getRoadSlopeY(state.z);
    const roadPitch = Math.atan(slopeY) * Math.cos(state.heading);
    const bodyRoll = -state.yawRate * Math.min(1, Math.abs(forwardSpeed) / 25) * 0.045;
    const squatPitch = (state.throttle * 0.014) - (state.brake * 0.022);

    carGroup.position.set(state.x, state.y, state.z);
    carGroup.rotation.order = 'YXZ';
    carGroup.rotation.y = state.heading;
    carGroup.rotation.x = -roadPitch + squatPitch;
    carGroup.rotation.z = bodyRoll;

    if (wheelSpinGroup.userData.targetNode) {
      wheelSpinGroup.userData.targetNode.rotation.z = state.steerVisual * 0.65;
    }
    if (rpmArrowNode) {
      rpmArrowNode.rotation.z = -((state.rpm - 800) / 6400) * 3.8;
    }

    // Обновление камеры: 1-е лицо (салон) или 3-е лицо (сзади авто)
    if (state.thirdPerson) {
      const distBack = 5.4;
      const heightUp = 2.05;
      const totalYaw = state.heading + state.lookYaw;
      camWorldPos.set(
        state.x + Math.sin(totalYaw) * distBack,
        state.y + heightUp - Math.sin(state.lookPitch) * 1.8,
        state.z + Math.cos(totalYaw) * distBack
      );
      camera.position.lerp(camWorldPos, Math.min(1, dt * 14));
      camTargetPos.set(
        state.x - Math.sin(totalYaw) * 4.0,
        state.y + 1.15 + Math.sin(state.lookPitch) * 2.5,
        state.z - Math.cos(totalYaw) * 4.0
      );
      camera.lookAt(camTargetPos);
    } else {
      camLocalOffset.set(state.seatX, state.seatY, state.seatZ);
      camLocalOffset.applyEuler(carGroup.rotation);
      camera.position.set(
        carGroup.position.x + camLocalOffset.x,
        carGroup.position.y + camLocalOffset.y,
        carGroup.position.z + camLocalOffset.z
      );
      camera.rotation.order = 'YXZ';
      camera.rotation.y = state.heading + state.lookYaw;
      camera.rotation.x = carGroup.rotation.x + state.camPitch + state.lookPitch;
      camera.rotation.z = carGroup.rotation.z * 0.5;
    }

    updateHighway();
  }

  function updateSnowParticles(dt) {
    const updateLayer = (points, areaX, areaZ, fallSpeed) => {
      if (!points.visible) return;
      const pos = points.geometry.attributes.position.array;
      for (let i = 0; i < pos.length; i += 3) {
        pos[i + 1] -= fallSpeed * dt;
        pos[i] += Math.sin(state.elapsedTime * 1.4 + i) * 0.6 * dt;
        if (pos[i + 1] < -0.5) {
          pos[i + 1] = 10.5;
          pos[i] = state.x + (Math.random() - 0.5) * areaX;
          pos[i + 2] = state.z + (Math.random() - 0.5) * areaZ;
        }
        if (Math.abs(pos[i] - state.x) > areaX * 0.55) {
          pos[i] = state.x + (Math.random() - 0.5) * areaX;
        }
        if (Math.abs(pos[i + 2] - state.z) > areaZ * 0.55) {
          pos[i + 2] = state.z + (Math.random() - 0.5) * areaZ;
        }
      }
      points.geometry.attributes.position.needsUpdate = true;
    };
    updateLayer(snowNear, 22, 32, 3.2);
    updateLayer(snowFar, 52, 62, 2.4);
  }

  // --- ОБНОВЛЕНИЕ HUD И ГЛАВНЫЙ ЦИКЛ ---
  const speedValEl = document.getElementById('speedVal');
  const gearValEl = document.getElementById('gearVal');
  const distValEl = document.getElementById('distVal');
  const timeValEl = document.getElementById('timeVal');
  const fpsValEl = document.getElementById('fpsVal');
  const gasHintEl = document.getElementById('gasHint');
  const gasSubHintEl = document.getElementById('gasSubHint');

  let fpsFrames = 0;
  let fpsTimer = 0;

  function updateHUD(dt) {
    const kmh = Math.round(Math.abs(state.speed) * 3.6);
    if (speedValEl) speedValEl.textContent = kmh;
    if (gearValEl) gearValEl.textContent = state.gear;
    if (distValEl) distValEl.textContent = `${(state.distance / 1000).toFixed(2)} км`;

    if (timeValEl) {
      const mins = Math.floor(state.elapsedTime / 60);
      const secs = (state.elapsedTime % 60).toFixed(2).padStart(5, '0');
      timeValEl.textContent = `${mins}:${secs}`;
    }

    if (gasHintEl && gasSubHintEl) {
      const curSeg = Math.floor(-state.z / SEGMENT_LEN);
      const nextGasSeg = (Math.floor(Math.max(0, curSeg) / 14) + 1) * 14;
      const distToGas = Math.round((nextGasSeg - curSeg) * SEGMENT_LEN);
      if (distToGas <= 180 && distToGas >= -20) {
        gasHintEl.textContent = `АЗС Роснефть: ${Math.max(0, distToGas)} м`;
        gasSubHintEl.textContent = 'Съезд справа';
      } else {
        gasHintEl.textContent = `АЗС Роснефть: ${distToGas} м`;
        gasSubHintEl.textContent = 'Трасса -34° • Гололёд';
      }
    }

    fpsFrames++;
    fpsTimer += dt;
    if (fpsTimer >= 0.4) {
      if (fpsValEl) fpsValEl.textContent = `${Math.round(fpsFrames / fpsTimer)} FPS`;
      fpsFrames = 0;
      fpsTimer = 0;
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  applyGraphicsPreset(state.gfx);
  applyAtmosphere();

  let lastTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (!state.paused) {
      updatePhysics(dt);
      updateSnowParticles(dt);
      updateHUD(dt);
    } else {
      updatePhysics(0);
    }
    updateAudio();
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
