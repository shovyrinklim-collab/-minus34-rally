  // --- КОНТЕЙНЕР АВТОМОБИЛЯ, ЗАГРУЗКА E63 И 3D-РУК (fps_arms.glb) ---
  const carGroup = new THREE.Group();
  scene.add(carGroup);
  carGroup.add(cabinLight, headlightLeft, headlightLeft.target, headlightRight, headlightRight.target);

  const modelStatusEl = document.getElementById('modelStatus');
  const loader = new THREE.GLTFLoader();

  let e63Model = null;
  const steeringNodes = [];
  let rpmArrowNode = null;
  let handsModel = null;

  // Координаты центра руля в локальной системе carGroup (обновляются автоматически при загрузке e63.glb)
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

      let mainWheelMesh = null;

      e63Model.traverse((obj) => {
        if (obj.isMesh) {
          obj.frustumCulled = false;
          if (obj.material) {
            obj.material.side = THREE.DoubleSide;
          }
        }
        const n = (obj.name || '').toLowerCase();
        if (n.includes('steer_hr') || n.includes('steering') || n.includes('volant')) {
          steeringNodes.push(obj);
          if (!mainWheelMesh && obj.isMesh) {
            mainWheelMesh = obj;
          }
        }
        if (!rpmArrowNode && n.includes('arrow_rpm')) {
          rpmArrowNode = obj;
        }
      });

      // Находим точные мировые/локальные координаты центра руля в салоне E63
      const wheelTarget = mainWheelMesh || steeringNodes[0];
      if (wheelTarget) {
        const wBox = new THREE.Box3().setFromObject(wheelTarget);
        const wCenterWorld = new THREE.Vector3();
        wBox.getCenter(wCenterWorld);
        carGroup.worldToLocal(wCenterWorld);
        wheelCenter.copy(wCenterWorld);

        // Сажаем камеру водителя ровно напротив центра руля (чуть выше и на 34 см назад)
        state.seatX = Number(wheelCenter.x.toFixed(2));
        state.seatY = Number((wheelCenter.y + 0.23).toFixed(2));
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
        handsModel.scale.setScalar(0.58 / hMax);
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

      // Сгибаем пальцы в плотный хват руля и разворачиваем кисти ладонями к ободу
      handBones.leftFingers.forEach((bone) => {
        bone.rotation.z = -0.68;
      });
      handBones.rightFingers.forEach((bone) => {
        bone.rotation.z = 0.68;
      });
      if (handBones.L_wrist) {
        handBones.L_wrist.rotation.z = -0.65;
        handBones.L_wrist.rotation.y = 0.35;
      }
      if (handBones.R_wrist) {
        handBones.R_wrist.rotation.z = 0.65;
        handBones.R_wrist.rotation.y = -0.35;
      }

      handsModel.rotation.set(0.22, Math.PI, 0);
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
    engineGain.gain.setTargetAtTime(0.08 + state.throttle * 0.11 + rpmNorm * 0.07, audioCtx.currentTime, 0.05);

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
      scene.background = fogColorNight.clone();
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.011;
      hemiLight.intensity = 0.32;
      dirLight.intensity = 0.18;
      cabinLight.intensity = 0.75;
      headlightLeft.intensity = 4.2;
      headlightRight.intensity = 4.2;
    } else {
      scene.background = fogColorDay.clone();
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0075;
      hemiLight.intensity = 1.35;
      dirLight.intensity = 1.25;
      cabinLight.intensity = 1.15;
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

  // --- ФИЗИКА, ВРАЩЕНИЕ РУЛЯ E63 И РУКИ НА РУЛЕ ---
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
    }

    carGroup.position.set(state.x, 0, state.z);
    carGroup.rotation.y = state.heading;
    carGroup.rotation.z = -state.steer * (state.speed / maxSpeed) * 0.035;
    carGroup.rotation.x = (state.brake * 0.015) - (state.throttle * 0.01);

    // 1. Вращаем настоящий руль внутри Mercedes-AMG E63
    for (let i = 0; i < steeringNodes.length; i++) {
      steeringNodes[i].rotation.z = -state.steerVisual * 2.1;
    }

    // 2. Двигаем стрелку тахометра E63
    if (rpmArrowNode) {
      const rpmNorm = Math.min(Math.max((state.rpm - 800) / 6400, 0), 1);
      rpmArrowNode.rotation.z = -rpmNorm * 3.8;
    }

    // 3. Позиционируем 3D-руки ровно на обод руля E63 и анимируем перехват ручника
    const targetHbAnim = controls.handbrake ? 1 : 0;
    state.handbrakeAnim += (targetHbAnim - state.handbrakeAnim) * Math.min(1, dt * 15);

    if (handsModel) {
      // Ставим кисти рук точно на левую (9 часов) и правую (3 часа) стороны руля E63
      handsModel.position.set(
        wheelCenter.x,
        wheelCenter.y - 0.14,
        wheelCenter.z + 0.18
      );
      handsModel.rotation.set(0.22, Math.PI, state.steerVisual * 0.55 * (1 - state.handbrakeAnim * 0.5));

      if (handBones.L_arm) {
        handBones.L_arm.rotation.z = state.steerVisual * 0.35;
      }
      if (handBones.R_arm) {
        // При ручнике правая рука уходит вправо-вниз к центральной консоли E63
        handBones.R_arm.rotation.z = state.steerVisual * 0.35 * (1 - state.handbrakeAnim) - 0.52 * state.handbrakeAnim;
        handBones.R_arm.rotation.x = -0.35 * state.handbrakeAnim;
        handBones.R_arm.rotation.y = 0.32 * state.handbrakeAnim;
      }
      if (handBones.R_elbow) {
        handBones.R_elbow.rotation.z = 0.25 * state.handbrakeAnim;
      }
    }

    // 4. Реалистичный объёмный снегопад (2 слоя снежинок навстречу стеклу)
    if (state.snowHeavy) {
      const updateSnowLayer = (layer, fallSpeed, speedMult, maxZ) => {
        const posAttr = layer.geometry.attributes.position;
        const count = posAttr.count;
        for (let i = 0; i < count; i++) {
          let sy = posAttr.getY(i) - dt * fallSpeed;
          let sz = posAttr.getZ(i) + (state.speed * speedMult + 3.5) * dt;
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

    // 5. Камера водителя: жёстко привязана к водительскому креслу (порядок осей YXZ!)
    const shake = (state.speed / maxSpeed) * 0.003 * Math.sin(state.elapsedTime * 48);
    camLocalOffset.set(state.seatX, state.seatY + shake, state.seatZ);
    camWorldPos.copy(camLocalOffset).applyAxisAngle(new THREE.Vector3(0, 1, 0), state.heading);
    camera.position.set(state.x + camWorldPos.x, camWorldPos.y, state.z + camWorldPos.z);

    camera.rotation.y = state.heading - state.driftAngle * 0.28;
    camera.rotation.x = -0.09;
    camera.rotation.z = -state.steer * (state.speed / maxSpeed) * 0.025;

    // Штурманские подсказки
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

      // Переносим все детали руля в wheelSpinGroup с точным центром и наклоном колонки!
      if (steeringMeshes.length > 0) {
        const wBox = new THREE.Box3();
        steeringMeshes.forEach((m) => wBox.expandByObject(m));
        const wCenterWorld = new THREE.Vector3();
        wBox.getCenter(wCenterWorld);
        carGroup.worldToLocal(wCenterWorld);
        wheelCenter.copy(wCenterWorld);

        // Ставим pivot колонки в центр руля и наклоняем по углу рулевого вала E63 (~25 град)
        wheelColumnPivot.position.copy(wheelCenter);
        wheelColumnPivot.rotation.set(-0.44, 0, 0);
        carGroup.updateMatrixWorld(true);

        steeringMeshes.forEach((mesh) => {
          wheelSpinGroup.attach(mesh);
        });

        // Посадка водителя прямо перед рулём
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

      // Сжимаем пальцы в хват обода руля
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
      scene.background = fogColorNight.clone();
      scene.fog.color = fogColorNight.clone();
      scene.fog.density = 0.011;
      hemiLight.intensity = 0.32;
      dirLight.intensity = 0.18;
      cabinLight.intensity = 0.75;
      headlightLeft.intensity = 4.2;
      headlightRight.intensity = 4.2;
    } else {
      scene.background = fogColorDay.clone();
      scene.fog.color = fogColorDay.clone();
      scene.fog.density = 0.0095;
      hemiLight.intensity = 1.25;
      dirLight.intensity = 1.15;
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

    const maxSpeed = 62.5;     // вперёд до 225 км/ч
    const maxReverse = -14.0;  // задний ход R до ~50 км/ч

    if (state.throttle > 0) {
      // Газ: если катились назад — быстро тормозим и разгоняемся вперёд
      const boost = state.speed < 0 ? 34.0 : 21.5;
      state.speed += boost * dt;
    } else if (state.brake > 0) {
      if (state.speed > 0.8) {
        // Едем вперёд -> тормозим до остановки
        state.speed -= 34.0 * dt;
      } else {
        // Стоим или уже едем назад -> включаем ЗАДНИЙ ХОД (R)!
        state.speed -= 13.5 * dt;
      }
    } else {
      // Накат
      if (Math.abs(state.speed) < 0.25) {
        state.speed = 0;
      } else {
        state.speed -= Math.sign(state.speed) * (0.22 * Math.abs(state.speed) + 1.1) * dt;
      }
    }

    // Ручник гасит скорость в любую сторону и срывает в занос
    if (state.handbrake > 0 && Math.abs(state.speed) > 0.1) {
      state.speed -= Math.sign(state.speed) * 16.0 * dt;
      if (Math.abs(state.speed) < 0.3) state.speed = 0;
    }

    if (state.speed > maxSpeed) state.speed = maxSpeed;
    if (state.speed < maxReverse) state.speed = maxReverse;

    // Коробка передач (R / 1..8)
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

    // Поворот и занос (учитываем направление движения: вперёд или задний ход!)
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

    // Удержание в пределах снежных сугробов по краям трассы
    const roadCenter = getRoadX(state.z);
    const offset = state.x - roadCenter;
    if (Math.abs(offset) > 5.6) {
      const sign = Math.sign(offset);
      state.x = roadCenter + sign * 5.6;
      state.speed *= 0.96;
      state.heading += -sign * 0.65 * dt;
    }

    // Зацикливание трассы вперёд и назад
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

    // 1. Вращаем руль строго вокруг оси рулевой колонки (как в реальном авто!)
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
