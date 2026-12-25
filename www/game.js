/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Реалистичная зимняя трасса: тёмно-серая накатанная колея, высокие
   белые сугробы по бокам, объёмные заснеженные ели, меню и рестарт.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v2';

  const defaultSettings = {
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    camFov: 66,
    camPitch: -0.10,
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
    isNight: false,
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
  renderer.toneMappingExposure = 1.04;

  const scene = new THREE.Scene();

  // --- МОРОЗНОЕ НЕБО И ЗИМНИЙ ТУМАН (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0, '#02050c');
      grad.addColorStop(0.55, '#081224');
      grad.addColorStop(1, '#112038');
    } else {
      grad.addColorStop(0, '#5a7ea3');
      grad.addColorStop(0.48, '#8daac7');
      grad.addColorStop(0.84, '#c2d4e6');
      grad.addColorStop(1, '#dce7f2');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 512;
      const y = 25 + Math.random() * 145;
      const w = 70 + Math.random() * 150;
      const h = 12 + Math.random() * 22;
      const g = ctx.createRadialGradient(x, y, 2, x, y, w * 0.5);
      g.addColorStop(0, isNight ? 'rgba(25,42,72,0.22)' : 'rgba(255,255,255,0.30)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 0.5, y - h, w, h * 2);
    }
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyDayTex;

  const fogColorDay = new THREE.Color(0xc8d8e8);
  const fogColorNight = new THREE.Color(0x060b14);
  scene.fog = new THREE.FogExp2(0xc8d8e8, 0.0085);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 260);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ ---
  const hemiLight = new THREE.HemisphereLight(0xf0f6fc, 0x2a3644, 1.15);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.3);
  dirLight.position.set(32, 46, 18);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xfff2e0, 0.65, 2.2);
  cabinLight.position.set(-0.20, 1.26, -0.35);

  const headlightLeft = new THREE.SpotLight(0xe0f2fe, 0, 140, Math.PI / 3.8, 0.42, 0.82);
  const headlightRight = new THREE.SpotLight(0xe0f2fe, 0, 140, Math.PI / 3.8, 0.42, 0.82);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-0.9, -0.2, -28);
  headlightRight.target.position.set(0.9, -0.2, -28);

  // --- ТЁМНО-СЕРАЯ НАКАТАННАЯ КОЛЕЯ И ЧИСТЫЕ БЕЛЫЕ СУГРОБЫ ---
  function createRallyRoadTextures() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    const bc = document.createElement('canvas');
    bc.width = 512; bc.height = 512;
    const bctx = bc.getContext('2d');

    // Сугробы по краям — чистый морозный белый снег с лёгкой синевой в тенях
    ctx.fillStyle = '#f8fbff';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#d8d8d8';
    bctx.fillRect(0, 0, 512, 512);

    // Тёмно-серое укатанное зимнее полотно дороги (u от 0.15 до 0.85 -> x от 76 до 436)
    const roadGrad = ctx.createLinearGradient(76, 0, 436, 0);
    roadGrad.addColorStop(0.0, '#c8d6e5');
    roadGrad.addColorStop(0.05, '#47525e');
    roadGrad.addColorStop(0.24, '#363f4a');
    roadGrad.addColorStop(0.50, '#5a6675'); // светлее в центре между колёсами (снежный гребень)
    roadGrad.addColorStop(0.76, '#363f4a');
    roadGrad.addColorStop(0.95, '#47525e');
    roadGrad.addColorStop(1.0, '#c8d6e5');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(76, 0, 360, 512);

    // Зерно утоптанного снега, льда и мелкого гравия/крошки
    for (let i = 0; i < 32000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const sz = 1.2 + Math.random() * 2.6;
      const isRoad = x > 78 && x < 434;
      const r = Math.random();

      if (isRoad) {
        if (r > 0.65) {
          ctx.fillStyle = 'rgba(210, 224, 240, 0.22)';
          bctx.fillStyle = 'rgba(240, 240, 240, 0.35)';
        } else {
          ctx.fillStyle = 'rgba(18, 22, 28, 0.45)';
          bctx.fillStyle = 'rgba(25, 25, 25, 0.42)';
        }
      } else {
        // Текстура пухлого снега на сугробах
        ctx.fillStyle = r > 0.5 ? 'rgba(255, 255, 255, 0.55)' : 'rgba(195, 212, 232, 0.35)';
        bctx.fillStyle = r > 0.5 ? 'rgba(255, 255, 255, 0.4)' : 'rgba(160, 160, 160, 0.4)';
      }
      ctx.fillRect(x, y, sz, sz);
      bctx.fillRect(x, y, sz, sz);
    }

    // Две глубокие тёмно-серые накатанно-ледяные колеи под колёса
    const drawDarkRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 54, 0, cx + 54, 0);
      grad.addColorStop(0.0, 'rgba(25, 30, 36, 0)');
      grad.addColorStop(0.22, 'rgba(24, 29, 36, 0.88)');
      grad.addColorStop(0.50, 'rgba(15, 19, 25, 0.98)');
      grad.addColorStop(0.78, 'rgba(24, 29, 36, 0.88)');
      grad.addColorStop(1.0, 'rgba(25, 30, 36, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 54, 0, 108, 512);

      const bgrad = bctx.createLinearGradient(cx - 54, 0, cx + 54, 0);
      bgrad.addColorStop(0, 'rgba(128, 128, 128, 0)');
      bgrad.addColorStop(0.5, 'rgba(12, 12, 12, 0.9)');
      bgrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
      bctx.fillStyle = bgrad;
      bctx.fillRect(cx - 54, 0, 108, 512);

      // Продольные полосы от шипов и протектора в колее
      for (let s = -36; s <= 36; s += 4) {
        ctx.fillStyle = Math.abs(s) % 8 === 0
          ? 'rgba(140, 158, 178, 0.22)'
          : 'rgba(8, 11, 15, 0.55)';
        ctx.fillRect(cx + s, 0, 1.8, 512);
      }
    };
    drawDarkRut(188);
    drawDarkRut(324);

    // Чёткая тёмно-серая кромка на стыке дороги и высоких белых сугробов
    ctx.fillStyle = 'rgba(28, 35, 44, 0.85)';
    ctx.fillRect(72, 0, 10, 512);
    ctx.fillRect(430, 0, 10, 512);

    const mapTex = new THREE.CanvasTexture(c);
    mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
    mapTex.repeat.set(1, 44);
    mapTex.anisotropy = 8;

    const bumpTex = new THREE.CanvasTexture(bc);
    bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1, 44);

    return { mapTex, bumpTex };
  }

  function createSnowflakeTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(240, 248, 255, 0.85)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const { mapTex: roadTex, bumpTex: roadBumpTex } = createRallyRoadTextures();
  const snowflakeTex = createSnowflakeTexture();

  // --- РЕЛЬЕФНАЯ КАРТА: ТЁМНО-СЕРАЯ КОЛЕЯ + ВЫСОКИЕ ОБЪЁМНЫЕ СУГРОБЫ ---
  const ROAD_SEGMENTS = 520;
  const SEG_LEN = 3.4;

  function getRoadX(z) {
    const d = -z;
    if (d < 35) return 0;
    const k = Math.min((d - 35) / 45, 1);
    return k * (
      Math.sin((d - 35) * 0.0115) * 19 +
      Math.sin((d - 35) * 0.025) * 10.0 +
      Math.cos((d - 35) * 0.0048) * 23
    );
  }

  function getRoadY(z) {
    const d = -z;
    if (d < 40) return 0;
    const k = Math.min((d - 40) / 50, 1);
    return k * (
      Math.sin((d - 40) * 0.015) * 1.5 +
      Math.cos((d - 40) * 0.032) * 0.65
    );
  }

  const roadGeo = new THREE.BufferGeometry();
  const vertices = [];
  const uvs = [];
  const colors = [];

  for (let i = 0; i <= ROAD_SEGMENTS; i++) {
    const z = 40 - i * SEG_LEN;
    const cx = getRoadX(z);
    const cy = getRoadY(z);

    // Волнистые гребни высоких сугробов вдоль трассы
    const crestL = 1.65 + Math.sin(i * 0.38) * 0.38 + Math.cos(i * 0.85) * 0.16;
    const crestR = 1.65 + Math.cos(i * 0.35) * 0.38 + Math.sin(i * 0.82) * 0.16;
    const waveL = Math.sin(i * 0.26) * 0.32;
    const waveR = Math.cos(i * 0.29) * 0.32;

    const row = [
      { x: cx - 48.0,          y: cy + 2.10,   u: 0.00, c: [0.85, 0.91, 0.98] },
      { x: cx - 8.2 + waveL,   y: cy + crestL, u: 0.09, c: [1.00, 1.00, 1.00] },
      { x: cx - 5.8 + waveL,   y: cy + 0.55,   u: 0.14, c: [0.96, 0.98, 1.00] },
      { x: cx - 5.0,           y: cy + 0.03,   u: 0.16, c: [0.82, 0.86, 0.90] },
      { x: cx - 1.65,          y: cy - 0.07,   u: 0.36, c: [0.74, 0.79, 0.85] },
      { x: cx,                 y: cy + 0.04,   u: 0.50, c: [0.88, 0.92, 0.96] },
      { x: cx + 1.65,          y: cy - 0.07,   u: 0.64, c: [0.74, 0.79, 0.85] },
      { x: cx + 5.0,           y: cy + 0.03,   u: 0.84, c: [0.82, 0.86, 0.90] },
      { x: cx + 5.8 + waveR,   y: cy + 0.55,   u: 0.86, c: [0.96, 0.98, 1.00] },
      { x: cx + 8.2 + waveR,   y: cy + crestR, u: 0.91, c: [1.00, 1.00, 1.00] },
      { x: cx + 48.0,          y: cy + 2.10,   u: 1.00, c: [0.85, 0.91, 0.98] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i * 0.42);
      colors.push(p.c[0], p.c[1], p.c[2]);
    }
  }

  const colsPerRow = 11;
  const indices = [];
  for (let i = 0; i < ROAD_SEGMENTS; i++) {
    const r0 = i * colsPerRow;
    const r1 = (i + 1) * colsPerRow;
    for (let j = 0; j < colsPerRow - 1; j++) {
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
    bumpMap: roadBumpTex,
    bumpScale: 0.06,
    vertexColors: true,
    roughness: 0.62,
    metalness: 0.08
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);

  // --- НАСТОЯЩИЕ ОБЪЁМНЫЕ ТАЁЖНЫЕ ЕЛИ (3D-ЛАПЫ, КОРА, СНЕЖНЫЕ ШАПКИ) ---
  function createNeedleTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    // Центральная ветка
    ctx.strokeStyle = '#1b1109';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 250);
    ctx.lineTo(128, 12);
    ctx.stroke();

    // Густые веточки с иголками и снегом на концах
    for (let y = 240; y > 16; y -= 5) {
      const t = (240 - y) / 224;
      const span = (1 - t * 0.78) * 116;

      [-1, 1].forEach((side) => {
        const ex = 128 + side * span * (0.75 + Math.random() * 0.25);
        const ey = y - 14 - Math.random() * 8;

        ctx.strokeStyle = Math.random() > 0.45 ? '#0b2215' : '#133522';
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(128, y);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        // Мелкие хвоинки
        for (let k = 0.25; k <= 0.95; k += 0.14) {
          const nx = 128 + (ex - 128) * k;
          const ny = y + (ey - y) * k;
          ctx.strokeStyle = '#174029';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + side * 8, ny - 10);
          ctx.stroke();
        }

        // Снежная шапка сверху ветки
        if (Math.random() > 0.25) {
          ctx.strokeStyle = '#eef5fc';
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(128 + side * span * 0.25, y - 4);
          ctx.lineTo(ex, ey - 2);
          ctx.stroke();
        }
      });
    }
    return new THREE.CanvasTexture(c);
  }

  function createRealisticSpruceGeometry() {
    const mergedPos = [];
    const mergedNorm = [];
    const mergedUv = [];
    const mergedIdx = [];
    let vertexOffset = 0;

    function addPart(geom) {
      const g = geom.index ? geom.toNonIndexed() : geom;
      const pos = g.attributes.position.array;
      const norm = g.attributes.normal.array;
      const uv = g.attributes.uv.array;
      for (let i = 0; i < pos.length; i++) mergedPos.push(pos[i]);
      for (let i = 0; i < norm.length; i++) mergedNorm.push(norm[i]);
      for (let i = 0; i < uv.length; i++) mergedUv.push(uv[i]);
      const count = pos.length / 3;
      for (let i = 0; i < count; i++) mergedIdx.push(vertexOffset + i);
      vertexOffset += count;
    }

    // 11 ярусов объёмных свисающих еловых лап по кругу
    const tiers = 11;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const y = 1.1 + frac * 7.8;
      const branchLen = (1 - frac * 0.82) * 2.55 + 0.35;
      const branchWidth = branchLen * 0.88;
      const branchesInTier = t > 8 ? 5 : 7;

      for (let b = 0; b < branchesInTier; b++) {
        const angle = (b / branchesInTier) * Math.PI * 2 + t * 0.65;
        const branchPlane = new THREE.PlaneGeometry(branchWidth, branchLen, 2, 2);

        // Изгибаем лапу вниз под тяжестью снега
        const pAttr = branchPlane.attributes.position;
        for (let vi = 0; vi < pAttr.count; vi++) {
          const px = pAttr.getX(vi);
          const py = pAttr.getY(vi);
          const along = (py + branchLen * 0.5) / branchLen; // 0 у ствола, 1 на кончике
          const droop = -Math.pow(along, 1.7) * 0.55 - Math.abs(px) * 0.14;
          pAttr.setZ(vi, droop);
        }
        branchPlane.computeVertexNormals();

        // Ориентируем ветку от ствола наружу
        branchPlane.rotateX(-Math.PI / 2 + 0.18);
        branchPlane.translate(0, 0, branchLen * 0.45);
        branchPlane.rotateY(angle);
        branchPlane.translate(0, y, 0);

        addPart(branchPlane);
      }
    }

    // Острая макушка ели
    for (let m = 0; m < 3; m++) {
      const topPlane = new THREE.PlaneGeometry(0.9, 1.8);
      topPlane.translate(0, 9.1, 0);
      topPlane.rotateY((m * Math.PI) / 3);
      addPart(topPlane);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNorm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(mergedUv, 2));
    geo.setIndex(mergedIdx);
    return geo;
  }

  // --- РАЛЛИЙНЫЕ ВЕШКИ ПО КРАЯМ ТРАССЫ ---
  const MARKER_COUNT = 140;
  const markerPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6),
    new THREE.MeshBasicMaterial({ color: 0xff5500 }),
    MARKER_COUNT
  );
  const markerReflInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.24, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MARKER_COUNT
  );

  // --- ГУСТОЙ ТАЁЖНЫЙ ЕЛЬНИК ПО ОБЕ СТОРОНЫ ОТ СУГРОБОВ ---
  const SPRUCE_COUNT = 640;
  const TOTAL_TRACK_LEN = ROAD_SEGMENTS * SEG_LEN;

  const trunkGeo = new THREE.CylinderGeometry(0.06, 0.22, 8.8, 6);
  trunkGeo.translate(0, 4.4, 0);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x26170e });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, SPRUCE_COUNT);

  const spruceGeo = createRealisticSpruceGeometry();
  const spruceMat = new THREE.MeshLambertMaterial({
    map: createNeedleTexture(),
    alphaTest: 0.38,
    side: THREE.DoubleSide
  });
  const spruceInst = new THREE.InstancedMesh(spruceGeo, spruceMat, SPRUCE_COUNT);

  const dummy = new THREE.Object3D();

  for (let i = 0; i < MARKER_COUNT; i++) {
    const z = 25 - i * 12.2;
    const cx = getRoadX(z);
    const cy = getRoadY(z);
    const side = i % 2 === 0 ? -1 : 1;
    const x = cx + side * 6.05;
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, cy + 0.9, z);
    dummy.updateMatrix();
    markerPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, cy + 1.42, z);
    dummy.updateMatrix();
    markerReflInst.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < SPRUCE_COUNT; i++) {
    const z = 30 - (i / SPRUCE_COUNT) * (TOTAL_TRACK_LEN - 20);
    const cx = getRoadX(z);
    const cy = getRoadY(z);
    const side = i % 2 === 0 ? -1 : 1;
    const dist = 9.2 + Math.pow(Math.random(), 1.25) * 28;
    const s = 0.72 + Math.random() * 0.95;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.position.set(cx + side * dist, cy + 1.45, z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    spruceInst.setMatrixAt(i, dummy.matrix);
  }

  scene.add(markerPoleInst, markerReflInst, trunkInst, spruceInst);
  // --- ОБЪЁМНЫЙ ЗИМНИЙ СНЕГОПАД ---
  function createSnowLayer(count, size, areaX, areaZ) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * areaX;
      pos[i * 3 + 1] = Math.random() * 12;
      pos[i * 3 + 2] = -Math.random() * areaZ + 4;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xffffff,
      map: snowflakeTex,
      size,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    return new THREE.Points(geo, mat);
  }

  const snowNear = createSnowLayer(750, 0.2, 24, 32);
  const snowFar = createSnowLayer(950, 0.34, 48, 65);
  scene.add(snowNear, snowFar);

  // --- КОНТЕЙНЕР АВТОМОБИЛЯ И ЗАГРУЗКА MERCEDES-AMG E63 ---
  const carGroup = new THREE.Group();
  scene.add(carGroup);
  carGroup.add(cabinLight, headlightLeft, headlightLeft.target, headlightRight, headlightRight.target);

  const modelStatusEl = document.getElementById('modelStatus');
  const btnStartEl = document.getElementById('btnStart');
  const loader = new THREE.GLTFLoader();

  let e63Model = null;
  let rpmArrowNode = null;

  const wheelColumnPivot = new THREE.Group();
  const wheelSpinGroup = new THREE.Group();
  wheelColumnPivot.add(wheelSpinGroup);
  carGroup.add(wheelColumnPivot);

  const wheelCenter = new THREE.Vector3(-0.37, 0.84, -0.52);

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
          !n.includes('col') && !n.includes('column') && !n.includes('rack')
        ) {
          obj.traverse((child) => {
            if (child.isMesh && !steeringCandidates.includes(child)) {
              steeringCandidates.push(child);
            }
          });
        }

        if (!rpmArrowNode && n.includes('arrow_rpm')) {
          rpmArrowNode = obj;
        }
      });

      if (steeringCandidates.length > 0) {
        let mainRimMesh = steeringCandidates[0];
        let maxVol = 0;
        steeringCandidates.forEach((m) => {
          const b = new THREE.Box3().setFromObject(m);
          const s = new THREE.Vector3();
          b.getSize(s);
          const vol = s.x * s.y * s.z;
          if (vol > maxVol) {
            maxVol = vol;
            mainRimMesh = m;
          }
        });

        const rimBox = new THREE.Box3().setFromObject(mainRimMesh);
        const rimCenterWorld = new THREE.Vector3();
        rimBox.getCenter(rimCenterWorld);
        carGroup.worldToLocal(rimCenterWorld);
        wheelCenter.copy(rimCenterWorld);

        wheelColumnPivot.position.copy(wheelCenter);
        wheelColumnPivot.rotation.set(-0.42, 0, 0);
        carGroup.updateMatrixWorld(true);

        steeringCandidates.forEach((mesh) => {
          wheelSpinGroup.attach(mesh);
        });
      }

      state.e63Loaded = true;
      if (modelStatusEl) {
        modelStatusEl.style.color = '#34d399';
        modelStatusEl.textContent = 'Mercedes-AMG E63 готов';
      }
    },
    () => {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#f87171';
        modelStatusEl.textContent = 'Ошибка: файл e63.glb не найден';
      }
    }
  );

  // --- СИНТЕЗАТОР ЗВУКА V8 BITURBO ---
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

  document.addEventListener('touchstart', initAudio, { once: true });
  document.addEventListener('mousedown', initAudio, { once: true });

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
    const load = Math.max(state.throttle, state.gear === 'R' ? 0.65 : 0);
    engineGain.gain.setTargetAtTime(0.08 + load * 0.11 + rpmNorm * 0.07, audioCtx.currentTime, 0.05);

    turboOsc.frequency.setTargetAtTime(1600 + rpmNorm * 2600, audioCtx.currentTime, 0.08);
    turboGain.gain.setTargetAtTime(state.throttle * rpmNorm * 0.025, audioCtx.currentTime, 0.08);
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
      camera.far = 140;
      snowNear.visible = false;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'med') {
      renderer.setPixelRatio(1.1);
      camera.far = 190;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = false;
    } else if (preset === 'high') {
      renderer.setPixelRatio(Math.min(dpr, 1.75));
      camera.far = 260;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'max') {
      renderer.setPixelRatio(Math.min(dpr, 2.25));
      camera.far = 320;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'ultra') {
      renderer.setPixelRatio(Math.min(dpr, 3.0));
      camera.far = 400;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    }
    camera.updateProjectionMatrix();
  }

  document.getElementById('btnDayNight').addEventListener('click', () => {
    state.isNight = !state.isNight;
    document.getElementById('btnDayNight').textContent = state.isNight ? '☀️' : '🌙';
    document.getElementById('modeLabel').textContent = state.isNight ? 'НОЧЬ' : 'ДЕНЬ';
    if (state.isNight) {
      scene.background = skyNightTex;
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.011;
      hemiLight.intensity = 0.32;
      dirLight.intensity = 0.18;
      cabinLight.intensity = 0.72;
      headlightLeft.intensity = 4.4;
      headlightRight.intensity = 4.4;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0085;
      hemiLight.intensity = 1.15;
      dirLight.intensity = 1.3;
      cabinLight.intensity = 0.65;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
    }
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
    state.steer = 0;
    state.steerVisual = 0;
    state.driftAngle = 0;
    state.x = 0;
    state.y = getRoadY(0);
    state.z = 0;
    state.heading = 0;
    state.rpm = 950;
    state.gear = 1;
    state.throttle = 0;
    state.brake = 0;
    state.handbrake = 0;
    state.snowDepth = 0;
    state.distance = 0;
    state.elapsedTime = 0;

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

  // --- ФИЗИКА РЕЛЬЕФНОЙ ТРАССЫ, ЛЕДЯНОЙ КОЛЕИ И ВЯЗКИХ СУГРОБОВ ---
  const camLocalOffset = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();

  function updatePhysics(dt) {
    const prevThrottle = state.throttle;
    state.throttle = controls.gas ? 1 : 0;
    state.brake = controls.brake ? 1 : 0;
    state.handbrake = controls.handbrake ? 1 : 0;

    if (prevThrottle > 0.7 && state.throttle === 0 && state.rpm > 4300) {
      triggerBackfire();
    }

    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 10);
    state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 14);

    const roadCenter = getRoadX(state.z);
    const baseRoadY = getRoadY(state.z);
    const offset = state.x - roadCenter;
    const absOffset = Math.abs(offset);
    const roadEdge = 5.10;
    const deepSnowWall = 7.80;

    if (absOffset > roadEdge) {
      state.snowDepth = Math.min((absOffset - roadEdge) / (deepSnowWall - roadEdge), 1.0);
    } else {
      state.snowDepth = 0;
    }

    const maxRoadSpeed = 62.5;
    const maxSnowSpeed = 9.5;
    const currentMaxSpeed = maxRoadSpeed * (1 - state.snowDepth) + maxSnowSpeed * state.snowDepth;
    const maxReverse = state.snowDepth > 0.1 ? -6.5 : -14.0;
    const tractionMult = 1.0 - state.snowDepth * 0.52;

    if (state.throttle > 0) {
      const boost = (state.speed < 0 ? 34.0 : 21.5) * tractionMult;
      state.speed += boost * dt;
    } else if (state.brake > 0) {
      if (state.speed > 0.8) {
        state.speed -= 32.0 * dt;
      } else {
        state.speed -= 13.5 * tractionMult * dt;
      }
    } else {
      if (Math.abs(state.speed) < 0.25) {
        state.speed = 0;
      } else {
        state.speed -= Math.sign(state.speed) * (0.20 * Math.abs(state.speed) + 0.95) * dt;
      }
    }

    if (state.snowDepth > 0 && Math.abs(state.speed) > 0.2) {
      const snowDrag = state.snowDepth * (13.0 + Math.abs(state.speed) * 1.25);
      state.speed -= Math.sign(state.speed) * snowDrag * dt;
      if (Math.abs(state.speed) < 0.25) state.speed = 0;
    }

    if (state.handbrake > 0 && Math.abs(state.speed) > 0.1) {
      state.speed -= Math.sign(state.speed) * 14.5 * dt;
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
      const targetRpm = 1100 + revRatio * 3600 + state.brake * 800 + state.snowDepth * state.brake * 1200;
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
      const snowSlipRpm = state.snowDepth * state.throttle * 2200;
      const targetRpm = absKmh < 1.5
        ? 950 + state.throttle * 3600
        : 2100 + gearRatio * 4800 + state.handbrake * 950 + snowSlipRpm;
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);
    }

    const dirSign = state.speed >= 0 ? 1 : -1;
    const speedFactor = Math.min(Math.abs(state.speed) / 8.5, 1);
    const steerEfficiency = state.snowDepth > 0 ? (0.85 + state.throttle * 0.25) : 1.0;
    const turnRate = state.steer * dirSign * (1.62 + state.handbrake * 1.05) * speedFactor * steerEfficiency;

    state.heading += turnRate * dt;

    const iceSlide = Math.min(Math.abs(state.speed) / 38, 1) * 0.26;
    const targetDrift = (Math.abs(state.speed) > 1.5 && state.snowDepth < 0.4)
      ? state.steer * (0.16 + iceSlide + state.handbrake * 0.48) * speedFactor
      : 0;
    const driftInertia = state.handbrake > 0.1 ? 5.2 : 3.1;
    state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, dt * driftInertia);

    const grip = state.snowDepth > 0.1 ? 0.95 : (state.handbrake > 0.1 ? 0.32 : 0.76);
    const moveAngle = state.heading - state.driftAngle * grip;
    state.x -= Math.sin(moveAngle) * state.speed * dt;
    state.z -= Math.cos(moveAngle) * state.speed * dt;
    state.distance += Math.abs(state.speed) * dt;
    state.elapsedTime += dt;

    const newOffset = state.x - roadCenter;
    if (Math.abs(newOffset) > deepSnowWall) {
      const sign = Math.sign(newOffset);
      state.x = roadCenter + sign * deepSnowWall;
      state.speed *= 0.88;
    }

    if (state.z < -(ROAD_SEGMENTS - 90) * SEG_LEN) {
      const shiftZ = (ROAD_SEGMENTS - 150) * SEG_LEN;
      state.z += shiftZ;
      state.x = getRoadX(state.z);
      state.heading = 0;
      state.driftAngle = 0;
    } else if (state.z > 30) {
      state.z = 30;
      if (state.speed < 0) state.speed = 0;
    }

    const rutDip = (state.snowDepth === 0 && Math.abs(absOffset - 1.65) < 0.65) ? -0.05 : 0;
    const snowHeight = state.snowDepth * 0.42 + rutDip;
    state.y = baseRoadY + snowHeight;

    const aheadY = getRoadY(state.z - 2.0);
    const slopePitch = Math.atan2(aheadY - baseRoadY, 2.0) * Math.cos(state.heading);
    const snowTiltSide = Math.sign(offset) * state.snowDepth * 0.085;

    carGroup.position.set(state.x, state.y, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = -state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.035 + snowTiltSide;
    carGroup.rotation.x = slopePitch + (state.brake * 0.015) - (state.throttle * 0.01) + state.snowDepth * 0.03;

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
    const snowShake = state.snowDepth * (Math.abs(state.speed) / 8) * 0.012 * Math.sin(state.elapsedTime * 32);
    camLocalOffset.set(state.seatX, state.seatY + roadShake + snowShake, state.seatZ);
    camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
    camera.position.set(state.x + camWorldPos.x, state.y + camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.32;
    camera.rotation.x = state.camPitch + slopePitch * 0.85 + state.snowDepth * 0.025;
    camera.rotation.z = -state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.025 + snowTiltSide * 0.75;

    const lookAheadZ = state.z - 42;
    const curve = getRoadX(lookAheadZ) - getRoadX(state.z - 12);
    const pnBox = document.getElementById('pacenoteBox');
    const pnDir = document.getElementById('pacenoteDir');
    const pnSpd = document.getElementById('pacenoteSpeed');

    if (pnBox && pnDir && pnSpd) {
      pnBox.classList.toggle('snowdrift', state.snowDepth > 0.25);

      if (state.snowDepth > 0.25) {
        pnDir.textContent = 'Сугроб!';
        pnSpd.textContent = 'Выруливай на колею';
        pnBox.classList.remove('danger');
      } else if (state.gear === 'R') {
        pnDir.textContent = 'Задний ход (R)';
        pnSpd.textContent = 'Осторожно сзади';
        pnBox.classList.remove('danger');
      } else if (Math.abs(curve) < 3.2) {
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
  updatePhysics(0.016);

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
