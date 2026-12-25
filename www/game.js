/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 + 3D FPS HANDS (fps_arms.glb)
   Запуск сразу в салон без стартовых окон, авто-звук при первом касании,
   вращение штатного руля AMG, 3D-руки на руле и перехват гидроручника.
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

    // Посадка водителя (настраивается ползунками в паузе ⏸)
    seatX: -0.38,
    seatY: 1.12,
    seatZ: 0.12,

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
  const fogColorDay = new THREE.Color(0xdbe6f0);
  const fogColorNight = new THREE.Color(0x060b14);
  scene.background = fogColorDay.clone();
  scene.fog = new THREE.FogExp2(0xdbe6f0, 0.008);

  const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.05, 260);

  // --- ОСВЕЩЕНИЕ ---
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8da4be, 1.25);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfffaf0, 1.15);
  dirLight.position.set(22, 45, 25);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xe2eeff, 1.25, 2.8);
  cabinLight.position.set(0, 1.38, -0.15);

  const headlightLeft = new THREE.SpotLight(0xe0f2fe, 0, 95, Math.PI / 5, 0.45, 1.1);
  const headlightRight = new THREE.SpotLight(0xe0f2fe, 0, 95, Math.PI / 5, 0.45, 1.1);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-0.8, 0.1, -24);
  headlightRight.target.position.set(0.8, 0.1, -24);

  // --- ТЕКСТУРА ЗИМНЕЙ ДОРОГИ С КОЛЕЯМИ ---
  function createSnowRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#e8f0f7';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      ctx.fillStyle = Math.random() > 0.45 ? 'rgba(255,255,255,0.55)' : 'rgba(170,192,215,0.38)';
      ctx.fillRect(x, y, 3, 3);
    }

    const drawRut = (cx) => {
      const grad = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
      grad.addColorStop(0, 'rgba(160,185,212,0)');
      grad.addColorStop(0.28, 'rgba(130,162,196,0.55)');
      grad.addColorStop(0.5, 'rgba(105,142,182,0.75)');
      grad.addColorStop(0.72, 'rgba(130,162,196,0.55)');
      grad.addColorStop(1, 'rgba(160,185,212,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(cx - 46, 0, 92, 512);
    };
    drawRut(195);
    drawRut(317);

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(88, 0, 14, 512);
    ctx.fillRect(410, 0, 14, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 34);
    return tex;
  }

  const roadTex = createSnowRoadTexture();

  // --- ГЕНЕРАЦИЯ ТРАССЫ ---
  const ROAD_SEGMENTS = 420;
  const SEG_LEN = 3.5;

  function getRoadX(z) {
    const d = -z;
    if (d < 35) return 0;
    const k = Math.min((d - 35) / 40, 1);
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

  const halfRoad = 5.8;
  const halfBank = 28.0;

  for (let i = 0; i <= ROAD_SEGMENTS; i++) {
    const z = 40 - i * SEG_LEN;
    const cx = getRoadX(z);

    const row = [
      { x: cx - halfBank, y: 0.65, u: 0,    c: [0.88, 0.93, 0.98] },
      { x: cx - halfRoad, y: 0.0,  u: 0.18, c: [0.96, 0.99, 1.0] },
      { x: cx + halfRoad, y: 0.0,  u: 0.82, c: [0.96, 0.99, 1.0] },
      { x: cx + halfBank, y: 0.65, u: 1,    c: [0.88, 0.93, 0.98] }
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
    metalness: 0.03
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);

  // --- ЗАСНЕЖЕННЫЙ ЛЕС (INSTANCEDMESH — 60 FPS) ---
  const TREE_COUNT = 540;
  const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.6, 6);
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x3b2618 });
  const trunksInst = new THREE.InstancedMesh(trunkGeo, trunkMat, TREE_COUNT);

  const crownGeo1 = new THREE.ConeGeometry(1.75, 3.4, 7);
  const crownMat1 = new THREE.MeshLambertMaterial({ color: 0x183c28 });
  const crownsInst1 = new THREE.InstancedMesh(crownGeo1, crownMat1, TREE_COUNT);

  const crownGeo2 = new THREE.ConeGeometry(1.3, 2.8, 7);
  const crownMat2 = new THREE.MeshLambertMaterial({ color: 0x214e34 });
  const crownsInst2 = new THREE.InstancedMesh(crownGeo2, crownMat2, TREE_COUNT);

  const snowCapGeo = new THREE.ConeGeometry(1.05, 1.4, 7);
  const snowCapMat = new THREE.MeshLambertMaterial({ color: 0xeaf2f8 });
  const snowCapInst = new THREE.InstancedMesh(snowCapGeo, snowCapMat, TREE_COUNT);

  const dummy = new THREE.Object3D();
  for (let i = 0; i < TREE_COUNT; i++) {
    const z = 30 - (i / TREE_COUNT) * (ROAD_SEGMENTS * SEG_LEN - 20);
    const roadCenter = getRoadX(z);
    const side = i % 2 === 0 ? -1 : 1;
    const distFromRoad = 7.6 + Math.random() * 19;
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

  // --- СНЕГОПАД ---
  const SNOW_COUNT = 600;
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
  // --- КОНТЕЙНЕР АВТОМОБИЛЯ, ЗАГРУЗКА E63 И 3D-РУК (fps_arms.glb) ---
  const carGroup = new THREE.Group();
  scene.add(carGroup);
  carGroup.add(cabinLight, headlightLeft, headlightLeft.target, headlightRight, headlightRight.target);

  const modelStatusEl = document.getElementById('modelStatus');
  const loader = new THREE.GLTFLoader();

  let e63Model = null;
  let steeringWheelNode = null;
  let rpmArrowNode = null;
  let handsModel = null;

  // Кости скелета рук из fps_arms.glb
  const handBones = {
    L_arm: null, L_elbow: null, L_wrist: null,
    R_arm: null, R_elbow: null, R_wrist: null,
    leftFingers: [],
    rightFingers: []
  };

  // Раллийный гидроручник на центральной консоли E63
  const handbrakePivot = new THREE.Group();
  handbrakePivot.position.set(-0.04, 0.64, -0.18);
  carGroup.add(handbrakePivot);

  const hbMetalMat = new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.25, metalness: 0.85 });
  const hbGripMat = new THREE.MeshStandardMaterial({ color: 0x14171d, roughness: 0.7 });
  const hbRedMat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });

  const hbBase = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.045, 0.09), hbMetalMat);
  const hbShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.013, 0.24, 10), hbMetalMat);
  hbShaft.position.set(0, 0.12, 0);
  hbShaft.rotation.x = -0.18;
  const hbGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.016, 0.1, 12), hbGripMat);
  hbGrip.position.set(0, 0.21, -0.02);
  hbGrip.rotation.x = -0.18;
  const hbCap = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.014, 12), hbRedMat);
  hbCap.position.set(0, 0.26, -0.028);
  hbCap.rotation.x = -0.18;
  handbrakePivot.add(hbBase, hbShaft, hbGrip, hbCap);

  function updateStatusText() {
    if (state.e63Loaded && state.handsLoaded) {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#34d399';
        modelStatusEl.textContent = 'Mercedes-AMG E63 и 3D-руки загружены';
      }
      if (typeof showToast === 'function') {
        showToast('Mercedes-AMG E63 готов к заезду!', true);
      }
    } else if (state.e63Loaded) {
      if (modelStatusEl) modelStatusEl.textContent = 'Mercedes-AMG E63 загружен, грузим руки...';
    } else if (state.handsLoaded) {
      if (modelStatusEl) modelStatusEl.textContent = '3D-руки загружены, грузим Mercedes-AMG E63...';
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

  // 1. Загрузка Mercedes-AMG E63 Brabus 800 из папки www/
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

      e63Model.traverse((obj) => {
        if (obj.isMesh) {
          obj.frustumCulled = false;
          if (obj.material) {
            obj.material.side = THREE.DoubleSide;
          }
        }
        const n = (obj.name || '').toLowerCase();
        if (!steeringWheelNode && (n.includes('steer_hr') || n.includes('steering') || n.includes('volant'))) {
          steeringWheelNode = obj;
        }
        if (!rpmArrowNode && n.includes('arrow_rpm')) {
          rpmArrowNode = obj;
        }
      });

      state.e63Loaded = true;
      updateStatusText();
    },
    () => {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#fbbf24';
        modelStatusEl.textContent = 'Не найден файл машины mercedes-benz_amg_e63_brabus_800 2.glb';
      }
      if (typeof showToast === 'function') {
        showToast('Файл машины не найден в www/', false);
      }
    }
  );

  // 2. Загрузка 3D-рук (fps_arms.glb) из папки www/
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
        handsModel.scale.setScalar(0.68 / hMax);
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
          else if (bn.startsWith('L_') && (bn.includes('point') || bn.includes('middle') || bn.includes('ring') || bn.includes('pink'))) {
            handBones.leftFingers.push(obj);
          } else if (bn.startsWith('R_') && (bn.includes('point') || bn.includes('middle') || bn.includes('ring') || bn.includes('pink'))) {
            handBones.rightFingers.push(obj);
          }
        }
      });

      handBones.leftFingers.forEach((bone) => {
        bone.rotation.z = -0.52;
      });
      handBones.rightFingers.forEach((bone) => {
        bone.rotation.z = 0.52;
      });

      handsModel.position.set(state.seatX, state.seatY - 0.34, state.seatZ - 0.28);
      handsModel.rotation.set(0.15, Math.PI, 0);
      carGroup.add(handsModel);

      state.handsLoaded = true;
      updateStatusText();
    },
    () => {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#fbbf24';
        modelStatusEl.textContent = 'Не найден файл рук fps_arms.glb';
      }
    }
  );

  // --- СИНТЕЗАТОР ЗВУКА V8 BITURBO (АВТОЗАПУСК ПРИ ПЕРВОМ КАСАНИИ) ---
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
    engineGain.gain.setTargetAtTime(0.08 + state.throttle * 0.11 + rpmNorm * 0.07, audioCtx.currentTime, 0.05);

    turboOsc.frequency.setTargetAtTime(1600 + rpmNorm * 2600, audioCtx.currentTime, 0.08);
    turboGain.gain.setTargetAtTime(state.throttle * rpmNorm * 0.025, audioCtx.currentTime, 0.08);
  }

  // --- УПРАВЛЕНИЕ И СЛАЙДЕРЫ ПОСАДКИ ---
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
    slider.addEventListener('input', () => {
      state[id] = parseFloat(slider.value);
    });
  });

  document.getElementById('btnDayNight').addEventListener('click', () => {
    state.isNight = !state.isNight;
    document.getElementById('btnDayNight').textContent = state.isNight ? '☀️' : '🌙';
    document.getElementById('modeLabel').textContent = state.isNight ? 'НОЧЬ' : 'ДЕНЬ';
    if (state.isNight) {
      scene.background = fogColorNight.clone();
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.013;
      hemiLight.intensity = 0.25;
      dirLight.intensity = 0.14;
      cabinLight.intensity = 0.65;
      headlightLeft.intensity = 3.5;
      headlightRight.intensity = 3.5;
    } else {
      scene.background = fogColorDay.clone();
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.008;
      hemiLight.intensity = 1.25;
      dirLight.intensity = 1.15;
      cabinLight.intensity = 1.25;
      headlightLeft.intensity = 0;
      headlightRight.intensity = 0;
    }
  });

  document.getElementById('btnWeather').addEventListener('click', () => {
    state.snowHeavy = !state.snowHeavy;
    snowParticles.visible = state.snowHeavy;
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

  // --- ФИЗИКА, ШТАТНЫЙ РУЛЬ E63 И СКЕЛЕТНАЯ АНИМАЦИЯ 3D-РУК ---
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
    const accel = 21.5 * state.throttle;
    const braking = 34.0 * state.brake;
    const hbDrag = 14.0 * state.handbrake;
    const rollingDrag = 0.22 * state.speed + 1.2;

    state.speed += (accel - braking - hbDrag - rollingDrag) * dt;
    if (state.speed < 0) state.speed = 0;
    if (state.speed > maxSpeed) state.speed = maxSpeed;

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

    const speedFactor = Math.min(state.speed / 12, 1);
    const grip = state.handbrake > 0.1 ? 0.35 : 0.86;
    const turnRate = state.steer * (1.55 + state.handbrake * 0.95) * speedFactor;

    state.heading += turnRate * dt;
    const targetDrift = state.steer * (0.14 + state.handbrake * 0.42) * speedFactor;
    state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, dt * (state.handbrake > 0.1 ? 6.5 : 4.2));

    const moveAngle = state.heading - state.driftAngle * grip;
    state.x -= Math.sin(moveAngle) * state.speed * dt;
    state.z -= Math.cos(moveAngle) * state.speed * dt;
    state.distance += state.speed * dt;
    state.elapsedTime += dt;

    const roadCenter = getRoadX(state.z);
    const offset = state.x - roadCenter;
    if (Math.abs(offset) > 5.4) {
      const sign = Math.sign(offset);
      state.x = roadCenter + sign * 5.4;
      state.speed *= 0.96;
      state.heading += -sign * 0.65 * dt;
    }

    if (state.z < -(ROAD_SEGMENTS - 90) * SEG_LEN) {
      const shiftZ = (ROAD_SEGMENTS - 150) * SEG_LEN;
      state.z += shiftZ;
      state.x = getRoadX(state.z);
      state.heading = 0;
      state.driftAngle = 0;
    }

    carGroup.position.set(state.x, 0, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = -state.steer * (state.speed / maxSpeed) * 0.04;
    carGroup.rotation.x = (state.brake * 0.016) - (state.throttle * 0.01);

    if (steeringWheelNode) {
      steeringWheelNode.rotation.z = state.steerVisual * 1.9;
    }

    if (rpmArrowNode) {
      const rpmNorm = Math.min(Math.max((state.rpm - 800) / 6400, 0), 1);
      rpmArrowNode.rotation.z = -rpmNorm * 3.8;
    }

    const targetHbAnim = controls.handbrake ? 1 : 0;
    state.handbrakeAnim += (targetHbAnim - state.handbrakeAnim) * Math.min(1, dt * 15);
    handbrakePivot.rotation.x = state.handbrakeAnim * 0.45;

    if (handsModel) {
      handsModel.position.set(state.seatX, state.seatY - 0.34, state.seatZ - 0.28);

      if (handBones.L_arm) {
        handBones.L_arm.rotation.z = state.steerVisual * 0.35;
        handBones.L_arm.rotation.y = state.steerVisual * 0.25;
      }
      if (handBones.L_wrist) {
        handBones.L_wrist.rotation.x = state.steerVisual * 0.45;
      }

      if (handBones.R_arm) {
        handBones.R_arm.rotation.z = state.steerVisual * 0.35 * (1 - state.handbrakeAnim) - 0.48 * state.handbrakeAnim;
        handBones.R_arm.rotation.x = -0.32 * state.handbrakeAnim;
        handBones.R_arm.rotation.y = state.steerVisual * 0.25 * (1 - state.handbrakeAnim) + 0.35 * state.handbrakeAnim;
      }
      if (handBones.R_elbow) {
        handBones.R_elbow.rotation.z = 0.28 * state.handbrakeAnim;
      }
      if (handBones.R_wrist) {
        handBones.R_wrist.rotation.x = state.steerVisual * 0.45 * (1 - state.handbrakeAnim) - 0.35 * state.handbrakeAnim;
      }
    }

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

    const shake = (state.speed / maxSpeed) * 0.0035 * Math.sin(state.elapsedTime * 48);
    camera.position.set(
      state.x + state.seatX,
      state.seatY + shake,
      state.z + state.seatZ
    );
    camera.rotation.set(-0.08, state.heading - state.driftAngle * 0.32, -state.steer * 0.018);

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
      speedEl.textContent = Math.round(state.speed * 3.6);
      gearEl.textContent = state.gear;
    } else {
      camera.position.set(state.x + state.seatX, state.seatY, state.z + state.seatZ);
      if (handsModel) {
        handsModel.position.set(state.seatX, state.seatY - 0.34, state.seatZ - 0.28);
      }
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
