/* ==========================================================================
   -34° RALLY — MERCEDES-AMG E63 BRABUS 800
   Кольцевая 3D-трасса Bushido Peak с зимней обработкой (-34°), светом фар,
   снегопадом, Raycast-физикой по поверхности трассы и звуком V8 Biturbo.
   ========================================================================== */

(() => {
  'use strict';

  const STORAGE_KEY = 'minus34_rally_settings_v9';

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
    spawnX: 0,
    spawnY: 0,
    spawnZ: 0,
    spawnHeading: 0,
    rpm: 950,
    gear: 1,
    throttle: 0,
    brake: 0,
    handbrake: 0,
    snowDepth: 0,
    distance: 0,
    elapsedTime: 0,
    e63Loaded: false,
    trackLoaded: false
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

  // --- МОРОЗНОЕ НЕБО И ТУМАН (-34°) ---
  function createWinterSkyTexture(isNight) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const ctx = c.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    if (isNight) {
      grad.addColorStop(0.0, '#04070d');
      grad.addColorStop(0.58, '#0c131f');
      grad.addColorStop(0.90, '#182233');
      grad.addColorStop(1.0, '#222e42');
    } else {
      grad.addColorStop(0.0, '#5f7d9c');
      grad.addColorStop(0.50, '#92abc4');
      grad.addColorStop(0.85, '#c2d3e3');
      grad.addColorStop(1.0, '#d8e4f0');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
    return new THREE.CanvasTexture(c);
  }

  const skyDayTex = createWinterSkyTexture(false);
  const skyNightTex = createWinterSkyTexture(true);
  scene.background = skyNightTex;

  const fogColorDay = new THREE.Color(0xc2d3e3);
  const fogColorNight = new THREE.Color(0x0f1520);
  scene.fog = new THREE.FogExp2(0x0f1520, 0.0085);

  const camera = new THREE.PerspectiveCamera(state.camFov, window.innerWidth / window.innerHeight, 0.04, 320);
  camera.rotation.order = 'YXZ';

  // --- ОСВЕЩЕНИЕ И ФАРЫ MERCEDES-AMG E63 ---
  const hemiLight = new THREE.HemisphereLight(0x7c93ad, 0x18202c, 0.55);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xb8cde3, 0.45);
  dirLight.position.set(45, 70, 30);
  scene.add(dirLight);

  const cabinLight = new THREE.PointLight(0xffdcb8, 0.48, 2.0);
  cabinLight.position.set(-0.20, 1.24, -0.35);

  const headlightLeft = new THREE.SpotLight(0xffbe66, 12.0, 150, Math.PI / 3.0, 0.52, 0.78);
  const headlightRight = new THREE.SpotLight(0xffbe66, 12.0, 150, Math.PI / 3.0, 0.52, 0.78);
  headlightLeft.position.set(-0.68, 0.72, -1.9);
  headlightRight.position.set(0.68, 0.72, -1.9);
  headlightLeft.target.position.set(-1.2, -0.5, -28);
  headlightRight.target.position.set(1.2, -0.5, -28);

  const fogGlowLight = new THREE.PointLight(0xffae4a, 2.6, 26, 1.4);
  fogGlowLight.position.set(0, 1.15, -6.5);

  function createSnowflakeTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 246, 232, 1)');
    grad.addColorStop(0.45, 'rgba(235, 238, 245, 0.80)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }
  const snowflakeTex = createSnowflakeTexture();

  // --- ЗАГРУЗКА 3D-ТРАССЫ (BURNOUT DOMINATOR BUSHIDO PEAK) + ЗИМНЯЯ ОБРАБОТКА ---
  const loader = new THREE.GLTFLoader();
  const trackMeshes = [];
  let trackModel = null;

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

  const trackCandidates = [
    'track.glb',
    'burnout_dominator_bushido_peak.glb',
    'burnout_dominator_bushido_peak%20(1).glb',
    '../track.glb'
  ];

  // Автоматический поиск точки спавна на полотне дороги
  function findBestSpawnOnTrack() {
    if (trackMeshes.length === 0) return;
    const box = new THREE.Box3();
    trackMeshes.forEach((m) => box.expandByObject(m));

    const ray = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0);
    const startY = box.max.y + 50;

    // Сканируем сетку по центру трассы и ищем самый ровный участок дороги
    const cx = (box.min.x + box.max.x) * 0.5;
    const cz = (box.min.z + box.max.z) * 0.5;
    const spanX = (box.max.x - box.min.x) * 0.42;
    const spanZ = (box.max.z - box.min.z) * 0.42;

    let bestPoint = null;
    let bestHeading = 0;
    let bestScore = -999999;

    for (let gx = -8; gx <= 8; gx++) {
      for (let gz = -8; gz <= 8; gz++) {
        const px = cx + (gx / 8) * spanX;
        const pz = cz + (gz / 8) * spanZ;
        ray.set(new THREE.Vector3(px, startY, pz), down);
        const hits = ray.intersectObjects(trackMeshes, false);
        if (hits.length === 0) continue;

        const hit = hits[0];
        // Проверяем, что поверхность почти горизонтальная (нормаль смотрит вверх)
        const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
        if (n.y < 0.88) continue;

        const mName = ((hit.object.name || '') + ' ' + ((hit.object.material && hit.object.material.name) || '')).toLowerCase();
        const isRoadMat = mName.includes('road') || mName.includes('asphalt') || mName.includes('track') || mName.includes('street') || mName.includes('pave');

        // Проверяем 4 направления вокруг точки, чтобы найти направление дороги
        for (let dirIdx = 0; dirIdx < 4; dirIdx++) {
          const ang = (dirIdx * Math.PI) / 2;
          const fx = px - Math.sin(ang) * 8;
          const fz = pz - Math.cos(ang) * 8;
          ray.set(new THREE.Vector3(fx, hit.point.y + 8, fz), down);
          const fHits = ray.intersectObjects(trackMeshes, false);
          if (fHits.length === 0) continue;

          const dy = Math.abs(fHits[0].point.y - hit.point.y);
          if (dy < 1.2) {
            const score = (isRoadMat ? 500 : 0) + n.y * 100 - dy * 30 - Math.hypot(px - cx, pz - cz) * 0.05;
            if (score > bestScore) {
              bestScore = score;
              bestPoint = hit.point.clone();
              bestHeading = ang;
            }
          }
        }
      }
    }

    if (bestPoint) {
      state.spawnX = bestPoint.x;
      state.spawnY = bestPoint.y;
      state.spawnZ = bestPoint.z;
      state.spawnHeading = bestHeading;
      state.x = bestPoint.x;
      state.y = bestPoint.y;
      state.z = bestPoint.z;
      state.heading = bestHeading;
    }
  }

  const modelStatusEl = document.getElementById('modelStatus');

  loadFirstAvailable(
    trackCandidates,
    (gltf) => {
      trackModel = gltf.scene;

      // Масштабируем 3D-карту под реальные размеры автомобиля (длина круга ~2.5-3.5 км)
      const rawBox = new THREE.Box3().setFromObject(trackModel);
      const rawSize = new THREE.Vector3();
      rawBox.getSize(rawSize);
      const maxDim = Math.max(rawSize.x, rawSize.y, rawSize.z);
      if (maxDim > 0) {
        const targetSize = 1150;
        const scale = targetSize / maxDim;
        trackModel.scale.setScalar(scale);
      }

      const scaledBox = new THREE.Box3().setFromObject(trackModel);
      const center = new THREE.Vector3();
      scaledBox.getCenter(center);
      trackModel.position.set(-center.x, -scaledBox.min.y, -center.z);
      trackModel.updateMatrixWorld(true);

      // Превращаем материалы карты в зимний пейзаж -34° (снег на обочинах, ледяная дорога)
      trackModel.traverse((obj) => {
        if (!obj.isMesh) return;
        obj.frustumCulled = false;
        trackMeshes.push(obj);

        const n = ((obj.name || '') + ' ' + ((obj.material && obj.material.name) || '')).toLowerCase();
        const isRoad = n.includes('road') || n.includes('asphalt') || n.includes('street') || n.includes('track') || n.includes('bridge');
        const isFoliage = n.includes('tree') || n.includes('leaf') || n.includes('bush') || n.includes('grass') || n.includes('pine') || n.includes('foliage');

        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (!m) return;
          m.side = THREE.DoubleSide;
          if (m.color) {
            if (isRoad) {
              // Тёмно-серый укатанный зимник с лёгкой морозной синевой
              m.color.setRGB(0.62, 0.68, 0.76);
              if (typeof m.roughness === 'number') m.roughness = 0.68;
            } else if (isFoliage) {
              // Заснеженная хвоя северного леса
              m.color.setRGB(0.75, 0.85, 0.92);
            } else {
              // Окружающие скалы, земля и обочины припорошены снегом
              m.color.lerp(new THREE.Color(0xc8d8e8), 0.58);
              if (typeof m.roughness === 'number') m.roughness = 0.88;
            }
          }
        });
      });

      scene.add(trackModel);
      findBestSpawnOnTrack();
      state.trackLoaded = true;
      updateModelStatus();
    },
    () => {
      if (modelStatusEl) {
        modelStatusEl.style.color = '#f87171';
        modelStatusEl.textContent = 'Ошибка: файл трассы .glb не найден';
      }
    }
  );

  function updateModelStatus() {
    if (!modelStatusEl) return;
    if (state.e63Loaded && state.trackLoaded) {
      modelStatusEl.style.color = '#34d399';
      modelStatusEl.textContent = 'E63 и трасса Bushido Peak готовы';
    } else if (state.e63Loaded) {
      modelStatusEl.style.color = '#fbbf24';
      modelStatusEl.textContent = 'E63 готов, загрузка трассы...';
    } else if (state.trackLoaded) {
      modelStatusEl.style.color = '#fbbf24';
      modelStatusEl.textContent = 'Трасса готова, загрузка E63...';
    }
  }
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

  const btnStartEl = document.getElementById('btnStart');

  let e63Model = null;
  let rpmArrowNode = null;

  const wheelColumnPivot = new THREE.Group();
  const wheelSpinGroup = new THREE.Group();
  wheelColumnPivot.add(wheelSpinGroup);
  carGroup.add(wheelColumnPivot);

  const wheelCenter = new THREE.Vector3(-0.37, 0.84, -0.52);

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
      updateModelStatus();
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
      camera.far = 160;
      snowNear.visible = false;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'med') {
      renderer.setPixelRatio(1.1);
      camera.far = 220;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = false;
    } else if (preset === 'high') {
      renderer.setPixelRatio(Math.min(dpr, 1.75));
      camera.far = 320;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'max') {
      renderer.setPixelRatio(Math.min(dpr, 2.25));
      camera.far = 420;
      snowNear.visible = state.snowHeavy;
      snowFar.visible = state.snowHeavy;
    } else if (preset === 'ultra') {
      renderer.setPixelRatio(Math.min(dpr, 3.0));
      camera.far = 520;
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
      scene.fog.density = 0.0085;
      hemiLight.intensity = 0.55;
      dirLight.intensity = 0.45;
      cabinLight.intensity = 0.48;
      headlightLeft.intensity = 12.0;
      headlightRight.intensity = 12.0;
      fogGlowLight.intensity = 2.6;
    } else {
      scene.background = skyDayTex;
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0055;
      hemiLight.intensity = 1.2;
      dirLight.intensity = 1.3;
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
    state.x = state.spawnX;
    state.y = state.spawnY;
    state.z = state.spawnZ;
    state.heading = state.spawnHeading;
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

  // --- RAYCAST-ФИЗИКА ПО 3D-ПОВЕРХНОСТИ ТРАССЫ BUSHIDO PEAK ---
  const groundRay = new THREE.Raycaster();
  const wallRay = new THREE.Raycaster();
  const downVec = new THREE.Vector3(0, -1, 0);
  const camLocalOffset = new THREE.Vector3();
  const camWorldPos = new THREE.Vector3();
  let currentSlopePitch = 0;
  let currentSlopeRoll = 0;

  function sampleTrackHeight(px, py, pz) {
    if (trackMeshes.length === 0) return null;
    groundRay.set(new THREE.Vector3(px, py + 4.5, pz), downVec);
    groundRay.far = 18;
    const hits = groundRay.intersectObjects(trackMeshes, false);
    if (hits.length === 0) return null;
    return hits[0];
  }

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

    const maxRoadSpeed = 64.0;
    const maxSnowSpeed = 14.0;
    const currentMaxSpeed = maxRoadSpeed * (1 - state.snowDepth) + maxSnowSpeed * state.snowDepth;
    const maxReverse = -14.5;
    const tractionMult = 1.0 - state.snowDepth * 0.45;

    if (state.throttle > 0) {
      const boost = (state.speed < 0 ? 34.0 : 22.0) * tractionMult;
      state.speed += boost * dt;
    } else if (state.brake > 0) {
      if (state.speed > 0.8) {
        state.speed -= 34.0 * dt;
      } else {
        state.speed -= 14.0 * tractionMult * dt;
      }
    } else {
      if (Math.abs(state.speed) < 0.25) {
        state.speed = 0;
      } else {
        state.speed -= Math.sign(state.speed) * (0.20 * Math.abs(state.speed) + 0.95) * dt;
      }
    }

    if (state.snowDepth > 0 && Math.abs(state.speed) > 0.2) {
      const snowDrag = state.snowDepth * (10.0 + Math.abs(state.speed) * 1.1);
      state.speed -= Math.sign(state.speed) * snowDrag * dt;
      if (Math.abs(state.speed) < 0.25) state.speed = 0;
    }

    if (state.handbrake > 0 && Math.abs(state.speed) > 0.1) {
      state.speed -= Math.sign(state.speed) * 15.0 * dt;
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
        ? 950 + state.throttle * 3600
        : 2100 + gearRatio * 4800 + state.handbrake * 950;
      state.rpm += (targetRpm - state.rpm) * Math.min(1, dt * 12);
    }

    const dirSign = state.speed >= 0 ? 1 : -1;
    const speedFactor = Math.min(Math.abs(state.speed) / 8.5, 1);
    const turnRate = state.steer * dirSign * (1.65 + state.handbrake * 1.05) * speedFactor;
    state.heading += turnRate * dt;

    const iceSlide = Math.min(Math.abs(state.speed) / 38, 1) * 0.25;
    const targetDrift = Math.abs(state.speed) > 1.5
      ? state.steer * (0.16 + iceSlide + state.handbrake * 0.48) * speedFactor
      : 0;
    const driftInertia = state.handbrake > 0.1 ? 5.2 : 3.1;
    state.driftAngle += (targetDrift - state.driftAngle) * Math.min(1, dt * driftInertia);

    const grip = state.handbrake > 0.1 ? 0.34 : 0.78;
    const moveAngle = state.heading - state.driftAngle * grip;
    const stepX = -Math.sin(moveAngle) * state.speed * dt;
    const stepZ = -Math.cos(moveAngle) * state.speed * dt;

    // Проверка столкновений со стенами/скалами/отбойниками трассы
    let blocked = false;
    if (trackMeshes.length > 0 && Math.abs(state.speed) > 0.2) {
      const moveDir = new THREE.Vector3(stepX, 0, stepZ).normalize();
      wallRay.set(new THREE.Vector3(state.x, state.y + 0.75, state.z), moveDir);
      wallRay.far = 2.6;
      const wallHits = wallRay.intersectObjects(trackMeshes, false);
      if (wallHits.length > 0) {
        const hitN = wallHits[0].face
          ? wallHits[0].face.normal.clone().transformDirection(wallHits[0].object.matrixWorld)
          : new THREE.Vector3(0, 0, 1);
        // Если стена крутая (не пологий подъём дороги)
        if (hitN.y < 0.55) {
          blocked = true;
          state.x += hitN.x * 0.35;
          state.z += hitN.z * 0.35;
          state.speed *= 0.45;
        }
      }
    }

    if (!blocked) {
      const nextX = state.x + stepX;
      const nextZ = state.z + stepZ;
      const groundHit = sampleTrackHeight(nextX, state.y, nextZ);

      if (groundHit) {
        state.x = nextX;
        state.z = nextZ;
        state.y += (groundHit.point.y - state.y) * Math.min(1, dt * 22);

        const mName = ((groundHit.object.name || '') + ' ' + ((groundHit.object.material && groundHit.object.material.name) || '')).toLowerCase();
        const onRoad = mName.includes('road') || mName.includes('asphalt') || mName.includes('street') || mName.includes('track') || mName.includes('bridge');
        state.snowDepth = onRoad ? 0 : 0.65;

        // Вычисляем наклон дороги (вверх/вниз и крен)
        const fwdHit = sampleTrackHeight(state.x - Math.sin(state.heading) * 2.2, state.y, state.z - Math.cos(state.heading) * 2.2);
        if (fwdHit) {
          const targetPitch = Math.atan2(fwdHit.point.y - state.y, 2.2);
          currentSlopePitch += (targetPitch - currentSlopePitch) * Math.min(1, dt * 12);
        }
        const sideHit = sampleTrackHeight(state.x + Math.cos(state.heading) * 1.5, state.y, state.z - Math.sin(state.heading) * 1.5);
        if (sideHit) {
          const targetRoll = Math.atan2(sideHit.point.y - state.y, 1.5);
          currentSlopeRoll += (targetRoll - currentSlopeRoll) * Math.min(1, dt * 12);
        }
      } else if (trackMeshes.length === 0) {
        state.x = nextX;
        state.z = nextZ;
      } else {
        // Не даём упасть за край 3D-карты
        state.speed *= -0.3;
      }
    }

    state.distance += Math.abs(state.speed) * dt;
    state.elapsedTime += dt;

    carGroup.position.set(state.x, state.y, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = currentSlopeRoll - state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.035;
    carGroup.rotation.x = currentSlopePitch + (state.brake * 0.015) - (state.throttle * 0.01);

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
    const snowShake = state.snowDepth * (Math.abs(state.speed) / 10) * 0.01 * Math.sin(state.elapsedTime * 32);
    camLocalOffset.set(state.seatX, state.seatY + roadShake + snowShake, state.seatZ);
    camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
    camera.position.set(state.x + camWorldPos.x, state.y + camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.32;
    camera.rotation.x = state.camPitch + currentSlopePitch * 0.85;
    camera.rotation.z = currentSlopeRoll * 0.75 - state.steer * (Math.abs(state.speed) / maxRoadSpeed) * 0.025;

    const pnBox = document.getElementById('pacenoteBox');
    const pnDir = document.getElementById('pacenoteDir');
    const pnSpd = document.getElementById('pacenoteSpeed');
    if (pnBox && pnDir && pnSpd) {
      pnBox.classList.toggle('snowdrift', state.snowDepth > 0.25);
      if (state.snowDepth > 0.25) {
        pnDir.textContent = 'Обочина / Снег';
        pnSpd.textContent = 'Держись дороги';
      } else if (state.gear === 'R') {
        pnDir.textContent = 'Задний ход (R)';
        pnSpd.textContent = 'Осторожно сзади';
      } else {
        pnDir.textContent = 'Bushido Peak -34°';
        pnSpd.textContent = `${Math.round(Math.abs(state.speed) * 3.6)} км/ч`;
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
