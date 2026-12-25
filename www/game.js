/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Реалистичный зимник как в -34° Rally: сплошное снежное полотно до горизонта,
   широкая накатанная колея с мягкими отвалами грейдера, высокие таёжные сосны
   и ели, морозная дымка -34° и точное вращение руля без приборки.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v4';

  const defaultSettings = {
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    camFov: 68,
    camPitch: -0.08,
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
    isNight: true, // Атмосферные сумерки/ночь -34° как на референсе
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

  // --- МОРОЗНОЕ НЕБО И СУМЕРЕЧНАЯ ДЫМКА (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0.0, '#070b12');
      grad.addColorStop(0.55, '#131b26');
      grad.addColorStop(0.88, '#263140');
      grad.addColorStop(1.0, '#364150');
    } else {
      grad.addColorStop(0.0, '#6c8aa8');
      grad.addColorStop(0.50, '#9eb6cc');
      grad.addColorStop(0.85, '#cbd9e6');
      grad.addColorStop(1.0, '#dde7f0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 42; i++) {
      const x = Math.random() * 512;
      const y = 30 + Math.random() * 150;
      const w = 80 + Math.random() * 160;
      const h = 14 + Math.random() * 24;
      const g = ctx.createRadialGradient(x, y, 2, x, y, w * 0.5);
      g.addColorStop(0, isNight ? 'rgba(65, 78, 96, 0.25)' : 'rgba(255, 255, 255, 0.28)');
      g.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 0.5, y - h, w, h * 2);
    }
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyNightTex;

  const fogColorDay = new THREE.Color(0xc8d6e3);
  const fogColorNight = new THREE.Color(0x1f2733);
  scene.fog = new THREE.FogExp2(0x1f2733, 0.0115);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 260);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ И ФАРЫ MERCEDES-AMG E63 ---
  const hemiLight = new THREE.HemisphereLight(0x9fb2c7, 0x1b222c, 0.72);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xdbe8f5, 0.55);
  dirLight.position.set(28, 42, 18);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xffe9d2, 0.55, 2.0);
  cabinLight.position.set(-0.20, 1.24, -0.35);

  const headlightLeft = new THREE.SpotLight(0xfff2de, 5.2, 150, Math.PI / 3.4, 0.55, 0.75);
  const headlightRight = new THREE.SpotLight(0xfff2de, 5.2, 150, Math.PI / 3.4, 0.55, 0.75);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-1.1, -0.35, -32);
  headlightRight.target.position.set(1.1, -0.35, -32);

  // --- ТЕКСТУРА НАКАТАННОГО ЗИМНИКА КАК НА СКРИНШОТАХ -34° RALLY ---
  function createRallyRoadTextures() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const ctx = c.getContext('2d');

    const bc = document.createElement('canvas');
    bc.width = 1024; bc.height = 512;
    const bctx = bc.getContext('2d');

    // Базовый глубокий снег вокруг трассы (мягкий морозный серо-белый тон)
    ctx.fillStyle = '#cfd8e3';
    ctx.fillRect(0, 0, 1024, 512);
    bctx.fillStyle = '#c8c8c8';
    bctx.fillRect(0, 0, 1024, 512);

    // Плавный отвал от грейдера и широкая накатанная дорога по центру (x от 260 до 764 -> u от 0.25 до 0.75)
    const roadGrad = ctx.createLinearGradient(250, 0, 774, 0);
    roadGrad.addColorStop(0.00, '#cfd8e3');
    roadGrad.addColorStop(0.08, '#9aa6b5'); // теневой склон снежного бруствера
    roadGrad.addColorStop(0.16, '#6e7987'); // кромка утоптанного зимника
    roadGrad.addColorStop(0.32, '#8b95a3'); // левая накатанная колея (уплотнённый светло-серый наст)
    roadGrad.addColorStop(0.50, '#626c7a'); // более тёмная рыхлая середина между колёсами
    roadGrad.addColorStop(0.68, '#8b95a3'); // правая накатанная колея
    roadGrad.addColorStop(0.84, '#6e7987'); // правая кромка
    roadGrad.addColorStop(0.92, '#9aa6b5');
    roadGrad.addColorStop(1.00, '#cfd8e3');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(250, 0, 524, 512);

    // Мягкие органичные пятна уплотнённого снега и льда на дороге (чтобы не было ровных линий)
    for (let i = 0; i < 420; i++) {
      const rx = 285 + Math.random() * 454;
      const ry = Math.random() * 512;
      const rw = 18 + Math.random() * 55;
      const rh = 40 + Math.random() * 140;
      const g = ctx.createRadialGradient(rx, ry, 2, rx, ry, rw * 0.5);
      if (Math.random() > 0.45) {
        g.addColorStop(0, 'rgba(175, 186, 198, 0.28)');
      } else {
        g.addColorStop(0, 'rgba(58, 66, 78, 0.26)');
      }
      g.addColorStop(1, 'rgba(128, 138, 150, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - rw * 0.5, ry - rh * 0.5, rw, rh);
    }

    // Две широкие реалистичные раллийные колеи с мягкими краями и следами шипов
    const drawNaturalRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 75, 0, cx + 75, 0);
      grad.addColorStop(0.00, 'rgba(85, 95, 108, 0)');
      grad.addColorStop(0.22, 'rgba(72, 80, 92, 0.55)');
      grad.addColorStop(0.42, 'rgba(155, 166, 178, 0.65)'); // укатанный до блеска наст
      grad.addColorStop(0.58, 'rgba(148, 158, 170, 0.60)');
      grad.addColorStop(0.78, 'rgba(68, 76, 88, 0.55)');
      grad.addColorStop(1.00, 'rgba(85, 95, 108, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 75, 0, 150, 512);

      const bgrad = bctx.createLinearGradient(cx - 75, 0, cx + 75, 0);
      bgrad.addColorStop(0, 'rgba(128, 128, 128, 0)');
      bgrad.addColorStop(0.5, 'rgba(40, 40, 40, 0.75)');
      bgrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
      bctx.fillStyle = bgrad;
      bctx.fillRect(cx - 75, 0, 150, 512);

      // Мелкие продольные полоски от шин
      for (let s = -48; s <= 48; s += 3) {
        const wob = Math.sin(s * 0.4) * 2;
        ctx.fillStyle = Math.abs(s) % 6 === 0
          ? 'rgba(205, 215, 226, 0.24)'
          : 'rgba(42, 48, 58, 0.32)';
        ctx.fillRect(cx + s + wob, 0, 1.6, 512);
      }
    };
    drawNaturalRut(426);
    drawNaturalRut(598);

    // Мелкозернистая снежная текстура по всей поверхности (убирает эффект пластика)
    for (let i = 0; i < 45000; i++) {
      const x = Math.random() * 1024;
      const y = Math.random() * 512;
      const sz = 1.2 + Math.random() * 2.2;
      const r = Math.random();
      ctx.fillStyle = r > 0.5
        ? 'rgba(235, 242, 250, 0.20)'
        : 'rgba(35, 42, 52, 0.22)';
      bctx.fillStyle = r > 0.5
        ? 'rgba(230, 230, 230, 0.35)'
        : 'rgba(50, 50, 50, 0.35)';
      ctx.fillRect(x, y, sz, sz);
      bctx.fillRect(x, y, sz, sz);
    }

    const mapTex = new THREE.CanvasTexture(c);
    mapTex.wrapS = mapTex.wrapT = THREE.RepeatWrapping;
    mapTex.anisotropy = 8;

    const bumpTex = new THREE.CanvasTexture(bc);
    bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;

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

  // --- СПЛОШНОЙ РЕЛЬЕФ ДО ГОРИЗОНТА (НИКАКОЙ ДОРОГИ В ВОЗДУХЕ) ---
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

    // Мягкие, естественные снежные отвалы от грейдера по краям дороги (+0.55..0.85м)
    const bankL = 0.68 + Math.sin(i * 0.34) * 0.18 + Math.cos(i * 0.78) * 0.09;
    const bankR = 0.68 + Math.cos(i * 0.31) * 0.18 + Math.sin(i * 0.74) * 0.09;
    const waveL = Math.sin(i * 0.24) * 0.25;
    const waveR = Math.cos(i * 0.27) * 0.25;

    // Ширина поверхности ±150м — полностью закрывает землю до самого горизонта
    const row = [
      { x: cx - 150.0,         y: cy + 2.40,   u: 0.00, c: [0.85, 0.90, 0.96] },
      { x: cx - 24.0,          y: cy + 1.15,   u: 0.14, c: [0.92, 0.95, 0.99] },
      { x: cx - 6.2 + waveL,   y: cy + bankL,  u: 0.26, c: [0.98, 0.99, 1.00] },
      { x: cx - 4.1,           y: cy + 0.04,   u: 0.30, c: [0.82, 0.86, 0.91] },
      { x: cx - 1.55,          y: cy - 0.06,   u: 0.41, c: [0.88, 0.91, 0.95] },
      { x: cx,                 y: cy + 0.04,   u: 0.50, c: [0.76, 0.80, 0.86] },
      { x: cx + 1.55,          y: cy - 0.06,   u: 0.59, c: [0.88, 0.91, 0.95] },
      { x: cx + 4.1,           y: cy + 0.04,   u: 0.70, c: [0.82, 0.86, 0.91] },
      { x: cx + 6.2 + waveR,   y: cy + bankR,  u: 0.74, c: [0.98, 0.99, 1.00] },
      { x: cx + 24.0,          y: cy + 1.15,   u: 0.86, c: [0.92, 0.95, 0.99] },
      { x: cx + 150.0,         y: cy + 2.40,   u: 1.00, c: [0.85, 0.90, 0.96] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i * 0.46);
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
    roughness: 0.74,
    metalness: 0.05
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);

  // --- ВЫСОКИЕ ТАЁЖНЫЕ ЕЛИ И СОСНЫ В СНЕГУ (КАК НА СКРИНАХ -34° RALLY) ---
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
        const shade = 0.86 + Math.random() * 0.26;
        mergedCol.push(col.r * shade, col.g * shade, col.b * shade);
      }
      const count = pos.length / 3;
      for (let i = 0; i < count; i++) mergedIdx.push(vertexOffset + i);
      vertexOffset += count;
    }

    // 8 ярусов тёмно-хвойных лап + снежные шапки (начинаются выше голого ствола, как в северном лесу)
    const tiers = 8;
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const y = 2.6 + frac * 7.6;
      const radius = (1 - frac * 0.76) * 2.15 + 0.32;
      const height = 2.3 - frac * 0.65;

      const foliage = new THREE.ConeGeometry(radius, height, 9, 2);
      const pAttr = foliage.attributes.position;
      for (let vi = 0; vi < pAttr.count; vi++) {
        const px = pAttr.getX(vi);
        const py = pAttr.getY(vi);
        const pz = pAttr.getZ(vi);
        const r = Math.hypot(px, pz);
        if (r > 0.1) {
          const ang = Math.atan2(pz, px);
          const jag = 1 + Math.sin(ang * 5 + t * 1.9) * 0.20 + Math.cos(ang * 3 - t) * 0.14;
          pAttr.setX(vi, px * jag);
          pAttr.setZ(vi, pz * jag);
          if (py < 0) pAttr.setY(vi, py - 0.26 * (1 - frac * 0.45));
        }
      }
      foliage.computeVertexNormals();
      foliage.translate(0, y, 0);
      addPart(foliage, t % 2 === 0 ? 0x11291b : 0x163322);

      const snowCap = new THREE.ConeGeometry(radius * 0.85, height * 0.52, 9, 1);
      const sAttr = snowCap.attributes.position;
      for (let vi = 0; vi < sAttr.count; vi++) {
        const px = sAttr.getX(vi);
        const pz = sAttr.getZ(vi);
        const r = Math.hypot(px, pz);
        if (r > 0.1) {
          const ang = Math.atan2(pz, px);
          const jag = 1 + Math.sin(ang * 5 + t * 1.9) * 0.17;
          sAttr.setX(vi, px * jag);
          sAttr.setZ(vi, pz * jag);
        }
      }
      snowCap.computeVertexNormals();
      snowCap.translate(0, y + height * 0.24, 0);
      addPart(snowCap, 0xd8e4f0);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNorm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(mergedCol, 3));
    geo.setIndex(mergedIdx);
    return geo;
  }

  // --- ГУСТОЙ СЕВЕРНЫЙ ЛЕС (СТВОЛЫ УТОПЛЕНЫ В СНЕГ, НИЧЕГО НЕ ВИСИТ) ---
  const SPRUCE_COUNT = 720;
  const TOTAL_TRACK_LEN = ROAD_SEGMENTS * SEG_LEN;

  const trunkGeo = new THREE.CylinderGeometry(0.08, 0.26, 10.2, 6);
  trunkGeo.translate(0, 4.6, 0); // низ ствола уходит на -0.5м в землю
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x2c1c12 });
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
    const dist = 7.4 + Math.pow(Math.random(), 1.35) * 32;
    const s = 0.82 + Math.random() * 1.05;

    // Точная высота рельефа на удалении dist от центра дороги
    const groundOffset = dist < 24
      ? 0.68 + ((dist - 6.2) / 17.8) * 0.47
      : 1.15 + ((dist - 24) / 126) * 1.25;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.position.set(cx + side * dist, cy + groundOffset - 0.25, z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);
    spruceInst.setMatrixAt(i, dummy.matrix);
  }

  scene.add(trunkInst, spruceInst);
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

  const snowNear = createSnowLayer(850, 0.22, 24, 32);
  const snowFar = createSnowLayer(1050, 0.36, 48, 65);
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

        // Отбираем ТОЛЬКО обод руля и его ступицу (исключаем приборку и колонку)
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

  function applyAtmosphere() {
    const btnDN = document.getElementById('btnDayNight');
    const lblMode = document.getElementById('modeLabel');
    if (btnDN) btnDN.textContent = state.isNight ? '☀️' : '🌙';
    if (lblMode) lblMode.textContent = state.isNight ? 'НОЧЬ' : 'ДЕНЬ';

    if (state.isNight) {
      scene.background = skyNightTex;
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.0115;
      hemiLight.intensity = 0.72;
      dirLight.intensity = 0.55;
      cabinLight.intensity = 0.55;
      headlightLeft.intensity = 5.2;
      headlightRight.intensity = 5.2;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.009;
      hemiLight.intensity = 1.15;
      dirLight.intensity = 1.25;
      cabinLight.intensity = 0.65;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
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
    const roadEdge = 4.25;
    const deepSnowWall = 7.20;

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
