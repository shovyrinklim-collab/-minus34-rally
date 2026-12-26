/* ==========================================================================
   -34° RALLY | v25.1 | Mercedes-AMG E63 Brabus 800
   Полная привязка ко всем ID из www/index.html + физика Black Russia
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_v25_1';

  const defaultSettings = {
    isNight: true,
    snowEnabled: true,
    cameraMode: 'cockpit', // 'cockpit' | 'chase'
    seatX: -0.37,
    seatY: 1.09,
    seatZ: -0.22,
    fov: 66,
    camPitch: -0.10,
    drawDistance: 550,
    graphicsPreset: 'high',
    showFps: true,
    soundEnabled: true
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
    vx: 0,
    vz: 0,
    speed: 0,
    yaw: 0,
    yawRate: 0,
    posX: 0,
    posZ: 0,
    distanceMeters: 0,
    elapsedTime: 0,
    steerInput: 0,
    steerAngle: 0,
    wheelSpinAngle: 0,
    throttle: 0,
    brake: 0,
    handbrake: false,
    gear: 1,
    rpm: 850,
    shiftTimer: 0,
    lookYaw: 0,
    lookPitch: 0,
    isTouchingLook: false,
    lastTouchX: 0,
    lastTouchY: 0,
    lastTapTime: 0,
    collisionCooldown: 0,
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

  function showToast(msg) {
    const box = document.getElementById('toastBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.add('show');
    clearTimeout(box._timer);
    box._timer = setTimeout(() => box.classList.remove('show'), 2000);
  }

  // -----------------------------
  // 1. THREE.JS НА СУЩЕСТВУЮЩЕМ #gameCanvas
  // -----------------------------
  const canvas = document.getElementById('gameCanvas');
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    settings.fov,
    window.innerWidth / Math.max(1, window.innerHeight),
    0.1,
    settings.drawDistance
  );

  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const fog = new THREE.FogExp2(0x060a10, 0.0022);
  scene.fog = fog;
  scene.background = new THREE.Color(0x060a10);

  const hemiLight = new THREE.HemisphereLight(0x88aadd, 0x222938, 0.85);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xdce8ff, 1.1);
  dirLight.position.set(45, 90, 35);
  scene.add(dirLight);

  // -----------------------------
  // 2. ПРОЦЕДУРНЫЕ ТЕКСТУРЫ (ДОРОГА, СНЕГ, ПРОТЕКТОР)
  // -----------------------------
  function createRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#242832';
    ctx.fillRect(0, 0, 512, 512);

    for (let i = 0; i < 16000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 30 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgb(${v},${v + 3},${v + 9})`;
      ctx.fillRect(x, y, 2, 2);
    }

    const leftGrad = ctx.createLinearGradient(0, 0, 72, 0);
    leftGrad.addColorStop(0, 'rgba(225, 235, 248, 0.92)');
    leftGrad.addColorStop(1, 'rgba(225, 235, 248, 0)');
    ctx.fillStyle = leftGrad;
    ctx.fillRect(0, 0, 72, 512);

    const rightGrad = ctx.createLinearGradient(512, 0, 440, 0);
    rightGrad.addColorStop(0, 'rgba(225, 235, 248, 0.92)');
    rightGrad.addColorStop(1, 'rgba(225, 235, 248, 0)');
    ctx.fillStyle = rightGrad;
    ctx.fillRect(440, 0, 72, 512);

    [145, 195, 317, 367].forEach(rx => {
      const g = ctx.createLinearGradient(rx - 18, 0, rx + 18, 0);
      g.addColorStop(0, 'rgba(18, 22, 29, 0)');
      g.addColorStop(0.5, 'rgba(14, 18, 25, 0.72)');
      g.addColorStop(1, 'rgba(18, 22, 29, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(rx - 18, 0, 36, 512);
    });

    ctx.fillStyle = 'rgba(235, 240, 248, 0.65)';
    ctx.fillRect(253, 30, 6, 190);
    ctx.fillRect(253, 286, 6, 190);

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

    for (let i = 0; i < 5500; i++) {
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

  function createTireTrackTexture() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 128, 256);

    const baseGrad = ctx.createLinearGradient(0, 0, 128, 0);
    baseGrad.addColorStop(0.0, 'rgba(35, 48, 68, 0.0)');
    baseGrad.addColorStop(0.12, 'rgba(185, 202, 224, 0.35)');
    baseGrad.addColorStop(0.22, 'rgba(42, 54, 74, 0.44)');
    baseGrad.addColorStop(0.5, 'rgba(28, 38, 56, 0.36)');
    baseGrad.addColorStop(0.78, 'rgba(42, 54, 74, 0.44)');
    baseGrad.addColorStop(0.88, 'rgba(185, 202, 224, 0.35)');
    baseGrad.addColorStop(1.0, 'rgba(35, 48, 68, 0.0)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 128, 256);

    for (let y = -32; y < 288; y += 32) {
      ctx.strokeStyle = 'rgba(20, 28, 42, 0.6)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(22, y + 6);
      ctx.lineTo(58, y + 18);
      ctx.moveTo(106, y + 6);
      ctx.lineTo(70, y + 18);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(220, 232, 248, 0.32)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(24, y + 11);
      ctx.lineTo(57, y + 22);
      ctx.moveTo(104, y + 11);
      ctx.lineTo(71, y + 22);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(24, 33, 48, 0.38)';
    ctx.fillRect(61, 0, 6, 256);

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
  // 3. СИСТЕМА КОЛЛИЗИЙ (AABB)
  // -----------------------------
  const worldColliders = [];

  function registerCollider(cx, cz, halfW, halfD, tag = 'obstacle') {
    worldColliders.push({ cx, cz, halfW, halfD, tag });
  }

  function clearChunkColliders(minZ, maxZ) {
    for (let i = worldColliders.length - 1; i >= 0; i--) {
      if (worldColliders[i].cz >= minZ && worldColliders[i].cz <= maxZ) {
        worldColliders.splice(i, 1);
      }
    }
  }

  // -----------------------------
  // 4. ЗВУК V8 BITURBO (WEB AUDIO API)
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
      this.masterGain.gain.value = settings.soundEnabled ? 0.8 : 0;
      this.masterGain.connect(this.ctx.destination);

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 340;
      lowpass.Q.value = 2.4;

      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.25;
      lowpass.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.oscLow = this.ctx.createOscillator();
      this.oscLow.type = 'sawtooth';
      this.oscLow.frequency.value = 32;
      this.oscLow.connect(lowpass);
      this.oscLow.start();

      this.oscMid = this.ctx.createOscillator();
      this.oscMid.type = 'triangle';
      this.oscMid.frequency.value = 48.5;
      this.oscMid.connect(lowpass);
      this.oscMid.start();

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

      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noiseNode = this.ctx.createBufferSource();
      noiseNode.buffer = noiseBuffer;
      noiseNode.loop = true;

      this.skidFilter = this.ctx.createBiquadFilter();
      this.skidFilter.type = 'bandpass';
      this.skidFilter.frequency.value = 620;

      this.skidGain = this.ctx.createGain();
      this.skidGain.gain.value = 0;

      noiseNode.connect(this.skidFilter);
      this.skidFilter.connect(this.skidGain);
      this.skidGain.connect(this.masterGain);
      noiseNode.start();

      this.initialized = true;
    }

    triggerCrash(intensity = 1.0) {
      if (!this.initialized || !settings.soundEnabled || !this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(90 * Math.min(1.4, 0.7 + intensity * 0.5), now);
      osc.frequency.exponentialRampToValueAtTime(24, now + 0.25);
      gain.gain.setValueAtTime(Math.min(0.6, 0.25 + intensity * 0.35), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }

    update(rpm, throttle, slipRatio, speedAbs, paused) {
      if (!this.initialized || !this.ctx) return;
      const now = this.ctx.currentTime;
      if (paused || !settings.soundEnabled) {
        this.masterGain.gain.setTargetAtTime(0, now, 0.06);
        return;
      }
      this.masterGain.gain.setTargetAtTime(0.8, now, 0.06);

      const normRpm = Math.max(0, Math.min(1, (rpm - 800) / 6400));
      const baseFreq = 26 + normRpm * 115;
      this.oscLow.frequency.setTargetAtTime(baseFreq, now, 0.03);
      this.oscMid.frequency.setTargetAtTime(baseFreq * 1.508, now, 0.03);
      this.oscGrowl.frequency.setTargetAtTime(baseFreq * 2.0, now, 0.03);

      this.engineGain.gain.setTargetAtTime(0.18 + throttle * 0.22 + normRpm * 0.12, now, 0.04);
      this.exhaustGain.gain.setTargetAtTime(0.05 + throttle * 0.24 * normRpm, now, 0.04);

      const skidLevel = Math.min(0.3, slipRatio * 0.24 + Math.min(0.1, speedAbs * 0.002));
      this.skidGain.gain.setTargetAtTime(skidLevel, now, 0.05);
      this.skidFilter.frequency.setTargetAtTime(480 + speedAbs * 8, now, 0.06);
    }
  }

  const audioEngine = new NativeV8Audio();

  // -----------------------------
  // 5. MERCEDES-AMG E63 BRABUS 800 И РУЛЬ В САЛОНЕ
  // -----------------------------
  const carGroup = new THREE.Group();
  scene.add(carGroup);

  const modelPivot = new THREE.Group();
  modelPivot.rotation.y = Math.PI;
  carGroup.add(modelPivot);

  const wheelSteerPivots = [];
  const wheelSpinPivots = [];
  let steeringWheelPivot = null;
  let rpmNeedleMesh = null;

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

  const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x4a0505 });
  const brakeLightL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), brakeLightMat);
  brakeLightL.position.set(-0.72, 0.86, 2.38);
  carGroup.add(brakeLightL);

  const brakeLightR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), brakeLightMat);
  brakeLightR.position.set(0.72, 0.86, 2.38);
  carGroup.add(brakeLightR);

  function createFallbackE63() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.85, roughness: 0.22 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x88aacc, transparent: true, opacity: 0.22, roughness: 0.08, side: THREE.DoubleSide
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.62, 4.75), bodyMat);
    chassis.position.set(0, 0.58, 0);
    modelPivot.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.52, 2.35), glassMat);
    cabin.position.set(0, 1.12, -0.15);
    modelPivot.add(cabin);

    const swGroup = new THREE.Group();
    swGroup.position.set(-0.37, 0.86, -0.52);
    swGroup.rotation.x = 0.36;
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
    carGroup.add(swGroup);
    steeringWheelPivot = swGroup;

    const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 22);
    tireGeo.rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.85 });

    [
      { x: -0.86, y: 0.36, z: -1.48, front: true },
      { x:  0.86, y: 0.36, z: -1.48, front: true },
      { x: -0.86, y: 0.36, z:  1.45, front: false },
      { x:  0.86, y: 0.36, z:  1.45, front: false }
    ].forEach(wp => {
      const steerP = new THREE.Group();
      steerP.position.set(wp.x, wp.y, wp.z);
      carGroup.add(steerP);

      const spinP = new THREE.Group();
      steerP.add(spinP);
      spinP.add(new THREE.Mesh(tireGeo, tireMat));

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
      if (name.includes('arrow_rpm') || name.includes('rpm_needle') || name.includes('tachometer')) {
        rpmNeedleMesh = obj;
      }

      const isSteeringName =
        name.includes('steer') || name.includes('rudder') ||
        name.includes('volant') || name.includes('baranka') ||
        name.includes('wheelspingroup') ||
        (name.includes('wheel') && (name.includes('cockpit') || name.includes('interior') || name.includes('salon')));

      if (isSteeringName && !name.includes('fl') && !name.includes('fr') && !name.includes('rl') && !name.includes('rr')) {
        steeringCandidates.push(obj);
      }

      const isRoadWheel = (name.includes('wheel') || name.includes('tire') || name.includes('tyre') || name.includes('rim')) && !isSteeringName;
      if (isRoadWheel && ((obj.children && obj.children.length > 0) || obj.isMesh)) {
        let target = obj;
        while (
          target.parent &&
          target.parent !== rootModel &&
          (target.parent.name || '').toLowerCase().match(/wheel|tire|tyre|fl|fr|rl|rr/)
        ) {
          target = target.parent;
        }
        if (!wheelCandidates.includes(target)) wheelCandidates.push(target);
      }
    });

    if (steeringCandidates.length > 0) {
      const steerNode = steeringCandidates.find(n => (n.name || '').toLowerCase().includes('steer')) || steeringCandidates[0];
      const box = new THREE.Box3().setFromObject(steerNode);
      if (!box.isEmpty()) {
        const centerWorld = box.getCenter(new THREE.Vector3());
        const centerLocal = carGroup.worldToLocal(centerWorld.clone());
        steeringWheelPivot = new THREE.Group();
        steeringWheelPivot.position.copy(centerLocal);
        steeringWheelPivot.rotation.x = 0.36;
        carGroup.add(steeringWheelPivot);
        steeringWheelPivot.attach(steerNode);
      }
    }

    const quadrants = { FL: [], FR: [], RL: [], RR: [] };
    wheelCandidates.forEach(node => {
      const box = new THREE.Box3().setFromObject(node);
      if (box.isEmpty()) return;
      const size = box.getSize(new THREE.Vector3());
      if (size.y < 0.35 || size.y > 1.1 || size.z < 0.35 || size.z > 1.1) return;

      const centerW = box.getCenter(new THREE.Vector3());
      const centerL = carGroup.worldToLocal(centerW.clone());
      if (Math.abs(centerL.x) < 0.55) return;

      const key = (centerL.z < 0 ? 'F' : 'R') + (centerL.x < 0 ? 'L' : 'R');
      quadrants[key].push({ node, centerL });
    });

    ['FL', 'FR', 'RL', 'RR'].forEach(key => {
      const items = quadrants[key];
      if (!items.length) return;
      const avgPos = new THREE.Vector3();
      items.forEach(it => avgPos.add(it.centerL));
      avgPos.divideScalar(items.length);

      const steerPivot = new THREE.Group();
      steerPivot.position.copy(avgPos);
      carGroup.add(steerPivot);

      const spinPivot = new THREE.Group();
      steerPivot.add(spinPivot);
      items.forEach(it => spinPivot.attach(it.node));

      if (key === 'FL' || key === 'FR') wheelSteerPivots.push(steerPivot);
      wheelSpinPivots.push(spinPivot);
    });
  }

  function loadCarModel() {
    const statusEl = document.getElementById('modelStatus');
    if (typeof THREE.GLTFLoader === 'undefined') {
      createFallbackE63();
      if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 готов к старту';
      return;
    }

    const loader = new THREE.GLTFLoader();
    const candidates = ['e63.glb', 'mercedes-benz_amg_e63_brabus_800 2.glb'];
    let idx = 0;

    function tryNext() {
      if (idx >= candidates.length) {
        createFallbackE63();
        if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 готов к старту';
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
          if (maxDim > 0) model.scale.setScalar(4.95 / maxDim);

          model.updateMatrixWorld(true);
          const scaledBox = new THREE.Box3().setFromObject(model);
          const center = scaledBox.getCenter(new THREE.Vector3());
          model.position.x -= center.x;
          model.position.z -= center.z;
          model.position.y -= scaledBox.min.y;

          model.traverse(child => {
            if (!child.isMesh || !child.material) return;
            const mName = (child.material.name || '').toLowerCase();
            const oName = (child.name || '').toLowerCase();
            if (mName.includes('glass') || mName.includes('window') || oName.includes('glass') || oName.includes('windshield')) {
              child.material.transparent = true;
              child.material.opacity = 0.24;
              child.material.roughness = 0.08;
              child.material.depthWrite = false;
              child.material.side = THREE.DoubleSide;
            }
          });

          modelPivot.add(model);
          carGroup.updateMatrixWorld(true);
          setupCarWheelsAndSteering(model);
          if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 Brabus 800 готов';
        },
        undefined,
        () => tryNext()
      );
    }

    tryNext();
  }

  loadCarModel();
  // -----------------------------
  // 6. СЛЕДЫ НА СНЕГУ (ПРОТЕКТОР С МЯГКИМИ КРАЯМИ И ЗАТУХАНИЕМ)
  // -----------------------------
  const MAX_TRACK_SEGMENTS = 360;
  const TRACK_WIDTH = 0.34;
  const WHEEL_OFFSETS = [
    { x: -0.84, z: -1.48 },
    { x:  0.84, z: -1.48 },
    { x: -0.84, z:  1.45 },
    { x:  0.84, z:  1.45 }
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

  function resetTireTracks() {
    trackHead = 0;
    lastWheelWorldPos = [null, null, null, null];
    wheelVCoord = [0, 0, 0, 0];
    trackBirthTime.fill(0);
    for (let i = 0; i < totalVerts; i++) {
      trackPositions[i * 3 + 1] = -5;
    }
    trackGeo.attributes.position.needsUpdate = true;
  }

  function updateTireTracks(nowSec, slipIntensity) {
    const cosY = Math.cos(state.yaw);
    const sinY = Math.sin(state.yaw);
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
        if (leaveTrack && Math.abs(state.vz) > 0.4) {
          const nx = -dz / dist;
          const nz = dx / dist;
          const halfW = TRACK_WIDTH * 0.5;

          const vStart = wheelVCoord[w];
          const vEnd = vStart + dist * 0.85;
          wheelVCoord[w] = vEnd;

          const quadIdx = trackHead * 4 + w;
          const vBase = quadIdx * 4;

          const pts = [
            prev.x - nx * halfW, wy, prev.z - nz * halfW,
            prev.x + nx * halfW, wy, prev.z + nz * halfW,
            wx - nx * halfW,     wy, wz - nz * halfW,
            wx + nx * halfW,     wy, wz + nz * halfW
          ];
          const uvs = [0, vStart, 1, vStart, 0, vEnd, 1, vEnd];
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
          if (w === 3) trackHead = (trackHead + 1) % MAX_TRACK_SEGMENTS;
        }
        lastWheelWorldPos[w] = { x: wx, z: wz };
      }
    }

    const fadeDuration = 14.0;
    for (let q = 0; q < MAX_TRACK_SEGMENTS * 4; q++) {
      const born = trackBirthTime[q];
      if (born <= 0) continue;
      const age = nowSec - born;
      if (age > fadeDuration) {
        const vBase = q * 4;
        for (let k = 0; k < 4; k++) trackPositions[(vBase + k) * 3 + 1] = -5;
        trackBirthTime[q] = 0;
      } else if (age > fadeDuration * 0.55) {
        const vBase = q * 4;
        for (let k = 0; k < 4; k++) {
          trackColors[(vBase + k) * 3] *= 0.97;
          trackColors[(vBase + k) * 3 + 1] *= 0.97;
          trackColors[(vBase + k) * 3 + 2] *= 0.97;
        }
      }
    }

    trackGeo.attributes.position.needsUpdate = true;
    trackGeo.attributes.uv.needsUpdate = true;
    trackGeo.attributes.color.needsUpdate = true;
  }

  // -----------------------------
  // 7. МИР: ДОРОГА, ДЕРЕВЕНСКИЕ ДОМА, ЕЛИ И АЗС «РОСНЕФТЬ»
  // -----------------------------
  const CHUNK_LENGTH = 100;
  const activeChunks = new Map();

  const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture, roughness: 0.55, metalness: 0.08 });
  const snowMat = new THREE.MeshStandardMaterial({ map: snowGroundTexture, roughness: 0.92, metalness: 0.02 });
  const snowBankMat = new THREE.MeshStandardMaterial({ color: 0xdce6f5, roughness: 0.9 });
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

    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color: 0x5c4332, roughness: 0.88 })
    );
    walls.position.y = h * 0.5;
    g.add(walls);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.9, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0xdce6f5, roughness: 0.8 })
    );
    roof.position.y = h + 1.05;
    roof.rotation.y = Math.PI * 0.25;
    g.add(roof);

    const winMat = new THREE.MeshBasicMaterial({ color: 0xffd27d });
    const win1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), winMat);
    win1.position.set(-1.5, 1.6, d * 0.5 + 0.02);
    g.add(win1);

    const win2 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.2), winMat);
    win2.position.set(1.5, 1.6, d * 0.5 + 0.02);
    g.add(win2);

    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    registerCollider(x, z, (w * cos + d * sin) * 0.5, (w * sin + d * cos) * 0.5, 'house');
    return g;
  }

  function createRosneftStation(side, zCenter) {
    const g = new THREE.Group();
    const baseX = side * 14.5;
    g.position.set(baseX, 0, zCenter);

    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 42),
      new THREE.MeshStandardMaterial({ color: 0x262a33, roughness: 0.65 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(-side * 2.5, 0.015, 0);
    g.add(pad);

    const canopyMat = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.35, metalness: 0.2 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.5 });

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 18), canopyMat);
    canopy.position.set(0, 5.2, 0);
    g.add(canopy);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(10.7, 0.28, 18.2), trimMat);
    trim.position.set(0, 4.75, 0);
    g.add(trim);

    [-5.5, 5.5].forEach(pz => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.0, 0.55), trimMat);
      pillar.position.set(0, 2.5, pz);
      g.add(pillar);

      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 0.85), canopyMat);
      pump.position.set(0, 0.95, pz + (pz < 0 ? 1.4 : -1.4));
      g.add(pump);

      registerCollider(baseX, zCenter + pz, 0.85, 1.5, 'rosneft_pump');
    });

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

    const pylonX = baseX - side * 6.2;
    const pylonZ = zCenter - 15;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.8, 0.45), trimMat);
    pylon.position.set(-side * 6.2, 3.9, -15);
    g.add(pylon);

    const pylonTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.5), canopyMat);
    pylonTop.position.set(-side * 6.2, 6.9, -15);
    g.add(pylonTop);
    registerCollider(pylonX, pylonZ, 0.65, 0.35, 'rosneft_pylon');

    const light = new THREE.PointLight(0xfff0cc, 1.8, 32);
    light.position.set(0, 4.4, 0);
    g.add(light);

    return g;
  }

  function buildChunk(chunkIdx) {
    const chunkGroup = new THREE.Group();
    const zStart = chunkIdx * CHUNK_LENGTH;
    const zCenter = zStart + CHUNK_LENGTH * 0.5;

    const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(9.2, CHUNK_LENGTH), roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(0, 0, zCenter);
    chunkGroup.add(roadMesh);

    const snowLeft = new THREE.Mesh(new THREE.PlaneGeometry(260, CHUNK_LENGTH), snowMat);
    snowLeft.rotation.x = -Math.PI / 2;
    snowLeft.position.set(-134.6, -0.02, zCenter);
    chunkGroup.add(snowLeft);

    const snowRight = new THREE.Mesh(new THREE.PlaneGeometry(260, CHUNK_LENGTH), snowMat);
    snowRight.rotation.x = -Math.PI / 2;
    snowRight.position.set(134.6, -0.02, zCenter);
    chunkGroup.add(snowRight);

    const bankGeo = new THREE.CylinderGeometry(0.32, 0.55, CHUNK_LENGTH, 6);
    bankGeo.rotateX(Math.PI / 2);
    const bankL = new THREE.Mesh(bankGeo, snowBankMat);
    bankL.position.set(-4.85, 0.14, zCenter);
    chunkGroup.add(bankL);

    const bankR = new THREE.Mesh(bankGeo, snowBankMat);
    bankR.position.set(4.85, 0.14, zCenter);
    chunkGroup.add(bankR);

    const absChunk = Math.abs(chunkIdx);
    const hasRosneftRight = absChunk > 0 && absChunk % 10 === 0;
    const hasRosneftLeft = absChunk > 0 && (absChunk + 5) % 10 === 0;

    if (hasRosneftRight) chunkGroup.add(createRosneftStation(1, zCenter));
    if (hasRosneftLeft) chunkGroup.add(createRosneftStation(-1, zCenter));

    const seedBase = chunkIdx * 97;
    const pseudoRand = n => {
      const s = Math.sin(seedBase + n * 12.9898) * 43758.5453;
      return s - Math.floor(s);
    };

    for (let i = 0; i < 4; i++) {
      const localZ = zStart + 12 + i * 24;
      const side = i % 2 === 0 ? 1 : -1;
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
      if (!activeChunks.has(c)) buildChunk(c);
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
  // 8. СНЕГОПАД
  // -----------------------------
  const SNOW_COUNT = 1600;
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
  // 9. ФИЗИКА BLACK RUSSIA + КОЛЛИЗИИ
  // -----------------------------
  const GEAR_RATIOS = { '-1': -3.4, '1': 3.65, '2': 2.38, '3': 1.72, '4': 1.32, '5': 1.04, '6': 0.85, '7': 0.72, '8': 0.62 };
  const FINAL_DRIVE = 3.15;
  const WHEEL_RADIUS = 0.36;

  function resolveCollisions(dt) {
    if (state.collisionCooldown > 0) state.collisionCooldown -= dt;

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
        const impactSpeed = Math.hypot(state.vx, state.vz);
        if (overlapX < overlapZ) {
          const sign = state.posX >= c.cx ? 1 : -1;
          state.posX += sign * (overlapX + 0.03);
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
    state.elapsedTime += dt;

    const targetSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
    const speedKmh = Math.abs(state.vz) * 3.6;
    const speedSteerFactor = Math.max(0.32, 1.0 - speedKmh / 340);
    const steerResponse = targetSteer !== 0 ? 3.8 : 5.2;

    state.steerInput += (targetSteer - state.steerInput) * Math.min(1, steerResponse * dt);
    state.steerAngle = state.steerInput * 0.56 * speedSteerFactor;

    const gasPressed = controls.gas ? 1 : 0;
    const brakePressed = controls.brake ? 1 : 0;
    state.handbrake = !!controls.handbrake;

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

    if (state.gear >= 1) {
      if (state.shiftTimer > 0) {
        state.shiftTimer -= dt;
      } else if (state.rpm > 6550 && state.gear < 8 && state.throttle > 0.2) {
        state.gear++;
        state.shiftTimer = 0.16;
      } else if (state.rpm < 2250 && state.gear > 1) {
        state.gear--;
        state.shiftTimer = 0.14;
      }
    }

    const onSnow = Math.abs(state.posX) > 4.6;
    const mass = 2050;
    const ratio = GEAR_RATIOS[String(state.gear)] || 1.0;
    const wheelOmega = Math.abs(state.vz) / WHEEL_RADIUS;
    const targetRpm = Math.max(850, Math.min(7200, (wheelOmega * Math.abs(ratio) * FINAL_DRIVE * 60) / (2 * Math.PI)));
    const freeRevRpm = 850 + state.throttle * 6100;
    const blendedRpm = state.handbrake
      ? Math.max(targetRpm, freeRevRpm * 0.85)
      : targetRpm + (freeRevRpm - targetRpm) * 0.18 * state.throttle;
    state.rpm += (blendedRpm - state.rpm) * Math.min(1, 11 * dt);

    const rpmNorm = Math.max(0, Math.min(1, (state.rpm - 850) / 6350));
    const torqueCurve = 0.68 + Math.sin(rpmNorm * Math.PI) * 0.42;
    const maxWheelForce = 12800 * torqueCurve * (Math.abs(ratio) / 2.2);

    let driveForce = 0;
    if (state.gear === -1 && state.throttle > 0) {
      driveForce = -6200 * state.throttle;
    } else if (state.gear >= 1 && state.throttle > 0 && state.shiftTimer <= 0) {
      driveForce = maxWheelForce * state.throttle;
    }

    const aeroDrag = 0.42 * state.vz * Math.abs(state.vz);
    const rollingDrag = (onSnow ? 920 : 260) * Math.sign(state.vz) * Math.min(1, Math.abs(state.vz));
    const brakeForce = state.brake > 0 ? -Math.sign(state.vz) * 16500 * state.brake : 0;
    const hbDrag = state.handbrake ? -Math.sign(state.vz) * 6800 : 0;

    const totalLongForce = driveForce - aeroDrag - rollingDrag + brakeForce + hbDrag;
    state.vz += (totalLongForce / mass) * dt;

    const maxSpeedMs = onSnow ? 40 : 88;
    if (state.vz > maxSpeedMs) state.vz = maxSpeedMs;
    if (state.vz < -16) state.vz = -16;
    if (Math.abs(state.vz) < 0.04 && state.throttle === 0) state.vz = 0;

    const forwardSign = state.vz >= -0.1 ? 1 : -1;
    const speedFactor = Math.min(1, Math.abs(state.vz) / 4.5);

    let desiredYawRate = state.steerAngle * 2.15 * speedFactor * forwardSign;
    if (state.handbrake && Math.abs(state.vz) > 3.0) desiredYawRate *= 1.62;

    const yawInertia = state.handbrake ? 4.2 : 5.4;
    state.yawRate += (desiredYawRate - state.yawRate) * Math.min(1, yawInertia * dt);
    state.yaw += state.yawRate * dt;

    const centrifugal = -state.vz * state.yawRate * 0.88;
    state.vx += centrifugal * dt;

    const lateralGrip = state.handbrake
      ? 1.35
      : (onSnow ? 2.45 : 3.65) * (1.0 - Math.min(0.35, Math.abs(state.yawRate) * 0.14));
    state.vx -= state.vx * Math.min(1, lateralGrip * dt);

    const sinY = Math.sin(state.yaw);
    const cosY = Math.cos(state.yaw);
    const worldVx = state.vx * cosY - state.vz * sinY;
    const worldVz = -state.vx * sinY - state.vz * cosY;

    state.posX += worldVx * dt;
    state.posZ += worldVz * dt;
    state.distanceMeters += Math.hypot(worldVx, worldVz) * dt;
    state.speed = state.vz;

    resolveCollisions(dt);

    carGroup.position.set(state.posX, 0, state.posZ);
    carGroup.rotation.y = state.yaw;

    const targetRoll = Math.max(-0.065, Math.min(0.065, state.vx * 0.012));
    const targetPitch = Math.max(-0.035, Math.min(0.035, (totalLongForce / mass) * 0.0035));
    modelPivot.rotation.z += (targetRoll - modelPivot.rotation.z) * Math.min(1, 8 * dt);
    modelPivot.rotation.x += (targetPitch - modelPivot.rotation.x) * Math.min(1, 8 * dt);

    wheelSteerPivots.forEach(p => { p.rotation.y = state.steerAngle; });
    state.wheelSpinAngle += (state.vz / WHEEL_RADIUS) * dt;
    wheelSpinPivots.forEach(p => { p.rotation.x = -state.wheelSpinAngle; });

    if (steeringWheelPivot) {
      steeringWheelPivot.rotation.z = -state.steerAngle * 6.4;
    }

    if (rpmNeedleMesh) {
      const rpmRatio = Math.max(0, Math.min(1, (state.rpm - 800) / 6400));
      rpmNeedleMesh.rotation.z = -rpmRatio * 3.8;
    }

    brakeLightMat.color.setHex(state.brake > 0 || state.handbrake ? 0xff1a1a : 0x4a0505);

    const slipRatio = Math.min(1, Math.abs(state.vx) / Math.max(3, Math.abs(state.vz)));
    updateTireTracks(performance.now() * 0.001, slipRatio);
    audioEngine.update(state.rpm, state.throttle, slipRatio, Math.abs(state.vz), state.paused);
  }

  // -----------------------------
  // 10. КАМЕРА И СВОБОДНЫЙ ОБЗОР ПАЛЬЦЕМ
  // -----------------------------
  function updateCamera() {
    const sinY = Math.sin(state.yaw);
    const cosY = Math.cos(state.yaw);

    const localX = settings.seatX;
    const localY = settings.seatY;
    const localZ = settings.seatZ;

    const camX = state.posX + localX * cosY + localZ * sinY;
    const camZ = state.posZ - localX * sinY + localZ * cosY;

    camera.position.set(camX, localY, camZ);

    const euler = new THREE.Euler(
      settings.camPitch + state.lookPitch,
      state.yaw + state.lookYaw,
      -modelPivot.rotation.z * 0.45,
      'YXZ'
    );
    camera.quaternion.setFromEuler(euler);
  }

  canvas.addEventListener('touchstart', e => {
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

  canvas.addEventListener('touchmove', e => {
    if (!state.isTouchingLook || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - state.lastTouchX;
    const dy = t.clientY - state.lastTouchY;
    state.lastTouchX = t.clientX;
    state.lastTouchY = t.clientY;
    state.lookYaw = Math.max(-2.3, Math.min(2.3, state.lookYaw - dx * 0.0055));
    state.lookPitch = Math.max(-0.65, Math.min(0.65, state.lookPitch - dy * 0.0045));
  }, { passive: true });

  canvas.addEventListener('touchend', () => { state.isTouchingLook = false; }, { passive: true });

  // -----------------------------
  // 11. ПРИВЯЗКА КО ВСЕМ ID ИЗ ТВОЕГО INDEX.HTML
  // -----------------------------
  function applyEnvironmentSettings() {
    const btnDayNight = document.getElementById('btnDayNight');
    const modeLabel = document.getElementById('modeLabel');
    if (settings.isNight) {
      scene.background.setHex(0x060a10);
      fog.color.setHex(0x060a10);
      hemiLight.intensity = 0.72;
      dirLight.intensity = 0.55;
      headLightL.intensity = 2.8;
      headLightR.intensity = 2.8;
      if (btnDayNight) btnDayNight.textContent = '🌙';
      if (modeLabel) modeLabel.textContent = 'НОЧЬ';
    } else {
      scene.background.setHex(0x9fb5cc);
      fog.color.setHex(0x9fb5cc);
      hemiLight.intensity = 1.35;
      dirLight.intensity = 1.45;
      headLightL.intensity = 0.4;
      headLightR.intensity = 0.4;
      if (btnDayNight) btnDayNight.textContent = '☀️';
      if (modeLabel) modeLabel.textContent = 'ДЕНЬ';
    }

    camera.fov = settings.fov;
    camera.far = settings.drawDistance;
    camera.updateProjectionMatrix();
    fog.density = 2.15 / Math.max(100, settings.drawDistance);

    const dprMap = { min: 1.0, med: 1.25, high: 1.5, max: 1.85, ultra: 2.0 };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprMap[settings.graphicsPreset] || 1.5));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const fpsBlock = document.getElementById('fpsBlock');
    if (fpsBlock) fpsBlock.classList.toggle('hidden', !settings.showFps);
  }

  function resetRace() {
    state.vx = 0;
    state.vz = 0;
    state.speed = 0;
    state.yaw = 0;
    state.yawRate = 0;
    state.posX = 0;
    state.posZ = 0;
    state.distanceMeters = 0;
    state.elapsedTime = 0;
    state.steerInput = 0;
    state.steerAngle = 0;
    state.gear = 1;
    state.rpm = 850;
    state.lookYaw = 0;
    state.lookPitch = 0;
    resetTireTracks();
    updateWorldChunks();
    showToast('Рестарт заезда');
  }

  function bindUI() {
    const menuModal = document.getElementById('menuModal');
    const btnStart = document.getElementById('btnStart');
    const btnRestart = document.getElementById('btnRestart');
    const btnPause = document.getElementById('btnPause');
    const btnEndless = document.getElementById('btnEndlessMode');
    const btnSprint = document.getElementById('btnSprintMode');

    function startOrResume() {
      audioEngine.init();
      state.started = true;
      state.paused = false;
      if (menuModal) menuModal.classList.add('hidden');
    }

    if (btnStart) btnStart.addEventListener('click', startOrResume);
    if (btnEndless) btnEndless.addEventListener('click', startOrResume);
    if (btnSprint) btnSprint.addEventListener('click', startOrResume);

    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        audioEngine.init();
        resetRace();
        state.started = true;
        state.paused = false;
        if (menuModal) menuModal.classList.add('hidden');
      });
    }

    if (btnPause) {
      btnPause.addEventListener('click', () => {
        state.paused = true;
        if (menuModal) menuModal.classList.remove('hidden');
      });
    }

    // Педали и руль
    function bindHold(id, key) {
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

    bindHold('btnLeft', 'left');
    bindHold('btnRight', 'right');
    bindHold('btnGas', 'gas');
    bindHold('btnBrake', 'brake');
    bindHold('btnHandbrake', 'handbrake');

    // День / Ночь и Снег
    const btnDayNight = document.getElementById('btnDayNight');
    if (btnDayNight) {
      btnDayNight.addEventListener('click', () => {
        settings.isNight = !settings.isNight;
        applyEnvironmentSettings();
        saveSettings();
      });
    }

    const btnWeather = document.getElementById('btnWeather');
    if (btnWeather) {
      btnWeather.addEventListener('click', () => {
        settings.snowEnabled = !settings.snowEnabled;
        btnWeather.classList.toggle('active-toggle', settings.snowEnabled);
        saveSettings();
        showToast(settings.snowEnabled ? 'Снегопад: ВКЛ' : 'Снегопад: ВЫКЛ');
      });
    }

    // Панель "Настроить" (#cockpitDrawer)
    const btnCockpit = document.getElementById('btnCockpit');
    const cockpitDrawer = document.getElementById('cockpitDrawer');
    const btnCloseDrawer = document.getElementById('btnCloseDrawer');

    if (btnCockpit && cockpitDrawer) {
      btnCockpit.addEventListener('click', () => cockpitDrawer.classList.toggle('hidden'));
    }
    if (btnCloseDrawer && cockpitDrawer) {
      btnCloseDrawer.addEventListener('click', () => cockpitDrawer.classList.add('hidden'));
    }

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const target = document.getElementById(btn.dataset.tab);
        if (target) target.classList.add('active');
      });
    });

    function bindSlider(id, prop, valId, formatter) {
      const el = document.getElementById(id);
      const out = document.getElementById(valId);
      if (!el) return;
      el.value = String(settings[prop]);
      if (out) out.textContent = formatter(settings[prop]);
      el.addEventListener('input', () => {
        settings[prop] = Number(el.value);
        if (out) out.textContent = formatter(settings[prop]);
        applyEnvironmentSettings();
        saveSettings();
      });
    }

    bindSlider('seatX', 'seatX', 'valSeatX', v => v.toFixed(2));
    bindSlider('seatY', 'seatY', 'valSeatY', v => v.toFixed(2));
    bindSlider('seatZ', 'seatZ', 'valSeatZ', v => v.toFixed(2));
    bindSlider('camFov', 'fov', 'valFov', v => `${Math.round(v)}°`);
    bindSlider('camPitch', 'camPitch', 'valPitch', v => v.toFixed(2));

    const btnResetCam = document.getElementById('btnResetCam');
    if (btnResetCam) {
      btnResetCam.addEventListener('click', () => {
        settings.seatX = defaultSettings.seatX;
        settings.seatY = defaultSettings.seatY;
        settings.seatZ = defaultSettings.seatZ;
        settings.fov = defaultSettings.fov;
        settings.camPitch = defaultSettings.camPitch;
        bindSlider('seatX', 'seatX', 'valSeatX', v => v.toFixed(2));
        bindSlider('seatY', 'seatY', 'valSeatY', v => v.toFixed(2));
        bindSlider('seatZ', 'seatZ', 'valSeatZ', v => v.toFixed(2));
        bindSlider('camFov', 'fov', 'valFov', v => `${Math.round(v)}°`);
        bindSlider('camPitch', 'camPitch', 'valPitch', v => v.toFixed(2));
        applyEnvironmentSettings();
        saveSettings();
        showToast('Посадка сброшена');
      });
    }

    const btnCopyCam = document.getElementById('btnCopyCam');
    if (btnCopyCam) {
      btnCopyCam.addEventListener('click', () => {
        const txt = `seatX: ${settings.seatX}, seatY: ${settings.seatY}, seatZ: ${settings.seatZ}, fov: ${settings.fov}, pitch: ${settings.camPitch}`;
        if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
        showToast('Координаты скопированы');
      });
    }

    // Сегменты настроек в ☰ (#gfxGroup, #fpsGroup, #soundGroup)
    function bindSegGroup(groupId, onSelect) {
      const group = document.getElementById(groupId);
      if (!group) return;
      group.querySelectorAll('.seg-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          group.querySelectorAll('.seg-btn').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          onSelect(btn.dataset.val);
          applyEnvironmentSettings();
          saveSettings();
        });
      });
    }

    bindSegGroup('gfxGroup', val => { settings.graphicsPreset = val; });
    bindSegGroup('fpsGroup', val => { settings.showFps = (val === 'on'); });
    bindSegGroup('soundGroup', val => { settings.soundEnabled = (val === 'on'); });
  }

  function updateHUD(now) {
    const speedEl = document.getElementById('speedVal');
    const gearEl = document.getElementById('gearVal');
    const distEl = document.getElementById('distVal');
    const timeEl = document.getElementById('timeVal');
    const fpsEl = document.getElementById('fpsVal');
    const paceBox = document.getElementById('pacenoteBox');
    const paceDir = document.getElementById('pacenoteDir');
    const paceSpd = document.getElementById('pacenoteSpeed');

    const kmh = Math.round(Math.abs(state.vz) * 3.6);
    if (speedEl) speedEl.textContent = String(kmh);
    if (gearEl) gearEl.textContent = state.gear === -1 ? 'R' : String(state.gear);
    if (distEl) distEl.textContent = (state.distanceMeters / 1000).toFixed(2);

    if (timeEl) {
      const totalSec = state.elapsedTime;
      const mins = Math.floor(totalSec / 60);
      const secs = (totalSec % 60).toFixed(2).padStart(5, '0');
      timeEl.textContent = `${mins}:${secs}`;
    }

    // Подсказки штурмана (снег на обочине / скорость)
    if (paceBox && paceDir && paceSpd) {
      const onSnow = Math.abs(state.posX) > 4.6;
      paceBox.classList.toggle('snowdrift', onSnow);
      paceBox.classList.toggle('danger', !onSnow && kmh > 190);
      if (onSnow) {
        paceDir.textContent = 'Снежная обочина!';
        paceSpd.textContent = 'Вернись на колею';
      } else if (kmh > 190) {
        paceDir.textContent = 'Высокая скорость';
        paceSpd.textContent = 'Осторожно, лёд -34°';
      } else {
        paceDir.textContent = 'Прямо';
        paceSpd.textContent = 'Полный газ';
      }
    }

    state.fpsFrames++;
    if (now - state.fpsLastTime >= 500) {
      state.currentFps = Math.round((state.fpsFrames * 1000) / (now - state.fpsLastTime));
      state.fpsFrames = 0;
      state.fpsLastTime = now;
      if (fpsEl) fpsEl.textContent = `${state.currentFps} FPS`;
    }
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // -----------------------------
  // 12. ГЛАВНЫЙ ЦИКЛ 60 FPS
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

    updateCamera();
    updateHUD(now);
    renderer.render(scene, camera);
  }

  requestAnimationFrame(animate);
})();
