/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800 (v25.1)
   - Разные сети АЗС каждые ~1000 м: РОСНЕФТЬ, ЛУКОЙЛ, ГАЗПРОМНЕФТЬ, ТАТНЕФТЬ
   - Физика тяжёлого седана в стиле Black Russia + AABB-коллизии с домами и АЗС
   - Текстурированные следы зимнего протектора с мягкими краями и затуханием
   - Вращение руля в салоне + Retina DPR + 1-е/3-е лицо + дальность 100–1000 м
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v25_1';

  const defaultSettings = {
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    camFov: 68,
    camPitch: -0.09,
    drawDist: 380,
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
    drawDist: Math.max(100, Math.min(1000, saved.drawDist || 380)),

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

  const menuModalEl = document.getElementById('menuModal');
  if (menuModalEl) {
    menuModalEl.style.background = '#05070b';
    menuModalEl.style.backdropFilter = 'none';
    menuModalEl.webkitBackdropFilter = 'none';
  }

  // --- THREE.JS РЕНДЕРЕР ---
  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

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

  // --- МОРОЗНОЕ НЕБО И ТУМАН (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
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
    ctx.fillRect(0, 0, 256, 128);
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyNightTex;

  const fogColorDay = new THREE.Color(0xc7d6e6);
  const fogColorNight = new THREE.Color(0x0d131d);
  scene.fog = new THREE.FogExp2(0x0d131d, 0.0068);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.05, state.drawDist);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ И ФАРЫ ---
  const hemiLight = new THREE.HemisphereLight(0x9fb8d6, 0x263245, 1.0);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xdbeafe, 0.9);
  dirLight.position.set(45, 70, 30);
  scene.add(dirLight);

  const carFillLight = new THREE.PointLight(0xdce8f8, 1.25, 8.5);
  carFillLight.position.set(0, 2.5, 0.4);

  const headlightLeft = new THREE.SpotLight(0xffc978, 12.0, 145, Math.PI / 3.0, 0.55, 0.85);
  const headlightRight = new THREE.SpotLight(0xffc978, 12.0, 145, Math.PI / 3.0, 0.55, 0.85);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-1.2, -0.5, -26);
  headlightRight.target.position.set(1.2, -0.5, -26);

  function createSnowflakeTexture() {
    const c = document.createElement('canvas');
    c.width = 32; c.height = 32;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255, 246, 232, 1)');
    grad.addColorStop(0.45, 'rgba(235, 238, 245, 0.80)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }
  const snowflakeTex = createSnowflakeTexture();

  // --- ТЕКСТУРА ЗИМНЕГО ПРОТЕКТОРА С МЯГКИМИ КРАЯМИ ---
  function createTireTrackTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);

    const baseGrad = ctx.createLinearGradient(0, 0, 128, 0);
    baseGrad.addColorStop(0.0, 'rgba(40, 52, 72, 0.0)');
    baseGrad.addColorStop(0.14, 'rgba(220, 232, 248, 0.35)');
    baseGrad.addColorStop(0.24, 'rgba(45, 58, 78, 0.45)');
    baseGrad.addColorStop(0.5, 'rgba(32, 43, 62, 0.36)');
    baseGrad.addColorStop(0.76, 'rgba(45, 58, 78, 0.45)');
    baseGrad.addColorStop(0.86, 'rgba(220, 232, 248, 0.35)');
    baseGrad.addColorStop(1.0, 'rgba(40, 52, 72, 0.0)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 128, 256);

    for (let y = -32; y < 288; y += 32) {
      ctx.strokeStyle = 'rgba(24, 34, 50, 0.58)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, y + 6);
      ctx.lineTo(58, y + 18);
      ctx.moveTo(106, y + 6);
      ctx.lineTo(70, y + 18);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(235, 242, 252, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(24, y + 11);
      ctx.lineTo(57, y + 22);
      ctx.moveTo(104, y + 11);
      ctx.lineTo(71, y + 22);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(26, 36, 52, 0.38)';
    ctx.fillRect(61, 0, 6, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }
  const tireTrackTex = createTireTrackTexture();

  // --- ТЕКСТУРЫ ДОРОГИ И 4 СЕТИ АЗС (РОСНЕФТЬ, ЛУКОЙЛ, ГАЗПРОМНЕФТЬ, ТАТНЕФТЬ) ---
  function createWinterRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#242931';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 4000; i++) {
      const rx = Math.random() * 256;
      const ry = Math.random() * 256;
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(210, 225, 240, 0.08)' : 'rgba(10, 14, 20, 0.16)';
      ctx.fillRect(rx, ry, 2, 2);
    }

    const drawSnowStrip = (xCenter, width, alpha) => {
      const g = ctx.createLinearGradient(xCenter - width, 0, xCenter + width, 0);
      g.addColorStop(0, 'rgba(215, 228, 242, 0)');
      g.addColorStop(0.5, `rgba(215, 228, 242, ${alpha})`);
      g.addColorStop(1, 'rgba(215, 228, 242, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(xCenter - width, 0, width * 2, 256);
    };

    drawSnowStrip(0, 24, 0.65);
    drawSnowStrip(256, 24, 0.65);
    drawSnowStrip(128, 18, 0.28);

    ctx.fillStyle = 'rgba(15, 19, 25, 0.48)';
    ctx.fillRect(52, 0, 18, 256);
    ctx.fillRect(92, 0, 18, 256);
    ctx.fillRect(145, 0, 18, 256);
    ctx.fillRect(185, 0, 18, 256);

    ctx.fillStyle = 'rgba(225, 232, 240, 0.72)';
    ctx.fillRect(16, 0, 4, 256);
    ctx.fillRect(236, 0, 4, 256);

    ctx.fillStyle = 'rgba(235, 240, 248, 0.85)';
    ctx.fillRect(126, 15, 4, 105);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  function createSnowGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#b4c5da';
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.16)' : 'rgba(120,142,170,0.14)';
      ctx.fillRect(Math.random() * 128, Math.random() * 128, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 16);
    return tex;
  }

  function createSignTexture(bgColor, borderColor, mainText, subText) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 112, 112);

    ctx.fillStyle = borderColor === '#dc2626' ? '#111827' : '#ffffff';
    ctx.font = 'bold 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mainText, 64, subText ? 52 : 66);

    if (subText) {
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(subText, 64, 92);
    }
    return new THREE.CanvasTexture(c);
  }

  const GAS_BRANDS = [
    {
      name: 'РОСНЕФТЬ',
      hudName: 'АЗС Роснефть',
      primaryHex: 0xfacc15,
      primaryCss: '#facc15',
      accentHex: 0xea580c,
      accentCss: '#ea580c',
      headerTextCss: '#111827',
      bannerTextCss: '#facc15',
      prices: ['80.20', '62.40', '56.80', '69.50']
    },
    {
      name: 'ЛУКОЙЛ',
      hudName: 'АЗС ЛУКОЙЛ',
      primaryHex: 0xdc2626,
      primaryCss: '#dc2626',
      accentHex: 0xffffff,
      accentCss: '#ffffff',
      headerTextCss: '#ffffff',
      bannerTextCss: '#ffffff',
      prices: ['81.10', '63.10', '57.20', '70.20']
    },
    {
      name: 'ГАЗПРОМНЕФТЬ',
      hudName: 'АЗС Газпромнефть',
      primaryHex: 0x0284c7,
      primaryCss: '#0284c7',
      accentHex: 0x38bdf8,
      accentCss: '#38bdf8',
      headerTextCss: '#ffffff',
      bannerTextCss: '#ffffff',
      prices: ['80.50', '62.60', '56.90', '69.80']
    },
    {
      name: 'ТАТНЕФТЬ',
      hudName: 'АЗС Татнефть',
      primaryHex: 0x16a34a,
      primaryCss: '#16a34a',
      accentHex: 0xdc2626,
      accentCss: '#dc2626',
      headerTextCss: '#ffffff',
      bannerTextCss: '#ffffff',
      prices: ['79.90', '62.10', '56.50', '69.10']
    }
  ];

  function createBrandTotemTexture(brand) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 128, 256);

    ctx.fillStyle = brand.primaryCss;
    ctx.fillRect(4, 4, 120, 54);
    ctx.fillStyle = brand.accentCss;
    ctx.fillRect(4, 52, 120, 7);

    ctx.fillStyle = brand.headerTextCss;
    ctx.font = brand.name.length > 9 ? 'bold 12px sans-serif' : 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brand.name, 64, 34);

    const rows = [
      { fuel: 'АИ-100', price: brand.prices[0], bg: '#ea580c' },
      { fuel: 'АИ-95',  price: brand.prices[1], bg: '#eab308' },
      { fuel: 'АИ-92',  price: brand.prices[2], bg: '#2563eb' },
      { fuel: 'ДТ ЗИМА', price: brand.prices[3], bg: '#16a34a' }
    ];

    rows.forEach((r, idx) => {
      const y = 68 + idx * 44;
      ctx.fillStyle = '#1a2029';
      ctx.fillRect(7, y, 114, 37);
      ctx.fillStyle = r.bg;
      ctx.fillRect(7, y, 45, 37);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.fuel, 29, y + 22);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(r.price, 116, y + 24);
    });

    return new THREE.CanvasTexture(c);
  }

  function createBrandBannerTexture(brand) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = brand.primaryCss;
    ctx.fillRect(0, 0, 256, 12);
    ctx.fillStyle = brand.accentCss;
    ctx.fillRect(0, 52, 256, 12);
    ctx.fillStyle = brand.bannerTextCss;
    ctx.font = brand.name.length > 9 ? 'bold 22px sans-serif' : 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(brand.name, 128, 33);
    return new THREE.CanvasTexture(c);
  }

  const brandAssets = GAS_BRANDS.map((brand) => ({
    ...brand,
    totemTex: createBrandTotemTexture(brand),
    bannerTex: createBrandBannerTexture(brand),
    trimMat: new THREE.MeshLambertMaterial({ color: brand.primaryHex }),
    pumpMat: new THREE.MeshLambertMaterial({ color: brand.primaryHex })
  }));
  function createShopWindowTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#ffe4a3');
    grad.addColorStop(1, '#d97706');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#111827';
    ctx.fillRect(130, 18, 108, 28);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('КОФЕ • КАССА', 184, 36);
    return new THREE.CanvasTexture(c);
  }

  function createWoodWallTexture(baseHex) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, y, 128, 3);
    }
    return new THREE.CanvasTexture(c);
  }

  const roadTex = createWinterRoadTexture();
  const snowTex = createSnowGroundTexture();
  const speedLimitTex = createSignTexture('#ffffff', '#dc2626', '90', '');
  const gasAheadTex = createSignTexture('#1d4ed8', '#ffffff', 'АЗС', '500 м');
  const shopWindowTex = createShopWindowTexture();

  const houseWallMats = [
    new THREE.MeshLambertMaterial({ map: createWoodWallTexture('#6e4730') }),
    new THREE.MeshLambertMaterial({ map: createWoodWallTexture('#854632') }),
    new THREE.MeshLambertMaterial({ map: createWoodWallTexture('#4b5869') }),
    new THREE.MeshLambertMaterial({ map: createWoodWallTexture('#7a5838') })
  ];

  const roadMat = new THREE.MeshLambertMaterial({ map: roadTex });
  const snowMat = new THREE.MeshLambertMaterial({ map: snowTex, color: 0xc8d7e8 });
  const metalMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const pineMat = new THREE.MeshLambertMaterial({ color: 0x162b26 });
  const treeSnowMat = new THREE.MeshLambertMaterial({ color: 0xdbe6f4 });

  const sharedTrunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.8, 5);
  const sharedTrunkMat = new THREE.MeshLambertMaterial({ color: 0x3b281c });
  const sharedCone1 = new THREE.ConeGeometry(2.1, 3.0, 5);
  const sharedCone2 = new THREE.ConeGeometry(1.65, 2.6, 5);
  const sharedCone3 = new THREE.ConeGeometry(1.15, 2.2, 5);
  const sharedSnow1 = new THREE.ConeGeometry(1.85, 1.65, 5);
  const sharedSnow2 = new THREE.ConeGeometry(1.45, 1.43, 5);
  const sharedSnow3 = new THREE.ConeGeometry(1.01, 1.21, 5);

  const sharedPoleGeo = new THREE.CylinderGeometry(0.09, 0.14, 7.6, 5);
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

  const sharedRoofMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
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
      new THREE.MeshLambertMaterial({ color: 0x1a1f28 })
    );
    apron.position.set(s * 13.0, -0.02, 0);
    azs.add(apron);

    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 4.3, 16.5),
      new THREE.MeshLambertMaterial({ color: 0x222730 })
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
      new THREE.MeshLambertMaterial({ color: 0x14171d })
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

    const pillarMat = new THREE.MeshLambertMaterial({ color: 0x1b2028 });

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
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 5), metalMat);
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

      const groundPiece = new THREE.Mesh(new THREE.PlaneGeometry(220, len + 1.4), snowMat);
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

  const snowNear = createSnowLayer(750, 0.14, 22, 32);
  const snowFar = createSnowLayer(950, 0.22, 52, 62);
  scene.add(snowNear);
  scene.add(snowFar);

  // --- ТЕКСТУРИРОВАННЫЕ СЛЕДЫ ПРОТЕКТОРА НА СНЕГУ С ЗАТУХАНИЕМ ---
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
    opacity: 0.9,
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
            const trackHalfW = 0.17 + Math.min(0.15, Math.abs(state.driftAngle) * 0.24);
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
      if (age > 14.0) {
        for (let k = 0; k < 6; k++) trackPositions[base + k * 3 + 1] = -999;
        trackBirthTimes[q] = 0;
      } else if (age > 7.5) {
        const fade = Math.max(0.15, 1.0 - (age - 7.5) / 6.5);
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
  // --- АВТОМОБИЛЬ MERCEDES-AMG E63 BRABUS 800 И РУЛЬ В САЛОНЕ ---
  const carGroup = new THREE.Group();
  carGroup.add(carFillLight);
  carGroup.add(headlightLeft);
  carGroup.add(headlightLeft.target);
  carGroup.add(headlightRight);
  carGroup.add(headlightRight.target);

  const modelPivot = new THREE.Group();
  modelPivot.rotation.y = Math.PI;
  carGroup.add(modelPivot);

  const wheelSpinGroup = new THREE.Group();
  carGroup.add(wheelSpinGroup);

  const frontSteerNodes = [];
  const rollingWheelNodes = [];
  const builtInWheels = [];
  let steeringWheelPivot = null;
  let rpmArrowNode = null;

  function buildFallbackWheels() {
    if (builtInWheels.length > 0) return;
    const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.27, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x16181d });
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.28, 12);
    rimGeo.rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });

    [
      { x: -0.84, y: 0.36, z: -1.48, isFront: true },
      { x:  0.84, y: 0.36, z: -1.48, isFront: true },
      { x: -0.84, y: 0.36, z:  1.48, isFront: false },
      { x:  0.84, y: 0.36, z:  1.48, isFront: false }
    ].forEach((pos) => {
      const steerHolder = new THREE.Group();
      steerHolder.position.set(pos.x, pos.y, pos.z);
      const wheel = new THREE.Group();
      wheel.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
      steerHolder.add(wheel);
      carGroup.add(steerHolder);
      builtInWheels.push({ steerHolder, wheel, isFront: pos.isFront });
    });
  }

  function loadE63Model() {
    if (typeof THREE.GLTFLoader === 'undefined') {
      buildFallbackWheels();
      state.e63Loaded = true;
      updateModelStatus();
      return;
    }

    const loader = new THREE.GLTFLoader();
    const candidates = [
      'e63.glb',
      'mercedes-benz_amg_e63_brabus_800 2.glb',
      'mercedes-benz_amg_e63_brabus_800.glb'
    ];

    function tryLoadModel(idx) {
      if (idx >= candidates.length) {
        buildFallbackWheels();
        state.e63Loaded = true;
        updateModelStatus();
        return;
      }

      loader.load(
        candidates[idx],
        (gltf) => {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          if (maxDim > 0) model.scale.setScalar(4.95 / maxDim);

          model.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= scaledBox.min.y;

          const rawWheels = [];
          const steeringCandidates = [];

          model.traverse((child) => {
            const name = (child.name || '').toLowerCase();

            // Прозрачные стёкла
            if (child.isMesh && child.material) {
              const mName = (child.material.name || '').toLowerCase();
              if (
                mName.includes('glass') || mName.includes('window') ||
                name.includes('glass') || name.includes('windshield') || name.includes('window')
              ) {
                child.material.transparent = true;
                child.material.opacity = 0.24;
                child.material.roughness = 0.08;
                child.material.depthWrite = false;
                child.material.side = THREE.DoubleSide;
              }
            }

            // Стрелка тахометра
            if (name.includes('arrow_rpm') || name.includes('rpm_needle') || name.includes('tachometer')) {
              rpmArrowNode = child;
            }

            // Рулевое колесо в салоне (исключаем ходовые колёса)
            const isSteerWheel =
              name.includes('steer') || name.includes('rudder') ||
              name.includes('volant') || name.includes('baranka') ||
              name.includes('wheelspingroup') ||
              (name.includes('wheel') && (name.includes('cockpit') || name.includes('interior') || name.includes('salon')));

            if (isSteerWheel && !name.match(/fl|fr|rl|rr|front|rear/)) {
              steeringCandidates.push(child);
            }

            // Ходовые колёса
            const isRoadWheel =
              (name.includes('wheel') || name.includes('tire') || name.includes('tyre') || name.includes('rim')) &&
              !isSteerWheel;

            if (isRoadWheel && (child.isMesh || (child.children && child.children.length > 0))) {
              let target = child;
              while (
                target.parent &&
                target.parent !== model &&
                (target.parent.name || '').toLowerCase().match(/wheel|tire|tyre|fl|fr|rl|rr/)
              ) {
                target = target.parent;
              }
              if (!rawWheels.includes(target)) {
                rawWheels.push(target);
              }
            }
          });

          modelPivot.add(model);
          carGroup.updateMatrixWorld(true);

          // Центрируем и привязываем руль в салоне к steeringWheelPivot
          if (steeringCandidates.length > 0) {
            const steerNode =
              steeringCandidates.find((n) => (n.name || '').toLowerCase().includes('steer')) ||
              steeringCandidates[0];
            const sBox = new THREE.Box3().setFromObject(steerNode);
            if (!sBox.isEmpty()) {
              const sCenterWorld = sBox.getCenter(new THREE.Vector3());
              const sCenterCar = carGroup.worldToLocal(sCenterWorld.clone());

              steeringWheelPivot = new THREE.Group();
              steeringWheelPivot.position.copy(sCenterCar);
              steeringWheelPivot.rotation.x = 0.36;
              carGroup.add(steeringWheelPivot);
              steeringWheelPivot.attach(steerNode);
            }
          }

          // Центрируем каждое колесо в carGroup
          rawWheels.forEach((node) => {
            const wBox = new THREE.Box3().setFromObject(node);
            if (wBox.isEmpty()) return;
            const wSize = wBox.getSize(new THREE.Vector3());
            if (wSize.y < 0.35 || wSize.y > 1.1) return;

            const wCenterWorld = wBox.getCenter(new THREE.Vector3());
            const wCenterCar = carGroup.worldToLocal(wCenterWorld.clone());
            if (Math.abs(wCenterCar.x) < 0.55) return;

            const isFront = wCenterCar.z < 0;
            const steerPivot = new THREE.Group();
            steerPivot.position.copy(wCenterCar);
            steerPivot.rotation.order = 'YXZ';

            const spinPivot = new THREE.Group();
            spinPivot.rotation.order = 'YXZ';

            carGroup.add(steerPivot);
            steerPivot.add(spinPivot);
            spinPivot.attach(node);

            rollingWheelNodes.push(spinPivot);
            if (isFront) frontSteerNodes.push(steerPivot);
          });

          if (rollingWheelNodes.length === 0) buildFallbackWheels();

          state.e63Loaded = true;
          updateModelStatus();
        },
        undefined,
        () => tryLoadModel(idx + 1)
      );
    }

    tryLoadModel(0);
  }

  scene.add(carGroup);
  loadE63Model();

  // --- НАТИВНЫЙ ЗВУК MERCEDES-AMG V8 4.0 BI-TURBO (БЕЗ SCRIPTPROCESSOR) ---
  let audioCtx = null;
  let masterEngineGain = null;
  let subOsc = null;
  let mainOsc = null;
  let growlOsc = null;
  let lfoOsc = null;
  let lfoGain = null;
  let exhaustFilter = null;
  let turboGain = null;
  let turboFilter = null;
  let tireNoiseGain = null;
  let tireFilter = null;

  function initAudio() {
    if (audioCtx || !state.soundEnabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();

    masterEngineGain = audioCtx.createGain();
    masterEngineGain.gain.value = 0.0;

    subOsc = audioCtx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 32;

    const subGain = audioCtx.createGain();
    subGain.gain.value = 0.65;

    mainOsc = audioCtx.createOscillator();
    mainOsc.type = 'sawtooth';
    mainOsc.frequency.value = 64;

    const mainGain = audioCtx.createGain();
    mainGain.gain.value = 0.42;

    growlOsc = audioCtx.createOscillator();
    growlOsc.type = 'triangle';
    growlOsc.frequency.value = 96;

    const growlGain = audioCtx.createGain();
    growlGain.gain.value = 0.35;

    lfoOsc = audioCtx.createOscillator();
    lfoOsc.type = 'sine';
    lfoOsc.frequency.value = 16;

    lfoGain = audioCtx.createGain();
    lfoGain.gain.value = 18;
    lfoOsc.connect(lfoGain);

    exhaustFilter = audioCtx.createBiquadFilter();
    exhaustFilter.type = 'lowpass';
    exhaustFilter.frequency.value = 210;
    exhaustFilter.Q.value = 2.8;
    lfoGain.connect(exhaustFilter.frequency);

    const bassBoost = audioCtx.createBiquadFilter();
    bassBoost.type = 'lowshelf';
    bassBoost.frequency.value = 115;
    bassBoost.gain.value = 11.0;

    subOsc.connect(subGain);
    mainOsc.connect(mainGain);
    growlOsc.connect(growlGain);

    subGain.connect(exhaustFilter);
    mainGain.connect(exhaustFilter);
    growlGain.connect(exhaustFilter);

    exhaustFilter.connect(bassBoost);
    bassBoost.connect(masterEngineGain);
    masterEngineGain.connect(audioCtx.destination);

    subOsc.start();
    mainOsc.start();
    growlOsc.start();
    lfoOsc.start();

    const noiseLen = audioCtx.sampleRate * 2;
    const noiseBuf = audioCtx.createBuffer(1, noiseLen, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) data[i] = Math.random() * 2 - 1;

    const turboSrc = audioCtx.createBufferSource();
    turboSrc.buffer = noiseBuf;
    turboSrc.loop = true;

    turboFilter = audioCtx.createBiquadFilter();
    turboFilter.type = 'bandpass';
    turboFilter.frequency.value = 2100;
    turboFilter.Q.value = 8.5;

    turboGain = audioCtx.createGain();
    turboGain.gain.value = 0.0;

    turboSrc.connect(turboFilter);
    turboFilter.connect(turboGain);
    turboGain.connect(audioCtx.destination);
    turboSrc.start();

    const tireSrc = audioCtx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    tireSrc.loop = true;

    tireFilter = audioCtx.createBiquadFilter();
    tireFilter.type = 'lowpass';
    tireFilter.frequency.value = 380;

    tireNoiseGain = audioCtx.createGain();
    tireNoiseGain.gain.value = 0.0;

    tireSrc.connect(tireFilter);
    tireFilter.connect(tireNoiseGain);
    tireNoiseGain.connect(audioCtx.destination);
    tireSrc.start();
  }

  document.addEventListener('touchstart', initAudio, { once: true });
  document.addEventListener('mousedown', initAudio, { once: true });

  function triggerCrashSound(intensity) {
    if (!audioCtx || !state.soundEnabled) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 * Math.min(1.4, 0.7 + intensity * 0.5), now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.25);

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(Math.min(0.65, 0.25 + intensity * 0.4), now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.27);

    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  function triggerBackfire() {
    if (!audioCtx || !state.soundEnabled) return;
    const now = audioCtx.currentTime;

    for (let p = 0; p < 3; p++) {
      const startAt = now + 0.03 + p * 0.085;
      const osc = audioCtx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(145 - p * 15, startAt);
      osc.frequency.exponentialRampToValueAtTime(42, startAt + 0.14);

      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.32, startAt);
      g.gain.exponentialRampToValueAtTime(0.001, startAt + 0.15);

      osc.connect(g);
      g.connect(audioCtx.destination);
      osc.start(startAt);
      osc.stop(startAt + 0.16);
    }
  }

  function triggerBlowoff() {
    if (!audioCtx || !state.soundEnabled) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400, now);
    osc.frequency.exponentialRampToValueAtTime(950, now + 0.18);

    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.19);

    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  function updateAudio() {
    const rpmNorm = Math.min(1, Math.max(0, (state.rpm - 800) / 6400));
    const load = Math.max(state.throttle, state.gear === 'R' ? 0.65 : 0);

    if (!audioCtx || !state.soundEnabled || state.paused) {
      if (masterEngineGain) masterEngineGain.gain.setTargetAtTime(0, audioCtx ? audioCtx.currentTime : 0, 0.03);
      if (turboGain) turboGain.gain.setTargetAtTime(0, audioCtx ? audioCtx.currentTime : 0, 0.03);
      if (tireNoiseGain) tireNoiseGain.gain.setTargetAtTime(0, audioCtx ? audioCtx.currentTime : 0, 0.03);
      return;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const now = audioCtx.currentTime;
    const baseHz = 28 + rpmNorm * 145;
    subOsc.frequency.setTargetAtTime(baseHz * 0.5, now, 0.03);
    mainOsc.frequency.setTargetAtTime(baseHz, now, 0.03);
    growlOsc.frequency.setTargetAtTime(baseHz * 1.49, now, 0.03);

    lfoOsc.frequency.setTargetAtTime(12 + rpmNorm * 32, now, 0.04);
    lfoGain.gain.setTargetAtTime(24 + load * 38, now, 0.04);

    const filterFreq = 185 + rpmNorm * 380 + load * 220;
    exhaustFilter.frequency.setTargetAtTime(filterFreq, now, 0.04);

    const engineVol = 0.36 + load * 0.24 + rpmNorm * 0.16;
    masterEngineGain.gain.setTargetAtTime(engineVol, now, 0.04);

    const boostAmount = load * Math.max(0, rpmNorm - 0.2);
    turboFilter.frequency.setTargetAtTime(1800 + rpmNorm * 1900, now, 0.05);
    turboGain.gain.setTargetAtTime(boostAmount * 0.045, now, 0.05);

    const speedNorm = Math.min(1, Math.abs(state.speed) / 42);
    const driftSlip = Math.min(1, Math.abs(state.driftAngle) * 1.5);
    tireFilter.frequency.setTargetAtTime(340 + driftSlip * 240, now, 0.05);
    const tireVol = speedNorm * (0.025 + state.snowDepth * 0.08 + driftSlip * 0.10);
    tireNoiseGain.gain.setTargetAtTime(tireVol, now, 0.05);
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

  // --- УПРАВЛЕНИЕ, ВКЛАДКА "НАСТРОИТЬ" (С ДАЛЬНОСТЬЮ ПРОРИСОВКИ 100–1000 М) И РЕСТАРТ ---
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

  function applyDrawDistance(meters) {
    const clamped = Math.max(100, Math.min(1000, Math.round(meters)));
    state.drawDist = clamped;
    camera.far = clamped;
    camera.updateProjectionMatrix();

    const fogDensity = Math.max(0.0022, Math.min(0.018, 2.55 / clamped));
    if (scene.fog) {
      scene.fog.density = state.isNight ? fogDensity : fogDensity * 0.78;
    }

    const lbl = document.getElementById('valDrawDist');
    if (lbl) lbl.textContent = `${clamped} м`;
    const slider = document.getElementById('drawDistSlider');
    if (slider) slider.value = clamped;
  }

  function injectDrawDistanceControl() {
    if (document.getElementById('drawDistSlider')) return;
    const gfxGroup = document.getElementById('gfxGroup');
    const container = gfxGroup ? gfxGroup.parentElement : document.getElementById('cockpitDrawer');
    if (!container) return;

    const row = document.createElement('div');
    row.style.marginTop = '12px';
    row.style.paddingTop = '10px';
    row.style.borderTop = '1px solid rgba(255,255,255,0.08)';
    row.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:13px;color:#e2e8f0;">
        <span>Дальность прорисовки</span>
        <span id="valDrawDist" style="font-weight:700;color:#38bdf8;">${state.drawDist} м</span>
      </div>
      <input id="drawDistSlider" type="range" min="100" max="1000" step="20" value="${state.drawDist}" style="width:100%;accent-color:#38bdf8;">
    `;
    container.appendChild(row);

    const slider = row.querySelector('#drawDistSlider');
    slider.addEventListener('input', () => {
      applyDrawDistance(parseFloat(slider.value));
      saveSettings();
    });
  }
  injectDrawDistanceControl();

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
      snowNear.visible = false;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'med') {
      renderer.setPixelRatio(1.0);
      snowNear.visible = state.snowHeavy;
      snowFar.visible = false;
    } else if (preset === 'high') {
      renderer.setPixelRatio(Math.min(dpr, 1.35));
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'max') {
      renderer.setPixelRatio(Math.min(dpr, 1.75));
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'ultra') {
      renderer.setPixelRatio(Math.min(dpr, 2.0));
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    }
    applyDrawDistance(state.drawDist);
  }

  function applyAtmosphere() {
    const btnDN = document.getElementById('btnDayNight');
    const lblMode = document.getElementById('modeLabel');
    if (btnDN) btnDN.textContent = state.isNight ? '☀️' : '🌙';
    if (lblMode) lblMode.textContent = state.isNight ? 'НОЧЬ' : 'ДЕНЬ';

    if (state.isNight) {
      scene.background = skyNightTex;
      scene.fog.color = fogColorNight.clone();
      hemiLight.intensity = 1.0;
      dirLight.intensity = 0.9;
      carFillLight.intensity = 1.25;
      headlightLeft.intensity = 12.0;
      headlightRight.intensity = 12.0;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      hemiLight.intensity = 1.45;
      dirLight.intensity = 1.55;
      carFillLight.intensity = 0.5;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
    }
    applyDrawDistance(state.drawDist);
  }

  document.getElementById('btnDayNight').addEventListener('click', () => {
    state.isNight = !state.isNight;
    applyAtmosphere();
  });

  const btnWeatherEl = document.getElementById('btnWeather');
  if (btnWeatherEl) {
    btnWeatherEl.classList.toggle('active-toggle', state.snowHeavy);
    btnWeatherEl.addEventListener('click', () => {
      state.snowHeavy = !state.snowHeavy;
      btnWeatherEl.classList.toggle('active-toggle', state.snowHeavy);
      applyGraphicsPreset(state.gfx);
      showToast(state.snowHeavy ? 'Снегопад: включён' : 'Снегопад: выключен');
    });
  }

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
    state.wheelSpinAngle = 0;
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

    clearSnowTracks();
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

  // --- ПРОВЕРКА КОЛЛИЗИЙ С ДОМАМИ И АЗС ---
  function resolveWorldCollisions(dt) {
    if (state.crashCooldown > 0) state.crashCooldown -= dt;

    const curSeg = Math.floor(-state.z / SEGMENT_LEN);
    const cosH = Math.abs(Math.cos(state.heading));
    const sinH = Math.abs(Math.sin(state.heading));
    const carHalfW = 0.98 * cosH + 2.35 * sinH;
    const carHalfD = 0.98 * sinH + 2.35 * cosH;

    for (let seg = curSeg - 1; seg <= curSeg + 1; seg++) {
      const list = collidersBySegment.get(seg);
      if (!list) continue;

      for (let i = 0; i < list.length; i++) {
        const col = list[i];
        const overlapX = (carHalfW + col.halfW) - Math.abs(state.x - col.cx);
        const overlapZ = (carHalfD + col.halfD) - Math.abs(state.z - col.cz);

        if (overlapX > 0 && overlapZ > 0) {
          const impactSpeed = Math.hypot(state.vx, state.vz);
          if (overlapX < overlapZ) {
            const sign = state.x >= col.cx ? 1 : -1;
            state.x += sign * (overlapX + 0.04);
            state.vx *= -0.25;
            state.vz *= 0.52;
            state.yawRate += sign * Math.min(2.2, impactSpeed * 0.07);
          } else {
            const sign = state.z >= col.cz ? 1 : -1;
            state.z += sign * (overlapZ + 0.04);
            state.vz *= -0.25;
            state.vx *= 0.52;
            state.yawRate += (Math.random() - 0.5) * Math.min(1.8, impactSpeed * 0.05);
          }

          if (impactSpeed > 2.5 && state.crashCooldown <= 0) {
            triggerCrashSound(Math.min(1.0, impactSpeed / 26));
            state.crashCooldown = 0.25;
          }
        }
      }
    }
  }

  // --- ФИЗИКА В СТИЛЕ BLACK RUSSIA ---
  const camLocalOffset = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();
  const camTargetPos = new THREE.Vector3();
  const gearRatios = [0, 3.65, 2.38, 1.72, 1.32, 1.04, 0.85, 0.72, 0.62];

  function updatePhysics(dt) {
    const prevThrottle = state.throttle;
    state.throttle = controls.gas ? 1 : 0;
    state.brake = controls.brake ? 1 : 0;
    state.handbrake = controls.handbrake ? 1 : 0;

    if (prevThrottle > 0.7 && state.throttle === 0 && state.rpm > 3600) {
      triggerBackfire();
    }

    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    const steerSpeed = targetSteer === 0 ? 8.5 : 7.5;
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * steerSpeed);
    state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 13);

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

    if (state.brake > 0 && forwardSpeed <= 0.8 && state.throttle === 0) {
      state.gear = 'R';
    } else if (state.gear === 'R' && (state.throttle > 0 || forwardSpeed > 1.2)) {
      state.gear = 1;
    }

    if (state.gear === 'R') {
      if (state.brake > 0) {
        forwardSpeed -= 13.5 * dt;
        if (forwardSpeed < -15.5) forwardSpeed = -15.5;
      } else if (state.throttle > 0) {
        forwardSpeed += 22.0 * dt;
      } else {
        forwardSpeed *= Math.max(0, 1 - dt * 2.2);
      }
      const revRpm = 950 + (Math.abs(forwardSpeed) / 15.5) * 4200 + state.brake * 650;
      state.rpm += (revRpm - state.rpm) * Math.min(1, dt * 10);
    } else {
      const ratio = gearRatios[state.gear] || 1.0;
      const wheelSlipSpin = state.throttle * (Math.abs(state.steer) * 650 + Math.abs(lateralSpeed) * 180);
      const wheelRpm = Math.max(0, forwardSpeed) * 56 * ratio;
      const targetRpm = Math.max(
        900 + state.throttle * 1200,
        Math.min(7200, wheelRpm + wheelSlipSpin)
      );
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 11);

      if (state.rpm > 6600 && state.gear < 8 && state.throttle > 0) {
        state.gear++;
        state.rpm *= 0.72;
        triggerBlowoff();
      } else if (state.rpm < 2250 && state.gear > 1) {
        state.gear--;
        state.rpm *= 1.32;
      }

      const torqueFactor = 0.65 + 0.35 * Math.sin(Math.min(1, state.rpm / 6800) * Math.PI * 0.85);
      const accel = state.throttle * (21.5 / Math.pow(state.gear, 0.42)) * torqueFactor;
      forwardSpeed += accel * dt;

      if (state.brake > 0 && forwardSpeed > 0.2) {
        forwardSpeed -= 24.5 * dt;
        if (forwardSpeed < 0) forwardSpeed = 0;
      }
      if (state.handbrake > 0) {
        forwardSpeed *= Math.max(0, 1 - dt * 1.45);
      }
    }

    const curSeg = Math.floor(-state.z / SEGMENT_LEN);
    const gasSeg = getGasStationAtSegment(curSeg) || getGasStationAtSegment(curSeg - 1) || getGasStationAtSegment(curSeg + 1);
    const roadCenter = getRoadCenterX(state.z);
    const signedOffset = state.x - roadCenter;
    let effectiveHalfWidth = ROAD_HALF_WIDTH - 0.35;
    if (gasSeg) {
      if ((gasSeg.side === 1 && signedOffset > 0) || (gasSeg.side === -1 && signedOffset < 0)) {
        effectiveHalfWidth = ROAD_HALF_WIDTH + 16.5;
      }
    }

    const offRoadAmount = Math.max(0, Math.min(1, (Math.abs(signedOffset) - effectiveHalfWidth) / 2.8));
    state.snowDepth += (offRoadAmount - state.snowDepth) * Math.min(1, dt * 6);

    const drag = 0.0021 * forwardSpeed * Math.abs(forwardSpeed) + (0.11 + state.snowDepth * 1.45) * forwardSpeed;
    forwardSpeed -= drag * dt;
    if (forwardSpeed > 86.0) forwardSpeed = 86.0;

    const absFwd = Math.abs(forwardSpeed);
    const dirSign = forwardSpeed >= -0.1 ? 1 : -1;

    const lowSpeedTurn = Math.min(1, absFwd / 3.8);
    const highSpeedSteerScale = 1.0 - Math.min(0.42, Math.max(0, (absFwd - 20) / 85));
    const hbBoost = state.handbrake > 0 && absFwd > 3.5 ? 1.52 : 1.0;

    const targetYawRate = state.steer * 2.15 * lowSpeedTurn * highSpeedSteerScale * dirSign * hbBoost;
    const yawResponsiveness = state.handbrake > 0 ? 5.8 : 7.2;
    state.yawRate += (targetYawRate - state.yawRate) * Math.min(1, dt * yawResponsiveness);
    state.heading += state.yawRate * dt;

    const centrifugalForce = -forwardSpeed * state.yawRate * 0.85;
    lateralSpeed += centrifugalForce * dt;

    const gripFactor = state.handbrake > 0
      ? 1.45
      : (state.snowDepth > 0.2 ? 2.4 : 3.55) * (1.0 - Math.min(0.32, Math.abs(state.yawRate) * 0.14));
    lateralSpeed -= lateralSpeed * Math.min(1, gripFactor * dt);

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

    resolveWorldCollisions(dt);

    if (absFwd > 1.5) {
      state.driftAngle = Math.atan2(lateralSpeed, absFwd);
    } else {
      state.driftAngle *= 0.8;
    }

    state.distance += Math.hypot(state.vx, state.vz) * dt;
    state.elapsedTime += dt;

    const slopeY = getRoadSlopeY(state.z);
    const roadPitch = Math.atan(slopeY) * Math.cos(state.heading);
    const bodyRoll = (-state.yawRate * Math.min(1, absFwd / 22) * 0.055) + (lateralSpeed * 0.0045);
    const squatPitch = (state.throttle * 0.015) - (state.brake * 0.024);

    carGroup.position.set(state.x, state.y, state.z);
    carGroup.rotation.order = 'YXZ';
    carGroup.rotation.y = state.heading;
    carGroup.rotation.x = -roadPitch + squatPitch;
    carGroup.rotation.z = bodyRoll;

    if (steeringWheelPivot) {
      steeringWheelPivot.rotation.z = state.steerVisual * 6.2;
    }
    if (rpmArrowNode) {
      rpmArrowNode.rotation.z = -((state.rpm - 800) / 6400) * 3.8;
    }

    const wheelRadius = 0.36;
    const wheelThrottleSpin = (state.throttle > 0 && absFwd < 12) ? state.throttle * 14 * dt : 0;
    state.wheelSpinAngle += (forwardSpeed / wheelRadius) * dt + wheelThrottleSpin;
    const steerWheelAngle = state.steerVisual * 0.44;

    frontSteerNodes.forEach((node) => {
      node.rotation.y = steerWheelAngle;
    });
    rollingWheelNodes.forEach((node) => {
      node.rotation.x = -state.wheelSpinAngle;
    });
    builtInWheels.forEach((w) => {
      if (w.isFront) w.steerHolder.rotation.y = steerWheelAngle;
      w.wheel.rotation.x = -state.wheelSpinAngle;
    });

    updateSnowTracks();

    if (state.thirdPerson) {
      const distBack = 5.3;
      const heightUp = 1.98;
      const driftCamLag = state.driftAngle * 0.42;
      const totalYaw = state.heading - driftCamLag + state.lookYaw;
      camWorldPos.set(
        state.x + Math.sin(totalYaw) * distBack,
        state.y + heightUp - Math.sin(state.lookPitch) * 1.8,
        state.z + Math.cos(totalYaw) * distBack
      );
      camera.position.lerp(camWorldPos, Math.min(1, dt * 14));
      camTargetPos.set(
        state.x - Math.sin(totalYaw) * 4.2,
        state.y + 1.12 + Math.sin(state.lookPitch) * 2.5,
        state.z - Math.cos(totalYaw) * 4.2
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
  const gasHintEl = document.getElementById('gasHint') || document.getElementById('pacenoteDir');
  const gasSubHintEl = document.getElementById('gasSubHint') || document.getElementById('pacenoteSpeed');

  let fpsFrames = 0;
  let fpsTimer = 0;

  function updateHUD(dt) {
    const kmh = Math.round(Math.abs(state.speed) * 3.6);
    if (speedValEl) speedValEl.textContent = kmh;
    if (gearValEl) gearValEl.textContent = state.gear;
    if (distValEl) {
      distValEl.textContent = (state.distance / 1000).toFixed(2);
    }

    if (timeValEl) {
      const mins = Math.floor(state.elapsedTime / 60);
      const secs = (state.elapsedTime % 60).toFixed(2).padStart(5, '0');
      timeValEl.textContent = `${mins}:${secs}`;
    }

    if (gasHintEl && gasSubHintEl) {
      if (state.snowDepth > 0.25) {
        gasHintEl.style.color = '#fbbf24';
        gasHintEl.textContent = '⚠️ СУГРОБ';
        gasSubHintEl.textContent = 'Вернитесь на дорогу';
      } else {
        gasHintEl.style.color = '';
        const curSeg = Math.floor(-state.z / SEGMENT_LEN);
        const nextGas = getNextGasStation(curSeg);
        if (nextGas) {
          const gasZ = -(nextGas.segIndex + 0.5) * SEGMENT_LEN;
          const distToGas = Math.round(state.z - gasZ);
          const sideText = nextGas.side === 1 ? 'справа' : 'слева';
          if (Math.abs(distToGas) <= 45) {
            gasHintEl.textContent = nextGas.brand.hudName;
            gasSubHintEl.textContent = `Съезд ${sideText}`;
          } else if (distToGas > 0) {
            gasHintEl.textContent = `${nextGas.brand.hudName}: ${distToGas} м`;
            gasSubHintEl.textContent = `Съезд ${sideText}`;
          } else {
            gasHintEl.textContent = 'Трасса -34°';
            gasSubHintEl.textContent = 'Гололёд • Дрифт';
          }
        }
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
      updateHUD(dt);
    } else {
      updatePhysics(0);
    }
    updateSnowParticles(dt);
    updateAudio();
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
