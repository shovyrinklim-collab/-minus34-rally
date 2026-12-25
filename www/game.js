/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Заводской салон E63, накатанная ледяная колея, высокие сугробы по бокам
   (с вязкостью при застревании), живые хвойные деревья и кнопка Рестарт.
   ========================================================================== */

(() => {
  'use strict';

  const state = {
    started: true,
    paused: false,
    drawerOpen: false,
    isNight: false,
    snowHeavy: true,
    showFps: true,
    gfx: 'high',
    soundEnabled: true,

    // Посадка и вид водителя Mercedes-AMG E63
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    camFov: 66,
    camPitch: -0.10,

    // Физика авто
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
  renderer.toneMappingExposure = 1.02;

  const scene = new THREE.Scene();

  // --- МОРОЗНОЕ НЕБО И ТАЁЖНАЯ ДЫМКА (-34°) ---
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
      grad.addColorStop(0, '#5c7c9e');
      grad.addColorStop(0.45, '#8faac4');
      grad.addColorStop(0.82, '#c0d1e0');
      grad.addColorStop(1, '#d6e2ed');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 45; i++) {
      const x = Math.random() * 512;
      const y = 25 + Math.random() * 145;
      const w = 70 + Math.random() * 150;
      const h = 12 + Math.random() * 24;
      const g = ctx.createRadialGradient(x, y, 2, x, y, w * 0.5);
      g.addColorStop(0, isNight ? 'rgba(25,42,72,0.22)' : 'rgba(255,255,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 0.5, y - h, w, h * 2);
    }
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyDayTex;

  const fogColorDay = new THREE.Color(0xc5d5e3);
  const fogColorNight = new THREE.Color(0x060b14);
  scene.fog = new THREE.FogExp2(0xc5d5e3, 0.0115);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 240);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ ---
  const hemiLight = new THREE.HemisphereLight(0xeef5fc, 0x2c3846, 1.12);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff5e4, 1.25);
  dirLight.position.set(28, 42, 15);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xfff2e0, 0.65, 2.2);
  cabinLight.position.set(-0.20, 1.26, -0.35);

  const headlightLeft = new THREE.SpotLight(0xe0f2fe, 0, 135, Math.PI / 3.8, 0.42, 0.82);
  const headlightRight = new THREE.SpotLight(0xe0f2fe, 0, 135, Math.PI / 3.8, 0.42, 0.82);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-0.9, -0.2, -28);
  headlightRight.target.position.set(0.9, -0.2, -28);

  // --- НАКАТАННАЯ КОЛЕЯ И СНЕЖНЫЙ РЕЛЬЕФ ---
  function createRallyRoadTextures() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    const bc = document.createElement('canvas');
    bc.width = 512; bc.height = 512;
    const bctx = bc.getContext('2d');

    ctx.fillStyle = '#edf4fb';
    ctx.fillRect(0, 0, 512, 512);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, 512, 512);

    const roadGrad = ctx.createLinearGradient(80, 0, 432, 0);
    roadGrad.addColorStop(0.0, '#e3edf7');
    roadGrad.addColorStop(0.08, '#9eb2c7');
    roadGrad.addColorStop(0.26, '#768ca3');
    roadGrad.addColorStop(0.5, '#9bb0c6');
    roadGrad.addColorStop(0.74, '#768ca3');
    roadGrad.addColorStop(0.92, '#9eb2c7');
    roadGrad.addColorStop(1.0, '#e3edf7');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(80, 0, 352, 512);

    for (let i = 0; i < 24000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const sz = 1.5 + Math.random() * 3.0;
      const r = Math.random();
      if (r > 0.5) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
        bctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      } else {
        ctx.fillStyle = 'rgba(34, 52, 74, 0.38)';
        bctx.fillStyle = 'rgba(35, 35, 35, 0.35)';
      }
      ctx.fillRect(x, y, sz, sz);
      bctx.fillRect(x, y, sz, sz);
    }

    const drawIcyRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 52, 0, cx + 52, 0);
      grad.addColorStop(0, 'rgba(38, 56, 78, 0)');
      grad.addColorStop(0.20, 'rgba(30, 48, 70, 0.82)');
      grad.addColorStop(0.5, 'rgba(18, 32, 50, 0.96)');
      grad.addColorStop(0.80, 'rgba(30, 48, 70, 0.82)');
      grad.addColorStop(1, 'rgba(38, 56, 78, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 52, 0, 104, 512);

      const bgrad = bctx.createLinearGradient(cx - 52, 0, cx + 52, 0);
      bgrad.addColorStop(0, 'rgba(128, 128, 128, 0)');
      bgrad.addColorStop(0.5, 'rgba(16, 16, 16, 0.85)');
      bgrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
      bctx.fillStyle = bgrad;
      bctx.fillRect(cx - 52, 0, 104, 512);

      for (let s = -34; s <= 34; s += 5) {
        ctx.fillStyle = Math.abs(s) % 10 === 0 ? 'rgba(210, 230, 248, 0.24)' : 'rgba(14, 24, 38, 0.38)';
        ctx.fillRect(cx + s, 0, 2, 512);
      }
    };
    drawIcyRut(192);
    drawIcyRut(320);

    ctx.fillStyle = 'rgba(58, 78, 104, 0.55)';
    ctx.fillRect(76, 0, 12, 512);
    ctx.fillRect(424, 0, 12, 512);

    const mapTex = new THREE.CanvasTexture(c);
    mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
    mapTex.repeat.set(1, 42);

    const bumpTex = new THREE.CanvasTexture(bc);
    bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1, 42);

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

  // --- РЕЛЬЕФНАЯ КАРТА (ПОВОРОТЫ + ХОЛМЫ + ПРОДАВЛЕННАЯ КОЛЕЯ + СУГРОБЫ) ---
  const ROAD_SEGMENTS = 500;
  const SEG_LEN = 3.4;

  function getRoadX(z) {
    const d = -z;
    if (d < 35) return 0;
    const k = Math.min((d - 35) / 45, 1);
    return k * (
      Math.sin((d - 35) * 0.0115) * 18 +
      Math.sin((d - 35) * 0.026) * 9.5 +
      Math.cos((d - 35) * 0.0048) * 22
    );
  }

  function getRoadY(z) {
    const d = -z;
    if (d < 40) return 0;
    const k = Math.min((d - 40) / 50, 1);
    return k * (
      Math.sin((d - 40) * 0.016) * 1.45 +
      Math.cos((d - 40) * 0.034) * 0.65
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
    const crestL = 1.48 + Math.sin(i * 0.45) * 0.34 + Math.cos(i * 0.92) * 0.14;
    const crestR = 1.48 + Math.cos(i * 0.41) * 0.34 + Math.sin(i * 0.88) * 0.14;
    const waveL = Math.sin(i * 0.28) * 0.28;
    const waveR = Math.cos(i * 0.31) * 0.28;

    const row = [
      { x: cx - 44.0,          y: cy + 1.85,   u: 0.0,  c: [0.84, 0.90, 0.96] },
      { x: cx - 7.3 + waveL,   y: cy + crestL, u: 0.10, c: [0.99, 1.0,  1.0]  },
      { x: cx - 5.4 + waveL,   y: cy + 0.38,   u: 0.14, c: [0.93, 0.96, 0.99] },
      { x: cx - 4.5,           y: cy + 0.04,   u: 0.17, c: [0.89, 0.94, 0.98] },
      { x: cx - 1.55,          y: cy - 0.07,   u: 0.37, c: [0.82, 0.88, 0.95] },
      { x: cx,                 y: cy + 0.05,   u: 0.50, c: [0.94, 0.97, 1.0]  },
      { x: cx + 1.55,          y: cy - 0.07,   u: 0.63, c: [0.82, 0.88, 0.95] },
      { x: cx + 4.5,           y: cy + 0.04,   u: 0.83, c: [0.89, 0.94, 0.98] },
      { x: cx + 5.4 + waveR,   y: cy + 0.38,   u: 0.86, c: [0.93, 0.96, 0.99] },
      { x: cx + 7.3 + waveR,   y: cy + crestR, u: 0.90, c: [0.99, 1.0,  1.0]  },
      { x: cx + 44.0,          y: cy + 1.85,   u: 1.0,  c: [0.84, 0.90, 0.96] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i * 0.40);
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
    bumpScale: 0.045,
    vertexColors: true,
    roughness: 0.72,
    metalness: 0.06
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);
  // --- ЖИВЫЕ ТАЁЖНЫЕ ЕЛИ И БЕРЁЗЫ С АЛЬФА-ВЫРЕЗОМ (ВМЕСТО КОНУСОВ) ---
  function createSpruceBranchTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 512);

    ctx.fillStyle = '#24160e';
    ctx.fillRect(121, 70, 14, 442);

    for (let tier = 0; tier < 15; tier++) {
      const t = tier / 14;
      const yBase = 48 + t * 410;
      const halfSpan = 16 + t * 102;
      const boughs = 5 + Math.floor(t * 4);

      for (let b = 0; b < boughs; b++) {
        const side = b % 2 === 0 ? -1 : 1;
        const reach = halfSpan * (0.55 + Math.random() * 0.45);
        const endX = 128 + side * reach;
        const endY = yBase + 14 + t * 18 + Math.random() * 10;

        ctx.strokeStyle = '#08180f';
        ctx.lineWidth = 10 + t * 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(128, yBase);
        ctx.quadraticCurveTo(128 + side * reach * 0.5, yBase + 4, endX, endY);
        ctx.stroke();

        const needles = 28;
        for (let n = 0; n < needles; n++) {
          const nt = n / needles;
          const nx = 128 + side * reach * nt;
          const ny = yBase + (endY - yBase) * (nt * nt);
          const nLen = (1 - nt * 0.4) * (10 + t * 10);

          ctx.strokeStyle = Math.random() > 0.4 ? '#0d2618' : '#153824';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(nx, ny);
          ctx.lineTo(nx + side * (Math.random() * 6), ny + nLen);
          ctx.stroke();
        }

        ctx.strokeStyle = '#eef5fc';
        ctx.lineWidth = 4 + t * 3.5;
        ctx.beginPath();
        ctx.moveTo(128 + side * 4, yBase - 3);
        ctx.quadraticCurveTo(128 + side * reach * 0.48, yBase - 1, endX - side * 4, endY - 5);
        ctx.stroke();
      }
    }

    return new THREE.CanvasTexture(c);
  }

  function createBirchTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 512);

    ctx.fillStyle = '#e6edf5';
    ctx.fillRect(122, 60, 12, 452);
    ctx.fillStyle = '#18202c';
    for (let y = 75; y < 500; y += 14) {
      ctx.fillRect(122 + (y % 28 === 0 ? 0 : 4), y, 7, 3);
    }

    for (let i = 0; i < 24; i++) {
      const y = 65 + i * 16;
      const side = i % 2 === 0 ? -1 : 1;
      const len = 25 + Math.sin(i * 0.25) * 48;
      ctx.strokeStyle = '#c8d8e8';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * len * 0.6, y - 12, 128 + side * len, y + 18);
      ctx.stroke();
    }
    return new THREE.CanvasTexture(c);
  }

  function createCrossTreeGeometry(w, h) {
    const g1 = new THREE.PlaneGeometry(w, h);
    g1.translate(0, h * 0.5, 0);
    const g2 = g1.clone();
    g2.rotateY(Math.PI / 3);
    const g3 = g1.clone();
    g3.rotateY((2 * Math.PI) / 3);

    const merged = new THREE.BufferGeometry();
    const pos = new Float32Array(g1.attributes.position.count * 3 * 3);
    const norm = new Float32Array(g1.attributes.normal.count * 3 * 3);
    const uv = new Float32Array(g1.attributes.uv.count * 2 * 3);
    const idx = [];

    [g1, g2, g3].forEach((g, k) => {
      pos.set(g.attributes.position.array, k * g.attributes.position.array.length);
      norm.set(g.attributes.normal.array, k * g.attributes.normal.array.length);
      uv.set(g.attributes.uv.array, k * g.attributes.uv.array.length);
      const offset = k * g.attributes.position.count;
      for (let i = 0; i < g.index.array.length; i++) {
        idx.push(g.index.array[i] + offset);
      }
    });

    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.setIndex(idx);
    return merged;
  }

  // --- РАЛЛИЙНЫЕ ВЕШКИ ---
  const MARKER_COUNT = 130;
  const markerPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6),
    new THREE.MeshBasicMaterial({ color: 0xff5500 }),
    MARKER_COUNT
  );
  const markerReflInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.24, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MARKER_COUNT
  );

  // --- ГУСТОЙ ТАЁЖНЫЙ ЛЕС (ЕЛИ + ЗАСНЕЖЕННЫЕ БЕРЁЗЫ) ---
  const SPRUCE_COUNT = 680;
  const BIRCH_COUNT = 180;
  const TOTAL_TRACK_LEN = ROAD_SEGMENTS * SEG_LEN;

  const spruceGeo = createCrossTreeGeometry(4.6, 9.2);
  const spruceMat = new THREE.MeshLambertMaterial({
    map: createSpruceBranchTexture(),
    alphaTest: 0.42,
    side: THREE.DoubleSide
  });
  const spruceInst = new THREE.InstancedMesh(spruceGeo, spruceMat, SPRUCE_COUNT);

  const birchGeo = createCrossTreeGeometry(3.8, 8.5);
  const birchMat = new THREE.MeshLambertMaterial({
    map: createBirchTexture(),
    alphaTest: 0.42,
    side: THREE.DoubleSide
  });
  const birchInst = new THREE.InstancedMesh(birchGeo, birchMat, BIRCH_COUNT);

  const dummy = new THREE.Object3D();

  for (let i = 0; i < MARKER_COUNT; i++) {
    const z = 25 - i * 12.5;
    const cx = getRoadX(z);
    const cy = getRoadY(z);
    const side = i % 2 === 0 ? -1 : 1;
    const x = cx + side * 5.65;
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, cy + 0.85, z);
    dummy.updateMatrix();
    markerPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, cy + 1.36, z);
    dummy.updateMatrix();
    markerReflInst.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < SPRUCE_COUNT; i++) {
    const z = 30 - (i / SPRUCE_COUNT) * (TOTAL_TRACK_LEN - 20);
    const cx = getRoadX(z);
    const cy = getRoadY(z);
    const side = i % 2 === 0 ? -1 : 1;
    const dist = 8.4 + Math.pow(Math.random(), 1.3) * 26;
    const s = 0.78 + Math.random() * 0.95;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.position.set(cx + side * dist, cy + 1.35, z);
    dummy.updateMatrix();
    spruceInst.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < BIRCH_COUNT; i++) {
    const z = 20 - (i / BIRCH_COUNT) * (TOTAL_TRACK_LEN - 30);
    const cx = getRoadX(z);
    const cy = getRoadY(z);
    const side = i % 2 === 0 ? 1 : -1;
    const dist = 10.5 + Math.random() * 24;
    const s = 0.8 + Math.random() * 0.7;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.position.set(cx + side * dist, cy + 1.4, z);
    dummy.updateMatrix();
    birchInst.setMatrixAt(i, dummy.matrix);
  }

  scene.add(markerPoleInst, markerReflInst, spruceInst, birchInst);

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
        modelStatusEl.textContent = 'Mercedes-AMG E63 загружен';
      }
      if (typeof showToast === 'function') {
        showToast('Mercedes-AMG E63 готов к заезду!', true);
      }
    },
    () => {
      if (typeof showToast === 'function') {
        showToast('Файл машины не найден в www/', false);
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

  // --- УПРАВЛЕНИЕ, ВКЛАДКА "НАСТРОИТЬ", РЕСТАРТ И ПРЕСЕТЫ ГРАФИКИ ---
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
    slider.addEventListener('input', () => {
      const val = parseFloat(slider.value);
      state[id] = val;
      const [labelId, fmt] = sliderValueMap[id];
      const lbl = document.getElementById(labelId);
      if (lbl) lbl.textContent = fmt(val);
      if (id === 'camFov') {
        camera.fov = val;
        camera.updateProjectionMatrix();
      }
    });
  });

  const cockpitDrawer = document.getElementById('cockpitDrawer');
  const btnCockpit = document.getElementById('btnCockpit');
  const btnCloseDrawer = document.getElementById('btnCloseDrawer');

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
    if (open && menuModal) {
      menuModal.classList.add('hidden');
      state.paused = false;
    }
  }

  if (btnCockpit) {
    btnCockpit.addEventListener('click', () => {
      setDrawerOpen(!state.drawerOpen);
    });
  }

  if (btnCloseDrawer) {
    btnCloseDrawer.addEventListener('click', () => {
      setDrawerOpen(false);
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
      dirLight.intensity = 1.25;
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
  document.getElementById('btnPause').addEventListener('click', () => {
    setDrawerOpen(false);
    state.paused = true;
    menuModal.classList.remove('hidden');
  });

  document.getElementById('btnStart').addEventListener('click', () => {
    state.started = true;
    state.paused = false;
    menuModal.classList.add('hidden');
    initAudio();
  });

  // --- КНОПКА РЕСТАРТ (СБРОС МАШИНЫ НА СПАВН) ---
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

    state.paused = false;
    if (menuModal) menuModal.classList.add('hidden');
    updatePhysics(0.016);
    if (typeof showToast === 'function') {
      showToast('Возврат на старт!', true);
    }
  }

  const btnRestart = document.getElementById('btnRestart');
  if (btnRestart) {
    btnRestart.addEventListener('click', restartRace);
  }

  function setupSegGroup(groupId, callback) {
    const group = document.getElementById(groupId);
    if (!group) return;
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        group.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        callback(btn.dataset.val);
      });
    });
  }

  setupSegGroup('gfxGroup', (val) => {
    applyGraphicsPreset(val);
  });

  setupSegGroup('fpsGroup', (val) => {
    state.showFps = val === 'on';
    const fpsBlock = document.getElementById('fpsBlock');
    if (fpsBlock) fpsBlock.style.display = state.showFps ? 'inline' : 'none';
  });

  setupSegGroup('soundGroup', (val) => {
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

    // Определяем положение на рельефе и глубину застревания в сугробе
    const roadCenter = getRoadX(state.z);
    const baseRoadY = getRoadY(state.z);
    const offset = state.x - roadCenter;
    const absOffset = Math.abs(offset);
    const roadEdge = 4.65;
    const deepSnowWall = 7.15;

    if (absOffset > roadEdge) {
      state.snowDepth = Math.min((absOffset - roadEdge) / (deepSnowWall - roadEdge), 1.0);
    } else {
      state.snowDepth = 0;
    }

    const maxRoadSpeed = 62.5;
    const maxSnowSpeed = 7.5; // ~27 км/ч макс. в сугробе
    const currentMaxSpeed = maxRoadSpeed * (1 - state.snowDepth) + maxSnowSpeed * state.snowDepth;
    const maxReverse = state.snowDepth > 0.1 ? -5.0 : -14.0;

    const tractionMult = 1.0 - state.snowDepth * 0.68;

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

    // Вязкое сопротивление глубокого снега при вылете в сугроб
    if (state.snowDepth > 0 && Math.abs(state.speed) > 0.2) {
      const snowDrag = state.snowDepth * (18.0 + Math.abs(state.speed) * 1.65);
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
      const targetRpm = 1100 + revRatio * 3600 + state.brake * 800 + state.snowDepth * state.brake * 1400;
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
      const snowSlipRpm = state.snowDepth * state.throttle * 2600;
      const targetRpm = absKmh < 1.5
        ? 950 + state.throttle * 3600
        : 2100 + gearRatio * 4800 + state.handbrake * 950 + snowSlipRpm;
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);
    }

    const dirSign = state.speed >= 0 ? 1 : -1;
    const speedFactor = Math.min(Math.abs(state.speed) / 8.5, 1);
    const steerEfficiency = state.snowDepth > 0 ? (0.72 + state.throttle * 0.25) : 1.0;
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
      state.speed *= 0.85;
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

    // Высота и наклон машины по рельефу дороги + сугробов
    const rutDip = (state.snowDepth === 0 && Math.abs(absOffset - 1.55) < 0.65) ? -0.05 : 0;
    const snowHeight = state.snowDepth * 0.38 + rutDip;
    state.y = baseRoadY + snowHeight;

    const aheadY = getRoadY(state.z - 2.0);
    const slopePitch = Math.atan2(aheadY - baseRoadY, 2.0) * Math.cos(state.heading);
    const snowTiltSide = Math.sign(offset) * state.snowDepth * 0.085;

    carGroup.position.set(state.x, state.y, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = -state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.035 + snowTiltSide;
    carGroup.rotation.x = slopePitch + (state.brake * 0.015) - (state.throttle * 0.01) + state.snowDepth * 0.03;

    // 1. Вращаем руль E63 строго вокруг центральной оси рулевой колонки
    wheelSpinGroup.rotation.z = state.steerVisual * 2.2;

    // 2. Стрелка тахометра E63
    if (rpmArrowNode) {
      const rpmNorm = Math.min(Math.max((state.rpm - 800) / 6400, 0), 1);
      rpmArrowNode.rotation.z = -rpmNorm * 3.8;
    }

    // 3. Снегопад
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

    // 4. Камера водителя
    const roadShake = (Math.abs(state.speed) / maxRoadSpeed) * 0.003 * Math.sin(state.elapsedTime * 48);
    const snowShake = state.snowDepth * (Math.abs(state.speed) / 8) * 0.012 * Math.sin(state.elapsedTime * 32);
    camLocalOffset.set(state.seatX, state.seatY + roadShake + snowShake, state.seatZ);
    camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
    camera.position.set(state.x + camWorldPos.x, state.y + camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.32;
    camera.rotation.x = state.camPitch + slopePitch * 0.85 + state.snowDepth * 0.025;
    camera.rotation.z = -state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.025 + snowTiltSide * 0.75;

    // Штурманские подсказки + индикация сугроба
    const lookAheadZ = state.z - 42;
    const curve = getRoadX(lookAheadZ) - getRoadX(state.z - 12);
    const pnBox = document.getElementById('pacenoteBox');
    const pnDir = document.getElementById('pacenoteDir');
    const pnSpd = document.getElementById('pacenoteSpeed');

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
      updateAudio();

      distEl.textContent = `${Math.floor(state.distance)} м`;
      timeEl.textContent = formatTime(state.elapsedTime);
      speedEl.textContent = Math.round(Math.abs(state.speed) * 3.6);
      gearEl.textContent = state.gear;
    } else {
      camLocalOffset.set(state.seatX, state.seatY, state.seatZ);
      camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
      camera.position.set(state.x + camWorldPos.x, state.y + camWorldPos.y, state.z + camWorldPos.z);
      camera.rotation.x = state.camPitch;
    }

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  applyGraphicsPreset('high');
  updatePhysics(0.016);
  requestAnimationFrame(animate);
})();
