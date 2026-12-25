/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 S (W213) EDITION
   Полный кокпит AMG, живые 3D-руки на руле и гидроручнике, MBUX Widescreen,
   оптимизация 60 FPS (InstancedMesh), звук 4.0L V8 Biturbo с отстрелами.
   ========================================================================== */

(() => {
  'use strict';

  // --- НАСТРОЙКИ ---
  const state = {
    started: false,
    paused: true,
    isNight: false,
    snowHeavy: true,
    camMode: 0, // 0: кокпит (глаза водителя), 1: ближе к рулю, 2: капот
    gfx: 'high',
    ambientColor: 0x00f0ff,
    mirrorEnabled: true,
    soundEnabled: true,

    // Физика авто (Mercedes-AMG E63 S 4MATIC+ Drift Mode)
    speed: 0,          // м/с
    steer: 0,          // -1 .. 1
    steerVisual: 0,    // плавный угол руля
    driftAngle: 0,     // угол заноса
    angVel: 0,
    x: 0,
    z: 0,
    heading: 0,
    rpm: 950,
    gear: 1,
    throttle: 0,
    brake: 0,
    handbrake: 0,
    handbrakeAnim: 0,  // 0 = рука на руле, 1 = рука тянет гидроручник
    distance: 0,
    elapsedTime: 0,
    wiperAngle: 0,
    backfireTimer: 0,
    bumpOffset: 0
  };

  const controls = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    handbrake: false
  };

  // --- THREE.JS БАЗА ---
  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false, // Выключаем MSAA на Retina для стабильных 60 FPS
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;

  const scene = new THREE.Scene();
  const fogColorDay = new THREE.Color(0xd7e3ee);
  const fogColorNight = new THREE.Color(0x060b14);
  scene.background = fogColorDay.clone();
  scene.fog = new THREE.FogExp2(0xd7e3ee, 0.0085);

  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.08, 260);

  // --- ПРОЦЕДУРНЫЕ PBR-ТЕКСТУРЫ ---
  function createLeatherTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.22)';
      ctx.fillRect(x, y, 2, 2);
    }
    // Красная прострочка AMG по краю
    ctx.strokeStyle = '#d91e36';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.strokeRect(8, 8, 240, 240);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function createCarbonTexture() {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#111317';
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 8) {
      for (let x = 0; x < 128; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1d2129' : '#0b0d10';
        ctx.fillRect(x, y, 4, 4);
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#272c36' : '#14171d';
        ctx.fillRect(x + 4, y + 4, 4, 4);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 3);
    return tex;
  }

  function createSnowRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e7eff6';
    ctx.fillRect(0, 0, 512, 512);

    // Снежная зернистость
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,255,0.5)' : 'rgba(175,195,215,0.35)';
      ctx.fillRect(x, y, 3, 3);
    }

    // Накатанные колеи от раллийных шин
    const drawRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 42, 0, cx + 42, 0);
      grad.addColorStop(0, 'rgba(180,200,220,0)');
      grad.addColorStop(0.3, 'rgba(155,180,208,0.48)');
      grad.addColorStop(0.5, 'rgba(135,165,198,0.62)');
      grad.addColorStop(0.7, 'rgba(155,180,208,0.48)');
      grad.addColorStop(1, 'rgba(180,200,220,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 42, 0, 84, 512);
    };
    drawRut(175);
    drawRut(337);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 28);
    return tex;
  }

  const leatherTex = createLeatherTexture();
  const carbonTex = createCarbonTexture();
  const roadTex = createSnowRoadTexture();

  // --- ОСВЕЩЕНИЕ ---
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8aa4be, 1.05);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff8ee, 0.95);
  dirLight.position.set(25, 45, 20);
  scene.add(dirLight);

  // Фары автомобиля (Multibeam LED)
  const headlightLeft = new THREE.SpotLight(0xdbeafe, 0, 95, Math.PI / 5.2, 0.45, 1.1);
  const headlightRight = new THREE.SpotLight(0xdbeafe, 0, 95, Math.PI / 5.2, 0.45, 1.1);
  headlightLeft.position.set(-0.68, 0.72, -1.7);
  headlightRight.position.set(0.68, 0.72, -1.7);
  headlightLeft.target.position.set(-0.8, 0.1, -24);
  headlightRight.target.position.set(0.8, 0.1, -24);

  // --- ГЕНЕРАЦИЯ ТРАССЫ И ОКРУЖЕНИЯ (ОПТИМИЗИРОВАНО ДЛЯ 60 FPS) ---
  const ROAD_SEGMENTS = 360;
  const SEG_LEN = 3.5;
  const roadPoints = [];

  function getRoadX(z) {
    // Плавная техничная раллийная трасса со связками поворотов
    const d = -z;
    return (
      Math.sin(d * 0.011) * 18 +
      Math.sin(d * 0.027) * 9.5 +
      Math.cos(d * 0.0045) * 24
    );
  }

  // Строим полотно дороги и сугробы одним единым мешем (минимум draw calls!)
  const roadGeo = new THREE.BufferGeometry();
  const vertices = [];
  const uvs = [];
  const colors = [];

  const halfRoad = 5.4;
  const halfBank = 26.0;

  for (let i = 0; i <= ROAD_SEGMENTS; i++) {
    const z = -i * SEG_LEN;
    const cx = getRoadX(z);
    roadPoints.push({ x: cx, z });

    // 4 вершины на срез: левый сугроб, левый край дороги, правый край дороги, правый сугроб
    const row = [
      { x: cx - halfBank, y: 0.55, u: 0, c: [0.88, 0.93, 0.98] },
      { x: cx - halfRoad, y: 0.0,  u: 0.18, c: [0.95, 0.98, 1.0] },
      { x: cx + halfRoad, y: 0.0,  u: 0.82, c: [0.95, 0.98, 1.0] },
      { x: cx + halfBank, y: 0.55, u: 1, c: [0.88, 0.93, 0.98] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i * 0.35);
      colors.push(p.c[0], p.c[1], p.c[2]);
    }
  }

  const indices = [];
  for (let i = 0; i < ROAD_SEGMENTS; i++) {
    const r0 = i * 4;
    const r1 = (i + 1) * 4;
    for (let j = 0; j < 3; j++) {
      indices.push(r0 + j, r1 + j, r0 + j + 1);
      indices.push(r0 + j + 1, r1 + j, r1 + j + 1);
    }
  }

  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  roadGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  roadGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  roadGeo.setIndex(indices);
  roadGeo.computeVertexNormals();

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    vertexColors: true,
    roughness: 0.78,
    metalness: 0.04
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);

  // --- ЗАСНЕЖЕННЫЕ ЁЛКИ ЧЕРЕЗ INSTANCEDMESH (60 FPS НА IPHONE!) ---
  const TREE_COUNT = 520;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.6, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3b2618 });
  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, TREE_COUNT);

  const crownGeo1 = new THREE.ConeGeometry(1.75, 3.4, 7);
  const crownMat1 = new THREE.MeshLambertMaterial({ color: 0x183c28 });
  const crownsInst1 = new THREE.InstancedMesh(crownGeo1, crownMat1, TREE_COUNT);

  const crownGeo2 = new THREE.ConeGeometry(1.3, 2.8, 7);
  const crownMat2 = new THREE.MeshLambertMaterial({ color: 0x214e34 });
  const crownsInst2 = new THREE.InstancedMesh(crownGeo2, crownMat2, TREE_COUNT);

  // Снежные шапки на ветках
  const snowCapGeo = new THREE.ConeGeometry(1.05, 1.4, 7);
  const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xeaf2f8 });
  const snowCapInst = new THREE.InstancedMesh(snowCapGeo, snowCapMat, TREE_COUNT);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < TREE_COUNT; i++) {
    const z = -10 - (i / TREE_COUNT) * (ROAD_SEGMENTS * SEG_LEN - 20);
    const roadCenter = getRoadX(z);
    const side = i % 2 === 0 ? -1 : 1;
    const distFromRoad = 7.2 + Math.random() * 19;
    const x = roadCenter + side * distFromRoad;
    const s = 0.8 + Math.random() * 0.75;

    dummy.position.set(x, 0.8 * s, z);
    dummy.scale.set(s, s, s);
    dummy.rotation.y = Math.random() * Math.PI * 2;
    dummy.updateMatrix();
    trunksInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 2.7 * s, z);
    dummy.updateMatrix();
    crownsInst1.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 4.4 * s, z);
    dummy.updateMatrix();
    crownsInst2.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 5.25 * s, z);
    dummy.updateMatrix();
    snowCapInst.setMatrixAt(i, dummy.matrix);
  }
  scene.add(trunksInst, crownsInst1, crownsInst2, snowCapInst);

  // --- СНЕГОПАД (ЧАСТИЦЫ) ---
  const SNOW_COUNT = 650;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 32;
    snowPos[i * 3 + 1] = Math.random() * 14;
    snowPos[i * 3 + 2] = -Math.random() * 45;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.14,
    transparent: true,
    opacity: 0.85
  });
  const snowParticles = new THREE.Points(snowGeo, snowMat);
  scene.add(snowParticles);
  // --- САЛОН MERCEDES-AMG E63 S (W213) И ЖИВЫЕ 3D-РУКИ ---
  const carGroup = new THREE.Group();
  scene.add(carGroup);
  carGroup.add(headlightLeft, headlightLeft.target, headlightRight, headlightRight.target);

  // Материалы салона E63
  const leatherMat = new THREE.MeshStandardMaterial({
    map: leatherTex,
    roughness: 0.62,
    metalness: 0.08
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    map: carbonTex,
    roughness: 0.32,
    metalness: 0.35
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    roughness: 0.22,
    metalness: 0.88
  });
  const pianoBlackMat = new THREE.MeshStandardMaterial({
    color: 0x090b0f,
    roughness: 0.14,
    metalness: 0.4
  });
  const ambientMat = new THREE.MeshBasicMaterial({
    color: state.ambientColor
  });

  // Капот Mercedes-AMG с фирменными выштамповками (Powerdomes)
  const hoodGeo = new THREE.BoxGeometry(1.56, 0.08, 1.35);
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0x1b2028, // Obsidian Black Metallic
    roughness: 0.24,
    metalness: 0.72
  });
  const hoodMesh = new THREE.Mesh(hoodGeo, hoodMat);
  hoodMesh.position.set(0, 0.76, -1.45);
  hoodMesh.rotation.x = 0.06;
  carGroup.add(hoodMesh);

  // Ребра жесткости на капоте AMG
  const domeGeo = new THREE.BoxGeometry(0.22, 0.035, 1.15);
  const domeL = new THREE.Mesh(domeGeo, hoodMat);
  domeL.position.set(-0.34, 0.805, -1.42);
  domeL.rotation.x = 0.06;
  const domeR = domeL.clone();
  domeR.position.x = 0.34;
  carGroup.add(domeL, domeR);

  // Передние стойки крыши и потолок
  const pillarGeo = new THREE.CylinderGeometry(0.038, 0.048, 0.82, 8);
  const pillarL = new THREE.Mesh(pillarGeo, leatherMat);
  pillarL.position.set(-0.68, 1.16, -0.66);
  pillarL.rotation.set(0.56, 0, -0.16);
  const pillarR = new THREE.Mesh(pillarGeo, leatherMat);
  pillarR.position.set(0.68, 1.16, -0.66);
  pillarR.rotation.set(0.56, 0, 0.16);
  carGroup.add(pillarL, pillarR);

  const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.07, 0.28), leatherMat);
  roofHeader.position.set(0, 1.49, -0.36);
  carGroup.add(roofHeader);

  // Верхняя кожаная панель торпедо E63 с козырьком
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.56), leatherMat);
  dashTop.position.set(0, 0.82, -0.78);
  carGroup.add(dashTop);

  // Изогнутая карбоновая вставка торпедо (фирменная волна W213)
  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.15, 0.44), carbonMat);
  dashTrim.position.set(0, 0.69, -0.66);
  carGroup.add(dashTrim);

  // Светодиодная лента Ambient Light вдоль всей торпедо и консоли
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.012, 0.015), ambientMat);
  ambientStrip.position.set(0, 0.765, -0.44);
  carGroup.add(ambientStrip);

  // --- ДВОЙНОЙ ШИРОКОФОРМАТНЫЙ ДИСПЛЕЙ MBUX WIDESCREEN COCKPIT ---
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 1024;
  screenCanvas.height = 256;
  const sCtx = screenCanvas.getContext('2d');
  const screenTex = new THREE.CanvasTexture(screenCanvas);

  const mbuxFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.21, 0.025), pianoBlackMat);
  mbuxFrame.position.set(-0.08, 0.88, -0.56);
  mbuxFrame.rotation.x = -0.14;
  carGroup.add(mbuxFrame);

  const mbuxScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.83, 0.185),
    new THREE.MeshBasicMaterial({ map: screenTex })
  );
  mbuxScreen.position.set(-0.08, 0.88, -0.546);
  mbuxScreen.rotation.x = -0.14;
  carGroup.add(mbuxScreen);

  function updateMBUX() {
    sCtx.fillStyle = '#070a10';
    sCtx.fillRect(0, 0, 1024, 256);

    // Контурная рамка в цвет Ambient Light
    const hex = '#' + state.ambientColor.toString(16).padStart(6, '0');
    sCtx.strokeStyle = hex;
    sCtx.lineWidth = 4;
    sCtx.strokeRect(4, 4, 1016, 248);

    // Разделитель двух 12.3" экранов E63
    sCtx.fillStyle = '#141923';
    sCtx.fillRect(508, 0, 8, 256);

    // --- ЛЕВЫЙ ЭКРАН: ПРИБОРКА AMG SUPERSPORT ---
    const cx = 254, cy = 132, r = 96;
    // Шкала тахометра
    sCtx.beginPath();
    sCtx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
    sCtx.strokeStyle = '#262e3d';
    sCtx.lineWidth = 14;
    sCtx.stroke();

    const rpmNorm = Math.min(Math.max((state.rpm - 800) / 6400, 0), 1);
    sCtx.beginPath();
    sCtx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + rpmNorm * 1.5));
    sCtx.strokeStyle = rpmNorm > 0.85 ? '#ff2a4b' : hex;
    sCtx.lineWidth = 14;
    sCtx.stroke();

    // Передача в центре колодца
    sCtx.fillStyle = rpmNorm > 0.85 ? '#ff2a4b' : '#ffffff';
    sCtx.font = '900 68px -apple-system, sans-serif';
    sCtx.textAlign = 'center';
    sCtx.fillText(state.gear === -1 ? 'R' : String(state.gear), cx, cy + 20);

    sCtx.fillStyle = '#94a3b8';
    sCtx.font = '700 18px -apple-system, sans-serif';
    sCtx.fillText('AMG E63 S', cx, cy - 38);

    // Цифровая скорость слева
    const kmh = Math.round(Math.abs(state.speed) * 3.6);
    sCtx.fillStyle = '#ffffff';
    sCtx.font = '800 38px -apple-system, sans-serif';
    sCtx.fillText(String(kmh), 82, 134);
    sCtx.font = '600 16px -apple-system, sans-serif';
    sCtx.fillStyle = '#94a3b8';
    sCtx.fillText('км/ч', 82, 158);

    // Индикатор ручника (P) и температура
    sCtx.fillStyle = state.handbrake > 0.1 ? '#ff2a4b' : '#475569';
    sCtx.font = '900 26px -apple-system, sans-serif';
    sCtx.fillText('(P)', 430, 115);

    sCtx.fillStyle = '#38bdf8';
    sCtx.font = '700 20px -apple-system, sans-serif';
    sCtx.fillText('−34°C', 430, 156);

    // --- ПРАВЫЙ ЭКРАН: ТЕЛЕМЕТРИЯ AMG TRACK PACE ---
    sCtx.fillStyle = hex;
    sCtx.font = '800 22px -apple-system, sans-serif';
    sCtx.textAlign = 'left';
    sCtx.fillText('AMG DYNAMIC SELECT • DRIFT MODE', 540, 46);

    // Полоса газа / тормоза
    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(540, 74, 440, 22);
    sCtx.fillStyle = '#10b981';
    sCtx.fillRect(540, 74, 440 * state.throttle, 22);

    sCtx.fillStyle = '#1e293b';
    sCtx.fillRect(540, 108, 440, 22);
    sCtx.fillStyle = '#ef4444';
    sCtx.fillRect(540, 108, 440 * Math.max(state.brake, state.handbrake), 22);

    // Угол заноса
    const driftDeg = Math.round(Math.abs(state.driftAngle) * 57.3);
    sCtx.fillStyle = '#f8fafc';
    sCtx.font = '700 26px -apple-system, sans-serif';
    sCtx.fillText(`УГОЛ ЗАНОСА: ${driftDeg}°`, 540, 178);

    sCtx.fillStyle = '#94a3b8';
    sCtx.font = '600 18px -apple-system, sans-serif';
    sCtx.fillText('4MATIC+ REAR BIASED • V8 BITURBO 612 HP', 540, 214);

    screenTex.needsUpdate = true;
  }

  // --- КРУГЛЫЕ ДЕФЛЕКТОРЫ-ТУРБИНЫ E63 С ПОДСВЕТКОЙ ---
  function createTurbineVent(x, y, z) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.008, 10, 22), chromeMat);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.004, 8, 20), ambientMat);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.015, 14), pianoBlackMat);
    core.rotation.x = Math.PI / 2;
    g.add(ring, glow, core);
    g.position.set(x, y, z);
    return g;
  }

  // 4 центральных дефлектора + левый дефлектор E63
  carGroup.add(createTurbineVent(-0.63, 0.74, -0.45));
  carGroup.add(createTurbineVent(0.04, 0.72, -0.44));
  carGroup.add(createTurbineVent(0.15, 0.72, -0.44));
  carGroup.add(createTurbineVent(0.26, 0.72, -0.44));
  carGroup.add(createTurbineVent(0.37, 0.72, -0.44));

  // --- ЦЕНТРАЛЬНАЯ КОНСОЛЬ (ТОННЕЛЬ) И РАЛЛИЙНЫЙ ГИДРОРУЧНИК ---
  const consoleBase = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.36, 0.95), leatherMat);
  consoleBase.position.set(0.14, 0.44, -0.22);
  carGroup.add(consoleBase);

  const consoleTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.85), carbonMat);
  consoleTop.position.set(0.14, 0.625, -0.22);
  consoleTop.rotation.x = -0.12;
  carGroup.add(consoleTop);

  // Кнопка Start/Stop и шайба AMG Command
  const touchpad = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.015, 0.14), pianoBlackMat);
  touchpad.position.set(0.14, 0.642, -0.18);
  carGroup.add(touchpad);

  // РАЛЛИЙНЫЙ ГИДРОРУЧНИК НА ЦЕНТРАЛЬНОЙ КОНСОЛИ (справа от руля)
  const handbrakePivot = new THREE.Group();
  handbrakePivot.position.set(0.03, 0.63, -0.26); // Точка шарнира рычага
  carGroup.add(handbrakePivot);

  const hbBase = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.11), chromeMat);
  handbrakePivot.add(hbBase);

  const hbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.27, 10), chromeMat);
  hbShaft.position.set(0, 0.13, 0);
  hbShaft.rotation.x = -0.18; // В покое слегка наклонён вперёд
  handbrakePivot.add(hbShaft);

  // Мягкая рифлёная рукоятка гидроручника с красным торцом AMG
  const hbGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.018, 0.11, 12), leatherMat);
  hbGrip.position.set(0, 0.23, -0.02);
  hbGrip.rotation.x = -0.18;
  handbrakePivot.add(hbGrip);

  const hbCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.019, 0.015, 12),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  hbCap.position.set(0, 0.285, -0.03);
  hbCap.rotation.x = -0.18;
  handbrakePivot.add(hbCap);

  // --- СПОРТИВНЫЙ РУЛЬ MERCEDES-AMG PERFORMANCE ---
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(-0.34, 0.77, -0.43);
  wheelPivot.rotation.x = -0.34;
  carGroup.add(wheelPivot);

  // Обод руля (перфорированная кожа + карбон)
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.021, 14, 34), leatherMat);
  wheelPivot.add(wheelRim);

  // Красная нулевая метка AMG на 12 часов
  const topStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.022, 10, 12, 0.16),
    new THREE.MeshBasicMaterial({ color: 0xe11d48 })
  );
  topStripe.rotation.z = Math.PI / 2 - 0.08;
  wheelPivot.add(topStripe);

  // Подушка безопасности AMG с хромированной звездой Mercedes
  const airbag = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.036, 20), leatherMat);
  airbag.rotation.x = Math.PI / 2;
  airbag.position.z = 0.008;
  wheelPivot.add(airbag);

  const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.0035, 8, 24), chromeMat);
  starRing.position.z = 0.027;
  wheelPivot.add(starRing);

  for (let i = 0; i < 3; i++) {
    const ray = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.031, 0.004), chromeMat);
    const a = (i * Math.PI * 2) / 3;
    ray.position.set(Math.sin(a) * 0.015, Math.cos(a) * 0.015, 0.027);
    ray.rotation.z = -a;
    wheelPivot.add(ray);
  }

  // Сдвоенные спицы AMG и подрулевые лепестки
  const spokeL = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.024, 0.014), chromeMat);
  spokeL.position.set(-0.095, -0.01, 0);
  const spokeR = spokeL.clone();
  spokeR.position.x = 0.095;
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.095, 0.014), chromeMat);
  spokeB.position.set(0, -0.095, 0);
  wheelPivot.add(spokeL, spokeR, spokeB);

  const paddleL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.085, 0.008), chromeMat);
  paddleL.position.set(-0.115, 0.035, -0.022);
  const paddleR = paddleL.clone();
  paddleR.position.x = 0.115;
  wheelPivot.add(paddleL, paddleR);

  // --- ЖИВЫЕ 3D-РУКИ ВОДИТЕЛЯ (В ЧЁРНЫХ ГОНОЧНЫХ ПЕРЧАТКАХ AMG) ---
  const gloveMat = new THREE.MeshStandardMaterial({
    color: 0x121418,
    roughness: 0.75,
    metalness: 0.1
  });
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0x1c222d,
    roughness: 0.85
  });

  function createHandAssembly(isLeft) {
    const handRoot = new THREE.Group();

    // Кисть в гоночной перчатке, обхватывающая обод/рукоятку
    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.072, 0.036), gloveMat);
    handRoot.add(palm);

    // Красная строчка/накладка AMG на тыльной стороне перчатки
    const knucklePad = new THREE.Mesh(
      new THREE.BoxGeometry(0.046, 0.014, 0.038),
      new THREE.MeshBasicMaterial({ color: 0xd91e36 })
    );
    knucklePad.position.y = 0.012;
    handRoot.add(knucklePad);

    // Пальцы, обхватывающие обод руля
    for (let f = 0; f < 4; f++) {
      const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.042, 8), gloveMat);
      finger.rotation.x = Math.PI / 2;
      finger.position.set(isLeft ? 0.015 : -0.015, 0.024 - f * 0.016, -0.016);
      handRoot.add(finger);
    }

    // Предплечье (рукав), тянущееся от плеча водителя к кисти
    const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.36, 10), sleeveMat);
    forearm.position.set(isLeft ? -0.05 : 0.05, -0.15, 0.15);
    forearm.rotation.set(0.75, 0, isLeft ? -0.25 : 0.25);
    handRoot.add(forearm);

    return handRoot;
  }

  // Точки крепления рук на ободе руля (на 9 и 3 часа)
  const leftGripAnchor = new THREE.Object3D();
  leftGripAnchor.position.set(-0.162, 0.01, 0.012);
  wheelPivot.add(leftGripAnchor);

  const rightGripAnchor = new THREE.Object3D();
  rightGripAnchor.position.set(0.162, 0.01, 0.012);
  wheelPivot.add(rightGripAnchor);

  // Точка хвата на рукоятке гидроручника
  const handbrakeGripAnchor = new THREE.Object3D();
  handbrakeGripAnchor.position.set(0.015, 0.23, -0.01);
  handbrakePivot.add(handbrakeGripAnchor);

  const leftHand = createHandAssembly(true);
  const rightHand = createHandAssembly(false);
  carGroup.add(leftHand, rightHand);

  // --- ДВОРНИКИ НА ЛОБОВОМ СТЕКЛЕ ---
  const wiperPivotL = new THREE.Group();
  wiperPivotL.position.set(-0.42, 0.87, -0.82);
  const wiperBladeL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.014, 0.016), pianoBlackMat);
  wiperBladeL.position.set(0.24, 0.02, 0);
  wiperPivotL.add(wiperBladeL);

  const wiperPivotR = new THREE.Group();
  wiperPivotR.position.set(0.08, 0.87, -0.82);
  const wiperBladeR = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.014, 0.016), pianoBlackMat);
  wiperBladeR.position.set(0.23, 0.02, 0);
  wiperPivotR.add(wiperBladeR);
  carGroup.add(wiperPivotL, wiperPivotR);

  // --- САЛОННОЕ ЗЕРКАЛО ЗАДНЕГО ВИДА (С ОПТИМИЗИРОВАННЫМ RENDER TARGET) ---
  const mirrorRT = new THREE.WebGLRenderTarget(256, 96, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter
  });
  const mirrorCam = new THREE.PerspectiveCamera(58, 256 / 96, 0.5, 130);

  const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.078, 0.024), pianoBlackMat);
  mirrorHousing.position.set(0.06, 1.38, -0.44);
  mirrorHousing.rotation.set(-0.08, -0.18, 0);
  carGroup.add(mirrorHousing);

  const mirrorGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.272, 0.064),
    new THREE.MeshBasicMaterial({ map: mirrorRT.texture })
  );
  mirrorGlass.position.set(0.06, 1.38, -0.427);
  mirrorGlass.rotation.set(-0.08, -0.18, 0);
  // Зеркалим по горизонтали
  mirrorGlass.scale.x = -1;
  carGroup.add(mirrorGlass);

  // --- СИНТЕЗАТОР ЗВУКА MERCEDES-AMG 4.0 V8 BITURBO (WEB AUDIO API) ---
  let audioCtx = null;
  let engineOsc1 = null;
  let engineOsc2 = null;
  let turboOsc = null;
  let engineGain = null;
  let turboGain = null;

  function initAudio() {
    if (audioCtx || !state.soundEnabled) return;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    audioCtx = new AudioContext();

    engineGain = audioCtx.createGain();
    engineGain.gain.value = 0.0;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    // Глубокий рык V8 (два расстроенных осциллятора пилы/треугольника)
    engineOsc1 = audioCtx.createOscillator();
    engineOsc1.type = 'sawtooth';
    engineOsc1.frequency.value = 55;

    engineOsc2 = audioCtx.createOscillator();
    engineOsc2.type = 'triangle';
    engineOsc2.frequency.value = 27.5;

    engineOsc1.connect(filter);
    engineOsc2.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(audioCtx.destination);

    // Свист двух турбин Biturbo
    turboGain = audioCtx.createGain();
    turboGain.gain.value = 0.0;
    turboOsc = audioCtx.createOscillator();
    turboOsc.type = 'sine';
    turboOsc.frequency.value = 1800;
    turboOsc.connect(turboGain);
    turboGain.connect(audioCtx.destination);

    engineOsc1.start();
    engineOsc2.start();
    turboOsc.start();
  }

  function triggerBackfire() {
    if (!audioCtx || !state.soundEnabled) return;
    const now = audioCtx.currentTime;
    const bufSize = audioCtx.sampleRate * 0.14;
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.03));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf;

    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 190 + Math.random() * 140;

    const popGain = audioCtx.createGain();
    popGain.gain.setValueAtTime(0.35, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    noise.connect(bp);
    bp.connect(popGain);
    popGain.connect(audioCtx.destination);
    noise.start(now);
  }

  function updateAudio() {
    if (!audioCtx || !state.soundEnabled || state.paused) {
      if (engineGain) engineGain.gain.value = 0;
      if (turboGain) turboGain.gain.value = 0;
      return;
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const rpmNorm = (state.rpm - 800) / 6400;
    const baseFreq = 36 + rpmNorm * 135;
    engineOsc1.frequency.setTargetAtTime(baseFreq, audioCtx.currentTime, 0.04);
    engineOsc2.frequency.setTargetAtTime(baseFreq * 0.505, audioCtx.currentTime, 0.04);
    engineGain.gain.setTargetAtTime(0.08 + state.throttle * 0.11 + rpmNorm * 0.07, audioCtx.currentTime, 0.05);

    turboOsc.frequency.setTargetAtTime(1600 + rpmNorm * 2600, audioCtx.currentTime, 0.08);
    turboGain.gain.setTargetAtTime(state.throttle * rpmNorm * 0.025, audioCtx.currentTime, 0.08);
  }

  // --- УПРАВЛЕНИЕ (TOUCH / KEYBOARD) ---
  function bindHoldButton(id, key) {
    const el = document.getElementById(id);
    const setActive = (val) => {
      controls[key] = val;
      el.classList.toggle('active', val);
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

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') controls.left = true;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') controls.right = true;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') controls.gas = true;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') controls.brake = true;
    if (e.code === 'Space') controls.handbrake = true;
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') controls.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') controls.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') controls.gas = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') controls.brake = false;
    if (e.code === 'Space') controls.handbrake = false;
  });

  // Кнопки верхней панели и меню
  document.getElementById('btnDayNight').addEventListener('click', () => {
    state.isNight = !state.isNight;
    document.getElementById('btnDayNight').textContent = state.isNight ? '☀️' : '🌙';
    document.getElementById('modeLabel').textContent = state.isNight ? 'НОЧЬ' : 'ДЕНЬ';
    if (state.isNight) {
      scene.background = fogColorNight.clone();
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.013;
      hemiLight.intensity = 0.22;
      dirLight.intensity = 0.12;
      headlightLeft.intensity = 3.2;
      headlightRight.intensity = 3.2;
    } else {
      scene.background = fogColorDay.clone();
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0085;
      hemiLight.intensity = 1.05;
      dirLight.intensity = 0.95;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
    }
  });

  document.getElementById('btnWeather').addEventListener('click', () => {
    state.snowHeavy = !state.snowHeavy;
    snowParticles.visible = state.snowHeavy;
  });

  document.getElementById('btnCamera').addEventListener('click', () => {
    state.camMode = (state.camMode + 1) % 3;
  });

  const menuModal = document.getElementById('menuModal');
  document.getElementById('btnPause').addEventListener('click', () => {
    state.paused = true;
    menuModal.classList.remove('hidden');
  });

  document.getElementById('btnStart').addEventListener('click', () => {
    state.started = true;
    state.paused = false;
    menuModal.classList.add('hidden');
    initAudio();
  });

  // Переключатели настроек в меню
  function setupSegGroup(groupId, callback) {
    const group = document.getElementById(groupId);
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        callback(btn.dataset.val);
      });
    });
  }

  setupSegGroup('gfxGroup', (val) => {
    state.gfx = val;
    renderer.setPixelRatio(val === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2.5) : Math.min(window.devicePixelRatio || 1, 1.5));
  });

  setupSegGroup('ambientGroup', (val) => {
    const map = { cyan: 0x00f0ff, red: 0xff1e42, purple: 0xb829ff };
    state.ambientColor = map[val] || 0x00f0ff;
    ambientMat.color.setHex(state.ambientColor);
  });

  setupSegGroup('mirrorGroup', (val) => {
    state.mirrorEnabled = val === 'on';
    mirrorGlass.visible = state.mirrorEnabled;
  });

  setupSegGroup('soundGroup', (val) => {
    state.soundEnabled = val === 'on';
  });

  // --- ОБНОВЛЕНИЕ ФИЗИКИ, РУК И АНИМАЦИЙ ---
  const tmpVecA = new THREE.Vector3();
  const tmpVecB = new THREE.Vector3();
  const tmpQuatA = new THREE.Quaternion();
  const tmpQuatB = new THREE.Quaternion();

  function updatePhysics(dt) {
    const prevThrottle = state.throttle;
    state.throttle = controls.gas ? 1 : 0;
    state.brake = controls.brake ? 1 : 0;
    state.handbrake = controls.handbrake ? 1 : 0;

    // Отстрел выхлопа AMG при резком сбросе газа на высоких оборотах
    if (prevThrottle > 0.7 && state.throttle === 0 && state.rpm > 4300) {
      triggerBackfire();
    }

    // Плавный поворот руля (до 240 градусов в каждую сторону)
    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 11);
    state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 14);

    // Разгон, торможение и зимнее скольжение E63 S (макс. ~225 км/ч)
    const maxSpeed = 62.5;
    const accel = 21.5 * state.throttle;
    const braking = 34.0 * state.brake;
    const hbDrag = 14.0 * state.handbrake;
    const rollingDrag = 0.22 * state.speed + 1.2;

    state.speed += (accel - braking - hbDrag - rollingDrag) * dt;
    if (state.speed < 0) state.speed = 0;
    if (state.speed > maxSpeed) state.speed = maxSpeed;

    // Автоматическая 9-ступенчатая коробка AMG SPEEDSHIFT MCT
    const kmh = state.speed * 3.6;
    const gearThresholds = [0, 48, 82, 118, 152, 185, 215, 250];
    let g = 1;
    for (let i = 1; i < gearThresholds.length; i++) {
      if (kmh > gearThresholds[i]) g = i + 1;
    }
    state.gear = g;

    const gearMin = gearThresholds[g - 1] || 0;
    const gearMax = gearThresholds[g] || 250;
    const gearRatio = Math.min(Math.max((kmh - gearMin) / (gearMax - gearMin), 0), 1);
    const targetRpm = state.speed < 0.5
      ? 950 + state.throttle * 3400
      : 2100 + gearRatio * 4800 + state.handbrake * 900;
    state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);

    // Угловая скорость и физика заноса (Drift Mode)
    const speedFactor = Math.min(state.speed / 12, 1);
    const grip = state.handbrake > 0.1 ? 0.35 : 0.86;
    const turnRate = state.steer * (1.55 + state.handbrake * 0.95) * speedFactor;

    state.heading += turnRate * dt;
    // Занос (разница между направлением носа и вектором движения)
    const targetDrift = state.steer * (0.14 + state.handbrake * 0.42) * speedFactor;
    state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, dt * (state.handbrake > 0.1 ? 6.5 : 4.2));

    const moveAngle = state.heading - state.driftAngle * grip;
    state.x -= Math.sin(moveAngle) * state.speed * dt;
    state.z -= Math.cos(moveAngle) * state.speed * dt;
    state.distance += state.speed * dt;
    state.elapsedTime += dt;

    // Мягкий отбой от глубоких сугробов по краям трассы
    const roadCenter = getRoadX(state.z);
    const offset = state.x - roadCenter;
    if (Math.abs(offset) > 5.8) {
      const sign = Math.sign(offset);
      state.x = roadCenter + sign * 5.8;
      state.speed *= 0.96;
      state.heading += -sign * 0.6 * dt;
    }

    // Бесконечное зацикливание трассы вперёд
    if (state.z < -(ROAD_SEGMENTS - 75) * SEG_LEN) {
      state.z += (ROAD_SEGMENTS - 140) * SEG_LEN;
    }

    // Обновляем позицию и наклон кузова машины
    carGroup.position.set(state.x, 0, state.z);
    carGroup.rotation.y = state.heading;
    // Крен кузова в повороте и клевок при торможении
    carGroup.rotation.z = -state.steer * (state.speed / maxSpeed) * 0.045;
    carGroup.rotation.x = (state.brake * 0.018) - (state.throttle * 0.012);

    // --- АНИМАЦИЯ РУЛЯ, ГИДРОРУЧНИКА И 3D-РУК ВОДИТЕЛЯ ---
    // 1. Вращение руля AMG
    wheelPivot.rotation.z = state.steerVisual * 2.1;

    // 2. Плавный переход правой руки: 0 = на руле, 1 = тянет гидроручник
    const targetHbAnim = controls.handbrake ? 1 : 0;
    state.handbrakeAnim += (targetHbAnim - state.handbrakeAnim) * Math.min(1, dt * 15);

    // Ход рычага гидроручника на себя (наклон назад к водителю)
    handbrakePivot.rotation.x = state.handbrakeAnim * 0.48;

    carGroup.updateMatrixWorld(true);

    // Левая рука всегда держит руль на 9 часов и крутится вместе с ободом
    leftGripAnchor.getWorldPosition(tmpVecA);
    carGroup.worldToLocal(tmpVecA);
    leftHand.position.copy(tmpVecA);
    leftHand.rotation.set(-0.34, 0, state.steerVisual * 0.85);

    // Правая рука: интерполяция между ободом руля (3 часа) и рукояткой гидроручника
    rightGripAnchor.getWorldPosition(tmpVecA);
    carGroup.worldToLocal(tmpVecA);

    handbrakeGripAnchor.getWorldPosition(tmpVecB);
    carGroup.worldToLocal(tmpVecB);

    rightHand.position.lerpVectors(tmpVecA, tmpVecB, state.handbrakeAnim);
    // Дуга подъёма кисти, чтобы рука не проходила сквозь руль при перехвате
    rightHand.position.y += Math.sin(state.handbrakeAnim * Math.PI) * 0.045;
    rightHand.position.z += Math.sin(state.handbrakeAnim * Math.PI) * 0.04;

    // Поворот правой кисти: на руле -> вертикальный хват гидроручника
    rightHand.rotation.set(
      -0.34 * (1 - state.handbrakeAnim) + 0.25 * state.handbrakeAnim,
      -0.35 * state.handbrakeAnim,
      (state.steerVisual * 0.85) * (1 - state.handbrakeAnim) - 0.15 * state.handbrakeAnim
    );

    // Дворники
    state.wiperAngle += dt * 3.6;
    const wSwing = (Math.sin(state.wiperAngle) + 1) * 0.55;
    wiperPivotL.rotation.z = wSwing;
    wiperPivotR.rotation.z = wSwing;

    // Снегопад вокруг машины
    if (state.snowHeavy) {
      const posAttr = snowGeo.attributes.position;
      for (let i = 0; i < SNOW_COUNT; i++) {
        let sy = posAttr.getY(i) - dt * 5.2;
        let sz = posAttr.getZ(i) + (state.speed * 0.65 + 4) * dt;
        if (sy < 0) sy = 13;
        if (sz > 4) sz = -42;
        posAttr.setY(i, sy);
        posAttr.setZ(i, sz);
      }
      posAttr.needsUpdate = true;
      snowParticles.position.set(state.x, 0, state.z);
    }

    // Позиция камеры водителя
    const shake = (state.speed / maxSpeed) * 0.004 * Math.sin(state.elapsedTime * 48);
    if (state.camMode === 0) {
      // Стандартный вид из глаз водителя E63 (видно руль, MBUX и гидроручник)
      camera.position.set(state.x - 0.34, 1.15 + shake, state.z + 0.08);
      camera.rotation.set(-0.07, state.heading - state.driftAngle * 0.35, -state.steer * 0.02);
    } else if (state.camMode === 1) {
      // Чуть дальше назад — максимальный обзор кокпита и рук
      camera.position.set(state.x - 0.30, 1.18 + shake, state.z + 0.22);
      camera.rotation.set(-0.09, state.heading - state.driftAngle * 0.3, 0);
    } else {
      // Камера на капоте
      camera.position.set(state.x, 1.05 + shake, state.z - 0.95);
      camera.rotation.set(-0.03, state.heading - state.driftAngle * 0.25, 0);
    }

    // Штурманские подсказки (Pacenotes) по изгибу дороги впереди
    const lookAheadZ = state.z - 42;
    const curve = getRoadX(lookAheadZ) - getRoadX(state.z - 12);
    const pnBox = document.getElementById('pacenoteBox');
    const pnDir = document.getElementById('pacenoteDir');
    const pnSpd = document.getElementById('pacenoteSpeed');

    if (Math.abs(curve) < 3.2) {
      pnDir.textContent = 'Прямо';
      pnSpd.textContent = 'Полный газ';
      pnBox.classList.remove('danger');
    } else if (curve > 0) {
      pnDir.textContent = curve > 7.5 ? 'Круто вправо' : 'Вправо';
      pnSpd.textContent = curve > 7.5 ? '~ 85 км/ч' : '~ 135 км/ч';
      pnBox.classList.toggle('danger', curve > 7.5);
    } else {
      pnDir.textContent = curve < -7.5 ? 'Круто влево' : 'Влево';
      pnSpd.textContent = curve < -7.5 ? '~ 85 км/ч' : '~ 135 км/ч';
      pnBox.classList.toggle('danger', curve < -7.5);
    }
  }

  // --- ГЛАВНЫЙ ЦИКЛ РЕНДЕРА (60 FPS) ---
  let lastTime = performance.now();
  let frameCount = 0;
  let fpsTimer = 0;
  let mirrorFrameToggle = 0;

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

  function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    // Счётчик FPS
    frameCount++;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      fpsEl.textContent = `${Math.round(frameCount / fpsTimer)} FPS`;
      frameCount = 0;
      fpsTimer = 0;
    }

    if (!state.paused) {
      updatePhysics(dt);
      updateMBUX();
      updateAudio();

      distEl.textContent = `${Math.floor(state.distance)} м`;
      timeEl.textContent = formatTime(state.elapsedTime);
      speedEl.textContent = Math.round(state.speed * 3.6);
      gearEl.textContent = state.gear;
    }

    // Рендер живого салонного зеркала (через кадр для идеальных 60 FPS на iPhone)
    if (state.mirrorEnabled && state.camMode !== 2) {
      mirrorFrameToggle = (mirrorFrameToggle + 1) % 2;
      if (mirrorFrameToggle === 0) {
        mirrorCam.position.set(state.x, 1.38, state.z + 0.1);
        mirrorCam.rotation.set(0.03, state.heading + Math.PI, 0);
        carGroup.visible = false;
        renderer.setRenderTarget(mirrorRT);
        renderer.render(scene, mirrorCam);
        renderer.setRenderTarget(null);
        carGroup.visible = true;
      }
    }

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Первый рендер сцены под меню
  updatePhysics(0.016);
  updateMBUX();
  requestAnimationFrame(animate);
})();
