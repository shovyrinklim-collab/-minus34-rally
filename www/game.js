(() => {
  'use strict';

  function bootGame() {
    if (typeof THREE === 'undefined') {
      const st = document.getElementById('modelStatus');
      if (st) st.textContent = 'Three.js не загружен';
      return;
    }
    startEngine();
  }

  function startEngine() {
    const STORAGE_KEY = 'minus34_rally_v25_3';
    const defaultSettings = {
      isNight: true,
      snowEnabled: true,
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
      if (saved && typeof saved === 'object') settings = Object.assign(settings, saved);
    } catch (e) {}

    const saveSettings = () => {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
    };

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

    const controls = { left: false, right: false, gas: false, brake: false, handbrake: false };

    function showToast(msg) {
      const box = document.getElementById('toastBox');
      if (!box) return;
      box.textContent = msg;
      box.classList.add('show');
      clearTimeout(box._t);
      box._t = setTimeout(() => box.classList.remove('show'), 2000);
    }

    // Сцена и камера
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

    // Процедурные текстуры дороги, снега и протектора
    function makeTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      drawFn(c.getContext('2d'), w, h);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = repeatX > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(repeatX, repeatY);
      return t;
    }

    const roadTexture = makeTex(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#242832';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 12000; i++) {
        const v = 30 + Math.floor(Math.random() * 42);
        ctx.fillStyle = `rgb(${v},${v + 3},${v + 8})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
      }
      const lg = ctx.createLinearGradient(0, 0, 70, 0);
      lg.addColorStop(0, 'rgba(225,235,248,0.9)');
      lg.addColorStop(1, 'rgba(225,235,248,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(0, 0, 70, h);

      const rg = ctx.createLinearGradient(w, 0, w - 70, 0);
      rg.addColorStop(0, 'rgba(225,235,248,0.9)');
      rg.addColorStop(1, 'rgba(225,235,248,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(w - 70, 0, 70, h);

      [145, 195, 317, 367].forEach(rx => {
        const g = ctx.createLinearGradient(rx - 18, 0, rx + 18, 0);
        g.addColorStop(0, 'rgba(18,22,29,0)');
        g.addColorStop(0.5, 'rgba(14,18,25,0.72)');
        g.addColorStop(1, 'rgba(18,22,29,0)');
        ctx.fillStyle = g;
        ctx.fillRect(rx - 18, 0, 36, h);
      });

      ctx.fillStyle = 'rgba(235,240,248,0.65)';
      ctx.fillRect(253, 30, 6, 190);
      ctx.fillRect(253, 286, 6, 190);
    }, 1, 1);

    const snowGroundTexture = makeTex(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#dce6f4';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 4000; i++) {
        const s = 205 + Math.floor(Math.random() * 48);
        ctx.fillStyle = `rgb(${s - 6},${s},${s + 10})`;
        ctx.fillRect(Math.random() * w, Math.random() * h, 3, 3);
      }
    }, 8, 8);

    const tireTrackTexture = makeTex(128, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, 'rgba(35,48,68,0)');
      g.addColorStop(0.15, 'rgba(185,202,224,0.35)');
      g.addColorStop(0.25, 'rgba(38,48,68,0.45)');
      g.addColorStop(0.5, 'rgba(26,35,52,0.36)');
      g.addColorStop(0.75, 'rgba(38,48,68,0.45)');
      g.addColorStop(0.85, 'rgba(185,202,224,0.35)');
      g.addColorStop(1, 'rgba(35,48,68,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(20,28,42,0.62)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (let y = -32; y < h + 32; y += 32) {
        ctx.beginPath();
        ctx.moveTo(22, y + 6);
        ctx.lineTo(58, y + 18);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(106, y + 6);
        ctx.lineTo(70, y + 18);
        ctx.stroke();
      }
    }, 1, 1);

    // Коллизии AABB
    const worldColliders = [];
    const registerCollider = (cx, cz, halfW, halfD) => worldColliders.push({ cx, cz, halfW, halfD });
    const clearChunkColliders = (minZ, maxZ) => {
      for (let i = worldColliders.length - 1; i >= 0; i--) {
        if (worldColliders[i].cz >= minZ && worldColliders[i].cz <= maxZ) worldColliders.splice(i, 1);
      }
    };

    // Нативный Web Audio звук V8
    const audio = {
      ctx: null,
      master: null,
      osc1: null,
      osc2: null,
      ready: false,
      init() {
        if (this.ready) {
          if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
          return;
        }
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 320;
        lp.connect(this.master);
        this.master.connect(this.ctx.destination);

        this.osc1 = this.ctx.createOscillator();
        this.osc1.type = 'sawtooth';
        this.osc1.frequency.value = 32;

        this.osc2 = this.ctx.createOscillator();
        this.osc2.type = 'triangle';
        this.osc2.frequency.value = 48.5;

        this.osc1.connect(lp);
        this.osc2.connect(lp);
        this.osc1.start();
        this.osc2.start();
        this.ready = true;
      },
      crash(intensity = 1) {
        if (!this.ready || !settings.soundEnabled || !this.ctx) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(90 * Math.min(1.4, 0.7 + intensity * 0.5), now);
        osc.frequency.exponentialRampToValueAtTime(24, now + 0.25);
        g.gain.setValueAtTime(Math.min(0.6, 0.25 + intensity * 0.35), now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now);
        osc.stop(now + 0.28);
      },
      update(rpm, throttle, paused) {
        if (!this.ready || !this.ctx) return;
        const now = this.ctx.currentTime;
        if (paused || !settings.soundEnabled) {
          this.master.gain.setTargetAtTime(0, now, 0.05);
          return;
        }
        const n = Math.max(0, Math.min(1, (rpm - 800) / 6400));
        this.osc1.frequency.setTargetAtTime(26 + n * 115, now, 0.03);
        this.osc2.frequency.setTargetAtTime((26 + n * 115) * 1.508, now, 0.03);
        this.master.gain.setTargetAtTime(0.22 + throttle * 0.25 + n * 0.12, now, 0.04);
      }
    };

    // Автомобиль Mercedes-AMG E63 Brabus 800 и руль
    const carGroup = new THREE.Group();
    scene.add(carGroup);

    const modelPivot = new THREE.Group();
    modelPivot.rotation.y = Math.PI;
    carGroup.add(modelPivot);

    const wheelSteerPivots = [];
    const wheelSpinPivots = [];
    let steeringWheelPivot = null;

    const headLightL = new THREE.SpotLight(0xeef6ff, 2.6, 130, Math.PI * 0.22, 0.45, 1.1);
    headLightL.position.set(-0.72, 0.72, -2.15);
    headLightL.target.position.set(-0.85, 0.1, -28);
    carGroup.add(headLightL, headLightL.target);

    const headLightR = new THREE.SpotLight(0xeef6ff, 2.6, 130, Math.PI * 0.22, 0.45, 1.1);
    headLightR.position.set(0.72, 0.72, -2.15);
    headLightR.target.position.set(0.85, 0.1, -28);
    carGroup.add(headLightR, headLightR.target);

    const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x4a0505 });
    const brakeLightL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), brakeLightMat);
    brakeLightL.position.set(-0.72, 0.86, 2.38);
    const brakeLightR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.05), brakeLightMat);
    brakeLightR.position.set(0.72, 0.86, 2.38);
    carGroup.add(brakeLightL, brakeLightR);

    function buildFallbackCar() {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(1.94, 0.62, 4.75),
        new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.85, roughness: 0.22 })
      );
      body.position.y = 0.58;
      modelPivot.add(body);

      const sw = new THREE.Group();
      sw.position.set(-0.37, 0.86, -0.52);
      sw.rotation.x = 0.36;
      sw.add(new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.022, 10, 24), new THREE.MeshStandardMaterial({ color: 0x181a20 })));
      sw.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.035, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a929e })));
      carGroup.add(sw);
      steeringWheelPivot = sw;

      const tGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 20);
      tGeo.rotateZ(Math.PI / 2);
      const tMat = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.85 });

      [[-0.86, -1.48, true], [0.86, -1.48, true], [-0.86, 1.45, false], [0.86, 1.45, false]].forEach(([x, z, front]) => {
        const sp = new THREE.Group();
        sp.position.set(x, 0.36, z);
        carGroup.add(sp);
        const spin = new THREE.Group();
        sp.add(spin);
        spin.add(new THREE.Mesh(tGeo, tMat));
        if (front) wheelSteerPivots.push(sp);
        wheelSpinPivots.push(spin);
      });
    }

    function setupWheelsAndSteer(model) {
      model.updateMatrixWorld(true);
      const wheels = [];
      const steers = [];

      model.traverse(o => {
        const n = (o.name || '').toLowerCase();
        const isSteer =
          n.includes('steer') ||
          n.includes('rudder') ||
          n.includes('volant') ||
          n.includes('baranka') ||
          n.includes('wheelspingroup');

        if (isSteer && !n.match(/fl|fr|rl|rr/)) steers.push(o);

        if ((n.includes('wheel') || n.includes('tire') || n.includes('tyre') || n.includes('rim')) && !isSteer && (o.isMesh || o.children.length)) {
          let t = o;
          while (t.parent && t.parent !== model && (t.parent.name || '').toLowerCase().match(/wheel|tire|tyre|fl|fr|rl|rr/)) {
            t = t.parent;
          }
          if (!wheels.includes(t)) wheels.push(t);
        }
      });

      if (steers.length) {
        const sNode = steers.find(n => (n.name || '').toLowerCase().includes('steer')) || steers[0];
        const b = new THREE.Box3().setFromObject(sNode);
        if (!b.isEmpty()) {
          const cLocal = carGroup.worldToLocal(b.getCenter(new THREE.Vector3()));
          steeringWheelPivot = new THREE.Group();
          steeringWheelPivot.position.copy(cLocal);
          steeringWheelPivot.rotation.x = 0.36;
          carGroup.add(steeringWheelPivot);
          steeringWheelPivot.attach(sNode);
        }
      }

      const q = { FL: [], FR: [], RL: [], RR: [] };
      wheels.forEach(node => {
        const b = new THREE.Box3().setFromObject(node);
        if (b.isEmpty()) return;
        const sz = b.getSize(new THREE.Vector3());
        if (sz.y < 0.35 || sz.y > 1.1) return;
        const cL = carGroup.worldToLocal(b.getCenter(new THREE.Vector3()));
        if (Math.abs(cL.x) < 0.55) return;
        q[(cL.z < 0 ? 'F' : 'R') + (cL.x < 0 ? 'L' : 'R')].push({ node, cL });
      });

      ['FL', 'FR', 'RL', 'RR'].forEach(k => {
        if (!q[k].length) return;
        const avg = new THREE.Vector3();
        q[k].forEach(it => avg.add(it.cL));
        avg.divideScalar(q[k].length);
        const sp = new THREE.Group();
        sp.position.copy(avg);
        carGroup.add(sp);
        const spin = new THREE.Group();
        sp.add(spin);
        q[k].forEach(it => spin.attach(it.node));
        if (k === 'FL' || k === 'FR') wheelSteerPivots.push(sp);
        wheelSpinPivots.push(spin);
      });
    }

    const statusEl = document.getElementById('modelStatus');
    if (typeof THREE.GLTFLoader !== 'undefined') {
      new THREE.GLTFLoader().load(
        'e63.glb',
        gltf => {
          const m = gltf.scene;
          const b = new THREE.Box3().setFromObject(m);
          const sz = b.getSize(new THREE.Vector3());
          const maxD = Math.max(sz.x, sz.y, sz.z);
          if (maxD > 0) m.scale.setScalar(4.95 / maxD);
          m.updateMatrixWorld(true);

          const sb = new THREE.Box3().setFromObject(m);
          const c = sb.getCenter(new THREE.Vector3());
          m.position.set(-c.x, -sb.min.y, -c.z);

          m.traverse(ch => {
            if (ch.isMesh && ch.material && ((ch.material.name || '') + (ch.name || '')).toLowerCase().match(/glass|window|windshield/)) {
              ch.material.transparent = true;
              ch.material.opacity = 0.24;
              ch.material.depthWrite = false;
              ch.material.side = THREE.DoubleSide;
            }
          });

          modelPivot.add(m);
          carGroup.updateMatrixWorld(true);
          setupWheelsAndSteer(m);
          if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 Brabus 800 готов';
        },
        undefined,
        () => {
          buildFallbackCar();
          if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 готов к старту';
        }
      );
    } else {
      buildFallbackCar();
      if (statusEl) statusEl.textContent = 'Mercedes-AMG E63 готов к старту';
    }

    // Следы протектора на снегу
    const MAX_SEG = 300;
    const tGeo = new THREE.BufferGeometry();
    const tPos = new Float32Array(MAX_SEG * 16 * 3);
    const tUv = new Float32Array(MAX_SEG * 16 * 2);
    const tCol = new Float32Array(MAX_SEG * 16 * 3);
    tGeo.setAttribute('position', new THREE.BufferAttribute(tPos, 3));
    tGeo.setAttribute('uv', new THREE.BufferAttribute(tUv, 2));
    tGeo.setAttribute('color', new THREE.BufferAttribute(tCol, 3));

    const idx = [];
    for (let i = 0; i < MAX_SEG * 4; i++) {
      const b = i * 4;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
    tGeo.setIndex(idx);

    const trackMesh = new THREE.Mesh(
      tGeo,
      new THREE.MeshBasicMaterial({
        map: tireTrackTexture,
        transparent: true,
        opacity: 0.88,
        vertexColors: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        side: THREE.DoubleSide
      })
    );
    trackMesh.frustumCulled = false;
    scene.add(trackMesh);

    let tHead = 0;
    let lastW = [null, null, null, null];
    let wV = [0, 0, 0, 0];
    const tBirth = new Float32Array(MAX_SEG * 4);
    const W_OFF = [{ x: -0.84, z: -1.48 }, { x: 0.84, z: -1.48 }, { x: -0.84, z: 1.45 }, { x: 0.84, z: 1.45 }];

    function resetTracks() {
      tHead = 0;
      lastW = [null, null, null, null];
      wV = [0, 0, 0, 0];
      tBirth.fill(0);
      for (let i = 0; i < MAX_SEG * 16; i++) tPos[i * 3 + 1] = -5;
      tGeo.attributes.position.needsUpdate = true;
    }

    function updateTracks(nowSec, slip) {
      const cY = Math.cos(state.yaw);
      const sY = Math.sin(state.yaw);
      const onSnow = Math.abs(state.posX) > 4.2;

      for (let w = 0; w < 4; w++) {
        const wx = state.posX + W_OFF[w].x * cY + W_OFF[w].z * sY;
        const wz = state.posZ - W_OFF[w].x * sY + W_OFF[w].z * cY;
        const p = lastW[w];
        if (!p) {
          lastW[w] = { x: wx, z: wz };
          continue;
        }
        const dx = wx - p.x;
        const dz = wz - p.z;
        const dist = Math.hypot(dx, dz);
        if (dist >= 0.3) {
          if ((onSnow || slip > 0.22 || state.handbrake) && Math.abs(state.vz) > 0.4) {
            const nx = (-dz / dist) * 0.17;
            const nz = (dx / dist) * 0.17;
            const v0 = wV[w];
            const v1 = v0 + dist * 0.85;
            wV[w] = v1;

            const q = tHead * 4 + w;
            const vb = q * 4;
            const pts = [
              p.x - nx, 0.018, p.z - nz,
              p.x + nx, 0.018, p.z + nz,
              wx - nx, 0.018, wz - nz,
              wx + nx, 0.018, wz + nz
            ];
            const uvs = [0, v0, 1, v0, 0, v1, 1, v1];
            const sh = onSnow ? 1.0 : 0.65;

            for (let k = 0; k < 4; k++) {
              tPos[(vb + k) * 3] = pts[k * 3];
              tPos[(vb + k) * 3 + 1] = pts[k * 3 + 1];
              tPos[(vb + k) * 3 + 2] = pts[k * 3 + 2];
              tUv[(vb + k) * 2] = uvs[k * 2];
              tUv[(vb + k) * 2 + 1] = uvs[k * 2 + 1];
              tCol[(vb + k) * 3] = sh;
              tCol[(vb + k) * 3 + 1] = sh;
              tCol[(vb + k) * 3 + 2] = sh;
            }
            tBirth[q] = nowSec;
            if (w === 3) tHead = (tHead + 1) % MAX_SEG;
          }
          lastW[w] = { x: wx, z: wz };
        }
      }

      for (let q = 0; q < MAX_SEG * 4; q++) {
        if (tBirth[q] > 0 && nowSec - tBirth[q] > 12) {
          for (let k = 0; k < 4; k++) tPos[(q * 4 + k) * 3 + 1] = -5;
          tBirth[q] = 0;
        }
      }

      tGeo.attributes.position.needsUpdate = true;
      tGeo.attributes.uv.needsUpdate = true;
      tGeo.attributes.color.needsUpdate = true;
    }

    // Генерация трассы, домов и АЗС «Роснефть»
    const CHUNK = 100;
    const chunks = new Map();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTexture, roughness: 0.55 });
    const snowMat = new THREE.MeshStandardMaterial({ map: snowGroundTexture, roughness: 0.92 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x5c4332, roughness: 0.88 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0xdce6f5, roughness: 0.8 });
    const rosYellow = new THREE.MeshStandardMaterial({ color: 0xf5c400, roughness: 0.35 });
    const rosDark = new THREE.MeshStandardMaterial({ color: 0x16181d, roughness: 0.5 });

    function buildChunk(ci) {
      const g = new THREE.Group();
      const z0 = ci * CHUNK;
      const zc = z0 + CHUNK * 0.5;

      const road = new THREE.Mesh(new THREE.PlaneGeometry(9.2, CHUNK), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0, zc);
      g.add(road);

      [-134.6, 134.6].forEach(sx => {
        const sn = new THREE.Mesh(new THREE.PlaneGeometry(260, CHUNK), snowMat);
        sn.rotation.x = -Math.PI / 2;
        sn.position.set(sx, -0.02, zc);
        g.add(sn);
      });

      const ac = Math.abs(ci);
      const rRight = ac > 0 && ac % 10 === 0;
      const rLeft = ac > 0 && (ac + 5) % 10 === 0;

      [rRight ? 1 : 0, rLeft ? -1 : 0].filter(Boolean).forEach(side => {
        const bx = side * 14.5;
        const can = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.85, 18), rosYellow);
        can.position.set(bx, 5.2, zc);
        g.add(can);

        [-5.5, 5.5].forEach(pz => {
          const pil = new THREE.Mesh(new THREE.BoxGeometry(0.6, 5.0, 0.6), rosDark);
          pil.position.set(bx, 2.5, zc + pz);
          g.add(pil);
          registerCollider(bx, zc + pz, 0.8, 1.2);
        });

        const shop = new THREE.Mesh(new THREE.BoxGeometry(5.5, 3.8, 14), rosDark);
        shop.position.set(bx + side * 6.8, 1.9, zc);
        g.add(shop);
        registerCollider(bx + side * 6.8, zc, 2.8, 7.1);
      });

      for (let i = 0; i < 4; i++) {
        const side = i % 2 === 0 ? 1 : -1;
        if ((side === 1 && rRight) || (side === -1 && rLeft)) continue;
        const lz = z0 + 14 + i * 24;
        const hx = side * (15 + (Math.abs(ci * 7 + i * 13) % 10));

        const house = new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.2, 5.2), wallMat);
        house.position.set(hx, 1.6, lz);
        g.add(house);

        const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 2.2, 4), roofMat);
        roof.position.set(hx, 4.25, lz);
        roof.rotation.y = Math.PI * 0.25;
        g.add(roof);

        registerCollider(hx, lz, 3.2, 2.6);
      }

      scene.add(g);
      chunks.set(ci, { g, z0, z1: z0 + CHUNK });
    }

    function updateChunks() {
      const cur = Math.floor(state.posZ / CHUNK);
      const rad = Math.max(2, Math.ceil(settings.drawDistance / CHUNK) + 1);
      for (let c = cur - rad; c <= cur + rad; c++) {
        if (!chunks.has(c)) buildChunk(c);
      }
      for (const [k, v] of chunks.entries()) {
        if (Math.abs(k - cur) > rad + 1) {
          scene.remove(v.g);
          clearChunkColliders(v.z0 - 1, v.z1 + 1);
          chunks.delete(k);
        }
      }
    }

    // Физика в стиле Black Russia + коллизии
    const GEARS = { '-1': -3.4, '1': 3.65, '2': 2.38, '3': 1.72, '4': 1.32, '5': 1.04, '6': 0.85, '7': 0.72, '8': 0.62 };

    function updatePhysics(dt) {
      state.elapsedTime += dt;
      if (state.collisionCooldown > 0) state.collisionCooldown -= dt;

      const tgtSteer = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
      const kmh = Math.abs(state.vz) * 3.6;
      state.steerInput += (tgtSteer - state.steerInput) * Math.min(1, (tgtSteer ? 3.8 : 5.2) * dt);
      state.steerAngle = state.steerInput * 0.56 * Math.max(0.32, 1 - kmh / 340);

      const gIn = controls.gas ? 1 : 0;
      const bIn = controls.brake ? 1 : 0;
      state.handbrake = !!controls.handbrake;

      if (bIn && state.vz < 0.8 && !gIn) {
        state.gear = -1;
        state.throttle = 0.72;
        state.brake = 0;
      } else if (state.gear === -1 && gIn) {
        state.gear = 1;
        state.throttle = 1;
        state.brake = 0;
      } else {
        state.throttle = gIn;
        state.brake = bIn;
      }

      if (state.gear >= 1) {
        if (state.shiftTimer > 0) state.shiftTimer -= dt;
        else if (state.rpm > 6550 && state.gear < 8 && state.throttle > 0.2) {
          state.gear++;
          state.shiftTimer = 0.16;
        } else if (state.rpm < 2250 && state.gear > 1) {
          state.gear--;
          state.shiftTimer = 0.14;
        }
      }

      const onSnow = Math.abs(state.posX) > 4.6;
      const ratio = GEARS[String(state.gear)] || 1;
      const tRpm = Math.max(850, Math.min(7200, ((Math.abs(state.vz) / 0.36) * Math.abs(ratio) * 3.15 * 60) / (2 * Math.PI)));
      state.rpm += ((tRpm + (850 + state.throttle * 6100 - tRpm) * 0.18 * state.throttle) - state.rpm) * Math.min(1, 11 * dt);

      const fDrive = state.gear === -1
        ? -6200 * state.throttle
        : (state.throttle > 0 && state.shiftTimer <= 0 ? 12800 * (Math.abs(ratio) / 2.2) * state.throttle : 0);
      const fDrag = 0.42 * state.vz * Math.abs(state.vz) + (onSnow ? 920 : 260) * Math.sign(state.vz) * Math.min(1, Math.abs(state.vz));
      const fBrake = state.brake > 0 ? -Math.sign(state.vz) * 16500 * state.brake : 0;
      const fHb = state.handbrake ? -Math.sign(state.vz) * 6800 : 0;

      state.vz = Math.max(-16, Math.min(onSnow ? 40 : 88, state.vz + ((fDrive - fDrag + fBrake + fHb) / 2050) * dt));
      if (Math.abs(state.vz) < 0.04 && !state.throttle) state.vz = 0;

      let desYaw = state.steerAngle * 2.15 * Math.min(1, Math.abs(state.vz) / 4.5) * (state.vz >= -0.1 ? 1 : -1);
      if (state.handbrake && Math.abs(state.vz) > 3) desYaw *= 1.62;
      state.yawRate += (desYaw - state.yawRate) * Math.min(1, (state.handbrake ? 4.2 : 5.4) * dt);
      state.yaw += state.yawRate * dt;

      state.vx += (-state.vz * state.yawRate * 0.88) * dt;
      state.vx -= state.vx * Math.min(1, (state.handbrake ? 1.35 : (onSnow ? 2.45 : 3.65)) * dt);

      const sY = Math.sin(state.yaw);
      const cY = Math.cos(state.yaw);
      const wVx = state.vx * cY - state.vz * sY;
      const wVz = -state.vx * sY - state.vz * cY;
      state.posX += wVx * dt;
      state.posZ += wVz * dt;
      state.distanceMeters += Math.hypot(wVx, wVz) * dt;

      // Коллизии с домами и объектами АЗС
      for (let i = 0; i < worldColliders.length; i++) {
        const c = worldColliders[i];
        if (Math.abs(c.cz - state.posZ) > 12) continue;
        const ox = (1.15 + c.halfW) - Math.abs(state.posX - c.cx);
        const oz = (2.35 + c.halfD) - Math.abs(state.posZ - c.cz);
        if (ox > 0 && oz > 0) {
          const imp = Math.hypot(state.vx, state.vz);
          if (ox < oz) {
            state.posX += (state.posX >= c.cx ? 1 : -1) * (ox + 0.03);
            state.vx *= -0.25;
            state.vz *= 0.55;
          } else {
            state.posZ += (state.posZ >= c.cz ? 1 : -1) * (oz + 0.03);
            state.vz *= -0.28;
            state.vx *= 0.6;
          }
          if (imp > 2.2 && state.collisionCooldown <= 0) {
            audio.crash(Math.min(1, imp / 25));
            state.collisionCooldown = 0.25;
          }
        }
      }

      carGroup.position.set(state.posX, 0, state.posZ);
      carGroup.rotation.y = state.yaw;

      wheelSteerPivots.forEach(p => { p.rotation.y = state.steerAngle; });
      state.wheelSpinAngle += (state.vz / 0.36) * dt;
      wheelSpinPivots.forEach(p => { p.rotation.x = -state.wheelSpinAngle; });

      if (steeringWheelPivot) steeringWheelPivot.rotation.z = -state.steerAngle * 6.4;
      brakeLightMat.color.setHex(state.brake > 0 || state.handbrake ? 0xff1a1a : 0x4a0505);

      const slip = Math.min(1, Math.abs(state.vx) / Math.max(3, Math.abs(state.vz)));
      updateTracks(performance.now() * 0.001, slip);
      audio.update(state.rpm, state.throttle, state.paused);
    }

    function updateCamera() {
      const sY = Math.sin(state.yaw);
      const cY = Math.cos(state.yaw);
      camera.position.set(
        state.posX + settings.seatX * cY + settings.seatZ * sY,
        settings.seatY,
        state.posZ - settings.seatX * sY + settings.seatZ * cY
      );
      camera.quaternion.setFromEuler(
        new THREE.Euler(settings.camPitch + state.lookPitch, state.yaw + state.lookYaw, 0, 'YXZ')
      );
    }

    // Свободный обзор пальцем + двойной тап для центровки
    canvas.addEventListener('touchstart', e => {
      if (e.touches.length === 1) {
        state.isTouchingLook = true;
        state.lastTouchX = e.touches[0].clientX;
        state.lastTouchY = e.touches[0].clientY;
        if (performance.now() - state.lastTapTime < 280) {
          state.lookYaw = 0;
          state.lookPitch = 0;
        }
        state.lastTapTime = performance.now();
      }
    }, { passive: true });

    canvas.addEventListener('touchmove', e => {
      if (!state.isTouchingLook || e.touches.length !== 1) return;
      state.lookYaw = Math.max(-2.3, Math.min(2.3, state.lookYaw - (e.touches[0].clientX - state.lastTouchX) * 0.0055));
      state.lookPitch = Math.max(-0.65, Math.min(0.65, state.lookPitch - (e.touches[0].clientY - state.lastTouchY) * 0.0045));
      state.lastTouchX = e.touches[0].clientX;
      state.lastTouchY = e.touches[0].clientY;
    }, { passive: true });

    canvas.addEventListener('touchend', () => { state.isTouchingLook = false; }, { passive: true });

    // Привязка ко всем элементам твоего index.html
    const menuModal = document.getElementById('menuModal');
    const startRace = () => {
      audio.init();
      state.started = true;
      state.paused = false;
      if (menuModal) menuModal.classList.add('hidden');
    };

    ['btnStart', 'btnEndlessMode', 'btnSprintMode'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', startRace);
    });

    const btnRestart = document.getElementById('btnRestart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        audio.init();
        Object.assign(state, {
          vx: 0, vz: 0, yaw: 0, yawRate: 0, posX: 0, posZ: 0,
          distanceMeters: 0, elapsedTime: 0, gear: 1, rpm: 850, lookYaw: 0, lookPitch: 0
        });
        resetTracks();
        updateChunks();
        startRace();
        showToast('Рестарт заезда');
      });
    }

    const btnPause = document.getElementById('btnPause');
    if (btnPause) {
      btnPause.addEventListener('click', () => {
        state.paused = true;
        if (menuModal) menuModal.classList.remove('hidden');
      });
    }

    [['btnLeft', 'left'], ['btnRight', 'right'], ['btnGas', 'gas'], ['btnBrake', 'brake'], ['btnHandbrake', 'handbrake']].forEach(([id, k]) => {
      const el = document.getElementById(id);
      if (!el) return;
      const dn = e => { e.preventDefault(); audio.init(); controls[k] = true; el.classList.add('active'); };
      const up = e => { e.preventDefault(); controls[k] = false; el.classList.remove('active'); };
      el.addEventListener('touchstart', dn, { passive: false });
      el.addEventListener('touchend', up, { passive: false });
      el.addEventListener('touchcancel', up, { passive: false });
      el.addEventListener('mousedown', dn);
      el.addEventListener('mouseup', up);
    });

    const btnDayNight = document.getElementById('btnDayNight');
    if (btnDayNight) {
      btnDayNight.addEventListener('click', () => {
        settings.isNight = !settings.isNight;
        scene.background.setHex(settings.isNight ? 0x060a10 : 0x9fb5cc);
        fog.color.setHex(settings.isNight ? 0x060a10 : 0x9fb5cc);
        hemiLight.intensity = settings.isNight ? 0.75 : 1.35;
        dirLight.intensity = settings.isNight ? 0.55 : 1.45;
        headLightL.intensity = headLightR.intensity = settings.isNight ? 2.8 : 0.4;
        btnDayNight.textContent = settings.isNight ? '🌙' : '☀️';
        saveSettings();
      });
    }

    const btnCockpit = document.getElementById('btnCockpit');
    const drawer = document.getElementById('cockpitDrawer');
    const closeDr = document.getElementById('btnCloseDrawer');
    if (btnCockpit && drawer) btnCockpit.addEventListener('click', () => drawer.classList.toggle('hidden'));
    if (closeDr && drawer) closeDr.addEventListener('click', () => drawer.classList.add('hidden'));

    [
      ['seatX', 'seatX', 'valSeatX', v => v.toFixed(2)],
      ['seatY', 'seatY', 'valSeatY', v => v.toFixed(2)],
      ['seatZ', 'seatZ', 'valSeatZ', v => v.toFixed(2)],
      ['camFov', 'fov', 'valFov', v => `${Math.round(v)}°`],
      ['camPitch', 'camPitch', 'valPitch', v => v.toFixed(2)]
    ].forEach(([id, p, vid, fmt]) => {
      const el = document.getElementById(id);
      const out = document.getElementById(vid);
      if (!el) return;
      el.value = settings[p];
      if (out) out.textContent = fmt(settings[p]);
      el.addEventListener('input', () => {
        settings[p] = Number(el.value);
        if (out) out.textContent = fmt(settings[p]);
        camera.fov = settings.fov;
        camera.updateProjectionMatrix();
        saveSettings();
      });
    });

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });

    updateChunks();
    let lastT = performance.now();

    function loop(now) {
      requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;

      if (!state.paused) {
        updatePhysics(dt);
        updateChunks();
      }
      updateCamera();

      const sp = document.getElementById('speedVal');
      const gr = document.getElementById('gearVal');
      const ds = document.getElementById('distVal');
      const tm = document.getElementById('timeVal');
      if (sp) sp.textContent = Math.round(Math.abs(state.vz) * 3.6);
      if (gr) gr.textContent = state.gear === -1 ? 'R' : state.gear;
      if (ds) ds.textContent = (state.distanceMeters / 1000).toFixed(2);
      if (tm) tm.textContent = `${Math.floor(state.elapsedTime / 60)}:${(state.elapsedTime % 60).toFixed(2).padStart(5, '0')}`;

      renderer.render(scene, camera);
    }

    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootGame);
  else bootGame();
})();
