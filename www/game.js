/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Реалистичная бесконечная зимняя магистраль (-34°) с накатанными колеями,
   придорожными АЗС (заправками), фонарями, отбойниками с катафотами,
   ЛЭП, заснеженным лесом, физикой сугробов и звуком V8 Biturbo.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v11';

  const defaultSettings = {
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    camFov: 68,
    camPitch: -0.09,
    gfx: 'high',
    showFps: true,
    soundEnabled: true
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
        soundEnabled: state.soundEnabled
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

    seatX: saved.seatX,
    seatY: saved.seatY,
    seatZ: saved.seatZ,
    camFov: saved.camFov,
    camPitch: saved.camPitch,

    speed: 0,
    steer: 0,
    steerVisual: 0,
    driftAngle: 0,
    x: 0,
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
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();

  // --- МОРОЗНОЕ НЕБО И ТУМАН (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0.0, '#04070d');
      grad.addColorStop(0.55, '#0b121e');
      grad.addColorStop(0.88, '#162030');
      grad.addColorStop(1.0, '#202c3f');
    } else {
      grad.addColorStop(0.0, '#62809e');
      grad.addColorStop(0.48, '#95aec7');
      grad.addColorStop(0.84, '#c4d4e4');
      grad.addColorStop(1.0, '#dce6f0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyNightTex;

  const fogColorDay = new THREE.Color(0xc4d4e4);
  const fogColorNight = new THREE.Color(0x0d131d);
  scene.fog = new THREE.FogExp2(0x0d131d, 0.0078);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 380);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ И ФАРЫ MERCEDES-AMG E63 ---
  const hemiLight = new THREE.HemisphereLight(0x829ab5, 0x1a2230, 0.62);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xc2d5e8, 0.52);
  dirLight.position.set(50, 80, 40);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xffdcb8, 0.48, 2.0);
  cabinLight.position.set(-0.20, 1.24, -0.35);

  const headlightLeft = new THREE.SpotLight(0xffc370, 14.0, 165, Math.PI / 3.1, 0.50, 0.75);
  const headlightRight = new THREE.SpotLight(0xffc370, 14.0, 165, Math.PI / 3.1, 0.50, 0.75);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-1.1, -0.5, -30);
  headlightRight.target.position.set(1.1, -0.5, -30);

  const fogGlowLight = new THREE.PointLight(0xffb14d, 2.8, 28, 1.4);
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

  // --- РЕАЛИСТИЧНЫЕ ТЕКСТУРЫ ЗИМНЕЙ МАГИСТРАЛИ И АЗС ---
  function createHighwayRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext('2d');

    // Базовый мокрый/подмёрзший тёмный асфальт
    ctx.fillStyle = '#262b33';
    ctx.fillRect(0, 0, 1024, 1024);

    // Зернистость асфальта и наледи
    for (let i = 0; i < 28000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 1024;
      const v = 32 + Math.floor(Math.random() * 48);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Снежная шуга по обочинам и разделительной полосе
    const drawSnowBand = (cx, width, alpha) => {
      const g = ctx.createLinearGradient(cx - width, 0, cx + width, 0);
      g.addColorStop(0, 'rgba(225, 235, 245, 0)');
      g.addColorStop(0.35, `rgba(225, 235, 245, ${alpha * 0.75})`);
      g.addColorStop(0.5, `rgba(238, 244, 252, ${alpha})`);
      g.addColorStop(0.65, `rgba(225, 235, 245, ${alpha * 0.75})`);
      g.addColorStop(1, 'rgba(225, 235, 245, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - width, 0, width * 2, 1024);
    };

    // Левая и правая снежные обочины
    drawSnowBand(45, 65, 0.95);
    drawSnowBand(979, 65, 0.95);
    // Снежный перемёт по центру между полосами
    drawSnowBand(512, 58, 0.62);
    // Лёгкая снежная каша между колеями каждой полосы
    drawSnowBand(310, 36, 0.35);
    drawSnowBand(714, 36, 0.35);

    // Накатанные тёмные колеи от шин (блестящий влажный асфальт/чёрный лёд)
    const drawTireTrack = (cx) => {
      const g = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      g.addColorStop(0, 'rgba(18, 21, 26, 0)');
      g.addColorStop(0.5, 'rgba(15, 18, 23, 0.72)');
      g.addColorStop(1, 'rgba(18, 21, 26, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 28, 0, 56, 1024);
    };
    drawTireTrack(240);
    drawTireTrack(380);
    drawTireTrack(644);
    drawTireTrack(784);

    // Сплошные краевые линии разметки
    ctx.fillStyle = 'rgba(220, 228, 236, 0.65)';
    ctx.fillRect(96, 0, 10, 1024);
    ctx.fillRect(918, 0, 10, 1024);

    // Прерывистая осевая разметка
    ctx.fillStyle = 'rgba(235, 240, 248, 0.75)';
    for (let y = 32; y < 1024; y += 256) {
      ctx.fillRect(506, y, 12, 128);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSnowGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dce6f2';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const shade = 205 + Math.floor(Math.random() * 48);
      ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${Math.min(255, shade + 14)})`;
      ctx.fillRect(x, y, 3, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 12);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createGasPriceSignTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 244, 500);

    // Шапка АЗС
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(14, 14, 228, 74);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('АЗС -34°', 128, 62);

    const fuels = [
      { name: 'АИ-100', price: '76.90', color: '#f97316' },
      { name: 'АИ-95', price: '61.40', color: '#22c55e' },
      { name: 'АИ-92', price: '55.80', color: '#38bdf8' },
      { name: 'ДТ ЗИМА', price: '68.50', color: '#eab308' }
    ];

    fuels.forEach((f, idx) => {
      const y = 120 + idx * 92;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(20, y, 216, 74);
      ctx.fillStyle = f.color;
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(f.name, 30, y + 30);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 30px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(f.price, 224, y + 60);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createRoadSignTexture(text, subText) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 12;
    ctx.strokeRect(12, 12, 488, 232);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 256, 112);

    ctx.font = 'bold 38px sans-serif';
    ctx.fillStyle = '#dbeafe';
    ctx.fillText(subText, 256, 185);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  const roadTex = createHighwayRoadTexture();
  const snowGroundTex = createSnowGroundTexture();
  const gasSignTex = createGasPriceSignTexture();

  // --- МАТЕМАТИЧЕСКИЙ ПРОФИЛЬ МАГИСТРАЛИ (ПЛАВНЫЕ ПОВОРОТЫ И РЕЛЬЕФ) ---
  const ROAD_HALF_WIDTH = 6.2; // Ширина асфальта 12.4 м (2 полноценные полосы)

  function getRoadCenterX(z) {
    const d = -z;
    return (
      Math.sin(d * 0.0022) * 42.0 +
      Math.sin(d * 0.0057 + 1.1) * 18.0 +
      Math.cos(d * 0.0011) * 28.0
    );
  }

  function getRoadHeightY(z) {
    const d = -z;
    return (
      Math.sin(d * 0.0031) * 5.2 +
      Math.cos(d * 0.0074 + 0.6) * 2.1
    );
  }

  function getRoadTangentAngle(z) {
    const dz = 1.0;
    const dx = getRoadCenterX(z - dz) - getRoadCenterX(z + dz);
    return Math.atan2(-dx, 2 * dz);
  }

  // --- ОБЩИЕ МАТЕРИАЛЫ И ГЕОМЕТРИИ ДЛЯ 60 FPS НА IPHONE ---
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.58,
    metalness: 0.14
  });

  const snowBankMat = new THREE.MeshStandardMaterial({
    map: snowGroundTex,
    color: 0xe6eff8,
    roughness: 0.92,
    metalness: 0.02
  });

  const railMetalMat = new THREE.MeshStandardMaterial({
    color: 0x9aa6b5,
    metalness: 0.65,
    roughness: 0.42
  });

  const reflectorRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const reflectorWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const poleWoodMat = new THREE.MeshStandardMaterial({ color: 0x4a3b32, roughness: 0.9 });
  const lampMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.4 });
  const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xffd280 });
  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2c24, roughness: 0.95 });
  const treeSnowFoliageMat = new THREE.MeshStandardMaterial({ color: 0xd9e7f5, roughness: 0.85 });
  const treeDarkPineMat = new THREE.MeshStandardMaterial({ color: 0x1d352d, roughness: 0.88 });

  // Сборная модель заснеженной ели
  function createSnowPineTree(scale) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.30, 2.2, 6), treeTrunkMat);
    trunk.position.y = 1.1;
    g.add(trunk);

    const tiers = [
      { r: 2.1, h: 3.2, y: 3.0 },
      { r: 1.65, h: 2.8, y: 4.8 },
      { r: 1.15, h: 2.4, y: 6.4 },
      { r: 0.65, h: 1.8, y: 7.7 }
    ];
    tiers.forEach((t) => {
      const darkCone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 7), treeDarkPineMat);
      darkCone.position.y = t.y;
      g.add(darkCone);

      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(t.r * 0.96, t.h * 0.68, 7), treeSnowFoliageMat);
      snowCap.position.y = t.y + t.h * 0.18;
      g.add(snowCap);
    });

    g.scale.setScalar(scale);
    return g;
  }

  // Сборная придорожная АЗС (заправка с навесом, колонками, магазином и стелой)
  function createGasStation(sideSign, kmMark) {
    const station = new THREE.Group();

    // Заасфальтированная площадка заправки
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.3, 46),
      new THREE.MeshStandardMaterial({ color: 0x2a303a, roughness: 0.75 })
    );
    pad.position.set(sideSign * 14.5, -0.1, 0);
    station.add(pad);

    // Здание минимаркета АЗС с тёплыми светящимися окнами
    const shopGroup = new THREE.Group();
    shopGroup.position.set(sideSign * 21.5, 0, -4);

    const shopBody = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 4.2, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    shopBody.position.y = 2.1;
    shopGroup.add(shopBody);

    // Фирменный синий фриз на крыше магазина + шапка снега
    const shopRoofTrim = new THREE.Mesh(
      new THREE.BoxGeometry(8.1, 0.85, 16.6),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })
    );
    shopRoofTrim.position.y = 4.3;
    shopGroup.add(shopRoofTrim);

    const shopSnow = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.35, 16.7),
      snowBankMat
    );
    shopSnow.position.y = 4.85;
    shopGroup.add(shopSnow);

    // Светящиеся витрины магазина
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffe4b5 });
    const windowMesh = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.1, 11.5), winMat);
    windowMesh.position.set(-sideSign * 3.76, 1.7, 0);
    shopGroup.add(windowMesh);

    station.add(shopGroup);

    // Навес над топливными колонками
    const canopyGroup = new THREE.Group();
    canopyGroup.position.set(sideSign * 12.2, 0, 2);

    const canopyRoof = new THREE.Mesh(
      new THREE.BoxGeometry(9.5, 0.9, 18),
      new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.45 })
    );
    canopyRoof.position.y = 5.2;
    canopyGroup.add(canopyRoof);

    const canopySnow = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.35, 18.2), snowBankMat);
    canopySnow.position.y = 5.8;
    canopyGroup.add(canopySnow);

    // Яркий светодиодный потолок под навесом АЗС
    const canopyCeilingLight = new THREE.Mesh(
      new THREE.PlaneGeometry(8.4, 16.5),
      new THREE.MeshBasicMaterial({ color: 0xfff8eb, side: THREE.DoubleSide })
    );
    canopyCeilingLight.rotation.x = Math.PI / 2;
    canopyCeilingLight.position.y = 4.73;
    canopyGroup.add(canopyCeilingLight);

    // Опоры навеса и 2 острова с топливными колонками
    [-5.5, 5.5].forEach((zOff) => {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 4.8, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
      );
      pillar.position.set(0, 2.4, zOff);
      canopyGroup.add(pillar);

      // Островок безопасности
      const island = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.25, 3.6),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8 })
      );
      island.position.set(0, 0.12, zOff);
      canopyGroup.add(island);

      // Топливораздаточная колонка
      const pump = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.9, 0.65),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.4, roughness: 0.4 })
      );
      pump.position.set(0, 1.15, zOff + (zOff > 0 ? -1.0 : 1.0));
      canopyGroup.add(pump);

      const pumpScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 0.35, 0.42),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      pumpScreen.position.set(0, 1.65, pump.position.z);
      canopyGroup.add(pumpScreen);
    });

    station.add(canopyGroup);

    // Высокая светящаяся стела АЗС с ценами у въезда
    const pylonGroup = new THREE.Group();
    pylonGroup.position.set(sideSign * 8.2, 0, 18);

    const pylonBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 7.6, 0.65),
      new THREE.MeshBasicMaterial({ map: gasSignTex })
    );
    pylonBody.position.y = 3.8;
    pylonGroup.add(pylonBody);

    station.add(pylonGroup);

    // Тёплый точечный свет от навеса АЗС
    const stationLight = new THREE.PointLight(0xffe6bd, 3.2, 38, 1.3);
    stationLight.position.set(sideSign * 12.2, 4.4, 2);
    station.add(stationLight);

    // Дорожный знак перед АЗС
    const signTex = createRoadSignTexture('АЗС 50 м', `${kmMark} КМ`);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.3, 0.12),
      new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
    );
    signBoard.position.set(sideSign * 7.8, 2.8, 28);
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6), lampMetalMat);
    signPost.position.set(sideSign * 7.8, 1.6, 28);
    station.add(signBoard, signPost);

    return station;
  }

  // --- СИСТЕМА ЧАНКОВ БЕСКОНЕЧНОЙ МАГИСТРАЛИ ---
  const CHUNK_LEN = 80;
  const CHUNK_COUNT = 8; // 640 метров прорисованной трассы вперёд
  const highwayChunks = new Map();
  const streetLampBulbs = [];

  function buildHighwayChunk(chunkIndex) {
    const group = new THREE.Group();
    const zStart = -chunkIndex * CHUNK_LEN;
    const zEnd = -(chunkIndex + 1) * CHUNK_LEN;
    const steps = 16;

    // 1. Полотно асфальта + снежные откосы слева и справа
    const roadPos = [];
    const roadUV = [];
    const roadIdx = [];

    const snowPos = [];
    const snowUV = [];
    const snowIdx = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const z = zStart + (zEnd - zStart) * t;
      const cx = getRoadCenterX(z);
      const cy = getRoadHeightY(z);
      const vCoord = -z / 16.0;

      // Асфальт (левый и правый край)
      roadPos.push(cx - ROAD_HALF_WIDTH, cy, z);
      roadPos.push(cx + ROAD_HALF_WIDTH, cy, z);
      roadUV.push(0, vCoord, 1, vCoord);

      // Снежный рельеф и сугробы по обе стороны дороги (от -65м до +65м)
      snowPos.push(cx - 65, cy + 2.8, z);
      snowPos.push(cx - ROAD_HALF_WIDTH - 2.4, cy + 0.55, z); // высокий сугроб слева
      snowPos.push(cx - ROAD_HALF_WIDTH + 0.1, cy - 0.02, z);
      snowPos.push(cx + ROAD_HALF_WIDTH - 0.1, cy - 0.02, z);
      snowPos.push(cx + ROAD_HALF_WIDTH + 2.4, cy + 0.55, z); // высокий сугроб справа
      snowPos.push(cx + 65, cy + 2.8, z);

      const su = -z / 20.0;
      snowUV.push(0, su, 0.35, su, 0.45, su, 0.55, su, 0.65, su, 1, su);

      if (i < steps) {
        const rBase = i * 2;
        roadIdx.push(rBase, rBase + 1, rBase + 2, rBase + 1, rBase + 3, rBase + 2);

        const sBase = i * 6;
        // Левый склон и сугроб
        snowIdx.push(sBase, sBase + 1, sBase + 6, sBase + 1, sBase + 7, sBase + 6);
        snowIdx.push(sBase + 1, sBase + 2, sBase + 7, sBase + 2, sBase + 8, sBase + 7);
        // Правый сугроб и склон
        snowIdx.push(sBase + 3, sBase + 4, sBase + 9, sBase + 4, sBase + 10, sBase + 9);
        snowIdx.push(sBase + 4, sBase + 5, sBase + 10, sBase + 5, sBase + 11, sBase + 10);
      }
    }

    const roadGeo = new THREE.BufferGeometry();
    roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(roadUV, 2));
    roadGeo.setIndex(roadIdx);
    roadGeo.computeVertexNormals();
    group.add(new THREE.Mesh(roadGeo, roadMat));

    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.Float32BufferAttribute(snowPos, 3));
    snowGeo.setAttribute('uv', new THREE.Float32BufferAttribute(snowUV, 2));
    snowGeo.setIndex(snowIdx);
    snowGeo.computeVertexNormals();
    group.add(new THREE.Mesh(snowGeo, snowBankMat));

    // Есть ли на этом чанке заправка АЗС (каждые 10 чанков = 800 метров)
    const hasGasStation = chunkIndex > 1 && chunkIndex % 10 === 0;
    const stationSide = (chunkIndex / 10) % 2 === 1 ? 1 : -1;

    if (hasGasStation) {
      const zMid = (zStart + zEnd) * 0.5;
      const st = createGasStation(stationSide, Math.round((-zMid) / 1000) + 1);
      st.position.set(getRoadCenterX(zMid), getRoadHeightY(zMid), zMid);
      st.rotation.y = getRoadTangentAngle(zMid);
      group.add(st);
    }

    // 2. Металлические отбойники со светоотражателями, фонари, ЛЭП и заснеженные ели
    for (let s = 0; s < 4; s++) {
      const zSeg1 = zStart - s * 20;
      const zSeg2 = zSeg1 - 20;
      const zMid = (zSeg1 + zSeg2) * 0.5;

      const x1 = getRoadCenterX(zSeg1);
      const y1 = getRoadHeightY(zSeg1);
      const x2 = getRoadCenterX(zSeg2);
      const y2 = getRoadHeightY(zSeg2);
      const xm = getRoadCenterX(zMid);
      const ym = getRoadHeightY(zMid);
      const ang = getRoadTangentAngle(zMid);

      [-1, 1].forEach((side) => {
        // Если здесь въезд на АЗС, оставляем разрыв в отбойнике для заезда!
        if (hasGasStation && side === stationSide) return;

        const offset = side * (ROAD_HALF_WIDTH + 0.55);
        const rx1 = x1 + Math.cos(ang) * offset;
        const rx2 = x2 + Math.cos(ang) * offset;
        const len = Math.hypot(rx2 - rx1, zSeg2 - zSeg1);

        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, len + 0.2), railMetalMat);
        rail.position.set(xm + Math.cos(ang) * offset, ym + 0.62, zMid);
        rail.rotation.y = ang;
        group.add(rail);

        // Стойка отбойника + светоотражатель (красный справа, белый слева)
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), railMetalMat);
        post.position.set(rx1, y1 + 0.42, zSeg1);
        group.add(post);

        const refl = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.14, 0.06),
          side === 1 ? reflectorRedMat : reflectorWhiteMat
        );
        refl.position.set(rx1 - side * 0.06, y1 + 0.65, zSeg1 + 0.08);
        group.add(refl);
      });

      // Фонарные столбы на развязках и возле АЗС (каждые 40 м)
      if (s % 2 === 0 && (hasGasStation || chunkIndex % 3 === 0)) {
        const lampSide = hasGasStation ? stationSide : 1;
        const lx = x1 + Math.cos(ang) * (lampSide * (ROAD_HALF_WIDTH + 1.4));
        const lamp = new THREE.Group();
        lamp.position.set(lx, y1, zSeg1);
        lamp.rotation.y = ang;

        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.16, 8.2, 6), lampMetalMat);
        mast.position.y = 4.1;
        lamp.add(mast);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), lampMetalMat);
        arm.position.set(-lampSide * 1.1, 8.1, 0);
        lamp.add(arm);

        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.10, 0.28), lampBulbMat);
        bulb.position.set(-lampSide * 2.1, 8.0, 0);
        lamp.add(bulb);
        streetLampBulbs.push(bulb);

        group.add(lamp);
      }

      // Деревянные столбы ЛЭП вдоль левой обочины (каждые 40 м)
      if (s % 2 === 1 && !(hasGasStation && stationSide === -1)) {
        const px = x1 - Math.cos(ang) * (ROAD_HALF_WIDTH + 6.5);
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.5, 6), poleWoodMat);
        pole.position.set(px, y1 + 3.75, zSeg1);
        const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), poleWoodMat);
        crossBar.position.set(px, y1 + 7.1, zSeg1);
        group.add(pole, crossBar);
      }

      // Заснеженные ели и сосны по обе стороны трассы
      [-1, 1].forEach((side) => {
        if (hasGasStation && side === stationSide) return;
        const treeDist = ROAD_HALF_WIDTH + 8.5 + ((chunkIndex * 7 + s * 3 + (side > 0 ? 5 : 2)) % 18);
        const tx = xm + Math.cos(ang) * (side * treeDist);
        const treeScale = 0.85 + ((chunkIndex + s) % 5) * 0.22;
        const tree = createSnowPineTree(treeScale);
        tree.position.set(tx, ym + 0.4, zMid);
        tree.rotation.y = (chunkIndex + s) * 1.7;
        group.add(tree);
      });
    }

    return group;
  }

  function updateHighwayChunks() {
    const currentChunk = Math.max(0, Math.floor(-state.z / CHUNK_LEN));
    const minChunk = Math.max(0, currentChunk - 1);
    const maxChunk = currentChunk + CHUNK_COUNT;

    for (const [idx, grp] of highwayChunks.entries()) {
      if (idx < minChunk || idx > maxChunk) {
        scene.remove(grp);
        highwayChunks.delete(idx);
      }
    }

    for (let idx = minChunk; idx <= maxChunk; idx++) {
      if (!highwayChunks.has(idx)) {
        const grp = buildHighwayChunk(idx);
        scene.add(grp);
        highwayChunks.set(idx, grp);
      }
    }
  }

  // Начальная позиция машины на правой полосе магистрали
  state.z = -10;
  state.x = getRoadCenterX(state.z) + 2.4;
  state.y = getRoadHeightY(state.z);
  state.heading = getRoadTangentAngle(state.z);
  updateHighwayChunks();

  const modelStatusEl = document.getElementById('modelStatus');

  // --- ОБЪЁМНАЯ ЗИМНЯЯ МЕТЕЛЬ И СНЕЖНАЯ ПЫЛЬ В СВЕТЕ ФАР ---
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
      opacity: 0.88,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    return new THREE.Points(geo, mat);
  }

  const snowNear = createSnowLayer(1100, 0.25, 22, 28);
  const snowFar = createSnowLayer(1300, 0.42, 44, 60);
  scene.add(snowNear, snowFar);

  // --- КОНТЕЙНЕР АВТОМОБИЛЯ И ЗАГРУЗКА MERCEDES-AMG E63 ---
  const carGroup = new THREE.Group();
  scene.add(carGroup);
  carGroup.add(cabinLight, headlightLeft, headlightLeft.target, headlightRight, headlightRight.target, fogGlowLight);

  const btnStartEl = document.getElementById('btnStart');

  let e63Model = null;
  let rpmArrowNode = null;

  const wheelColumnPivot = new THREE.Group();
  const wheelSpinGroup = new THREE.Group();
  wheelColumnPivot.add(wheelSpinGroup);
  carGroup.add(wheelColumnPivot);

  const wheelCenter = new THREE.Vector3(-0.37, 0.84, -0.52);

  const loader = new THREE.GLTFLoader();

  function loadFirstAvailable(paths, onSuccess, onFail) {
    let idx = 0;
    function tryNext() {
      if (idx >= paths.length) {
        if (onFail) onFail();
        return;
      }
      const url = paths[idx++];
      loader.load(
        url,
        (gltf) => onSuccess(gltf, url),
        undefined,
        () => tryNext()
      );
    }
    tryNext();
  }

  const e63Candidates = [
    'e63.glb',
    'mercedes-benz_amg_e63_brabus_800 2.glb',
    'mercedes-benz_amg_e63_brabus_800%202.glb',
    '../e63.glb'
  ];

  loadFirstAvailable(
    e63Candidates,
    (gltf) => {
      e63Model = gltf.scene;

      const box = new THREE.Box3().setFromObject(e63Model);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0) {
        const scale = 4.98 / maxDim;
        e63Model.scale.setScalar(scale);
      }

      const scaledBox = new THREE.Box3().setFromObject(e63Model);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      e63Model.position.set(-center.x, -scaledBox.min.y, -center.z);

      const wrapper = new THREE.Group();
      wrapper.add(e63Model);
      wrapper.rotation.y = Math.PI;
      carGroup.add(wrapper);
      carGroup.updateMatrixWorld(true);

      const steeringCandidates = [];

      e63Model.traverse((obj) => {
        const n = (obj.name || '').toLowerCase();

        if (obj.isMesh) {
          obj.frustumCulled = false;
          if (obj.material) {
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((m) => {
              m.side = THREE.DoubleSide;
              if (typeof m.metalness === 'number' && m.metalness > 0.85 && !m.transparent) {
                m.metalness = 0.35;
              }
            });
          }
        }

        if (
          (n.includes('steer_hr') || n.includes('steering') || n.includes('volant')) &&
          !n.includes('col') && !n.includes('column') && !n.includes('rack') &&
          !n.includes('dash') && !n.includes('cluster') && !n.includes('screen') &&
          !n.includes('panel') && !n.includes('speed') && !n.includes('rpm')
        ) {
          obj.traverse((child) => {
            if (child.isMesh && !steeringCandidates.includes(child)) {
              const b = new THREE.Box3().setFromObject(child);
              const s = new THREE.Vector3();
              const cWorld = new THREE.Vector3();
              b.getSize(s);
              b.getCenter(cWorld);
              carGroup.worldToLocal(cWorld);
              const partMax = Math.max(s.x, s.y, s.z);
              if (partMax < 0.46 && cWorld.x < -0.15 && cWorld.z > -0.95 && cWorld.z < -0.25) {
                steeringCandidates.push(child);
              }
            }
          });
        }

        if (!rpmArrowNode && n.includes('arrow_rpm')) {
          rpmArrowNode = obj;
        }
      });

      if (steeringCandidates.length > 0) {
        const combinedBox = new THREE.Box3();
        steeringCandidates.forEach((m) => combinedBox.expandByObject(m));
        const rimCenterWorld = new THREE.Vector3();
        combinedBox.getCenter(rimCenterWorld);
        carGroup.worldToLocal(rimCenterWorld);
        wheelCenter.copy(rimCenterWorld);

        wheelColumnPivot.position.copy(wheelCenter);
        wheelColumnPivot.rotation.set(-0.38, 0, 0);
        carGroup.updateMatrixWorld(true);

        steeringCandidates.forEach((mesh) => {
          wheelSpinGroup.attach(mesh);
        });
      }

      state.e63Loaded = true;
      if (modelStatusEl) {
        modelStatusEl.style.color = '#34d399';
        modelStatusEl.textContent = 'E63 и зимняя магистраль -34° готовы';
      }
    },
    () => {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#f87171';
        modelStatusEl.textContent = 'Ошибка: файл e63.glb не найден';
      }
    }
  );
  // --- СИНТЕЗАТОР ЗВУКА V8 BITURBO (MERCEDES-AMG E63 BRABUS 800) ---
  let audioCtx = null;
  let subOsc = null;
  let growlOsc1 = null;
  let growlOsc2 = null;
  let exhaustFilter = null;
  let masterEngineGain = null;
  let turboOsc = null;
  let turboGain = null;
  let tireNoiseGain = null;

  function makeDistortionCurve(amount) {
    const n = 44100;
    const curve = new Float32Array(n);
    const deg = Math.PI / 180;
    for (let i = 0; i < n; ++i) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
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

    subOsc = audioCtx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.value = 30;
    const subGain = audioCtx.createGain();
    subGain.gain.value = 0.72;
    subOsc.connect(subGain);
    subGain.connect(masterEngineGain);

    growlOsc1 = audioCtx.createOscillator();
    growlOsc1.type = 'sawtooth';
    growlOsc1.frequency.value = 60;

    growlOsc2 = audioCtx.createOscillator();
    growlOsc2.type = 'square';
    growlOsc2.frequency.value = 30.4;

    const shaper = audioCtx.createWaveShaper();
    shaper.curve = makeDistortionCurve(32);
    shaper.oversample = '2x';

    exhaustFilter = audioCtx.createBiquadFilter();
    exhaustFilter.type = 'lowpass';
    exhaustFilter.frequency.value = 240;
    exhaustFilter.Q.value = 3.4;

    const growlGain = audioCtx.createGain();
    growlGain.gain.value = 0.44;

    growlOsc1.connect(shaper);
    growlOsc2.connect(shaper);
    shaper.connect(exhaustFilter);
    exhaustFilter.connect(growlGain);
    growlGain.connect(masterEngineGain);

    masterEngineGain.connect(audioCtx.destination);

    turboGain = audioCtx.createGain();
    turboGain.gain.value = 0.0;
    turboOsc = audioCtx.createOscillator();
    turboOsc.type = 'sine';
    turboOsc.frequency.value = 1800;
    turboOsc.connect(turboGain);
    turboGain.connect(audioCtx.destination);

    const bufSize = audioCtx.sampleRate * 2;
    const noiseBuf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const tireSrc = audioCtx.createBufferSource();
    tireSrc.buffer = noiseBuf;
    tireSrc.loop = true;

    const tireFilter = audioCtx.createBiquadFilter();
    tireFilter.type = 'bandpass';
    tireFilter.frequency.value = 620;
    tireFilter.Q.value = 1.0;

    tireNoiseGain = audioCtx.createGain();
    tireNoiseGain.gain.value = 0.0;
    tireSrc.connect(tireFilter);
    tireFilter.connect(tireNoiseGain);
    tireNoiseGain.connect(audioCtx.destination);

    subOsc.start();
    growlOsc1.start();
    growlOsc2.start();
    turboOsc.start();
    tireSrc.start();
  }

  document.addEventListener('touchstart', initAudio, { once: true });
  document.addEventListener('mousedown', initAudio, { once: true });

  function triggerBackfire() {
    if (!audioCtx || !state.soundEnabled) return;
    const pops = 2 + Math.floor(Math.random() * 2);
    for (let p = 0; p < pops; p++) {
      const startAt = audioCtx.currentTime + p * 0.085;
      const bufSize = Math.floor(audioCtx.sampleRate * 0.16);
      const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.032));
      }
      const noise = audioCtx.createBufferSource();
      noise.buffer = buf;

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 340 + Math.random() * 180;

      const popGain = audioCtx.createGain();
      popGain.gain.setValueAtTime(0.58, startAt);
      popGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.16);

      noise.connect(lp);
      lp.connect(popGain);
      popGain.connect(audioCtx.destination);
      noise.start(startAt);
    }
  }

  function updateAudio() {
    if (!audioCtx || !state.soundEnabled || state.paused) {
      if (masterEngineGain) masterEngineGain.gain.value = 0;
      if (turboGain) turboGain.gain.value = 0;
      if (tireNoiseGain) tireNoiseGain.gain.value = 0;
      return;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const rpmNorm = Math.min(1, Math.max(0, (state.rpm - 800) / 6400));
    const load = Math.max(state.throttle, state.gear === 'R' ? 0.65 : 0);

    const v8Base = 27 + rpmNorm * 86;
    subOsc.frequency.setTargetAtTime(v8Base, audioCtx.currentTime, 0.035);
    growlOsc1.frequency.setTargetAtTime(v8Base * 2.0, audioCtx.currentTime, 0.035);
    growlOsc2.frequency.setTargetAtTime(v8Base * 1.015, audioCtx.currentTime, 0.035);

    const filterFreq = 180 + rpmNorm * 520 + load * 350;
    exhaustFilter.frequency.setTargetAtTime(filterFreq, audioCtx.currentTime, 0.04);

    const engineVol = 0.17 + load * 0.19 + rpmNorm * 0.14;
    masterEngineGain.gain.setTargetAtTime(engineVol, audioCtx.currentTime, 0.04);

    turboOsc.frequency.setTargetAtTime(1750 + rpmNorm * 2800, audioCtx.currentTime, 0.07);
    turboGain.gain.setTargetAtTime(load * rpmNorm * 0.022, audioCtx.currentTime, 0.07);

    const speedNorm = Math.min(1, Math.abs(state.speed) / 45);
    const tireVol = speedNorm * (0.045 + state.snowDepth * 0.10 + Math.abs(state.driftAngle) * 0.12);
    tireNoiseGain.gain.setTargetAtTime(tireVol, audioCtx.currentTime, 0.06);
  }

  // --- УПРАВЛЕНИЕ, ВКЛАДКА "НАСТРОИТЬ", АВТОСОХРАНЕНИЕ И РЕСТАРТ ---
  function showToast(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(() => box.classList.remove('show'), 2000);
  }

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
      camera.far = 200;
      snowNear.visible = false;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'med') {
      renderer.setPixelRatio(1.1);
      camera.far = 260;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = false;
    } else if (preset === 'high') {
      renderer.setPixelRatio(Math.min(dpr, 1.75));
      camera.far = 380;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'max') {
      renderer.setPixelRatio(Math.min(dpr, 2.25));
      camera.far = 460;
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
      scene.fog.density = 0.0078;
      hemiLight.intensity = 0.62;
      dirLight.intensity = 0.52;
      cabinLight.intensity = 0.48;
      headlightLeft.intensity = 14.0;
      headlightRight.intensity = 14.0;
      fogGlowLight.intensity = 2.8;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0052;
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
    for (const [idx, grp] of highwayChunks.entries()) {
      scene.remove(grp);
      highwayChunks.delete(idx);
    }

    state.speed = 0;
    state.steer = 0;
    state.steerVisual = 0;
    state.driftAngle = 0;
    state.z = -10;
    state.x = getRoadCenterX(state.z) + 2.4;
    state.y = getRoadHeightY(state.z);
    state.heading = getRoadTangentAngle(state.z);
    state.rpm = 950;
    state.gear = 1;
    state.throttle = 0;
    state.brake = 0;
    state.handbrake = 0;
    state.snowDepth = 0;
    state.distance = 0;
    state.elapsedTime = 0;

    updateHighwayChunks();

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
    showToast('Возврат на трассу!');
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

  // --- ФИЗИКА ДВИЖЕНИЯ ПО ЗИМНЕЙ МАГИСТРАЛИ С ЗАПРАВКАМИ ---
  const camLocalOffset = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();
  let currentSlopePitch = 0;
  let currentSlopeRoll = 0;

  function updatePhysics(dt) {
    const prevThrottle = state.throttle;
    state.throttle = controls.gas ? 1 : 0;
    state.brake = controls.brake ? 1 : 0;
    state.handbrake = controls.handbrake ? 1 : 0;

    if (prevThrottle > 0.7 && state.throttle === 0 && state.rpm > 3800) {
      triggerBackfire();
    }

    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 10);
    state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 14);

    const maxRoadSpeed = 68.0; // ~245 км/ч на магистрали
    const maxSnowSpeed = 16.0;
    const currentMaxSpeed = maxRoadSpeed * (1 - state.snowDepth) + maxSnowSpeed * state.snowDepth;
    const maxReverse = -14.5;
    const tractionMult = 1.0 - state.snowDepth * 0.42;

    if (state.throttle > 0) {
      const boost = (state.speed < 0 ? 34.0 : 23.0) * tractionMult;
      state.speed += boost * dt;
    } else if (state.brake > 0) {
      if (state.speed > 0.8) {
        state.speed -= 35.0 * dt;
      } else {
        state.speed -= 14.0 * tractionMult * dt;
      }
    } else {
      if (Math.abs(state.speed) < 0.25) {
        state.speed = 0;
      } else {
        state.speed -= Math.sign(state.speed) * (0.20 * Math.abs(state.speed) + 0.95) * dt;
      }
    }

    if (state.snowDepth > 0 && Math.abs(state.speed) > 0.2) {
      const snowDrag = state.snowDepth * (9.5 + Math.abs(state.speed) * 1.05);
      state.speed -= Math.sign(state.speed) * snowDrag * dt;
      if (Math.abs(state.speed) < 0.25) state.speed = 0;
    }

    if (state.handbrake > 0 && Math.abs(state.speed) > 0.1) {
      state.speed -= Math.sign(state.speed) * 15.0 * dt;
      if (Math.abs(state.speed) < 0.3) state.speed = 0;
    }

    if (state.speed > currentMaxSpeed) {
      state.speed += (currentMaxSpeed - state.speed) * Math.min(1, dt * 5.5);
    }
    if (state.speed < maxReverse) state.speed = maxReverse;

    const absKmh = Math.abs(state.speed) * 3.6;
    if (state.speed < -0.3 || (state.brake > 0 && state.speed <= 0.3)) {
      state.gear = 'R';
      const revRatio = Math.min(absKmh / 50, 1);
      const targetRpm = 1100 + revRatio * 3600 + state.brake * 800;
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);
    } else {
      const gearThresholds = [0, 48, 82, 118, 152, 185, 215, 250];
      let g = 1;
      for (let i = 1; i < gearThresholds.length; i++) {
        if (absKmh > gearThresholds[i]) g = i + 1;
      }
      state.gear = g;
      const gearMin = gearThresholds[g - 1] || 0;
      const gearMax = gearThresholds[g] || 250;
      const gearRatio = Math.min(Math.max((absKmh - gearMin) / (gearMax - gearMin), 0), 1);
      const targetRpm = absKmh < 1.5
        ? 950 + state.throttle * 3600
        : 2100 + gearRatio * 4800 + state.handbrake * 950;
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);
    }

    const dirSign = state.speed >= 0 ? 1 : -1;
    const speedFactor = Math.min(Math.abs(state.speed) / 8.5, 1);
    const turnRate = state.steer * dirSign * (1.65 + state.handbrake * 1.05) * speedFactor;
    state.heading += turnRate * dt;

    const iceSlide = Math.min(Math.abs(state.speed) / 38, 1) * 0.24;
    const targetDrift = Math.abs(state.speed) > 1.5
      ? state.steer * (0.15 + iceSlide + state.handbrake * 0.48) * speedFactor
      : 0;
    const driftInertia = state.handbrake > 0.1 ? 5.2 : 3.1;
    state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, dt * driftInertia);

    const grip = state.handbrake > 0.1 ? 0.34 : 0.78;
    const moveAngle = state.heading - state.driftAngle * grip;
    state.x += -Math.sin(moveAngle) * state.speed * dt;
    state.z += -Math.cos(moveAngle) * state.speed * dt;

    // Не даём уехать за стартовый торец
    if (state.z > 20) {
      state.z = 20;
      state.speed = 0;
    }

    updateHighwayChunks();

    // Проверка положения относительно оси трассы и придорожной АЗС
    const roadCX = getRoadCenterX(state.z);
    const roadY = getRoadHeightY(state.z);
    const lateralOffset = state.x - roadCX;

    const chunkIdx = Math.max(0, Math.floor(-state.z / CHUNK_LEN));
    const hasStation = chunkIdx > 1 && chunkIdx % 10 === 0;
    const stationSide = (chunkIdx / 10) % 2 === 1 ? 1 : -1;
    const stationCenterZ = -(chunkIdx + 0.5) * CHUNK_LEN;
    const inStationZone = hasStation && Math.abs(state.z - stationCenterZ) < 22 && Math.sign(lateralOffset) === stationSide;

    const maxAllowedOffset = inStationZone ? 16.5 : ROAD_HALF_WIDTH + 1.8;

    // Отбойник мягко отпружинивает машину обратно на полосу (кроме заезда на АЗС)
    if (Math.abs(lateralOffset) > maxAllowedOffset) {
      state.x = roadCX + Math.sign(lateralOffset) * maxAllowedOffset;
      state.speed *= 0.85;
      const roadAng = getRoadTangentAngle(state.z);
      state.heading += (roadAng - state.heading) * Math.min(1, dt * 4.5);
    }

    // Глубина снега на обочине vs чистый асфальт/площадка АЗС
    const absLat = Math.abs(state.x - roadCX);
    if (inStationZone && absLat <= 16.5) {
      state.snowDepth = 0;
    } else if (absLat > ROAD_HALF_WIDTH - 0.3) {
      state.snowDepth = Math.min(1, (absLat - (ROAD_HALF_WIDTH - 0.3)) / 1.8);
    } else {
      state.snowDepth = 0;
    }

    // Высота и уклон дороги под машиной
    const targetY = roadY + state.snowDepth * 0.25;
    state.y += (targetY - state.y) * Math.min(1, dt * 20);

    const aheadY = getRoadHeightY(state.z - 2.5);
    const targetPitch = Math.atan2(aheadY - roadY, 2.5);
    currentSlopePitch += (targetPitch - currentSlopePitch) * Math.min(1, dt * 10);
    currentSlopeRoll += (0 - currentSlopeRoll) * Math.min(1, dt * 10);

    state.distance += Math.abs(state.speed) * dt;
    state.elapsedTime += dt;

    carGroup.position.set(state.x, state.y, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = currentSlopeRoll - state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.035;
    carGroup.rotation.x = currentSlopePitch + (state.brake * 0.015) - (state.throttle * 0.01);

    wheelSpinGroup.rotation.z = state.steerVisual * 2.2;

    if (rpmArrowNode) {
      const rpmNorm = Math.min(Math.max((state.rpm - 800) / 6400, 0), 1);
      rpmArrowNode.rotation.z = -rpmNorm * 3.8;
    }

    if (state.snowHeavy) {
      const updateSnowLayer = (layer, fallSpeed, speedMult, maxZ) => {
        if (!layer.visible) return;
        const posAttr = layer.geometry.attributes.position;
        const count = posAttr.count;
        for (let i = 0; i < count; i++) {
          let sy = posAttr.getY(i) - dt * fallSpeed;
          let sz = posAttr.getZ(i) + (Math.max(state.speed, 0) * speedMult + 3.5) * dt;
          if (sy < 0.2) sy = 11;
          if (sz > 3) sz = -maxZ;
          posAttr.setY(i, sy);
          posAttr.setZ(i, sz);
        }
        posAttr.needsUpdate = true;
        layer.position.set(state.x, state.y, state.z);
        layer.rotation.y = state.heading;
      };
      updateSnowLayer(snowNear, 4.8, 0.85, 28);
      updateSnowLayer(snowFar, 3.2, 0.55, 58);
    }

    const roadShake = (Math.abs(state.speed) / maxRoadSpeed) * 0.003 * Math.sin(state.elapsedTime * 48);
    const snowShake = state.snowDepth * (Math.abs(state.speed) / 10) * 0.012 * Math.sin(state.elapsedTime * 34);
    camLocalOffset.set(state.seatX, state.seatY + roadShake + snowShake, state.seatZ);
    camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
    camera.position.set(state.x + camWorldPos.x, state.y + camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.32;
    camera.rotation.x = state.camPitch + currentSlopePitch * 0.85;
    camera.rotation.z = currentSlopeRoll * 0.75 - state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.025;

    // Обновляем инфо-табло сверху: АЗС, сугроб или расстояние до следующей заправки
    const pnBox = document.getElementById('pacenoteBox');
    const pnDir = document.getElementById('pacenoteDir');
    const pnSpd = document.getElementById('pacenoteSpeed');
    if (pnBox && pnDir && pnSpd) {
      pnBox.classList.toggle('snowdrift', state.snowDepth > 0.25);

      const nextStationChunk = Math.max(10, Math.ceil((-state.z) / 800) * 10);
      const nextStationZ = -(nextStationChunk + 0.5) * CHUNK_LEN;
      const distToGas = Math.max(0, Math.round(state.z - nextStationZ));

      if (inStationZone) {
        pnDir.textContent = '⛽ АЗС -34° (Площадка)';
        pnSpd.textContent = 'АИ-100 • Кафе';
      } else if (state.snowDepth > 0.25) {
        pnDir.textContent = 'Снежная обочина';
        pnSpd.textContent = 'Вернись в колею';
      } else if (state.gear === 'R') {
        pnDir.textContent = 'Задний ход (R)';
        pnSpd.textContent = 'Осторожно сзади';
      } else if (distToGas < 250 && distToGas > 0) {
        const sideLabel = (nextStationChunk / 10) % 2 === 1 ? 'справа' : 'слева';
        pnDir.textContent = `⛽ АЗС через ${distToGas} м`;
        pnSpd.textContent = `Съезд ${sideLabel}`;
      } else {
        pnDir.textContent = 'Трасса -34° Север';
        pnSpd.textContent = `АЗС: ${distToGas} м`;
      }
    }
  }

  // --- ГЛАВНЫЙ ЦИКЛ РЕНДЕРА ---
  let lastTime = performance.now();
  let frameCount = 0;
  let fpsTimer = 0;

  const distEl = document.getElementById('distVal');
  const timeEl = document.getElementById('timeVal');
  const speedEl = document.getElementById('speedVal');
  const gearEl = document.getElementById('gearVal');
  const fpsEl = document.getElementById('fpsVal');

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = (sec % 60).toFixed(2).padStart(5, '0');
    return `${m}:${s}`;
  }

  applyGraphicsPreset(state.gfx);
  applyAtmosphere();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      if (state.showFps && fpsEl) {
        fpsEl.textContent = `${Math.round(frameCount / fpsTimer)} FPS`;
      }
      frameCount = 0;
      fpsTimer = 0;
    }

    if (!state.paused) {
      updatePhysics(dt);
      if (speedEl) speedEl.textContent = Math.round(Math.abs(state.speed) * 3.6);
      if (gearEl) {
        gearEl.textContent = state.gear === 'R' ? 'R' : state.gear;
        gearEl.style.color = state.gear === 'R' ? '#f87171' : '#38bdf8';
      }
      if (distEl) distEl.textContent = (state.distance / 1000).toFixed(2);
      if (timeEl) timeEl.textContent = formatTime(state.elapsedTime);
    }

    updateAudio();
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
