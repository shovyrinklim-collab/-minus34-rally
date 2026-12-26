/* ==========================================================================
   -34° RALLY | v25 | Mercedes-AMG E63 Brabus 800
   iOS WKWebView + Three.js r128
   - Физика тяжёлого полноприводного седана в стиле Black Russia
   - AABB-коллизии с домами, АЗС, стелами и препятствиями
   - Текстурированные следы зимнего протектора с мягкими краями и затуханием
   - Центрированное вращение руля в салоне (steeringWheelPivot)
   - Нативный Web Audio V8 Bi-Turbo (60 FPS без ScriptProcessor)
   ========================================================================== */

(() => {
  'use strict';

  // -----------------------------
  // 1. КОНФИГУРАЦИЯ И СОСТОЯНИЕ
  // -----------------------------
  const STORAGE_KEY = 'minus34_rally_settings_v25';

  const defaultSettings = {
    isNight: true,
    snowEnabled: true,
    cameraMode: 'cockpit', // 'cockpit' | 'chase'
    seatX: 0.0,
    seatY: 0.0,
    seatZ: 0.0,
    fov: 68,
    camPitch: -3,
    drawDistance: 450,     // 100 .. 1000 м
    graphicsPreset: 'high',// 'low' | 'med' | 'high' | 'max' | 'ultra'
    showFps: false,
    soundEnabled: true,
    volume: 0.85
  };

  let settings = Object.assign({}, defaultSettings);
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      settings = Object.assign(settings, saved);
    }
  } catch (e) {}

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (e) {}
  }

  const state = {
    paused: true,
    started: false,
    speed: 0,           // м/с (продольная)
    vx: 0,              // м/с (боковая в локальных координатах авто)
    vz: 0,              // м/с (продольная в локальных координатах авто)
    yaw: 0,             // радианы
    yawRate: 0,         // рад/с
    posX: 0,
    posY: 0,
    posZ: 0,
    steerInput: 0,      // -1 .. 1
    steerAngle: 0,      // текущий угол рулевого управления (рад)
    wheelSpinAngle: 0,  // угол вращения колёс вокруг оси X
    throttle: 0,        // 0 .. 1
    brake: 0,           // 0 .. 1
    handbrake: false,
    gear: 1,            // -1 (R), 1..8
    rpm: 850,
    shiftTimer: 0,
    turboBoost: 0,
    lookYaw: 0,
    lookPitch: 0,
    isTouchingLook: false,
    lastTouchX: 0,
    lastTouchY: 0,
    lastTapTime: 0,
    collisionCooldown: 0,
    surfaceGrip: 1.0,
    offroadRoughness: 0,
    fpsFrames: 0,
    fpsLastTime: performance.now(),
    currentFps: 60
  };

  const controls = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    handbrake: false
  };

  // -----------------------------
  // 2. ИНИЦИАЛИЗАЦИЯ THREE.JS
  // -----------------------------
  const container = document.getElementById('canvas-container') || document.body;
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    settings.fov,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.12,
    settings.drawDistance
  );

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    logarithmicDepthBuffer: false
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  // Освещение и туман
  const fog = new THREE.FogExp2(0x070b14, 0.0024);
  scene.fog = fog;
  scene.background = new THREE.Color(0x070b14);

  const hemiLight = new THREE.HemisphereLight(0x88aadd, 0x222938, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xdce8ff, 1.15);
  dirLight.position.set(45, 90, 35);
  scene.add(dirLight);

  // -----------------------------
  // 3. ПРОЦЕДУРНЫЕ PBR-ТЕКСТУРЫ
  // -----------------------------
  function createRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    // Базовый промёрзший асфальт
    ctx.fillStyle = '#252932';
    ctx.fillRect(0, 0, 512, 512);

    // Зернистость асфальта и изморозь
    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 30 + Math.floor(Math.random() * 45);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Снежная крошка по краям полотна
    const leftGrad = ctx.createLinearGradient(0, 0, 70, 0);
    leftGrad.addColorStop(0, 'rgba(225, 235, 248, 0.92)');
    leftGrad.addColorStop(1, 'rgba(225, 235, 248, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 70, 512);

    const rightGrad = ctx.createLinearGradient(512, 0, 442, 0);
    rightGrad.addColorStop(0, 'rgba(225, 235, 248, 0.92)');
    rightGrad.addColorStop(1, 'rgba(225, 235, 248, 0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(442, 0, 70, 512);

    // Накатанные тёмные ледяные колеи в обеих полосах
    const ruts = [145, 195, 317, 367];
    ruts.forEach(rx => {
      const g = ctx.createLinearGradient(rx - 18, 0, rx + 18, 0);
      g.addColorStop(0, 'rgba(18, 22, 29, 0)');
      g.addColorStop(0.5, 'rgba(15, 19, 26, 0.72)');
      g.addColorStop(1, 'rgba(18, 22, 29, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - 18, 0, 36, 512);
    });

    // Снежный накат по центру между полосами
    const midSnow = ctx.createLinearGradient(236, 0, 276, 0);
    midSnow.addColorStop(0, 'rgba(210, 222, 238, 0)');
    midSnow.addColorStop(0.5, 'rgba(210, 222, 238, 0.25)');
    midSnow.addColorStop(1, 'rgba(210, 222, 238, 0)');
    ctx.fillStyle = midSnow;
    ctx.fillRect(236, 0, 40, 512);

    // Прерывистая разметка по центру
    ctx.fillStyle = 'rgba(235, 240, 248, 0.65)';
    ctx.fillRect(253, 30, 6, 190);
    ctx.fillRect(253, 286, 6, 190);

    // Краевые линии
    ctx.fillStyle = 'rgba(230, 235, 242, 0.45)';
    ctx.fillRect(44, 0, 5, 512);
    ctx.fillRect(463, 0, 5, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createSnowGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#dce6f4';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 6000; i++) {
      const x = Math.random() * 256;
      const y = Math.random() * 256;
      const shade = 205 + Math.floor(Math.random() * 48);
      ctx.fillStyle = `rgb(${shade - 6},${shade},${shade + 10})`;
      ctx.fillRect(x, y, 3, 3);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    return tex;
  }

  // Текстура реалистичного зимнего протектора с мягкими краями и рельефом снега
  function createTireTrackTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);

    // 1. Мягкая вдавленная основа колеи с градиентными краями (без резких границ)
    const baseGrad = ctx.createLinearGradient(0, 0, 128, 0);
    baseGrad.addColorStop(0.0, 'rgba(35, 48, 68, 0.0)');
    baseGrad.addColorStop(0.12, 'rgba(185, 202, 224, 0.35)'); // примятый светлый край
    baseGrad.addColorStop(0.22, 'rgba(42, 54, 74, 0.42)');   // тень бортика колеи
    baseGrad.addColorStop(0.5, 'rgba(30, 40, 58, 0.34)');    // дно колеи
    baseGrad.addColorStop(0.78, 'rgba(42, 54, 74, 0.42)');
    baseGrad.addColorStop(0.88, 'rgba(185, 202, 224, 0.35)');
    baseGrad.addColorStop(1.0, 'rgba(35, 48, 68, 0.0)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 128, 256);

    // 2. Рисунок направленного зимнего протектора ("ёлочка" + ламели)
    const step = 32;
    for (let y = -32; y < 288; y += step) {
      // Тёмные канавки протектора
      ctx.strokeStyle = 'rgba(22, 30, 44, 0.58)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';

      // Левая шашка
      ctx.beginPath();
      ctx.moveTo(22, y + 6);
      ctx.lineTo(58, y + 18);
      ctx.stroke();

      // Правая шашка
      ctx.beginPath();
      ctx.moveTo(106, y + 6);
      ctx.lineTo(70, y + 18);
      ctx.stroke();

      // Тонкие ламели для объёма
      ctx.strokeStyle = 'rgba(18, 25, 38, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(25, y + 18);
      ctx.lineTo(56, y + 28);
      ctx.moveTo(103, y + 18);
      ctx.lineTo(72, y + 28);
      ctx.stroke();

      // Светлый блик на спрессованном гребне снега
      ctx.strokeStyle = 'rgba(220, 232, 248, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(24, y + 11);
      ctx.lineTo(57, y + 22);
      ctx.moveTo(104, y + 11);
      ctx.lineTo(71, y + 22);
      ctx.stroke();
    }

    // 3. Центральная водоотводящая канавка
    ctx.fillStyle = 'rgba(24, 33, 48, 0.38)';
    ctx.fillRect(61, 0, 6, 256);

    // 4. Лёгкий зернистый шум снежной крошки
    for (let i = 0; i < 650; i++) {
      const rx = 14 + Math.random() * 100;
      const ry = Math.random() * 256;
      ctx.fillStyle = Math.random() > 0.5
        ? 'rgba(20, 28, 42, 0.22)'
        : 'rgba(225, 236, 250, 0.25)';
      ctx.fillRect(rx, ry, 2, 2);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 4;
    return tex;
  }

  const roadTexture = createRoadTexture();
  const snowGroundTexture = createSnowGroundTexture();
  const tireTrackTexture = createTireTrackTexture();

  // -----------------------------
  // 4. СИСТЕМА КОЛЛИЗИЙ (AABB)
  // -----------------------------
  // Каждый объект: { minX, maxX, minZ, maxZ, tag }
  const worldColliders = [];

  function registerCollider(cx, cz, halfW, halfD, tag = 'obstacle') {
    const col = {
      minX: cx - halfW,
      maxX: cx + halfW,
      minZ: cz - halfD,
      maxZ: cz + halfD,
      cx,
      cz,
      halfW,
      halfD,
      tag
    };
    worldColliders.push(col);
    return col;
  }

  function clearChunkColliders(minZ, maxZ) {
    for (let i = worldColliders.length - 1; i >= 0; i--) {
      const c = worldColliders[i];
      if (c.cz >= minZ && c.cz <= maxZ) {
        worldColliders.splice(i, 1);
      }
    }
  }

  // -----------------------------
  // 5. ЗВУКОВОЙ ДВИЖОК V8 (NATIVE WEB AUDIO)
  // -----------------------------
  class NativeV8Audio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.engineGain = null;
      this.exhaustGain = null;
      this.skidGain = null;
      this.oscLow = null;
      this.oscMid = null;
      this.oscGrowl = null;
      this.noiseNode = null;
      this.skidFilter = null;
      this.initialized = false;
    }

    init() {
      if (this.initialized) {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = settings.soundEnabled ? settings.volume : 0;
      this.masterGain.connect(this.ctx.destination);

      // Фильтр выхлопа AMG V8
      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 340;
      lowpass.Q.value = 2.4;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.25;
      lowpass.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      // Основной низкий тон V8 (Cross-Plane)
      this.oscLow = this.ctx.createOscillator();
      this.oscLow.type = 'sawtooth';
      this.oscLow.frequency.value = 32;
      this.oscLow.connect(lowpass);
      this.oscLow.start();

      // Второй цилиндровый гармоник (лёгкая расстройка для "бульканья")
      this.oscMid = this.ctx.createOscillator();
      this.oscMid.type = 'triangle';
      this.oscMid.frequency.value = 48.5;
      this.oscMid.connect(lowpass);
      this.oscMid.start();

      // Рык под нагрузкой
      this.oscGrowl = this.ctx.createOscillator();
      this.oscGrowl.type = 'sawtooth';
      this.oscGrowl.frequency.value = 64;
      const growlFilter = this.ctx.createBiquadFilter();
      growlFilter.type = 'bandpass';
      growlFilter.frequency.value = 180;
      growlFilter.Q.value = 1.6;
      this.exhaustGain = this.ctx.createGain();
      this.exhaustGain.gain.value = 0.08;
      this.oscGrowl.connect(growlFilter);
      growlFilter.connect(this.exhaustGain);
      this.exhaustGain.connect(this.masterGain);
      this.oscGrowl.start();

      // Зацикленный буфер шума для шин на снегу и отстрелов
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.noiseNode = this.ctx.createBufferSource();
      this.noiseNode.buffer = noiseBuffer;
      this.noiseNode.loop = true;

      this.skidFilter = this.ctx.createBiquadFilter();
      this.skidFilter.type = 'bandpass';
      this.skidFilter.frequency.value = 620;
      this.skidFilter.Q.value = 1.2;

      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.value = 0.0;

      this.noiseNode.connect(this.skidFilter);
      this.skidFilter.connect(this.skidGain);
      this.skidGain.connect(this.masterGain);
      this.noiseNode.start();

      this.initialized = true;
    }

    triggerCrash(intensity = 1.0) {
      if (!this.initialized || !settings.soundEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(95 * Math.min(1.4, 0.7 + intensity * 0.5), now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.26);

      gain.gain.setValueAtTime(Math.min(0.65, 0.25 + intensity * 0.4), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.3);
    }

    update(rpm, throttle, slipRatio, speedAbs, paused) {
      if (!this.initialized || !this.ctx) return;
      const now = this.ctx.currentTime;

      if (paused || !settings.soundEnabled) {
        this.masterGain.gain.setTargetAtTime(0, now, 0.06);
        return;
      }
      this.masterGain.gain.setTargetAtTime(settings.volume, now, 0.06);

      const normRpm = Math.max(0, Math.min(1, (rpm - 800) / 6400));
      const baseFreq = 26 + normRpm * 115;

      this.oscLow.frequency.setTargetAtTime(baseFreq, now, 0.03);
      this.oscMid.frequency.setTargetAtTime(baseFreq * 1.508, now, 0.03);
      this.oscGrowl.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.03);

      const loadVol = 0.18 + throttle * 0.22 + normRpm * 0.12;
      this.engineGain.gain.setTargetAtTime(loadVol, now, 0.04);
      this.exhaustGain.gain.setTargetAtTime(0.05 + throttle * 0.24 * normRpm, now, 0.04);

      const skidLevel = Math.min(0.32, (slipRatio * 0.24) + Math.min(0.12, speedAbs * 0.0025));
      this.skidGain.gain.setTargetAtTime(skidLevel, now, 0.05);
      this.skidFilter.frequency.setTargetAtTime(480 + speedAbs * 8, now, 0.06);
    }
  }

  const audioEngine = new NativeV8Audio();

  // -----------------------------
  // 6. АВТОМОБИЛЬ E63 BRABUS 800 И РУЛЬ
  // -----------------------------
  const carGroup = new THREE.Group();
  scene.add(carGroup);

  const modelPivot = new THREE.Group();
  modelPivot.rotation.y = Math.PI; // модель развёрнута лицом по -Z
  carGroup.add(modelPivot);

  const wheelSteerPivots = []; // [FL, FR]
  const wheelSpinPivots = [];  // [FL, FR, RL, RR]
  let steeringWheelPivot = null;
  let steeringWheelAxis = 'z'; // локальная ось вращения руля
  let rpmNeedleMesh = null;

  // Фары автомобиля
  const headLightL = new THREE.SpotLight(0xeef6ff, 2.6, 130, Math.PI * 0.22, 0.45, 1.1);
  headLightL.position.set(-0.72, 0.72, -2.15);
  headLightL.target.position.set(-0.85, 0.1, -28);
  carGroup.add(headLightL);
  carGroup.add(headLightL.target);

  const headLightR = new THREE.SpotLight(0xeef6ff, 2.6, 130, Math.PI * 0.22, 0.45, 1.1);
  headLightR.position.set(0.72, 0.72, -2.15);
  headLightR.target.position.set(0.85, 0.1, -28);
  carGroup.add(headLightR);
  carGroup.add(headLightR.target);

  // Стоп-сигналы
  const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x550000 });
  const brakeLightL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), brakeLightMat);
  brakeLightL.position.set(-0.72, 0.86, 2.38);
  carGroup.add(brakeLightL);

  const brakeLightR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), brakeLightMat);
  brakeLightR.position.set(0.72, 0.86, 2.38);
  carGroup.add(brakeLightR);

  // Резервная 3D-модель E63 на случай отсутствия GLB
  function createFallbackE63() {
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x111318,
      metalness: 0.85,
      roughness: 0.22
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x88aacc,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.1,
      side: THREE.DoubleSide
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.62, 4.75), bodyMat);
    chassis.position.set(0, 0.58, 0);
    modelPivot.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 2.35), glassMat);
    cabin.position.set(0, 1.12, -0.15);
    modelPivot.add(cabin);

    // Руль в салоне
    const swGroup = new THREE.Group();
    swGroup.position.set(0.42, 0.88, 0.45); // в modelPivot (развёрнут на PI -> слева от водителя)
    swGroup.rotation.x = -0.38;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.175, 0.022, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x181a20, roughness: 0.5 })
    );
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.035, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x8a929e, metalness: 0.8, roughness: 0.25 })
    );
    swGroup.add(rim);
    swGroup.add(spoke);
    modelPivot.add(swGroup);
    steeringWheelPivot = swGroup;
    steeringWheelAxis = 'z';

    // 4 колеса
    const wheelPositions = [
      { x: -0.86, y: 0.36, z: -1.48, front: true },
      { x:  0.86, y: 0.36, z: -1.48, front: true },
      { x: -0.86, y: 0.36, z:  1.45, front: false },
      { x:  0.86, y: 0.36, z:  1.45, front: false }
    ];

    const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 22);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.85 });

    wheelPositions.forEach(wp => {
      const steerP = new THREE.Group();
      steerP.position.set(wp.x, wp.y, wp.z);
      carGroup.add(steerP);

      const spinP = new THREE.Group();
      steerP.add(spinP);

      const mesh = new THREE.Mesh(tireGeo, tireMat);
      spinP.add(mesh);

      if (wp.front) wheelSteerPivots.push(steerP);
      wheelSpinPivots.push(spinP);
    });
  }

  function setupCarWheelsAndSteering(rootModel) {
    rootModel.updateMatrixWorld(true);

    const wheelCandidates = [];
    const steeringCandidates = [];

    rootModel.traverse(obj => {
      const name = (obj.name || '').toLowerCase();

      // Поиск стрелки тахометра
      if (name.includes('arrow_rpm') || name.includes('rpm_needle') || name.includes('tachometer')) {
        rpmNeedleMesh = obj;
      }

      // Поиск рулевого колеса в салоне (исключаем ходовые колёса)
      const isSteeringName =
        name.includes('steer') ||
        name.includes('rudder') ||
        name.includes('volant') ||
        name.includes('baranka') ||
        name.includes('wheelspingroup') ||
        (name.includes('wheel') && (name.includes('cockpit') || name.includes('interior') || name.includes('salon') || name.includes('hand')));

      if (isSteeringName && !name.includes('fl') && !name.includes('fr') && !name.includes('rl') && !name.includes('rr')) {
        steeringCandidates.push(obj);
      }

      // Поиск 4 ходовых колёс
      const isRoadWheel =
        (name.includes('wheel') || name.includes('tire') || name.includes('tyre') || name.includes('rim')) &&
        !isSteeringName;

      if (isRoadWheel && obj.children && obj.children.length > 0 || (isRoadWheel && obj.isMesh)) {
        // Берём верхний родительский узел колеса, если это группа
        let target = obj;
        while (
          target.parent &&
          target.parent !== rootModel &&
          (target.parent.name || '').toLowerCase().match(/wheel|tire|tyre|fl|fr|rl|rr/)
        ) {
          target = target.parent;
        }
        if (!wheelCandidates.includes(target)) {
          wheelCandidates.push(target);
        }
      }
    });

    // Центрируем руль через steeringWheelPivot в carGroup
    if (steeringCandidates.length > 0) {
      // Выбираем самый подходящий узел руля
      let steerNode = steeringCandidates.find(n => (n.name || '').toLowerCase().includes('steer')) || steeringCandidates[0];
      const box = new THREE.Box3().setFromObject(steerNode);
      if (!box.isEmpty()) {
        const centerWorld = box.getCenter(new THREE.Vector3());
        const centerLocal = carGroup.worldToLocal(centerWorld.clone());

        steeringWheelPivot = new THREE.Group();
        steeringWheelPivot.position.copy(centerLocal);
        // Наклон рулевой колонки E63 (~21 градус)
        steeringWheelPivot.rotation.x = 0.36;
        carGroup.add(steeringWheelPivot);

        steeringWheelPivot.attach(steerNode);
        steeringWheelAxis = 'z';
      }
    }

    // Если среди кандидатов колёс больше 4 (например, отдельно суппорты и шины), группируем по квадрантам X/Z
    const quadrants = {
      FL: [], // x < 0, z < 0 в carGroup
      FR: [], // x > 0, z < 0
      RL: [], // x < 0, z > 0
      RR: []  // x > 0, z > 0
    };

    wheelCandidates.forEach(node => {
      const box = new THREE.Box3().setFromObject(node);
      if (box.isEmpty()) return;
      const size = box.getSize(new THREE.Vector3());
      // Отсекаем мелкие детали интерьера или кузова
      if (size.y < 0.35 || size.y > 1.1 || size.z < 0.35 || size.z > 1.1) return;

      const centerW = box.getCenter(new THREE.Vector3());
      const centerL = carGroup.worldToLocal(centerW.clone());

      // Игнорируем всё, что находится слишком близко к центру салона (например, руль)
      if (Math.abs(centerL.x) < 0.55) return;

      const key = (centerL.z < 0 ? 'F' : 'R') + (centerL.x < 0 ? 'L' : 'R');
      quadrants[key].push({ node, centerL });
    });

    ['FL', 'FR', 'RL', 'RR'].forEach(key => {
      const items = quadrants[key];
      if (items.length === 0) return;

      // Считаем общий центр колеса в квадранте
      const avgPos = new THREE.Vector3();
      items.forEach(it => avgPos.add(it.centerL));
      avgPos.divideScalar(items.length);

      const steerPivot = new THREE.Group();
      steerPivot.position.copy(avgPos);
      carGroup.add(steerPivot);

      const spinPivot = new THREE.Group();
      steerPivot.add(spinPivot);

      items.forEach(it => {
        spinPivot.attach(it.node);
      });

      if (key === 'FL' || key === 'FR') {
        wheelSteerPivots.push(steerPivot);
      }
      wheelSpinPivots.push(spinPivot);
    });
  }

  function loadCarModel() {
    if (typeof THREE.GLTFLoader === 'undefined') {
      createFallbackE63();
      return;
    }

    const loader = new THREE.GLTFLoader();
    const candidates = [
      'e63.glb',
      'mercedes-benz_amg_e63_brabus_800 2.glb',
      'www/e63.glb'
    ];

    let idx = 0;
    function tryNext() {
      if (idx >= candidates.length) {
        createFallbackE63();
        return;
      }
      const url = candidates[idx++];
      loader.load(
        url,
        gltf => {
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const size = box.getSize(new THREE.Vector3());
          const maxDim = Math.max(size.x, size.y, size.z);
          if (maxDim > 0) {
            const scale = 4.95 / maxDim;
            model.scale.setScalar(scale);
          }

          model.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= scaledBox.min.y;

          // Настройка прозрачных стёкол и материалов
          model.traverse(child => {
            if (!child.isMesh || !child.material) return;
            const mName = (child.material.name || '').toLowerCase();
            const oName = (child.name || '').toLowerCase();
            if (
              mName.includes('glass') ||
              mName.includes('window') ||
              oName.includes('glass') ||
              oName.includes('windshield') ||
              oName.includes('window')
            ) {
              child.material.transparent = true;
              child.material.opacity = 0.24;
              child.material.roughness = 0.08;
              child.material.metalness = 0.12;
              child.material.depthWrite = false;
              child.material.side = THREE.DoubleSide;
            }
          });

          modelPivot.add(model);
          carGroup.updateMatrixWorld(true);
          setupCarWheelsAndSteering(model);
        },
        undefined,
        () => tryNext()
      );
    }

    tryNext();
  }

  loadCarModel();
  // -----------------------------
  // 7. СЛЕДЫ НА СНЕГУ (ПРОТЕКТОР С МЯГКИМИ КРАЯМИ)
  // -----------------------------
  const MAX_TRACK_SEGMENTS = 360;
  const TRACK_WIDTH = 0.34;
  const WHEEL_OFFSETS = [
    { x: -0.84, z: -1.48 }, // FL
    { x:  0.84, z: -1.48 }, // FR
    { x: -0.84, z:  1.45 }, // RL
    { x:  0.84, z:  1.45 }  // RR
  ];

  const trackGeo = new THREE.BufferGeometry();
  const totalVerts = MAX_TRACK_SEGMENTS * 4 * 4;
  const trackPositions = new Float32Array(totalVerts * 3);
  const trackUVs = new Float32Array(totalVerts * 2);
  const trackColors = new Float32Array(totalVerts * 3);

  trackGeo.setAttribute('position', new THREE.BufferAttribute(trackPositions, 3));
  trackGeo.setAttribute('uv', new THREE.BufferAttribute(trackUVs, 2));
  trackGeo.setAttribute('color', new THREE.BufferAttribute(trackColors, 3));

  const trackIndices = [];
  for (let i = 0; i < MAX_TRACK_SEGMENTS * 4; i++) {
    const base = i * 4;
    trackIndices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  trackGeo.setIndex(trackIndices);

  const trackMat = new THREE.MeshBasicMaterial({
    map: tireTrackTexture,
    transparent: true,
    opacity: 0.88,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    side: THREE.DoubleSide
  });

  const trackMesh = new THREE.Mesh(trackGeo, trackMat);
  trackMesh.frustumCulled = false;
  scene.add(trackMesh);

  let trackHead = 0;
  let lastWheelWorldPos = [null, null, null, null];
  let wheelVCoord = [0, 0, 0, 0];
  const trackBirthTime = new Float32Array(MAX_TRACK_SEGMENTS * 4);

  function updateTireTracks(nowSec, slipIntensity) {
    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);

    // Определяем, едет ли машина по снегу или в заносе по асфальту
    const onSnow = Math.abs(state.posX) > 4.2;
    const leaveTrack = onSnow || slipIntensity > 0.22 || state.handbrake;

    for (let w = 0; w < 4; w++) {
      const off = WHEEL_OFFSETS[w];
      const wx = state.posX + off.x * cosY + off.z * sinY;
      const wz = state.posZ - off.x * sinY + off.z * cosY;
      const wy = 0.018;

      const prev = lastWheelWorldPos[w];
      if (!prev) {
        lastWheelWorldPos[w] = { x: wx, z: wz };
        continue;
      }

      const dx = wx - prev.x;
      const dz = wz - prev.z;
      const dist = Math.hypot(dx, dz);

      if (dist >= 0.28) {
        if (leaveTrack && Math.abs(state.speed) > 0.4) {
          const nx = -dz / dist;
          const nz = dx / dist;
          const halfW = TRACK_WIDTH * 0.5;

          const vStart = wheelVCoord[w];
          const vEnd = vStart + dist * 0.85;
          wheelVCoord[w] = vEnd;

          const quadIdx = trackHead * 4 + w;
          const vBase = quadIdx * 4;

          // 4 вершины сегмента колеи
          const pts = [
            prev.x - nx * halfW, wy, prev.z - nz * halfW,
            prev.x + nx * halfW, wy, prev.z + nz * halfW,
            wx - nx * halfW,     wy, wz - nz * halfW,
            wx + nx * halfW,     wy, wz + nz * halfW
          ];
          const uvs = [
            0, vStart,
            1, vStart,
            0, vEnd,
            1, vEnd
          ];

          // Интенсивность протектора зависит от снега и пробуксовки
          const shade = onSnow ? 1.0 : Math.min(0.85, 0.35 + slipIntensity * 0.7);
          for (let k = 0; k < 4; k++) {
            trackPositions[(vBase + k) * 3] = pts[k * 3];
            trackPositions[(vBase + k) * 3 + 1] = pts[k * 3 + 1];
            trackPositions[(vBase + k) * 3 + 2] = pts[k * 3 + 2];

            trackUVs[(vBase + k) * 2] = uvs[k * 2];
            trackUVs[(vBase + k) * 2 + 1] = uvs[k * 2 + 1];

            trackColors[(vBase + k) * 3] = shade;
            trackColors[(vBase + k) * 3 + 1] = shade;
            trackColors[(vBase + k) * 3 + 2] = shade;
          }

          trackBirthTime[quadIdx] = nowSec;
          if (w === 3) {
            trackHead = (trackHead + 1) % MAX_TRACK_SEGMENTS;
          }
        }
        lastWheelWorldPos[w] = { x: wx, z: wz };
      }
    }

    // Плавное затухание старых следов со временем (14 секунд)
    const fadeDuration = 14.0;
    for (let q = 0; q < MAX_TRACK_SEGMENTS * 4; q++) {
      const born = trackBirthTime[q];
      if (born <= 0) continue;
      const age = nowSec - born;
      if (age > fadeDuration) {
        const vBase = q * 4;
        for (let k = 0; k < 4; k++) {
          trackPositions[(vBase + k) * 3 + 1] = -5; // убираем под землю
        }
        trackBirthTime[q] = 0;
      } else if (age > fadeDuration * 0.55) {
        const alpha = 1.0 - (age - fadeDuration * 0.55) / (fadeDuration * 0.45);
        const vBase = q * 4;
        for (let k = 0; k < 4; k++) {
          trackColors[(vBase + k) * 3] *= Math.max(0.96, alpha);
          trackColors[(vBase + k) * 3 + 1] *= Math.max(0.96, alpha);
          trackColors[(vBase + k) * 3 + 2] *= Math.max(0.96, alpha);
        }
      }
    }

    trackGeo.attributes.position.needsUpdate = true;
    trackGeo.attributes.uv.needsUpdate = true;
    trackGeo.attributes.color.needsUpdate = true;
  }

  // -----------------------------
  // 8. ГЕНЕРАЦИЯ ТРАССЫ, ДОМОВ И АЗС «РОСНЕФТЬ»
  // -----------------------------
  const CHUNK_LENGTH = 100;
  const activeChunks = new Map();

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTexture,
    roughness: 0.55,
    metalness: 0.08
  });

  const snowMat = new THREE.MeshStandardMaterial({
    map: snowGroundTexture,
    roughness: 0.92,
    metalness: 0.02
  });

  const snowBankMat = new THREE.MeshStandardMaterial({
    color: 0xdce6f5,
    roughness: 0.9
  });

  const treeTrunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.9 });
  const pineLeafMat = new THREE.MeshStandardMaterial({ color: 0x183426, roughness: 0.85 });
  const pineSnowMat = new THREE.MeshStandardMaterial({ color: 0xe6effb, roughness: 0.85 });

  function createPineTree(x, z, scale = 1.0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.8, 7), treeTrunkMat);
    trunk.position.y = 0.9;
    g.add(trunk);

    for (let i = 0; i < 3; i++) {
      const r = 1.65 - i * 0.38;
      const h = 2.3 - i * 0.3;
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), pineLeafMat);
      cone.position.y = 2.2 + i * 1.35;
      g.add(cone);

      const snowCap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.86, h * 0.48, 8), pineSnowMat);
      snowCap.position.y = 2.65 + i * 1.35;
      g.add(snowCap);
    }

    // Коллайдер ствола дерева
    registerCollider(x, z, 0.35 * scale, 0.35 * scale, 'tree');
    return g;
  }

  function createVillageHouse(x, z, rotY) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;

    const w = 6.4;
    const h = 3.2;
    const d = 5.2;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c4332, roughness: 0.88 });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    walls.position.y = h * 0.5;
    g.add(walls);

    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdce6f5, roughness: 0.8 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.2, 4), roofMat);
    roof.position.y = h + 1.05;
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);

    // Светящиеся зимние окна
    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    const win1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), winMat);
    win1.position.set(-1.5, 1.6, d * 0.5 + 0.02);
    g.add(win1);

    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), winMat);
    win2.position.set(1.5, 1.6, d * 0.5 + 0.02);
    g.add(win2);

    // Регистрируем AABB-коллайдер дома с учётом поворота
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const halfW = (w * cos + d * sin) * 0.5;
    const halfD = (w * sin + d * cos) * 0.5;
    registerCollider(x, z, halfW, halfD, 'house');

    return g;
  }

  function createRosneftStation(side, zCenter) {
    // side: 1 (справа +X) или -1 (слева -X)
    const g = new THREE.Group();
    const baseX = side * 14.5;
    g.position.set(baseX, 0, zCenter);

    // Асфальтовая площадка заезда АЗС
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 42),
      new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.65 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-side * 2.5, 0.015, 0);
    g.add(pad);

    // Фирменный жёлто-чёрный навес Роснефть
    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.35, metalness: 0.2 });
    const canopyTrimMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.5 });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 18), canopyMat);
    canopy.position.set(0, 5.2, 0);
    g.add(canopy);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.28, 18.2), canopyTrimMat);
    trim.position.set(0, 4.75, 0);
    g.add(trim);

    // Опоры навеса и топливные колонки (ТРК) + коллайдеры
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x22252c, metalness: 0.6, roughness: 0.3 });
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.4 });

    [-5.5, 5.5].forEach(pz => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.0, 0.55), pillarMat);
      pillar.position.set(0, 2.5, pz);
      g.add(pillar);

      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.85), pumpMat);
      pump.position.set(0, 0.95, pz + (pz < 0 ? 1.4 : -1.4));
      g.add(pump);

      registerCollider(baseX, zCenter + pz, 0.8, 1.5, 'rosneft_pump');
    });

    // Здание магазина при АЗС
    const shopX = baseX + side * 6.8;
    const shop = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 3.8, 14),
      new THREE.MeshStandardMaterial({ color: 0x2a2e38, roughness: 0.6 })
    );
    shop.position.set(side * 6.8, 1.9, 0);
    g.add(shop);

    const shopBand = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.55, 14.1), canopyMat);
    shopBand.position.set(side * 6.8, 3.6, 0);
    g.add(shopBand);

    registerCollider(shopX, zCenter, 2.85, 7.1, 'rosneft_shop');

    // Стела АЗС Роснефть у дороги
    const pylonX = baseX - side * 6.2;
    const pylonZ = zCenter - 15;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.8, 0.45), canopyTrimMat);
    pylon.position.set(-side * 6.2, 3.9, -15);
    g.add(pylon);

    const pylonTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.5), canopyMat);
    pylonTop.position.set(-side * 6.2, 6.9, -15);
    g.add(pylonTop);

    registerCollider(pylonX, pylonZ, 0.65, 0.35, 'rosneft_pylon');

    // Освещение под навесом
    const stationLight = new THREE.PointLight(0xfff0cc, 1.8, 32);
    stationLight.position.set(0, 4.4, 0);
    g.add(stationLight);

    return g;
  }

  function buildChunk(chunkIdx) {
    const chunkGroup = new THREE.Group();
    const zStart = chunkIdx * CHUNK_LENGTH;
    const zCenter = zStart + CHUNK_LENGTH * 0.5;

    // Дорожное полотно (ширина 9.2 м)
    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.2, CHUNK_LENGTH), roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, zCenter);
    chunkGroup.add(roadMesh);

    // Снежные поля слева и справа
    const snowLeft = new THREE.Mesh(new THREE.PlaneGeometry(260, CHUNK_LENGTH), snowMat);
    snowLeft.rotation.x = -Math.PI / 2;
    snowLeft.position.set(-134.6, -0.02, zCenter);
    chunkGroup.add(snowLeft);

    const snowRight = new THREE.Mesh(new THREE.PlaneGeometry(260, CHUNK_LENGTH), snowMat);
    snowRight.rotation.x = -Math.PI / 2;
    snowRight.position.set(134.6, -0.02, zCenter);
    chunkGroup.add(snowRight);

    // Невысокие снежные брустверы вдоль обочины (пробиваемые, без жёсткой стены)
    const bankGeo = new THREE.CylinderGeometry(0.32, 0.55, CHUNK_LENGTH, 6);
    bankGeo.rotateX(Math.PI / 2);
    const bankL = new THREE.Mesh(bankGeo, snowBankMat);
    bankL.position.set(-4.85, 0.14, zCenter);
    chunkGroup.add(bankL);

    const bankR = new THREE.Mesh(bankGeo, snowBankMat);
    bankR.position.set(4.85, 0.14, zCenter);
    chunkGroup.add(bankR);

    // Каждые ~1000 м (каждые 10 чанков) ставим АЗС «Роснефть» справа и слева
    const absChunk = Math.abs(chunkIdx);
    const hasRosneftRight = absChunk > 0 && absChunk % 10 === 0;
    const hasRosneftLeft = absChunk > 0 && (absChunk + 5) % 10 === 0;

    if (hasRosneftRight) {
      chunkGroup.add(createRosneftStation(1, zCenter));
    }
    if (hasRosneftLeft) {
      chunkGroup.add(createRosneftStation(-1, zCenter));
    }

    // Деревенские дома с коллизиями и зимние ели
    const seedBase = chunkIdx * 97;
    const pseudoRand = n => {
      const s = Math.sin(seedBase + n * 12.9898) * 43758.5453;
      return s - Math.floor(s);
    };

    for (let i = 0; i < 4; i++) {
      const localZ = zStart + 12 + i * 24;
      const side = i % 2 === 0 ? 1 : -1;

      // Не ставим дома поверх АЗС
      if ((side === 1 && hasRosneftRight) || (side === -1 && hasRosneftLeft)) continue;

      if (pseudoRand(i * 3 + 1) > 0.42) {
        const hx = side * (13.5 + pseudoRand(i * 3 + 2) * 14);
        const rotY = side === 1 ? -Math.PI * 0.5 : Math.PI * 0.5;
        chunkGroup.add(createVillageHouse(hx, localZ, rotY));
      } else {
        const tx = side * (9.5 + pseudoRand(i * 3 + 3) * 18);
        chunkGroup.add(createPineTree(tx, localZ, 0.85 + pseudoRand(i * 7) * 0.65));
      }
    }

    // Дополнительные ели в глубине леса
    for (let t = 0; t < 6; t++) {
      const side = t % 2 === 0 ? -1 : 1;
      const tx = side * (24 + pseudoRand(t * 11 + 5) * 42);
      const tz = zStart + pseudoRand(t * 13 + 2) * CHUNK_LENGTH;
      chunkGroup.add(createPineTree(tx, tz, 0.9 + pseudoRand(t * 17) * 0.8));
    }

    scene.add(chunkGroup);
    activeChunks.set(chunkIdx, { group: chunkGroup, zStart, zEnd: zStart + CHUNK_LENGTH });
  }

  function updateWorldChunks() {
    const currentChunk = Math.floor(state.posZ / CHUNK_LENGTH);
    const viewChunks = Math.max(2, Math.ceil(settings.drawDistance / CHUNK_LENGTH) + 1);

    for (let c = currentChunk - viewChunks; c <= currentChunk + viewChunks; c++) {
      if (!activeChunks.has(c)) {
        buildChunk(c);
      }
    }

    for (const [idx, data] of activeChunks.entries()) {
      if (Math.abs(idx - currentChunk) > viewChunks + 1) {
        scene.remove(data.group);
        clearChunkColliders(data.zStart - 1, data.zEnd + 1);
        activeChunks.delete(idx);
      }
    }
  }

  // -----------------------------
  // 9. СНЕГОПАД
  // -----------------------------
  const SNOW_COUNT = 1800;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 90;
    snowPos[i * 3 + 1] = Math.random() * 26;
    snowPos[i * 3 + 2] = (Math.random() - 0.5) * 90;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(
    snowGeo,
    new THREE.PointsMaterial({ color: 0xeef5ff, size: 0.16, transparent: true, opacity: 0.8 })
  );
  scene.add(snowPoints);

  function updateSnow(dt) {
    snowPoints.visible = settings.snowEnabled;
    if (!settings.snowEnabled) return;

    const arr = snowGeo.attributes.position.array;
    for (let i = 0; i < SNOW_COUNT; i++) {
      const idx = i * 3;
      arr[idx + 1] -= (3.2 + (i % 5) * 0.35) * dt;
      arr[idx] += Math.sin(performance.now() * 0.001 + i) * 0.6 * dt;

      if (arr[idx + 1] < 0) arr[idx + 1] = 25;
      if (arr[idx] - state.posX > 45) arr[idx] -= 90;
      if (arr[idx] - state.posX < -45) arr[idx] += 90;
      if (arr[idx + 2] - state.posZ > 45) arr[idx + 2] -= 90;
      if (arr[idx + 2] - state.posZ < -45) arr[idx + 2] += 90;
    }
    snowGeo.attributes.position.needsUpdate = true;
  }

  // -----------------------------
  // 10. ФИЗИКА В СТИЛЕ BLACK RUSSIA + КОЛЛИЗИИ
  // -----------------------------
  const GEAR_RATIOS = {
    '-1': -3.4,
    '1': 3.65,
    '2': 2.38,
    '3': 1.72,
    '4': 1.32,
    '5': 1.04,
    '6': 0.85,
    '7': 0.72,
    '8': 0.62
  };
  const FINAL_DRIVE = 3.15;
  const WHEEL_RADIUS = 0.36;

  function resolveCollisions(dt) {
    if (state.collisionCooldown > 0) state.collisionCooldown -= dt;

    // Полуразмеры хитбокса E63
    const carHalfW = 0.98;
    const carHalfL = 2.38;
    const cosY = Math.abs(Math.cos(state.yaw));
    const sinY = Math.abs(Math.sin(state.yaw));
    const aabbHalfX = carHalfW * cosY + carHalfL * sinY;
    const aabbHalfZ = carHalfW * sinY + carHalfL * cosY;

    for (let i = 0; i < worldColliders.length; i++) {
      const c = worldColliders[i];
      if (Math.abs(c.cz - state.posZ) > 12) continue;

      const overlapX = (aabbHalfX + c.halfW) - Math.abs(state.posX - c.cx);
      const overlapZ = (aabbHalfZ + c.halfD) - Math.abs(state.posZ - c.cz);

      if (overlapX > 0 && overlapZ > 0) {
        // Выталкиваем по оси наименьшего проникновения
        const impactSpeed = Math.hypot(state.vx, state.vz);
        if (overlapX < overlapZ) {
          const sign = state.posX >= c.cx ? 1 : -1;
          state.posX += sign * (overlapX + 0.03);
          // Гашение скорости и отскок
          state.vx *= -0.25;
          state.vz *= 0.55;
          state.yawRate += sign * Math.min(2.5, impactSpeed * 0.08);
        } else {
          const sign = state.posZ >= c.cz ? 1 : -1;
          state.posZ += sign * (overlapZ + 0.03);
          state.vz *= -0.28;
          state.vx *= 0.6;
          state.yawRate += (Math.random() - 0.5) * Math.min(2.2, impactSpeed * 0.06);
        }

        if (impactSpeed > 2.2 && state.collisionCooldown <= 0) {
          audioEngine.triggerCrash(Math.min(1.0, impactSpeed / 25));
          state.collisionCooldown = 0.25;
        }
      }
    }
  }

  function updatePhysics(dt) {
    // 1. Ввод руля, газа и тормоза (плавный инерционный отклик в духе Black Russia)
    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    const speedKmh = Math.abs(state.vz) * 3.6;

    // Уменьшаем максимальный выворот на высокой скорости, сохраняя мягкость
    const speedSteerFactor = Math.max(0.32, 1.0 - speedKmh / 340);
    const steerResponse = targetSteer !== 0 ? 3.8 : 5.2;
    state.steerInput += (targetSteer - state.steerInput) * Math.min(1, steerResponse * dt);
    state.steerAngle = state.steerInput * 0.56 * speedSteerFactor;

    const gasPressed = controls.gas ? 1 : 0;
    const brakePressed = controls.brake ? 1 : 0;
    state.handbrake = !!controls.handbrake;

    // Логика заднего хода и авто-КПП (8 передач AMG Speedshift)
    if (brakePressed && state.vz < 0.8 && !gasPressed) {
      state.gear = -1;
      state.throttle = 0.72;
      state.brake = 0;
    } else if (state.gear === -1 && gasPressed) {
      state.gear = 1;
      state.throttle = 1;
      state.brake = 0;
    } else {
      state.throttle = gasPressed;
      state.brake = brakePressed;
    }

    // Переключение передач вперёд
    if (state.gear >= 1) {
      if (state.shiftTimer > 0) {
        state.shiftTimer -= dt;
      } else {
        if (state.rpm > 6550 && state.gear < 8 && state.throttle > 0.2) {
          state.gear++;
          state.shiftTimer = 0.16;
        } else if (state.rpm < 2250 && state.gear > 1) {
          state.gear--;
          state.shiftTimer = 0.14;
        }
      }
    }

    // 2. Покрытие: асфальт vs глубокий снег за обочиной
    const offroadDist = Math.max(0, Math.abs(state.posX) - 4.6);
    const onSnow = offroadDist > 0;
    state.surfaceGrip = onSnow ? 0.68 : 0.86; // зимний скользкий асфальт и снег

    // 3. Тяга тяжёлого полноприводного седана (масса 2050 кг, 800 л.с.)
    const mass = 2050;
    const ratio = GEAR_RATIOS[String(state.gear)] || 1.0;
    const wheelOmega = Math.abs(state.vz) / WHEEL_RADIUS;
    const targetRpm = Math.max(850, Math.min(7200, (wheelOmega * Math.abs(ratio) * FINAL_DRIVE * 60) / (2 * Math.PI)));
    const freeRevRpm = 850 + state.throttle * 6100;
    const blendedRpm = state.handbrake
      ? Math.max(targetRpm, freeRevRpm * 0.85)
      : targetRpm + (freeRevRpm - targetRpm) * 0.18 * state.throttle;
    state.rpm += (blendedRpm - state.rpm) * Math.min(1, 11 * dt);

    // Кривая крутящего момента V8 Bi-Turbo (тяговитый низ и мощная середина)
    const rpmNorm = Math.max(0, Math.min(1, (state.rpm - 850) / 6350));
    const torqueCurve = 0.68 + Math.sin(rpmNorm * Math.PI) * 0.42;
    const maxWheelForce = 12800 * torqueCurve * (Math.abs(ratio) / 2.2);

    let driveForce = 0;
    if (state.gear === -1 && state.throttle > 0) {
      driveForce = -6200 * state.throttle;
    } else if (state.gear >= 1 && state.throttle > 0 && state.shiftTimer <= 0) {
      driveForce = maxWheelForce * state.throttle;
    }

    // Сопротивление воздуха, качения и глубокого снега
    const aeroDrag = 0.42 * state.vz * Math.abs(state.vz);
    const rollingDrag = (onSnow ? 920 : 260) * Math.sign(state.vz) * Math.min(1, Math.abs(state.vz));
    const brakeForce = state.brake > 0 ? -Math.sign(state.vz) * 16500 * state.brake : 0;
    const hbDrag = state.handbrake ? -Math.sign(state.vz) * 6800 : 0;

    const totalLongForce = driveForce - aeroDrag - rollingDrag + brakeForce + hbDrag;
    state.vz += (totalLongForce / mass) * dt;

    // Ограничение максимальной скорости (~315 км/ч на асфальте, ~145 км/ч по снегу)
    const maxSpeedMs = onSnow ? 40 : 88;
    if (state.vz > maxSpeedMs) state.vz = maxSpeedMs;
    if (state.vz < -16) state.vz = -16;
    if (Math.abs(state.vz) < 0.04 && state.throttle === 0) state.vz = 0;

    // 4. Поворот и снос в стиле Black Russia (инерционный занос без "рельсов")
    const forwardSign = state.vz >= -0.1 ? 1 : -1;
    const speedFactor = Math.min(1, Math.abs(state.vz) / 4.5);

    // Целевая угловая скорость от руля
    let desiredYawRate = state.steerAngle * 2.15 * speedFactor * forwardSign;
    if (state.handbrake && Math.abs(state.vz) > 3.0) {
      // Ручник забрасывает заднюю ось
      desiredYawRate *= 1.62;
    }

    // Инерция корпуса при входе в поворот (тяжёлый седан)
    const yawInertia = state.handbrake ? 4.2 : 5.4;
    state.yawRate += (desiredYawRate - state.yawRate) * Math.min(1, yawInertia * dt);
    state.yaw += state.yawRate * dt;

    // Боковое скольжение (центробежная сила при повороте)
    const centrifugal = -state.vz * state.yawRate * 0.88;
    state.vx += centrifugal * dt;

    // Боковое сцепление шин (на снегу или с ручником сцепление падает -> плавный занос)
    const lateralGrip = state.handbrake
      ? 1.35
      : (onSnow ? 2.45 : 3.65) * (1.0 - Math.min(0.35, Math.abs(state.yawRate) * 0.14));
    state.vx -= state.vx * Math.min(1, lateralGrip * dt);

    // 5. Перевод локальных скоростей (vx, vz) в мировые координаты (X, Z)
    // Вперёд для машины — направление -Z при yaw = 0
    const sinY = Math.sin(state.yaw);
    const cosY = Math.cos(state.yaw);

    const worldVx = state.vx * cosY - state.vz * sinY;
    const worldVz = -state.vx * sinY - state.vz * cosY;

    state.posX += worldVx * dt;
    state.posZ += worldVz * dt;
    state.speed = state.vz;

    // Проверка AABB-коллизий с домами и АЗС
    resolveCollisions(dt);

    // 6. Обновление трансформов 3D-модели, колёс и руля в салоне
    carGroup.position.set(state.posX, 0, state.posZ);
    carGroup.rotation.y = state.yaw;

    // Лёгкий крен кузова в повороте и при разгоне/торможении (ощущение массы)
    const targetRoll = Math.max(-0.065, Math.min(0.065, state.vx * 0.012));
    const targetPitch = Math.max(-0.035, Math.min(0.035, (totalLongForce / mass) * 0.0035));
    modelPivot.rotation.z += (targetRoll - modelPivot.rotation.z) * Math.min(1, 8 * dt);
    modelPivot.rotation.x += (targetPitch - modelPivot.rotation.x) * Math.min(1, 8 * dt);

    // Вращение передних колёс (поворот) и всех 4 колёс (качение)
    wheelSteerPivots.forEach(p => {
      p.rotation.y = state.steerAngle;
    });

    state.wheelSpinAngle += (state.vz / WHEEL_RADIUS) * dt;
    wheelSpinPivots.forEach(p => {
      p.rotation.x = -state.wheelSpinAngle;
    });

    // Вращение руля в салоне (узел steeringWheelPivot)
    if (steeringWheelPivot) {
      steeringWheelPivot.rotation[steeringWheelAxis] = -state.steerAngle * 6.4;
    }

    // Стрелка тахометра в салоне
    if (rpmNeedleMesh) {
      const rpmRatio = Math.max(0, Math.min(1, (state.rpm - 800) / 6400));
      rpmNeedleMesh.rotation.z = -rpmRatio * 3.8;
    }

    // Стоп-сигналы
    brakeLightMat.color.setHex(state.brake > 0 || state.handbrake ? 0xff1a1a : 0x4a0505);

    // Интенсивность проскальзывания для следов и звука
    const slipRatio = Math.min(1, Math.abs(state.vx) / Math.max(3, Math.abs(state.vz)));
    updateTireTracks(performance.now() * 0.001, slipRatio);
    audioEngine.update(state.rpm, state.throttle, slipRatio, Math.abs(state.vz), state.paused);
  }

  // -----------------------------
  // 11. КАМЕРА И СВОБОДНЫЙ ОБЗОР ПАЛЬЦЕМ
  // -----------------------------
  function updateCamera(dt) {
    const sinY = Math.sin(state.yaw);
    const cosY = Math.cos(state.yaw);

    if (settings.cameraMode === 'cockpit') {
      // Позиция глаз водителя (левый руль: X ≈ -0.42 в carGroup)
      const localX = -0.42 + settings.seatX;
      const localY = 1.16 + settings.seatY;
      const localZ = -0.08 + settings.seatZ;

      const camX = state.posX + localX * cosY + localZ * sinY;
      const camZ = state.posZ - localX * sinY + localZ * cosY;

      camera.position.set(camX, localY, camZ);

      const euler = new THREE.Euler(
        THREE.MathUtils.degToRad(settings.camPitch) + state.lookPitch,
        state.yaw + state.lookYaw,
        -modelPivot.rotation.z * 0.45,
        'YXZ'
      );
      camera.quaternion.setFromEuler(euler);
    } else {
      // Камера от 3-го лица с инерцией и свободным обзором
      const totalYaw = state.yaw + state.lookYaw;
      const dist = 6.4 + Math.min(1.4, Math.abs(state.vz) * 0.02);
      const height = 2.15 + Math.sin(state.lookPitch) * 2.2;

      const targetX = state.posX + Math.sin(totalYaw) * dist;
      const targetZ = state.posZ + Math.cos(totalYaw) * dist;

      camera.position.lerp(new THREE.Vector3(targetX, Math.max(0.8, height), targetZ), Math.min(1, 10 * dt));
      camera.lookAt(
        state.posX - Math.sin(state.yaw) * 3.5,
        1.15,
        state.posZ - Math.cos(state.yaw) * 3.5
      );
    }
  }

  // Свободный обзор пальцем на экране + двойной тап для центровки
  renderer.domElement.addEventListener('touchstart', e => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      state.isTouchingLook = true;
      state.lastTouchX = t.clientX;
      state.lastTouchY = t.clientY;

      const now = performance.now();
      if (now - state.lastTapTime < 280) {
        state.lookYaw = 0;
        state.lookPitch = 0;
      }
      state.lastTapTime = now;
    }
  }, { passive: true });

  renderer.domElement.addEventListener('touchmove', e => {
    if (!state.isTouchingLook || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - state.lastTouchX;
    const dy = t.clientY - state.lastTouchY;
    state.lastTouchX = t.clientX;
    state.lastTouchY = t.clientY;

    state.lookYaw = Math.max(-2.3, Math.min(2.3, state.lookYaw - dx * 0.0055));
    state.lookPitch = Math.max(-0.65, Math.min(0.65, state.lookPitch - dy * 0.0045));
  }, { passive: true });

  renderer.domElement.addEventListener('touchend', () => {
    state.isTouchingLook = false;
  }, { passive: true });

  // -----------------------------
  // 12. ПРИМЕНЕНИЕ НАСТРОЕК И HUD
  // -----------------------------
  function applyEnvironmentSettings() {
    if (settings.isNight) {
      scene.background.setHex(0x060912);
      fog.color.setHex(0x060912);
      hemiLight.intensity = 0.72;
      dirLight.intensity = 0.55;
      headLightL.intensity = 2.8;
      headLightR.intensity = 2.8;
    } else {
      scene.background.setHex(0x9fb5cc);
      fog.color.setHex(0x9fb5cc);
      hemiLight.intensity = 1.35;
      dirLight.intensity = 1.45;
      headLightL.intensity = 0.4;
      headLightR.intensity = 0.4;
    }

    camera.fov = settings.fov;
    camera.far = settings.drawDistance;
    camera.updateProjectionMatrix();

    // Плотность тумана синхронизирована с дальностью прорисовки (100..1000 м)
    fog.density = 2.15 / Math.max(100, settings.drawDistance);

    const dprMap = { low: 1.0, med: 1.25, high: 1.5, max: 1.85, ultra: 2.0 };
    const targetDpr = Math.min(window.devicePixelRatio || 1, dprMap[settings.graphicsPreset] || 1.5);
    renderer.setPixelRatio(targetDpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
  }

  function bindUI() {
    const startBtn = document.getElementById('btn-start') || document.getElementById('start-btn');
    const menuOverlay = document.getElementById('menu-overlay') || document.getElementById('start-screen');
    const settingsBtn = document.getElementById('btn-settings');
    const settingsPanel = document.getElementById('settings-panel');
    const closeSettingsBtn = document.getElementById('btn-close-settings');

    if (startBtn) {
      startBtn.addEventListener('click', () => {
        audioEngine.init();
        state.started = true;
        state.paused = false;
        if (menuOverlay) menuOverlay.style.display = 'none';
      });
    }

    if (settingsBtn && settingsPanel) {
      settingsBtn.addEventListener('click', () => {
        settingsPanel.style.display = 'flex';
        state.paused = true;
      });
    }

    if (closeSettingsBtn && settingsPanel) {
      closeSettingsBtn.addEventListener('click', () => {
        settingsPanel.style.display = 'none';
        if (state.started) state.paused = false;
        saveSettings();
      });
    }

    // Привязка педалей и кнопок управления
    function bindHoldButton(id, key) {
      const el = document.getElementById(id);
      if (!el) return;
      const down = e => {
        e.preventDefault();
        audioEngine.init();
        controls[key] = true;
        el.classList.add('active');
      };
      const up = e => {
        e.preventDefault();
        controls[key] = false;
        el.classList.remove('active');
      };
      el.addEventListener('touchstart', down, { passive: false });
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
      el.addEventListener('mousedown', down);
      el.addEventListener('mouseup', up);
      el.addEventListener('mouseleave', up);
    }

    bindHoldButton('btn-left', 'left');
    bindHoldButton('btn-right', 'right');
    bindHoldButton('btn-gas', 'gas');
    bindHoldButton('btn-brake', 'brake');
    bindHoldButton('btn-handbrake', 'handbrake');

    // Клавиатура (для тестирования в браузере)
    window.addEventListener('keydown', e => {
      audioEngine.init();
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') controls.left = true;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') controls.right = true;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') controls.gas = true;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') controls.brake = true;
      if (e.code === 'Space') controls.handbrake = true;
      if (e.code === 'KeyC') {
        settings.cameraMode = settings.cameraMode === 'cockpit' ? 'chase' : 'cockpit';
        state.lookYaw = 0;
        state.lookPitch = 0;
        saveSettings();
      }
    });

    window.addEventListener('keyup', e => {
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') controls.left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') controls.right = false;
      if (e.code === 'KeyW' || e.code === 'ArrowUp') controls.gas = false;
      if (e.code === 'KeyS' || e.code === 'ArrowDown') controls.brake = false;
      if (e.code === 'Space') controls.handbrake = false;
    });

    // Переключение камеры
    const camBtn = document.getElementById('btn-camera');
    if (camBtn) {
      camBtn.addEventListener('click', () => {
        settings.cameraMode = settings.cameraMode === 'cockpit' ? 'chase' : 'cockpit';
        state.lookYaw = 0;
        state.lookPitch = 0;
        saveSettings();
      });
    }

    // Ползунок дальности прорисовки (100–1000 м)
    const drawSlider = document.getElementById('draw-distance-slider') || document.getElementById('setting-draw-distance');
    const drawVal = document.getElementById('draw-distance-val');
    if (drawSlider) {
      drawSlider.min = '100';
      drawSlider.max = '1000';
      drawSlider.step = '50';
      drawSlider.value = String(settings.drawDistance);
      if (drawVal) drawVal.textContent = `${settings.drawDistance} м`;
      drawSlider.addEventListener('input', () => {
        settings.drawDistance = Number(drawSlider.value);
        if (drawVal) drawVal.textContent = `${settings.drawDistance} м`;
        applyEnvironmentSettings();
        saveSettings();
      });
    }

    // День / Ночь
    const dayNightBtn = document.getElementById('btn-day-night') || document.getElementById('setting-day-night');
    if (dayNightBtn) {
      dayNightBtn.addEventListener('click', () => {
        settings.isNight = !settings.isNight;
        applyEnvironmentSettings();
        saveSettings();
      });
    }

    // Снег Вкл/Выкл
    const snowBtn = document.getElementById('btn-snow') || document.getElementById('setting-snow');
    if (snowBtn) {
      snowBtn.addEventListener('click', () => {
        settings.snowEnabled = !settings.snowEnabled;
        saveSettings();
      });
    }

    // Регулировка посадки, FOV и наклона камеры
    function bindRange(id, prop, valId, suffix = '') {
      const el = document.getElementById(id);
      const out = document.getElementById(valId);
      if (!el) return;
      el.value = String(settings[prop]);
      if (out) out.textContent = `${settings[prop]}${suffix}`;
      el.addEventListener('input', () => {
        settings[prop] = Number(el.value);
        if (out) out.textContent = `${settings[prop]}${suffix}`;
        applyEnvironmentSettings();
        saveSettings();
      });
    }

    bindRange('seat-x', 'seatX', 'seat-x-val', ' м');
    bindRange('seat-y', 'seatY', 'seat-y-val', ' м');
    bindRange('seat-z', 'seatZ', 'seat-z-val', ' м');
    bindRange('cam-fov', 'fov', 'cam-fov-val', '°');
    bindRange('cam-pitch', 'camPitch', 'cam-pitch-val', '°');
  }

  function updateHUD(now) {
    const speedEl = document.getElementById('hud-speed') || document.getElementById('speed-val');
    const gearEl = document.getElementById('hud-gear') || document.getElementById('gear-val');
    const rpmEl = document.getElementById('hud-rpm') || document.getElementById('rpm-val');
    const fpsEl = document.getElementById('hud-fps') || document.getElementById('fps-counter');

    if (speedEl) speedEl.textContent = String(Math.round(Math.abs(state.vz) * 3.6));
    if (gearEl) gearEl.textContent = state.gear === -1 ? 'R' : String(state.gear);
    if (rpmEl) rpmEl.textContent = String(Math.round(state.rpm));

    state.fpsFrames++;
    if (now - state.fpsLastTime >= 500) {
      state.currentFps = Math.round((state.fpsFrames * 1000) / (now - state.fpsLastTime));
      state.fpsFrames = 0;
      state.fpsLastTime = now;
      if (fpsEl) {
        fpsEl.style.display = settings.showFps ? 'block' : 'none';
        fpsEl.textContent = `${state.currentFps} FPS`;
      }
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // -----------------------------
  // 13. ГЛАВНЫЙ ЦИКЛ 60 FPS
  // -----------------------------
  applyEnvironmentSettings();
  bindUI();
  updateWorldChunks();

  let lastFrameTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);

    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (!state.paused) {
      updatePhysics(dt);
      updateWorldChunks();
      updateSnow(dt);
    }

    updateCamera(dt);
    updateHUD(now);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
