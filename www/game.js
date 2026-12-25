/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Реалистичная зимняя трасса с текстурами коры/хвои/льда, вешками со
   светоотражателями, морозным небом -34°, ровным вращением руля AMG и 3D-руками.
   ========================================================================== */

(() => {
  'use strict';

  const state = {
    started: true,
    paused: false,
    isNight: false,
    snowHeavy: true,
    gfx: 'high',
    soundEnabled: true,

    // Посадка водителя Mercedes-AMG E63
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,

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
    handbrakeAnim: 0,
    distance: 0,
    elapsedTime: 0,
    e63Loaded: false,
    handsLoaded: false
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
    antialias: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();

  // --- ПРОЦЕДУРНОЕ ЗИМНЕЕ НЕБО С МОРОЗНЫМИ ОБЛАКАМИ (-34°) ---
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
      grad.addColorStop(0, '#6a8caf');
      grad.addColorStop(0.45, '#9cb6cf');
      grad.addColorStop(0.82, '#cad9e6');
      grad.addColorStop(1, '#dce7f0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Перистые морозные облака
    for (let i = 0; i < 45; i++) {
      const x = Math.random() * 512;
      const y = 30 + Math.random() * 140;
      const w = 60 + Math.random() * 140;
      const h = 10 + Math.random() * 22;
      const g = ctx.createRadialGradient(x, y, 2, x, y, w * 0.5);
      g.addColorStop(0, isNight ? 'rgba(30,48,80,0.22)' : 'rgba(255,255,255,0.32)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - w * 0.5, y - h, w, h * 2);
    }
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyDayTex;

  const fogColorDay = new THREE.Color(0xcbd9e6);
  const fogColorNight = new THREE.Color(0x070d18);
  scene.fog = new THREE.FogExp2(0xcbd9e6, 0.0085);

  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.04, 260);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ ---
  const hemiLight = new THREE.HemisphereLight(0xf0f6fc, 0x768fa8, 1.25);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff7eb, 1.2);
  dirLight.position.set(28, 42, 15);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xe6f0ff, 1.1, 2.4);
  cabinLight.position.set(-0.15, 1.28, -0.35);

  const headlightLeft = new THREE.SpotLight(0xe0f2fe, 0, 120, Math.PI / 4.2, 0.4, 0.9);
  const headlightRight = new THREE.SpotLight(0xe0f2fe, 0, 120, Math.PI / 4.2, 0.4, 0.9);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-0.9, -0.2, -28);
  headlightRight.target.position.set(0.9, -0.2, -28);

  // --- ФОТОРЕАЛИСТИЧНАЯ ТЕКСТУРА ЗИМНЕЙ ДОРОГИ, ЛЕДЯНОЙ КОЛЕИ И ХВОИ ---
  function createSnowRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#dde7f0';
    ctx.fillRect(0, 0, 512, 512);

    // Зернистость снега и тени от ветра
    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.48 ? 'rgba(255, 255, 255, 0.65)' : 'rgba(125, 154, 185, 0.34)';
      ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 2);
    }

    // Две раскатанные ледяные колеи с тёмным льдом и следами шипов
    const drawRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 54, 0, cx + 54, 0);
      grad.addColorStop(0, 'rgba(115, 145, 178, 0)');
      grad.addColorStop(0.24, 'rgba(92, 126, 165, 0.65)');
      grad.addColorStop(0.5, 'rgba(65, 102, 144, 0.88)');
      grad.addColorStop(0.76, 'rgba(92, 126, 165, 0.65)');
      grad.addColorStop(1, 'rgba(115, 145, 178, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 54, 0, 108, 512);

      ctx.fillStyle = 'rgba(48, 78, 114, 0.42)';
      for (let y = 0; y < 512; y += 6) {
        ctx.fillRect(cx - 20 + (Math.random() - 0.5) * 16, y, 3, 4);
        ctx.fillRect(cx + 20 + (Math.random() - 0.5) * 16, y, 3, 4);
      }
    };
    drawRut(192);
    drawRut(320);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 38);
    return tex;
  }

  function createPineFoliageTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#0e2418';
    ctx.fillRect(0, 0, 256, 256);

    // Иголки хвои и иней
    for (let i = 0; i < 4500; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const r = Math.random();
      if (r < 0.45) ctx.fillStyle = '#143322';
      else if (r < 0.8) ctx.fillStyle = '#091a11';
      else ctx.fillStyle = 'rgba(225, 238, 248, 0.55)'; // иней на ветках
      ctx.fillRect(x, y, 2, 6);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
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
  const pineTex = createPineFoliageTexture();
  const snowflakeTex = createSnowflakeTexture();

  // --- ТРАССА С ВЫСОКИМИ РЕЛЬЕФНЫМИ СУГРОБАМИ (-34° RALLY) ---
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

  const halfRoad = 5.4;
  const ridgeEdge = 7.4;
  const farBank = 34.0;

  for (let i = 0; i <= ROAD_SEGMENTS; i++) {
    const z = 40 - i * SEG_LEN;
    const cx = getRoadX(z);
    const driftWaveL = 1.1 + Math.sin(i * 0.35) * 0.28 + Math.cos(i * 0.8) * 0.14;
    const driftWaveR = 1.1 + Math.cos(i * 0.32) * 0.28 + Math.sin(i * 0.75) * 0.14;

    const row = [
      { x: cx - farBank,   y: 1.55,       u: 0.0,  c: [0.85, 0.91, 0.97] },
      { x: cx - ridgeEdge, y: driftWaveL, u: 0.14, c: [0.98, 0.99, 1.0]  },
      { x: cx - halfRoad,  y: 0.0,        u: 0.22, c: [0.90, 0.95, 0.99] },
      { x: cx + halfRoad,  y: 0.0,        u: 0.78, c: [0.90, 0.95, 0.99] },
      { x: cx + ridgeEdge, y: driftWaveR, u: 0.86, c: [0.98, 0.99, 1.0]  },
      { x: cx + farBank,   y: 1.55,       u: 1.0,  c: [0.85, 0.91, 0.97] }
    ];

    for (const p of row) {
      vertices.push(p.x, p.y, z);
      uvs.push(p.u, i * 0.38);
      colors.push(p.c[0], p.c[1], p.c[2]);
    }
  }

  const indices = [];
  for (let i = 0; i < ROAD_SEGMENTS; i++) {
    const r0 = i * 6;
    const r1 = (i + 1) * 6;
    for (let j = 0; j < 5; j++) {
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
    roughness: 0.82,
    metalness: 0.03
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);

  // --- РАЛЛИЙНЫЕ ДОРОЖНЫЕ ВЕШКИ СО СВЕТООТРАЖАТЕЛЯМИ ВДОЛЬ СУГРОБОВ ---
  const MARKER_COUNT = 110;
  const markerPoleInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6),
    new THREE.MeshBasicMaterial({ color: 0xe65100 }),
    MARKER_COUNT
  );
  const markerReflInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.22, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MARKER_COUNT
  );

  // --- РЕАЛИСТИЧНЫЕ ЗАСНЕЖЕННЫЕ ЕЛИ С ТЕКСТУРОЙ ХВОИ И ИНЕЯ ---
  const TREE_COUNT = 520;
  const trunkInst = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.14, 0.28, 2.2, 6),
    new THREE.MeshLambertMaterial({ color: 0x261810 }),
    TREE_COUNT
  );

  const pineMat = new THREE.MeshLambertMaterial({ map: pineTex });
  const snowBranchMat = new THREE.MeshLambertMaterial({ color: 0xe8f1f8 });

  const tier1Pine = new THREE.InstancedMesh(new THREE.ConeGeometry(2.15, 2.2, 10), pineMat, TREE_COUNT);
  const tier1Snow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.88, 1.05, 10), snowBranchMat, TREE_COUNT);

  const tier2Pine = new THREE.InstancedMesh(new THREE.ConeGeometry(1.78, 2.05, 10), pineMat, TREE_COUNT);
  const tier2Snow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.54, 1.0, 10), snowBranchMat, TREE_COUNT);

  const tier3Pine = new THREE.InstancedMesh(new THREE.ConeGeometry(1.38, 1.9, 9), pineMat, TREE_COUNT);
  const tier3Snow = new THREE.InstancedMesh(new THREE.ConeGeometry(1.16, 0.92, 9), snowBranchMat, TREE_COUNT);

  const tier4Pine = new THREE.InstancedMesh(new THREE.ConeGeometry(0.94, 1.7, 8), pineMat, TREE_COUNT);
  const tier4Snow = new THREE.InstancedMesh(new THREE.ConeGeometry(0.76, 0.9, 8), snowBranchMat, TREE_COUNT);

  const dummy = new THREE.Object3D();

  for (let i = 0; i < MARKER_COUNT; i++) {
    const z = 25 - i * 13.5;
    const roadCenter = getRoadX(z);
    const side = i % 2 === 0 ? -1 : 1;
    const x = roadCenter + side * 6.35;
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(x, 0.85, z);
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
    const distFromRoad = 8.4 + Math.random() * 21;
    const x = roadCenter + side * distFromRoad;
    const s = 0.85 + Math.random() * 0.85;
    const rotY = Math.random() * Math.PI * 2;

    dummy.scale.set(s, s, s);
    dummy.rotation.set(0, rotY, 0);

    dummy.position.set(x, 1.1 * s, z);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 2.2 * s, z);
    dummy.updateMatrix();
    tier1Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 2.65 * s, z);
    dummy.updateMatrix();
    tier1Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 3.45 * s, z);
    dummy.updateMatrix();
    tier2Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 3.88 * s, z);
    dummy.updateMatrix();
    tier2Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 4.65 * s, z);
    dummy.updateMatrix();
    tier3Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 5.05 * s, z);
    dummy.updateMatrix();
    tier3Snow.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x, 5.75 * s, z);
    dummy.updateMatrix();
    tier4Pine.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 6.1 * s, z);
    dummy.updateMatrix();
    tier4Snow.setMatrixAt(i, dummy.matrix);
  }
  scene.add(
    markerPoleInst, markerReflInst,
    trunkInst,
    tier1Pine, tier1Snow,
    tier2Pine, tier2Snow,
    tier3Pine, tier3Snow,
    tier4Pine, tier4Snow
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
  // --- КОНТЕЙНЕР АВТОМОБИЛЯ, ЗАГРУЗКА E63 И 3D-РУК (fps_arms.glb) ---
  const carGroup = new THREE.Group();
  scene.add(carGroup);
  carGroup.add(cabinLight, headlightLeft, headlightLeft.target, headlightRight, headlightRight.target);

  const modelStatusEl = document.getElementById('modelStatus');
  const loader = new THREE.GLTFLoader();

  let e63Model = null;
  let rpmArrowNode = null;
  let handsModel = null;

  // Узел рулевой колонки для идеально ровного вращения руля в своей плоскости
  const wheelColumnPivot = new THREE.Group();
  const wheelSpinGroup = new THREE.Group();
  wheelColumnPivot.add(wheelSpinGroup);
  carGroup.add(wheelColumnPivot);

  const wheelCenter = new THREE.Vector3(-0.37, 0.84, -0.52);

  // Кости скелета рук из fps_arms.glb
  const handBones = {
    L_arm: null, L_elbow: null, L_wrist: null,
    R_arm: null, R_elbow: null, R_wrist: null,
    leftFingers: [],
    rightFingers: []
  };

  function updateStatusText() {
    if (state.e63Loaded && state.handsLoaded) {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#34d399';
        modelStatusEl.textContent = 'Mercedes-AMG E63 и 3D-руки загружены';
      }
      if (typeof showToast === 'function') {
        showToast('Mercedes-AMG E63 готов к заезду!', true);
      }
    }
  }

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

  // 1. Загрузка Mercedes-AMG E63 Brabus 800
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

      const steeringMeshes = [];

      e63Model.traverse((obj) => {
        if (obj.isMesh) {
          obj.frustumCulled = false;
          if (obj.material) {
            obj.material.side = THREE.DoubleSide;
          }
          const n = (obj.name || '').toLowerCase();
          if (n.includes('steer_hr') || n.includes('steering') || n.includes('volant')) {
            steeringMeshes.push(obj);
          }
        }
        const objName = (obj.name || '').toLowerCase();
        if (!rpmArrowNode && objName.includes('arrow_rpm')) {
          rpmArrowNode = obj;
        }
      });

      if (steeringMeshes.length > 0) {
        const wBox = new THREE.Box3();
        steeringMeshes.forEach((m) => wBox.expandByObject(m));
        const wCenterWorld = new THREE.Vector3();
        wBox.getCenter(wCenterWorld);
        carGroup.worldToLocal(wCenterWorld);
        wheelCenter.copy(wCenterWorld);

        wheelColumnPivot.position.copy(wheelCenter);
        wheelColumnPivot.rotation.set(-0.44, 0, 0);
        carGroup.updateMatrixWorld(true);

        steeringMeshes.forEach((mesh) => {
          wheelSpinGroup.attach(mesh);
        });

        state.seatX = Number(wheelCenter.x.toFixed(2));
        state.seatY = Number((wheelCenter.y + 0.24).toFixed(2));
        state.seatZ = Number((wheelCenter.z + 0.34).toFixed(2));

        const sx = document.getElementById('seatX');
        const sy = document.getElementById('seatY');
        const sz = document.getElementById('seatZ');
        if (sx) sx.value = state.seatX;
        if (sy) sy.value = state.seatY;
        if (sz) sz.value = state.seatZ;
      }

      state.e63Loaded = true;
      updateStatusText();
    },
    () => {
      if (typeof showToast === 'function') {
        showToast('Файл машины не найден в www/', false);
      }
    }
  );

  // 2. Загрузка 3D-рук (fps_arms.glb)
  const handsCandidates = [
    'fps_arms.glb',
    'hands.glb',
    '../fps_arms.glb'
  ];

  loadFirstAvailable(
    handsCandidates,
    (gltf) => {
      handsModel = gltf.scene;

      const hBox = new THREE.Box3().setFromObject(handsModel);
      const hSize = new THREE.Vector3();
      hBox.getSize(hSize);
      const hMax = Math.max(hSize.x, hSize.y, hSize.z);
      if (hMax > 0) {
        handsModel.scale.setScalar(0.56 / hMax);
      }

      handsModel.traverse((obj) => {
        if (obj.isMesh) {
          obj.frustumCulled = false;
        }
        if (obj.isBone) {
          const bn = obj.name || '';
          if (bn.startsWith('L_arm')) handBones.L_arm = obj;
          else if (bn.startsWith('L_elbow')) handBones.L_elbow = obj;
          else if (bn.startsWith('L_wrist')) handBones.L_wrist = obj;
          else if (bn.startsWith('R_arm')) handBones.R_arm = obj;
          else if (bn.startsWith('R_elbow')) handBones.R_elbow = obj;
          else if (bn.startsWith('R_wrist')) handBones.R_wrist = obj;
          else if (bn.startsWith('L_') && (bn.includes('point') || bn.includes('middle') || bn.includes('ring') || bn.includes('pink') || bn.includes('thumb'))) {
            handBones.leftFingers.push(obj);
          } else if (bn.startsWith('R_') && (bn.includes('point') || bn.includes('middle') || bn.includes('ring') || bn.includes('pink') || bn.includes('thumb'))) {
            handBones.rightFingers.push(obj);
          }
        }
      });

      handBones.leftFingers.forEach((bone) => {
        bone.rotation.z = -0.75;
      });
      handBones.rightFingers.forEach((bone) => {
        bone.rotation.z = 0.75;
      });
      if (handBones.L_wrist) {
        handBones.L_wrist.rotation.z = -0.7;
        handBones.L_wrist.rotation.y = 0.35;
      }
      if (handBones.R_wrist) {
        handBones.R_wrist.rotation.z = 0.7;
        handBones.R_wrist.rotation.y = -0.35;
      }

      handsModel.rotation.set(0.18, Math.PI, 0);
      carGroup.add(handsModel);

      state.handsLoaded = true;
      updateStatusText();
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

  // --- УПРАВЛЕНИЕ ---
  function bindHoldButton(id, key) {
    const el = document.getElementById(id);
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

  ['seatX', 'seatY', 'seatZ'].forEach((id) => {
    const slider = document.getElementById(id);
    if (!slider) return;
    slider.addEventListener('input', () => {
      state[id] = parseFloat(slider.value);
    });
  });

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
      cabinLight.intensity = 0.75;
      headlightLeft.intensity = 4.2;
      headlightRight.intensity = 4.2;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0085;
      hemiLight.intensity = 1.25;
      dirLight.intensity = 1.2;
      cabinLight.intensity = 1.1;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
    }
  });

  document.getElementById('btnWeather').addEventListener('click', () => {
    state.snowHeavy = !state.snowHeavy;
    snowNear.visible = state.snowHeavy;
    snowFar.visible = state.snowHeavy;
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
    state.gfx = val;
    renderer.setPixelRatio(val === 'ultra' ? Math.min(window.devicePixelRatio || 1, 2.5) : Math.min(window.devicePixelRatio || 1, 1.5));
  });

  setupSegGroup('soundGroup', (val) => {
    state.soundEnabled = val === 'on';
  });

  // --- ФИЗИКА (ВПЕРЁД + ЗАДНИЙ ХОД R), ВРАЩЕНИЕ РУЛЯ И 3D-РУКИ ---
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
    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 11);
    state.steerVisual += (targetSteer - state.steerVisual) * Math.min(1, dt * 14);

    const maxSpeed = 62.5;
    const maxReverse = -14.0;

    if (state.throttle > 0) {
      const boost = state.speed < 0 ? 34.0 : 21.5;
      state.speed += boost * dt;
    } else if (state.brake > 0) {
      if (state.speed > 0.8) {
        state.speed -= 34.0 * dt;
      } else {
        state.speed -= 13.5 * dt;
      }
    } else {
      if (Math.abs(state.speed) < 0.25) {
        state.speed = 0;
      } else {
        state.speed -= Math.sign(state.speed) * (0.22 * Math.abs(state.speed) + 1.1) * dt;
      }
    }

    if (state.handbrake > 0 && Math.abs(state.speed) > 0.1) {
      state.speed -= Math.sign(state.speed) * 16.0 * dt;
      if (Math.abs(state.speed) < 0.3) state.speed = 0;
    }

    if (state.speed > maxSpeed) state.speed = maxSpeed;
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
        ? 950 + state.throttle * 3400
        : 2100 + gearRatio * 4800 + state.handbrake * 900;
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);
    }

    const dirSign = state.speed >= 0 ? 1 : -1;
    const speedFactor = Math.min(Math.abs(state.speed) / 10, 1);
    const grip = state.handbrake > 0.1 ? 0.35 : 0.86;
    const turnRate = state.steer * dirSign * (1.55 + state.handbrake * 0.95) * speedFactor;

    state.heading += turnRate * dt;
    const targetDrift = state.speed > 1.5
      ? state.steer * (0.14 + state.handbrake * 0.42) * speedFactor
      : 0;
    state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, dt * (state.handbrake > 0.1 ? 6.5 : 4.2));

    const moveAngle = state.heading - state.driftAngle * grip;
    state.x -= Math.sin(moveAngle) * state.speed * dt;
    state.z -= Math.cos(moveAngle) * state.speed * dt;
    state.distance += Math.abs(state.speed) * dt;
    state.elapsedTime += dt;

    const roadCenter = getRoadX(state.z);
    const offset = state.x - roadCenter;
    if (Math.abs(offset) > 5.6) {
      const sign = Math.sign(offset);
      state.x = roadCenter + sign * 5.6;
      state.speed *= 0.96;
      state.heading += -sign * 0.65 * dt;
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

    carGroup.position.set(state.x, 0, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = -state.steer * (Math.abs(state.speed) / maxSpeed) * 0.035;
    carGroup.rotation.x = (state.brake * 0.015) - (state.throttle * 0.01);

    // 1. Вращаем руль строго вокруг оси рулевой колонки
    wheelSpinGroup.rotation.z = state.steerVisual * 2.2;

    // 2. Стрелка тахометра E63
    if (rpmArrowNode) {
      const rpmNorm = Math.min(Math.max((state.rpm - 800) / 6400, 0), 1);
      rpmArrowNode.rotation.z = -rpmNorm * 3.8;
    }

    // 3. 3D-руки на ободе руля и перехват на центральный тоннель при ручнике
    const targetHbAnim = controls.handbrake ? 1 : 0;
    state.handbrakeAnim += (targetHbAnim - state.handbrakeAnim) * Math.min(1, dt * 15);

    if (handsModel) {
      handsModel.position.set(
        wheelCenter.x,
        wheelCenter.y - 0.11,
        wheelCenter.z + 0.17
      );
      handsModel.rotation.set(
        0.18,
        Math.PI,
        -state.steerVisual * 0.45 * (1 - state.handbrakeAnim * 0.5)
      );

      if (handBones.L_arm) {
        handBones.L_arm.rotation.z = state.steerVisual * 0.35;
      }
      if (handBones.R_arm) {
        handBones.R_arm.rotation.z = state.steerVisual * 0.35 * (1 - state.handbrakeAnim) - 0.52 * state.handbrakeAnim;
        handBones.R_arm.rotation.x = -0.35 * state.handbrakeAnim;
        handBones.R_arm.rotation.y = 0.32 * state.handbrakeAnim;
      }
      if (handBones.R_elbow) {
        handBones.R_elbow.rotation.z = 0.25 * state.handbrakeAnim;
      }
    }

    // 4. Снегопад
    if (state.snowHeavy) {
      const updateSnowLayer = (layer, fallSpeed, speedMult, maxZ) => {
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

    // 5. Камера водителя
    const shake = (Math.abs(state.speed) / maxSpeed) * 0.003 * Math.sin(state.elapsedTime * 48);
    camLocalOffset.set(state.seatX, state.seatY + shake, state.seatZ);
    camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
    camera.position.set(state.x + camWorldPos.x, camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.28;
    camera.rotation.x = -0.09;
    camera.rotation.z = -state.steer * (Math.abs(state.speed) / maxSpeed) * 0.025;

    // Штурманские подсказки
    const lookAheadZ = state.z - 42;
    const curve = getRoadX(lookAheadZ) - getRoadX(state.z - 12);
    const pnBox = document.getElementById('pacenoteBox');
    const pnDir = document.getElementById('pacenoteDir');
    const pnSpd = document.getElementById('pacenoteSpeed');

    if (state.gear === 'R') {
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
      fpsEl.textContent = `${Math.round(frameCount / fpsTimer)} FPS`;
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
      camera.position.set(state.x + camWorldPos.x, camWorldPos.y, state.z + camWorldPos.z);
    }

    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  updatePhysics(0.016);
  requestAnimationFrame(animate);
})();
