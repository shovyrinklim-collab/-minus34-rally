/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Визуал и атмосфера по референсу: тёплый янтарный свет фар в морозном
   тумане, зернистая накатанная колея, снежные отвалы и плотный ельник.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v7';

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
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();

  // --- МОРОЗНОЕ НЕБО И НОЧНОЙ ТАЁЖНЫЙ ТУМАН (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0.0, '#04060a');
      grad.addColorStop(0.60, '#0a0f17');
      grad.addColorStop(0.90, '#141b26');
      grad.addColorStop(1.0, '#1c2430');
    } else {
      grad.addColorStop(0.0, '#6c8aa8');
      grad.addColorStop(0.50, '#9eb6cc');
      grad.addColorStop(0.85, '#cbd9e6');
      grad.addColorStop(1.0, '#dde7f0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyNightTex;

  const fogColorDay = new THREE.Color(0xc8d6e3);
  const fogColorNight = new THREE.Color(0x0d121a);
  scene.fog = new THREE.FogExp2(0x0d121a, 0.0165);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 220);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ И ТЁПЛЫЕ ЯНТАРНО-ЗОЛОТЫЕ ФАРЫ КАК НА СКРИНАХ ---
  const hemiLight = new THREE.HemisphereLight(0x6d8299, 0x10151c, 0.34);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0x9fb8d4, 0.22);
  dirLight.position.set(24, 38, 16);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xffdcb8, 0.45, 1.9);
  cabinLight.position.set(-0.20, 1.24, -0.35);

  // Тёплый золотисто-янтарный ближний/дальний свет + подсветка тумана перед капотом
  const headlightLeft = new THREE.SpotLight(0xffb85c, 9.5, 130, Math.PI / 3.1, 0.58, 0.85);
  const headlightRight = new THREE.SpotLight(0xffb85c, 9.5, 130, Math.PI / 3.1, 0.58, 0.85);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-1.3, -0.45, -26);
  headlightRight.target.position.set(1.3, -0.45, -26);

  const fogGlowLight = new THREE.PointLight(0xffa947, 2.4, 24, 1.4);
  fogGlowLight.position.set(0, 1.15, -6.5);

  // --- ЗЕРНИСТАЯ ТЕКСТУРА НАКАТАННОГО ЗИМНИКА И СНЕЖНЫХ ОТВАЛОВ ---
  function createRallyRoadTextures() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');

    const bc = document.createElement('canvas');
    bc.width = 1024; bc.height = 512;
    const bctx = bc.getContext('2d');

    // Снег по краям
    ctx.fillStyle = '#cfd8e3';
    ctx.fillRect(0, 0, 1024, 512);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, 1024, 512);

    // Полотно зимней дороги (x от 265 до 759)
    const roadGrad = ctx.createLinearGradient(265, 0, 759, 0);
    roadGrad.addColorStop(0.00, '#cfd8e3');
    roadGrad.addColorStop(0.07, '#646e7d');
    roadGrad.addColorStop(0.16, '#48515e');
    roadGrad.addColorStop(0.33, '#9aa4b2');
    roadGrad.addColorStop(0.50, '#586270');
    roadGrad.addColorStop(0.67, '#9aa4b2');
    roadGrad.addColorStop(0.84, '#48515e');
    roadGrad.addColorStop(0.93, '#646e7d');
    roadGrad.addColorStop(1.00, '#cfd8e3');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(265, 0, 494, 512);

    // Две органичные накатанно-снежные колеи с неровными краями
    const drawRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 72, 0, cx + 72, 0);
      grad.addColorStop(0.00, 'rgba(55, 62, 72, 0)');
      grad.addColorStop(0.20, 'rgba(42, 48, 58, 0.78)');
      grad.addColorStop(0.45, 'rgba(182, 190, 200, 0.88)');
      grad.addColorStop(0.55, 'rgba(182, 190, 200, 0.88)');
      grad.addColorStop(0.80, 'rgba(42, 48, 58, 0.78)');
      grad.addColorStop(1.00, 'rgba(55, 62, 72, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 72, 0, 144, 512);

      for (let s = -48; s <= 48; s += 4) {
        const wob = Math.sin(s * 0.35) * 3;
        ctx.fillStyle = Math.abs(s) % 8 === 0
          ? 'rgba(228, 236, 245, 0.34)'
          : 'rgba(26, 32, 42, 0.45)';
        ctx.fillRect(cx + s + wob, 0, 2.2, 512);
      }
    };
    drawRut(432);
    drawRut(592);

    // Неровные снежные перемёты поперёк дороги (как на 1 и 3 скринах)
    for (let i = 0; i < 260; i++) {
      const rx = 280 + Math.random() * 464;
      const ry = Math.random() * 512;
      const rw = 24 + Math.random() * 75;
      const rh = 18 + Math.random() * 55;
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rw * 0.5);
      g.addColorStop(0, Math.random() > 0.45 ? 'rgba(215, 224, 235, 0.25)' : 'rgba(48, 55, 66, 0.25)');
      g.addColorStop(1, 'rgba(128, 138, 150, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh);
    }

    // Зерно снега и льда
    for (let i = 0; i < 45000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 512;
      const sz = 1.4 + Math.random() * 2.4;
      ctx.fillStyle = Math.random() > 0.5
        ? 'rgba(245, 250, 255, 0.24)'
        : 'rgba(20, 26, 35, 0.28)';
      bctx.fillStyle = Math.random() > 0.5
        ? 'rgba(240, 240, 240, 0.42)'
        : 'rgba(28, 28, 28, 0.42)';
      ctx.fillRect(x, y, sz, sz);
      bctx.fillRect(x, y, sz, sz);
    }

    const mapTex = new THREE.CanvasTexture(c);
    mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
    mapTex.repeat.set(1, 55);
    mapTex.anisotropy = 8;

    const bumpTex = new THREE.CanvasTexture(bc);
    bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
    bumpTex.repeat.set(1, 55);

    return { mapTex, bumpTex };
  }

  function createSnowflakeTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 246, 232, 1)');
    grad.addColorStop(0.45, 'rgba(245, 242, 235, 0.80)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const { mapTex: roadTex, bumpTex: roadBumpTex } = createRallyRoadTextures();
  const snowflakeTex = createSnowflakeTexture();

  // --- РЕЛЬЕФ ДО ГОРИЗОНТА И СНЕЖНЫЕ ОТВАЛЫ ПО КРАЯМ ---
  const ROAD_SEGMENTS = 540;
  const SEG_LEN = 3.4;

  function getRoadX(z) {
    const d = -z;
    if (d < 35) return 0;
    const k = Math.min((d - 35) / 45, 1);
    return k * (
      Math.sin((d - 35) * 0.0115) * 18 +
      Math.sin((d - 35) * 0.025) * 9.5 +
      Math.cos((d - 35) * 0.0048) * 22
    );
  }

  function getRoadY(z) {
    const d = -z;
    if (d < 40) return 0;
    const k = Math.min((d - 40) / 50, 1);
    return k * (
      Math.sin((d - 40) * 0.015) * 1.45 +
      Math.cos((d - 40) * 0.032) * 0.62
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

    const bankL = 0.78 + Math.sin(i * 0.34) * 0.20 + Math.cos(i * 0.78) * 0.10;
    const bankR = 0.78 + Math.cos(i * 0.31) * 0.20 + Math.sin(i * 0.74) * 0.10;
    const waveL = Math.sin(i * 0.24) * 0.25;
    const waveR = Math.cos(i * 0.27) * 0.25;

    const row = [
      { x: cx - 150.0,         y: cy + 2.40,   u: 0.00, c: [0.85, 0.90, 0.96] },
      { x: cx - 24.0,          y: cy + 1.15,   u: 0.14, c: [0.92, 0.95, 0.99] },
      { x: cx - 6.1 + waveL,   y: cy + bankL,  u: 0.26, c: [0.98, 0.99, 1.00] },
      { x: cx - 4.2,           y: cy + 0.04,   u: 0.30, c: [0.82, 0.86, 0.91] },
      { x: cx - 1.55,          y: cy - 0.06,   u: 0.41, c: [0.88, 0.91, 0.95] },
      { x: cx,                 y: cy + 0.04,   u: 0.50, c: [0.76, 0.80, 0.86] },
      { x: cx + 1.55,          y: cy - 0.06,   u: 0.59, c: [0.88, 0.91, 0.95] },
      { x: cx + 4.2,           y: cy + 0.04,   u: 0.70, c: [0.82, 0.86, 0.91] },
      { x: cx + 6.1 + waveR,   y: cy + bankR,  u: 0.74, c: [0.98, 0.99, 1.00] },
      { x: cx + 24.0,          y: cy + 1.15,   u: 0.86, c: [0.92, 0.95, 0.99] },
      { x: cx + 150.0,         y: cy + 2.40,   u: 1.00, c: [0.85, 0.90, 0.96] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i / ROAD_SEGMENTS);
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
    bumpScale: 0.08,
    vertexColors: true,
    roughness: 0.76,
    metalness: 0.04
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);

  // --- ПЛОТНЫЙ ЗАСНЕЖЕННЫЙ ЕЛЬНИК ВПЛОТНУЮ К ОТВАЛАМ ---
  function createRealisticSpruceGeometry() {
    const mergedPos = [];
    const mergedNorm = [];
    const mergedCol = [];
    const mergedIdx = [];
    let vertexOffset = 0;

    function addPart(geom, colorHex) {
      const g = geom.index ? geom.toNonIndexed() : geom;
      const pos = g.attributes.position.array;
      const norm = g.attributes.normal.array;
      const col = new THREE.Color(colorHex);
      for (let i = 0; i < pos.length; i += 3) {
        mergedPos.push(pos[i], pos[i + 1], pos[i + 2]);
        mergedNorm.push(norm[i], norm[i + 1], norm[i + 2]);
        const shade = 0.85 + Math.random() * 0.28;
        mergedCol.push(col.r * shade, col.g * shade, col.b * shade);
      }
      const count = pos.length / 3;
      for (let i = 0; i < count; i++) mergedIdx.push(vertexOffset + i);
      vertexOffset += count;
    }

    const tiers = 9;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const y = 1.4 + frac * 8.6;
      const radius = (1 - frac * 0.78) * 2.25 + 0.30;
      const height = 2.2 - frac * 0.6;

      const foliage = new THREE.ConeGeometry(radius, height, 9, 2);
      const pAttr = foliage.attributes.position;
      for (let vi = 0; vi < pAttr.count; vi++) {
        const px = pAttr.getX(vi);
        const py = pAttr.getY(vi);
        const pz = pAttr.getZ(vi);
        const r = Math.hypot(px, pz);
        if (r > 0.1) {
          const ang = Math.atan2(pz, px);
          const jag = 1 + Math.sin(ang * 5 + t * 1.9) * 0.22 + Math.cos(ang * 3 - t) * 0.14;
          pAttr.setX(vi, px * jag);
          pAttr.setZ(vi, pz * jag);
          if (py < 0) pAttr.setY(vi, py - 0.28 * (1 - frac * 0.45));
        }
      }
      foliage.computeVertexNormals();
      foliage.translate(0, y, 0);
      addPart(foliage, t % 2 === 0 ? 0x0e2216 : 0x132b1c);

      const snowCap = new THREE.ConeGeometry(radius * 0.86, height * 0.54, 9, 1);
      const sAttr = snowCap.attributes.position;
      for (let vi = 0; vi < sAttr.count; vi++) {
        const px = sAttr.getX(vi);
        const pz = sAttr.getZ(vi);
        const r = Math.hypot(px, pz);
        if (r > 0.1) {
          const ang = Math.atan2(pz, px);
          const jag = 1 + Math.sin(ang * 5 + t * 1.9) * 0.18;
          sAttr.setX(vi, px * jag);
          sAttr.setZ(vi, pz * jag);
        }
      }
      snowCap.computeVertexNormals();
      snowCap.translate(0, y + height * 0.24, 0);
      addPart(snowCap, 0xd8e2ed);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNorm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(mergedCol, 3));
    geo.setIndex(mergedIdx);
    return geo;
  }

  const SPRUCE_COUNT = 820;
  const TOTAL_TRACK_LEN = ROAD_SEGMENTS * SEG_LEN;

  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.26, 10.2, 6);
  trunkGeo.translate(0, 4.6, 0);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x26180f });
  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, SPRUCE_COUNT);

  const spruceGeo = createRealisticSpruceGeometry();
  const spruceMat = new THREE.MeshLambertMaterial({
    vertexColors: true
  });
  const spruceInst = new THREE.InstancedMesh(spruceGeo, spruceMat, SPRUCE_COUNT);

  const dummy = new THREE.Object3D();

  for (let i = 0; i < SPRUCE_COUNT; i++) {
    const z = 30 - (i / SPRUCE_COUNT) * (TOTAL_TRACK_LEN - 20);
    const cx = getRoadX(z);
    const cy = getRoadY(z);
    const side = i % 2 === 0 ? -1 : 1;
    // Ели стоят ближе к дороге (от 6.5м), чтобы их лапы красиво освещались фарами
    const dist = 6.5 + Math.pow(Math.random(), 1.45) * 30;
    const s = 0.85 + Math.random() * 1.1;

    const groundOffset = dist < 24
      ? 0.78 + ((dist - 6.1) / 17.9) * 0.37
      : 1.15 + ((dist - 24) / 126) * 1.25;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.position.set(cx + side * dist, cy + groundOffset - 0.35, z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    spruceInst.setMatrixAt(i, dummy.matrix);
  }

  scene.add(trunkInst, spruceInst);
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
      camera.far = 130;
      snowNear.visible = false;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'med') {
      renderer.setPixelRatio(1.1);
      camera.far = 170;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = false;
    } else if (preset === 'high') {
      renderer.setPixelRatio(Math.min(dpr, 1.75));
      camera.far = 220;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'max') {
      renderer.setPixelRatio(Math.min(dpr, 2.25));
      camera.far = 280;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'ultra') {
      renderer.setPixelRatio(Math.min(dpr, 3.0));
      camera.far = 340;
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
      scene.fog.density = 0.0165;
      hemiLight.intensity = 0.34;
      dirLight.intensity = 0.22;
      cabinLight.intensity = 0.45;
      headlightLeft.intensity = 9.5;
      headlightRight.intensity = 9.5;
      fogGlowLight.intensity = 2.4;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.009;
      hemiLight.intensity = 1.15;
      dirLight.intensity = 1.25;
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

  // --- ФИЗИКА РЕЛЬЕФНОЙ ТРАССЫ, НАКАТАННОЙ КОЛЕИ И ВЯЗКИХ СУГРОБОВ ---
  const camLocalOffset = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();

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

    const roadCenter = getRoadX(state.z);
    const baseRoadY = getRoadY(state.z);
    const offset = state.x - roadCenter;
    const absOffset = Math.abs(offset);
    const roadEdge = 4.30;
    const deepSnowWall = 7.15;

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

    const rutDip = (state.snowDepth === 0 && Math.abs(absOffset - 1.55) < 0.65) ? -0.04 : 0;
    const snowHeight = state.snowDepth * 0.36 + rutDip;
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
  applyAtmosphere();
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
