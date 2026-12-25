/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Накатанная ледяная колея, высокие снежные сугробы по бокам (с вязкостью
   и медленным выездом при застревании), пушистые сибирские ели и заводской E63.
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

  // --- ЗИМНЕЕ НЕБО (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0, '#030712');
      grad.addColorStop(0.55, '#0b162c');
      grad.addColorStop(1, '#162642');
    } else {
      grad.addColorStop(0, '#5e82a8');
      grad.addColorStop(0.48, '#93b0cc');
      grad.addColorStop(0.84, '#c4d5e4');
      grad.addColorStop(1, '#d8e4ef');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    for (let i = 0; i < 45; i++) {
      const x = Math.random() * 512;
      const y = 30 + Math.random() * 140;
      const w = 60 + Math.random() * 140;
      const h = 10 + Math.random() * 22;
      const g = ctx.createRadialGradient(x, y, 2, x, y, w * 0.5);
      g.addColorStop(0, isNight ? 'rgba(30,48,80,0.22)' : 'rgba(255,255,255,0.34)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 0.5, y - h, w, h * 2);
    }
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyDayTex;

  const fogColorDay = new THREE.Color(0xc4d5e4);
  const fogColorNight = new THREE.Color(0x070d18);
  scene.fog = new THREE.FogExp2(0xc4d5e4, 0.0085);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 260);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ ---
  const hemiLight = new THREE.HemisphereLight(0xf2f7fc, 0x3b4856, 1.15);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff7eb, 1.25);
  dirLight.position.set(28, 42, 15);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xfff2e0, 0.65, 2.2);
  cabinLight.position.set(-0.20, 1.26, -0.35);

  const headlightLeft = new THREE.SpotLight(0xe0f2fe, 0, 125, Math.PI / 4.0, 0.4, 0.85);
  const headlightRight = new THREE.SpotLight(0xe0f2fe, 0, 125, Math.PI / 4.0, 0.4, 0.85);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-0.9, -0.2, -28);
  headlightRight.target.position.set(0.9, -0.2, -28);

  // --- НАКАТАННАЯ ЗИМНЯЯ ДОРОГА С БЛЕСТЯЩЕЙ ЛЕДЯНОЙ КОЛЕЕЙ (-34° RALLY) ---
  function createSnowRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#eef5fc';
    ctx.fillRect(0, 0, 512, 512);

    const roadGrad = ctx.createLinearGradient(75, 0, 437, 0);
    roadGrad.addColorStop(0.0, '#e6eff8');
    roadGrad.addColorStop(0.08, '#b4c5d6');
    roadGrad.addColorStop(0.28, '#93a7bd');
    roadGrad.addColorStop(0.5, '#a8bad0');
    roadGrad.addColorStop(0.72, '#93a7bd');
    roadGrad.addColorStop(0.92, '#b4c5d6');
    roadGrad.addColorStop(1.0, '#e6eff8');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(75, 0, 362, 512);

    for (let i = 0; i < 20000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.48 ? 'rgba(255, 255, 255, 0.42)' : 'rgba(42, 60, 82, 0.34)';
      ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 2);
    }

    const drawIcyRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 54, 0, cx + 54, 0);
      grad.addColorStop(0, 'rgba(45, 65, 90, 0)');
      grad.addColorStop(0.22, 'rgba(38, 58, 82, 0.78)');
      grad.addColorStop(0.5, 'rgba(24, 42, 64, 0.96)');
      grad.addColorStop(0.78, 'rgba(38, 58, 82, 0.78)');
      grad.addColorStop(1, 'rgba(45, 65, 90, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 54, 0, 108, 512);

      for (let s = -32; s <= 32; s += 6) {
        ctx.fillStyle = Math.abs(s) % 12 === 0 ? 'rgba(200, 222, 245, 0.22)' : 'rgba(18, 32, 50, 0.35)';
        ctx.fillRect(cx + s, 0, 2, 512);
      }
    };
    drawIcyRut(188);
    drawIcyRut(324);

    ctx.fillStyle = 'rgba(72, 95, 122, 0.48)';
    ctx.fillRect(72, 0, 12, 512);
    ctx.fillRect(428, 0, 12, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 38);
    return tex;
  }

  function createRoadRoughnessTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ececec';
    ctx.fillRect(0, 0, 256, 64);

    const rutRough = (cx) => {
      const g = ctx.createLinearGradient(cx - 28, 0, cx + 28, 0);
      g.addColorStop(0, '#ececec');
      g.addColorStop(0.35, '#686868');
      g.addColorStop(0.5, '#444444');
      g.addColorStop(0.65, '#686868');
      g.addColorStop(1, '#ececec');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 28, 0, 56, 64);
    };
    rutRough(94);
    rutRough(162);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 38);
    return tex;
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

  const roadTex = createSnowRoadTexture();
  const roadRoughTex = createRoadRoughnessTexture();
  const snowflakeTex = createSnowflakeTexture();

  // --- ТРАССА С ВЫСОКИМИ РЕЛЬЕФНЫМИ СУГРОБАМИ ПО БОКАМ ---
  const ROAD_SEGMENTS = 440;
  const SEG_LEN = 3.5;

  function getRoadX(z) {
    const d = -z;
    if (d < 35) return 0;
    const k = Math.min((d - 35) / 45, 1);
    return k * (
      Math.sin((d - 35) * 0.011) * 16 +
      Math.sin((d - 35) * 0.025) * 8.5 +
      Math.cos((d - 35) * 0.0045) * 20
    );
  }

  const roadGeo = new THREE.BufferGeometry();
  const vertices = [];
  const uvs = [];
  const colors = [];

  const halfRoad = 5.1;
  const bankBase = 5.8;
  const bankCrest = 7.4;
  const farField = 38.0;

  for (let i = 0; i <= ROAD_SEGMENTS; i++) {
    const z = 40 - i * SEG_LEN;
    const cx = getRoadX(z);
    const crestL = 1.25 + Math.sin(i * 0.42) * 0.28 + Math.cos(i * 0.9) * 0.12;
    const crestR = 1.25 + Math.cos(i * 0.38) * 0.28 + Math.sin(i * 0.85) * 0.12;
    const widthWaveL = Math.sin(i * 0.27) * 0.25;
    const widthWaveR = Math.cos(i * 0.31) * 0.25;

    const row = [
      { x: cx - farField,               y: 1.55,   u: 0.0,  c: [0.85, 0.91, 0.97] },
      { x: cx - bankCrest + widthWaveL, y: crestL, u: 0.11, c: [0.99, 0.99, 1.0]  },
      { x: cx - bankBase + widthWaveL,  y: 0.28,   u: 0.15, c: [0.93, 0.96, 0.99] },
      { x: cx - halfRoad,               y: 0.0,    u: 0.17, c: [0.88, 0.93, 0.98] },
      { x: cx + halfRoad,               y: 0.0,    u: 0.83, c: [0.88, 0.93, 0.98] },
      { x: cx + bankBase + widthWaveR,  y: 0.28,   u: 0.85, c: [0.93, 0.96, 0.99] },
      { x: cx + bankCrest + widthWaveR, y: crestR, u: 0.89, c: [0.99, 0.99, 1.0]  },
      { x: cx + farField,               y: 1.55,   u: 1.0,  c: [0.85, 0.91, 0.97] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i * 0.38);
      colors.push(p.c[0], p.c[1], p.c[2]);
    }
  }

  const indices = [];
  for (let i = 0; i < ROAD_SEGMENTS; i++) {
    const r0 = i * 8;
    const r1 = (i + 1) * 8;
    for (let j = 0; j < 7; j++) {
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
    roughnessMap: roadRoughTex,
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.08
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);
  // --- РАЛЛИЙНЫЕ ВЕШКИ СО СВЕТООТРАЖАТЕЛЯМИ ---
  const MARKER_COUNT = 120;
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

  // --- НОРМАЛЬНЫЕ ПУШИСТЫЕ СИБИРСКИЕ ЁЛКИ ---
  function createSpruceBoughGeometry(radius, height, radialSegs, droop) {
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, 4, false);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r > 0.05) {
        const angle = Math.atan2(vz, vx);
        const branchWave = Math.sin(angle * 8.0) * 0.22 + Math.cos(angle * 15.0) * 0.10;
        const scaleR = 1.0 + branchWave;
        pos.setX(i, vx * scaleR);
        pos.setZ(i, vz * scaleR);
        pos.setY(i, vy - Math.max(0, branchWave) * droop);
      }
    }
    geo.computeVertexNormals();
    return geo;
  }

  function createDetailedPineTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0b1e14';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 6500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = Math.random();
      if (r < 0.4) ctx.fillStyle = '#123020';
      else if (r < 0.78) ctx.fillStyle = '#07150d';
      else ctx.fillStyle = 'rgba(235, 244, 252, 0.72)';
      ctx.fillRect(x, y, 2, 7);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(4, 3);
    return tex;
  }

  const TREE_COUNT = 560;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.11, 0.26, 2.6, 7),
    new THREE.MeshLambertMaterial({ color: 0x24160e }),
    TREE_COUNT
  );

  const pineMat = new THREE.MeshLambertMaterial({ map: createDetailedPineTexture() });
  const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xf0f6fc });

  const b1Pine = new THREE.InstancedMesh(createSpruceBoughGeometry(2.35, 2.1, 24, 0.45), pineMat, TREE_COUNT);
  const b1Snow = new THREE.InstancedMesh(createSpruceBoughGeometry(2.05, 0.95, 24, 0.35), snowCapMat, TREE_COUNT);

  const b2Pine = new THREE.InstancedMesh(createSpruceBoughGeometry(1.95, 2.0, 24, 0.40), pineMat, TREE_COUNT);
  const b2Snow = new THREE.InstancedMesh(createSpruceBoughGeometry(1.68, 0.90, 24, 0.32), snowCapMat, TREE_COUNT);

  const b3Pine = new THREE.InstancedMesh(createSpruceBoughGeometry(1.55, 1.85, 20, 0.35), pineMat, TREE_COUNT);
  const b3Snow = new THREE.InstancedMesh(createSpruceBoughGeometry(1.32, 0.85, 20, 0.28), snowCapMat, TREE_COUNT);

  const b4Pine = new THREE.InstancedMesh(createSpruceBoughGeometry(1.12, 1.7, 18, 0.28), pineMat, TREE_COUNT);
  const b4Snow = new THREE.InstancedMesh(createSpruceBoughGeometry(0.92, 0.80, 18, 0.22), snowCapMat, TREE_COUNT);

  const b5Pine = new THREE.InstancedMesh(createSpruceBoughGeometry(0.68, 1.5, 14, 0.18), pineMat, TREE_COUNT);
  const b5Snow = new THREE.InstancedMesh(createSpruceBoughGeometry(0.52, 0.75, 14, 0.15), snowCapMat, TREE_COUNT);

  const dummy = new THREE.Object3D();

  for (let i = 0; i < MARKER_COUNT; i++) {
    const z = 25 - i * 12.0;
    const roadCenter = getRoadX(z);
    const side = i % 2 === 0 ? -1 : 1;
    const x = roadCenter + side * 5.65;
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, 0.82, z);
    dummy.updateMatrix();
    markerPoleInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 1.32, z);
    dummy.updateMatrix();
    markerReflInst.setMatrixAt(i, dummy.matrix);
  }

  for (let i = 0; i < TREE_COUNT; i++) {
    const z = 30 - (i / TREE_COUNT) * (ROAD_SEGMENTS * SEG_LEN - 20);
    const roadCenter = getRoadX(z);
    const side = i % 2 === 0 ? -1 : 1;
    const distFromRoad = 8.8 + Math.pow(Math.random(), 1.35) * 24;
    const x = roadCenter + side * distFromRoad;
    const s = 0.82 + Math.random() * 1.05;
    const rotY = Math.random() * Math.PI * 2;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, rotY, 0);

    dummy.position.set(x, 1.2 * s, z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 2.05 * s, z);
    dummy.updateMatrix();
    b1Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 2.52 * s, z);
    dummy.updateMatrix();
    b1Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 3.25 * s, z);
    dummy.updateMatrix();
    b2Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 3.68 * s, z);
    dummy.updateMatrix();
    b2Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 4.40 * s, z);
    dummy.updateMatrix();
    b3Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 4.80 * s, z);
    dummy.updateMatrix();
    b3Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 5.48 * s, z);
    dummy.updateMatrix();
    b4Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 5.84 * s, z);
    dummy.updateMatrix();
    b4Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 6.45 * s, z);
    dummy.updateMatrix();
    b5Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 6.76 * s, z);
    dummy.updateMatrix();
    b5Snow.setMatrixAt(i, dummy.matrix);
  }
  scene.add(
    markerPoleInst, markerReflInst,
    trunkInst,
    b1Pine, b1Snow,
    b2Pine, b2Snow,
    b3Pine, b3Snow,
    b4Pine, b4Snow,
    b5Pine, b5Snow
  );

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
    'mercedes-benz_amg_e63_brabus_800 2.glb',
    'mercedes-benz_amg_e63_brabus_800%202.glb',
    'e63.glb',
    '../mercedes-benz_amg_e63_brabus_800 2.glb'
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

  // --- УПРАВЛЕНИЕ, ВКЛАДКА "НАСТРОИТЬ" И ПРЕСЕТЫ ГРАФИКИ ---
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

  // --- ФИЗИКА НАКАТАННОЙ ЛЕДЯНОЙ ДОРОГИ, ЗАНОСОВ И ВЯЗКИХ СУГРОБОВ ---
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

    // Проверяем, насколько машина уехала в сугроб сбоку от дороги
    const roadCenter = getRoadX(state.z);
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
    const maxSnowSpeed = 7.5; // ~27 км/ч макс. в сугробе, чтобы выезжать медленно внатяг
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

    // Вязкое сопротивление глубокого снега при въезде в сугроб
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

    // Физика скользкой ледяной колеи и заносов (-34° Rally)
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

    const snowHeight = state.snowDepth * 0.38;
    const snowTiltSide = Math.sign(offset) * state.snowDepth * 0.085;
    carGroup.position.set(state.x, snowHeight, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = -state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.035 + snowTiltSide;
    carGroup.rotation.x = (state.brake * 0.015) - (state.throttle * 0.01) + state.snowDepth * 0.03;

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
        layer.position.set(state.x, 0, state.z);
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
    camera.position.set(state.x + camWorldPos.x, snowHeight + camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.32;
    camera.rotation.x = state.camPitch + state.snowDepth * 0.025;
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
      camera.position.set(state.x + camWorldPos.x, carGroup.position.y + camWorldPos.y, state.z + camWorldPos.z);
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
