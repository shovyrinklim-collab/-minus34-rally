(function () {
  'use strict';

  // --- ЛОКАЛИЗАЦИЯ ---
  const LANGS = ['ru', 'kk', 'en', 'tr'];
  const I18N = {
    ru: {
      langBtn: '🌐 РУССКИЙ',
      logo1: 'СУЕТА',
      logo2: 'НА ТРАССЕ',
      record: 'РЕКОРД',
      lobbyHint: '↻ Крути пальцем • Щипок для зума',
      cars: ['КЛАССИКА', 'ОГНЕННЫЙ ТУРБО', 'НОЧНОЙ СПОРТ'],
      soundOn: 'ЗВУК: ВКЛ',
      soundOff: 'ЗВУК: ВЫКЛ',
      routeTitle: 'ТРАССА М-4 • ЗАКАТ',
      routeSub: 'ДУЭЛЬ 1 НА 1 • ПОТОК',
      play: '▶ ИГРАТЬ',
      unitKm: 'км',
      unitSpeed: 'км/ч',
      you: 'ВЫ',
      rival: 'Соперник_77',
      skip: 'СКИП',
      brake: 'ТОРМОЗ',
      gas: 'ГАЗ',
      shashka: 'ШАШКА!',
      shashkaSub: 'ОПАСНЫЙ ОБГОН',
      hit: 'УДАР!',
      glassCracked: 'СТЕКЛО ТРЕСНУЛО',
      pauseTitle: 'ПАУЗА',
      resume: 'ПРОДОЛЖИТЬ',
      restart: 'ЗАНОВО',
      changeCam: 'СМЕНИТЬ КАМЕРУ',
      toGarage: 'В ГАРАЖ',
      crashTitle: 'АВАРИЯ!',
      crashSub: 'Машина разбита в хлам',
      kazaDist: 'ПУТЬ',
      kazaMakas: 'ШАШКИ',
      kazaCoins: 'НАГРАДА',
      retry: '↻ ЕЩЁ РАЗ',
      missions: [
        { type: 'shashka', title: 'ШАШКИ', desc: 'Пройди впритирку мимо 3 машин', target: 3, reward: 150 },
        { type: 'brake', title: 'ТОРМОЗ', desc: 'Нажми тормоз и сбрось ниже 90 км/ч', target: 1, reward: 120 },
        { type: 'speed', title: 'СКОРОСТЬ', desc: 'Разгонись быстрее 165 км/ч', target: 1, reward: 200 },
        { type: 'shashka', title: 'ОПАСНЫЙ ПОТОК', desc: 'Сделай 3 обгона впритирку', target: 3, reward: 250 }
      ]
    },
    kk: {
      langBtn: '🌐 ҚАЗАҚША',
      logo1: 'ТРАССАДАҒЫ',
      logo2: 'СУЕТА',
      record: 'РЕКОРД',
      lobbyHint: '↻ Саусақпен бұр • Жақындату үшін шымшы',
      cars: ['КЛАССИКА', 'ОТТЫ ТУРБО', 'ТҮНГІ СПОРТ'],
      soundOn: 'ДЫБЫС: ҚОСУЛЫ',
      soundOff: 'ДЫБЫС: ӨШІРУЛІ',
      routeTitle: 'М-4 ТАС ЖОЛЫ • КҮН БАТУЫ',
      routeSub: '1vs1 ДУЭЛЬ • АҒЫН',
      play: '▶ ОЙНАУ',
      unitKm: 'км',
      unitSpeed: 'км/сағ',
      you: 'СІЗ',
      rival: 'Қарсылас_77',
      skip: 'ӨТКІЗУ',
      brake: 'ТЕЖЕГІШ',
      gas: 'ГАЗ',
      shashka: 'ШАШКА!',
      shashkaSub: 'ҚАУІПТІ БАСЫП ОЗУ',
      hit: 'СОҚҚЫ!',
      glassCracked: 'ӘЙНЕК ШЫТЫНАДЫ',
      pauseTitle: 'ҮЗІЛІС',
      resume: 'ЖАЛҒАСТЫРУ',
      restart: 'ҚАЙТА БАСТАУ',
      changeCam: 'КАМЕРАНЫ АУЫСТЫРУ',
      toGarage: 'ГАРАЖҒА',
      crashTitle: 'ЖОЛ АПАТЫ!',
      crashSub: 'Көлік қатты зақымданды',
      kazaDist: 'ҚАШЫҚТЫҚ',
      kazaMakas: 'ШАШКИ',
      kazaCoins: 'СЫЙАҚЫ',
      retry: '↻ ҚАЙТАДАН',
      missions: [
        { type: 'shashka', title: 'ШАШКИ', desc: '3 көліктің жанынан сыпырып өт', target: 3, reward: 150 },
        { type: 'brake', title: 'ТЕЖЕГІШ', desc: '90 км/сағ төмен теже', target: 1, reward: 120 },
        { type: 'speed', title: 'ЖЫЛДАМДЫҚ', desc: '165 км/сағ жылдамдыққа жет', target: 1, reward: 200 },
        { type: 'shashka', title: 'ҚАУІПТІ АҒЫН', desc: '3 рет қауіпті басып оз', target: 3, reward: 250 }
      ]
    },
    en: {
      langBtn: '🌐 ENGLISH',
      logo1: 'HIGHWAY',
      logo2: 'HUSTLE',
      record: 'BEST',
      lobbyHint: '↻ Drag to orbit • Pinch to zoom',
      cars: ['CLASSIC', 'FIRE TURBO', 'NIGHT SPORT'],
      soundOn: 'SOUND: ON',
      soundOff: 'SOUND: OFF',
      routeTitle: 'M-4 HIGHWAY • SUNSET',
      routeSub: '1V1 DUEL • TRAFFIC',
      play: '▶ PLAY',
      unitKm: 'km',
      unitSpeed: 'km/h',
      you: 'YOU',
      rival: 'Rival_77',
      skip: 'SKIP',
      brake: 'BRAKE',
      gas: 'GAS',
      shashka: 'NEAR MISS!',
      shashkaSub: 'CLOSE OVERTAKE',
      hit: 'IMPACT!',
      glassCracked: 'WINDSHIELD CRACKED',
      pauseTitle: 'PAUSED',
      resume: 'RESUME',
      restart: 'RESTART',
      changeCam: 'SWITCH CAMERA',
      toGarage: 'TO GARAGE',
      crashTitle: 'WRECKED!',
      crashSub: 'Your car is totaled',
      kazaDist: 'DIST',
      kazaMakas: 'WEAVES',
      kazaCoins: 'REWARD',
      retry: '↻ TRY AGAIN',
      missions: [
        { type: 'shashka', title: 'WEAVE', desc: 'Near miss 3 traffic cars', target: 3, reward: 150 },
        { type: 'brake', title: 'BRAKE CHECK', desc: 'Slow down below 90 km/h', target: 1, reward: 120 },
        { type: 'speed', title: 'TOP SPEED', desc: 'Reach over 165 km/h', target: 1, reward: 200 },
        { type: 'shashka', title: 'HEAVY FLOW', desc: 'Make 3 near misses', target: 3, reward: 250 }
      ]
    },
    tr: {
      langBtn: '🌐 TÜRKÇE',
      logo1: 'MAGANDA',
      logo2: 'TRAFİK',
      record: 'REKOR',
      lobbyHint: '↻ Döndürmek için kaydır • Yakınlaştır',
      cars: ['KLASİK', 'ATEŞ TURBO', 'GECE SPOR'],
      soundOn: 'SES: AÇIK',
      soundOff: 'SES: KAPALI',
      routeTitle: 'M-4 OTOYOL • GÜN BATIMI',
      routeSub: '1E1 KAPIŞMA • TRAFİK',
      play: '▶ OYNA',
      unitKm: 'km',
      unitSpeed: 'km/s',
      you: 'SEN',
      rival: 'Rakip_77',
      skip: 'GEÇ',
      brake: 'FREN',
      gas: 'GAZ',
      shashka: 'MAKAS!',
      shashkaSub: 'YAKIN GEÇİŞ',
      hit: 'ÇARPMA!',
      glassCracked: 'CAM ÇATLADI',
      pauseTitle: 'DURAKLATILDI',
      resume: 'DEVAM ET',
      restart: 'YENİDEN',
      changeCam: 'KAMERA DEĞİŞTİR',
      toGarage: 'GARAJA DÖN',
      crashTitle: 'KAZA!',
      crashSub: 'Araç pert oldu',
      kazaDist: 'MESAFE',
      kazaMakas: 'MAKAS',
      kazaCoins: 'ÖDÜL',
      retry: '↻ TEKRAR DENE',
      missions: [
        { type: 'shashka', title: 'MAKAS', desc: '3 aracın yanından sıyırarak geç', target: 3, reward: 150 },
        { type: 'brake', title: 'FREN', desc: 'Frene bas, 90 km/s altına in', target: 1, reward: 120 },
        { type: 'speed', title: 'HIZ', desc: '165 km/s hızın üzerine çık', target: 1, reward: 200 },
        { type: 'shashka', title: 'YOĞUN TRAFİK', desc: '3 kez makas at', target: 3, reward: 250 }
      ]
    }
  };

  // --- СОСТОЯНИЕ ИГРЫ ---
  const state = {
    lang: localStorage.getItem('sueta_lang') || 'ru',
    mode: 'lobby', // 'lobby' | 'playing' | 'paused' | 'crashed'
    cameraMode: 'cockpit', // 'cockpit' | 'third'
    soundEnabled: true,
    carPreset: 0,
    bestScore: parseInt(localStorage.getItem('sueta_best') || '0', 10),
    coins: parseInt(localStorage.getItem('sueta_coins') || '0', 10),
    score: 0,
    distance: 0,
    overtakes: 0,
    combo: 1,
    comboTimer: 0,
    runCoins: 0,
    hp: 100,
    hitCooldown: 0,
    shakeTime: 0,
    shakeIntensity: 0,
    speed: 0, // м/с (>0 вперёд, <0 назад)
    maxSpeed: 65, // ~234 км/ч
    playerX: 1.95,
    steerInput: 0,
    gasPressed: false,
    brakePressed: false,
    handbrakePressed: false,
    highBeam: false,
    rightHandAction: 'none', // 'none' | 'smoke' | 'phone'
    smokePuffTimer: 0,
    missionIndex: 0,
    missionProgress: 0,
    rivalZ: -20,
    rivalX: -1.95,
    rivalSpeed: 43,
    cracks: []
  };

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.ru[key] || key;
  }

  // Генерация шкалы тахометра (#rpmTicks)
  const rpmTicksEl = document.getElementById('rpmTicks');
  const rpmTickNodes = [];
  if (rpmTicksEl) {
    for (let i = 0; i < 18; i++) {
      const div = document.createElement('div');
      div.className = 'rpm-tick' + (i >= 14 ? ' red' : '');
      rpmTicksEl.appendChild(div);
      rpmTickNodes.push(div);
    }
  }

  // --- АУДИО (WEB AUDIO API) ---
  const audio = {
    ctx: null,
    osc1: null,
    osc2: null,
    gain: null,
    ready: false,
    init() {
      if (this.ready) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.osc1 = this.ctx.createOscillator();
        this.osc2 = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        this.gain = this.ctx.createGain();

        this.osc1.type = 'sawtooth';
        this.osc2.type = 'triangle';
        this.osc1.frequency.value = 50;
        this.osc2.frequency.value = 25;
        filter.type = 'lowpass';
        filter.frequency.value = 250;
        this.gain.gain.value = 0.0001;

        this.osc1.connect(filter);
        this.osc2.connect(filter);
        filter.connect(this.gain);
        this.gain.connect(this.ctx.destination);
        this.osc1.start();
        this.osc2.start();
        this.ready = true;
      } catch (e) {}
    },
    resume() {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    updateEngine(absKmh, active) {
      if (!this.ready || !this.gain) return;
      if (!state.soundEnabled || !active) {
        this.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
        return;
      }
      const gearRatio = (absKmh % 42) / 42;
      const freq = 46 + gearRatio * 74 + absKmh * 0.16;
      this.osc1.frequency.setTargetAtTime(freq, this.ctx.currentTime, 0.05);
      this.osc2.frequency.setTargetAtTime(freq * 0.5, this.ctx.currentTime, 0.05);
      const vol = state.gasPressed ? 0.06 : 0.025;
      this.gain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.06);
    },
    playHorn() {
      if (!state.soundEnabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      [330, 415].forEach((f) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      });
    },
    playShashka() {
      if (!state.soundEnabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.18);
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    },
    playCrash(heavy) {
      if (!state.soundEnabled) return;
      this.init();
      this.resume();
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const dur = heavy ? 0.55 : 0.25;
      const size = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < size; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (size * 0.35));
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = heavy ? 520 : 920;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(heavy ? 0.26 : 0.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.ctx.destination);
      src.start(now);
    }
  };

  // --- ПРОЦЕДУРНЫЕ ТЕКСТУРЫ ---
  function makeCanvasTex(w, h, drawFn) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Номер А777МР 77
  const plateTex = makeCanvasTex(512, 112, (ctx, w, h) => {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(375, 4);
    ctx.lineTo(375, h - 4);
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 64px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('А777МР', 190, h / 2 + 4);

    ctx.font = 'bold 44px Arial, sans-serif';
    ctx.fillText('77', 442, 42);
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.fillText('RUS', 426, 84);

    ctx.fillStyle = '#fff';
    ctx.fillRect(458, 70, 34, 6);
    ctx.fillStyle = '#0039a6';
    ctx.fillRect(458, 76, 34, 6);
    ctx.fillStyle = '#d52b1e';
    ctx.fillRect(458, 82, 34, 6);
  });

  // Вывеска АЗС «СУЕТА НЕФТЬ»
  const gasSignTex = makeCanvasTex(1024, 160, (ctx, w, h) => {
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, h - 18, w, 18);
    ctx.font = '900 84px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('СУЕТА НЕФТЬ', w / 2, h / 2 - 6);
  });

  // Здание минимаркета АЗС
  const shopWallTex = makeCanvasTex(1024, 384, (ctx, w, h) => {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, w, 64);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('МАРКЕТ  •  ЧАЙ  •  ТУАЛЕТ', w / 2, 44);

    for (let i = 0; i < 6; i++) {
      const x = 40 + i * 162;
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x, 96, 136, 220);
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 6;
      ctx.strokeRect(x, 96, 136, 220);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(x + 12, 150, 112, 12);
      ctx.fillRect(x + 12, 210, 112, 12);
      ctx.fillRect(x + 12, 270, 112, 12);
    }
  });

  // Стела ценников
  const totemTex = makeCanvasTex(320, 640, (ctx, w, h) => {
    ctx.fillStyle = '#991b1b';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(16, 16, w - 32, 150);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 44px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('СУЕТА', w / 2, 74);
    ctx.fillText('НЕФТЬ', w / 2, 132);

    const fuels = [
      { name: 'АИ-100', price: '76,90', y: 240 },
      { name: 'АИ-95', price: '61,40', y: 370 },
      { name: 'ДТ', price: '68,80', y: 500 }
    ];
    fuels.forEach((f) => {
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(22, f.y - 44, w - 44, 88);
      ctx.fillStyle = '#fca5a5';
      ctx.font = 'bold 28px Arial, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(f.name, 36, f.y + 8);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(f.price, w - 34, f.y + 12);
    });
  });

  // Экран смартфона («ЭФИР 170»)
  const phoneScreenTex = makeCanvasTex(256, 480, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(18, 22, 108, 36);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText('ЭФИР', 34, 46);

    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(138, 22, 100, 36);
    ctx.fillStyle = '#fde047';
    ctx.fillText('👁 170', 148, 46);

    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(w / 2, 175, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(w / 2, 285, 78, Math.PI, 0);
    ctx.fill();

    const msgs = [
      'brat_77: Газуй брат!! 🔥',
      'almaty_drift: Шашки топ!',
      'krasnodar: Осторожно фура!',
      'sueta_king: 200 давай!! 🚀'
    ];
    ctx.font = 'bold 16px Arial, sans-serif';
    msgs.forEach((m, idx) => {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(14, 300 + idx * 38, w - 28, 30);
      ctx.fillStyle = idx % 2 === 0 ? '#fde047' : '#e2e8f0';
      ctx.fillText(m, 22, 321 + idx * 38);
    });
  });

  // --- РЕАЛИСТИЧНЫЕ ТРЕЩИНЫ ТРИПЛЕКСА (3D СТЕКЛО + #crackCanvas) ---
  const windshieldCanvas = document.createElement('canvas');
  windshieldCanvas.width = 1024;
  windshieldCanvas.height = 512;
  const windshieldCtx = windshieldCanvas.getContext('2d');
  const windshieldTex = new THREE.CanvasTexture(windshieldCanvas);

  const crackCanvas = document.getElementById('crackCanvas');
  const crackCtx = crackCanvas ? crackCanvas.getContext('2d') : null;

  function renderCracksToContext(ctx, w, h, scaleBoost) {
    ctx.clearRect(0, 0, w, h);
    if (state.cracks.length === 0) return;

    state.cracks.forEach((crack) => {
      const cx = crack.x * w;
      const cy = crack.y * h;
      const power = crack.power;
      const rings = Math.floor(4 + power * 6);
      const spokes = crack.spokes;

      // Мелкая концентрическая паутинка осколков в эпицентре
      for (let r = 1; r <= rings; r++) {
        const rad = r * (6.5 + power * 5.5) * scaleBoost;
        ctx.beginPath();
        for (let i = 0; i <= spokes.length; i++) {
          const sp = spokes[i % spokes.length];
          const jitter = 0.86 + ((r * 17 + i * 31) % 28) / 100;
          const px = cx + Math.cos(sp.angle) * rad * jitter;
          const py = cy + Math.sin(sp.angle) * rad * jitter * 0.85;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = `rgba(241, 245, 249, ${Math.max(0.14, 0.44 - r * 0.035)})`;
        ctx.lineWidth = r <= 2 ? 1.35 : 0.85;
        ctx.stroke();
      }

      // Тонкие ломаные радиальные трещины с двойным преломлением (тень + блик)
      spokes.forEach((sp) => {
        let px = cx;
        let py = cy;
        const maxLen = sp.len * (65 + power * 175) * scaleBoost;
        const steps = 6;
        const stepLen = maxLen / steps;

        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let s = 1; s <= steps; s++) {
          const curAng = sp.angle + sp.bends[s - 1];
          px += Math.cos(curAng) * stepLen;
          py += Math.sin(curAng) * stepLen * 0.85;
          ctx.lineTo(px, py);
        }
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.30)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      });

      // Белёсая стеклянная крошка в точке удара
      const spotR = (13 + power * 9) * scaleBoost;
      const grad = ctx.createRadialGradient(cx, cy, 1, cx, cy, spotR);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
      grad.addColorStop(0.55, 'rgba(224, 242, 254, 0.22)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, spotR, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  function redrawAllCracks() {
    renderCracksToContext(windshieldCtx, windshieldCanvas.width, windshieldCanvas.height, 1.0);
    windshieldTex.needsUpdate = true;

    if (crackCanvas && crackCtx) {
      if (state.mode === 'playing' && state.cameraMode === 'cockpit') {
        renderCracksToContext(crackCtx, crackCanvas.width, crackCanvas.height, 1.15);
      } else {
        crackCtx.clearRect(0, 0, crackCanvas.width, crackCanvas.height);
      }
    }
  }

  function addWindshieldCrack(sideHint, damageAmount) {
    let nx = 0.5 + (Math.random() - 0.5) * 0.22;
    if (sideHint < 0) nx = 0.16 + Math.random() * 0.22;
    else if (sideHint > 0) nx = 0.62 + Math.random() * 0.24;

    const ny = 0.48 + Math.random() * 0.34;
    const count = 9 + Math.floor(Math.random() * 6);
    const spokes = [];
    for (let i = 0; i < count; i++) {
      const baseAngle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const bends = [];
      for (let s = 0; s < 6; s++) bends.push((Math.random() - 0.5) * 0.32);
      spokes.push({ angle: baseAngle, len: 0.55 + Math.random() * 0.65, bends });
    }

    state.cracks.push({
      x: nx,
      y: ny,
      power: Math.min(1, 0.35 + damageAmount / 45),
      spokes
    });
    if (state.cracks.length > 7) state.cracks.shift();
    redrawAllCracks();
  }

  // --- СЦЕНА, КАМЕРА И РЕНДЕРЕР ---
  const canvas = document.getElementById('gameCanvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  if (crackCanvas) {
    crackCanvas.width = window.innerWidth;
    crackCanvas.height = window.innerHeight;
  }

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xd98a4e);
  scene.fog = new THREE.FogExp2(0xd98a4e, 0.004);

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 450);

  const hemiLight = new THREE.HemisphereLight(0xffedd5, 0x7c2d12, 1.1);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xffedd5, 1.25);
  sunLight.position.set(-45, 55, -80);
  scene.add(sunLight);

  // --- ДЕТАЛИЗИРОВАННАЯ 3D-МОДЕЛЬ СЕДАНА (МОРДА СТРОГО ПО -Z!) ---
  function createPlayerCar() {
    const car = new THREE.Group();

    const bodyMat = new THREE.MeshPhongMaterial({ color: 0xf8fafc, shininess: 65 });
    const darkTrimMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const chromeMat = new THREE.MeshPhongMaterial({ color: 0xe2e8f0, shininess: 95 });
    const glassMat = new THREE.MeshPhongMaterial({
      color: 0x090d16,
      specular: 0xffe4c4,
      shininess: 110,
      transparent: true,
      opacity: 0.78
    });

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.56, 4.48), bodyMat);
    lowerBody.position.set(0, 0.56, 0);
    car.add(lowerBody);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 2.15), bodyMat);
    cabin.position.set(0, 1.06, 0.12);
    car.add(cabin);

    // Внешнее лобовое стекло (-Z)
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.58), glassMat);
    frontGlass.position.set(0, 1.06, -0.97);
    frontGlass.rotation.x = -0.34;
    car.add(frontGlass);

    // Слой трещин триплекса поверх внешнего лобового стекла (видно от 3-го лица)
    const outerCrackMat = new THREE.MeshBasicMaterial({
      map: windshieldTex,
      transparent: true,
      depthWrite: false
    });
    const outerCrackMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.54, 0.56), outerCrackMat);
    outerCrackMesh.position.set(0, 1.063, -0.976);
    outerCrackMesh.rotation.x = -0.34;
    car.add(outerCrackMesh);

    // Заднее стекло (+Z)
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.56), glassMat);
    rearGlass.position.set(0, 1.06, 1.21);
    rearGlass.rotation.x = 0.34;
    rearGlass.rotation.y = Math.PI;
    car.add(rearGlass);

    // Боковые стёкла
    [-0.84, 0.84].forEach((sx) => {
      const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.44), glassMat);
      sideGlass.position.set(sx, 1.06, 0.12);
      sideGlass.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      car.add(sideGlass);
    });

    // Чёрный боковой молдинг
    [-0.97, 0.97].forEach((mx) => {
      const molding = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 4.38), darkTrimMat);
      molding.position.set(mx, 0.58, 0);
      car.add(molding);
    });

    // Передняя решётка радиатора, фары и поворотники (-Z)
    const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.24, 0.08), chromeMat);
    grilleFrame.position.set(0, 0.64, -2.24);
    car.add(grilleFrame);

    const grilleInner = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.19, 0.09), darkTrimMat);
    grilleInner.position.set(0, 0.64, -2.245);
    car.add(grilleInner);

    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const blinkerMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
    [-0.72, 0.72].forEach((hx) => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.09), headLightMat);
      hl.position.set(hx, 0.64, -2.246);
      car.add(hl);
    });
    [-0.91, 0.91].forEach((bx) => {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.17, 0.09), blinkerMat);
      bl.position.set(bx, 0.64, -2.246);
      car.add(bl);
    });

    // Бамперы
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.18), bodyMat);
    frontBumper.position.set(0, 0.36, -2.26);
    car.add(frontBumper);

    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(1.99, 0.07, 0.19), darkTrimMat);
    frontLip.position.set(0, 0.44, -2.262);
    car.add(frontLip);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.22, 0.18), bodyMat);
    rearBumper.position.set(0, 0.36, 2.26);
    car.add(rearBumper);

    // Задние фонари (+Z)
    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    [-0.68, 0.68].forEach((tx) => {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.06), tailLightMat);
      tl.position.set(tx, 0.66, 2.245);
      car.add(tl);
    });

    // Номера А777МР 77 спереди (-Z) и сзади (+Z)
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });
    const frontPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.12), plateMat);
    frontPlate.position.set(0, 0.34, -2.355);
    frontPlate.rotation.y = Math.PI;
    car.add(frontPlate);

    const rearPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.12), plateMat);
    rearPlate.position.set(0, 0.64, 2.25);
    car.add(rearPlate);

    // Боковые зеркала
    [-0.99, 0.99].forEach((mx) => {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.14), darkTrimMat);
      mirror.position.set(mx, 0.88, -0.78);
      car.add(mirror);
    });

    // Колёса
    const wheels = [];
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const rimMat = new THREE.MeshPhongMaterial({ color: 0xe2e8f0, shininess: 80 });
    [
      [-0.92, 0.34, -1.38],
      [0.92, 0.34, -1.38],
      [-0.92, 0.34, 1.38],
      [0.92, 0.34, 1.38]
    ].forEach(([wx, wy, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 18), tireMat);
      tire.rotation.z = Math.PI / 2;
      wg.add(tire);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.25, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      wg.add(rim);
      car.add(wg);
      wheels.push(wg);
    });

    // Дальний свет фар (светит строго вперёд по -Z)
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.18,
      depthWrite: false
    });
    const beams = new THREE.Group();
    [-0.72, 0.72].forEach((bx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.2, 26, 16, 1, true), beamMat);
      cone.rotation.x = -Math.PI / 2;
      cone.position.set(bx, 0.55, -15.2);
      beams.add(cone);
    });
    beams.visible = false;
    car.add(beams);

    return { group: car, bodyMat, wheels, beams };
  }

  const playerCar = createPlayerCar();
  scene.add(playerCar.group);
  // --- САЛОН (ВИД ОТ 1-ГО ЛИЦА) ---
  const cockpitGroup = new THREE.Group();
  playerCar.group.add(cockpitGroup);

  const dashMat = new THREE.MeshLambertMaterial({ color: 0x332b24 });
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.55), dashMat);
  dashTop.position.set(0, 0.78, -0.72);
  cockpitGroup.add(dashTop);

  const pillarMat = new THREE.MeshLambertMaterial({ color: 0xf1f5f9 });
  [-0.78, 0.78].forEach((px) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.65, 0.08), pillarMat);
    pillar.position.set(px, 1.05, -0.82);
    pillar.rotation.x = -0.35;
    cockpitGroup.add(pillar);
  });

  // Внутреннее лобовое стекло с реалистичными трещинами триплекса
  const innerWindshieldMat = new THREE.MeshBasicMaterial({
    map: windshieldTex,
    transparent: true,
    depthWrite: false
  });
  const innerWindshield = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.58), innerWindshieldMat);
  innerWindshield.position.set(0, 1.07, -0.86);
  innerWindshield.rotation.x = -0.34;
  cockpitGroup.add(innerWindshield);

  // Приборная панель
  const clusterTex = makeCanvasTex(512, 200, (ctx, w, h) => {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);
    [145, 367].forEach((cx, idx) => {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, 105, 76, Math.PI * 0.8, Math.PI * 2.2);
      ctx.stroke();

      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, 105);
      ctx.lineTo(cx + (idx === 0 ? 45 : -38), 65);
      ctx.stroke();
    });
  });
  const clusterMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.46, 0.17),
    new THREE.MeshBasicMaterial({ map: clusterTex })
  );
  clusterMesh.position.set(-0.38, 0.88, -0.46);
  clusterMesh.rotation.x = -0.22;
  cockpitGroup.add(clusterMesh);

  // Зеркало заднего вида и оберег
  const mirrorHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.09, 0.04),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  mirrorHousing.position.set(0, 1.28, -0.68);
  cockpitGroup.add(mirrorHousing);

  const charmPivot = new THREE.Group();
  charmPivot.position.set(0, 1.24, -0.68);
  cockpitGroup.add(charmPivot);

  const beadMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  for (let i = 0; i < 6; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), beadMat);
    bead.position.set(0, -0.025 * (i + 1), 0);
    charmPivot.add(bead);
  }
  const amulet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 0.01, 16),
    new THREE.MeshBasicMaterial({ color: 0x0284c7 })
  );
  amulet.rotation.x = Math.PI / 2;
  amulet.position.set(0, -0.18, 0);
  charmPivot.add(amulet);

  // --- РУЛЬ И ЛЕВАЯ РУКА (НА ОБОДЕ НА 10 ЧАСОВ) ---
  const steeringPivot = new THREE.Group();
  steeringPivot.position.set(-0.38, 0.82, -0.36);
  steeringPivot.rotation.x = -0.36;
  cockpitGroup.add(steeringPivot);

  const wheelRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.185, 0.022, 12, 28),
    new THREE.MeshLambertMaterial({ color: 0x1e293b })
  );
  steeringPivot.add(wheelRim);

  const wheelHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.068, 0.035, 16),
    new THREE.MeshLambertMaterial({ color: 0x0f172a })
  );
  wheelHub.rotation.x = Math.PI / 2;
  steeringPivot.add(wheelHub);

  const wheelSpoke = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.032, 0.02),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  steeringPivot.add(wheelSpoke);

  const skinMat = new THREE.MeshLambertMaterial({ color: 0xf1c27d });
  const sleeveMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  const leftHandGroup = new THREE.Group();
  leftHandGroup.position.set(-0.145, 0.115, 0.018);
  leftHandGroup.rotation.z = 0.55;
  steeringPivot.add(leftHandGroup);

  const leftPalm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.062, 0.048), skinMat);
  leftHandGroup.add(leftPalm);

  const leftForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 0.28, 12), sleeveMat);
  leftForearm.position.set(-0.07, -0.14, 0.07);
  leftForearm.rotation.set(0.55, 0, -0.45);
  leftHandGroup.add(leftForearm);

  // --- ПРАВАЯ РУКА (СИГАРЕТА С ДЫМОМ / ТЕЛЕФОН) ---
  const rightHandPivot = new THREE.Group();
  rightHandPivot.position.set(0.14, 0.50, -0.22);
  cockpitGroup.add(rightHandPivot);

  const rightForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.045, 0.30, 12), sleeveMat);
  rightForearm.position.set(0.08, -0.14, 0.08);
  rightForearm.rotation.set(0.45, 0, 0.38);
  rightHandPivot.add(rightForearm);

  const rightFist = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.065, 0.052), skinMat);
  rightHandPivot.add(rightFist);

  const cigGroup = new THREE.Group();
  cigGroup.position.set(-0.015, 0.048, -0.025);
  cigGroup.rotation.set(0.28, 0, 0.18);
  cigGroup.visible = false;
  rightHandPivot.add(cigGroup);

  const cigBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0055, 0.085, 10),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc })
  );
  cigGroup.add(cigBody);

  const cigFilter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0057, 0.0057, 0.024, 10),
    new THREE.MeshBasicMaterial({ color: 0xd97706 })
  );
  cigFilter.position.y = -0.032;
  cigGroup.add(cigFilter);

  const cigEmberMat = new THREE.MeshBasicMaterial({ color: 0xff5500 });
  const cigEmber = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 10, 10), cigEmberMat);
  cigEmber.position.y = 0.044;
  cigGroup.add(cigEmber);

  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(-0.01, 0.065, -0.02);
  phoneGroup.rotation.set(-0.15, 0.12, 0.05);
  phoneGroup.visible = false;
  rightHandPivot.add(phoneGroup);

  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.095, 0.175, 0.012),
    new THREE.MeshLambertMaterial({ color: 0x0f172a })
  );
  phoneGroup.add(phoneBody);

  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.086, 0.162),
    new THREE.MeshBasicMaterial({ map: phoneScreenTex })
  );
  phoneScreen.position.z = 0.007;
  phoneGroup.add(phoneScreen);

  const smokeParticles = [];
  const smokeGeo = new THREE.SphereGeometry(0.018, 8, 8);
  for (let i = 0; i < 24; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0 });
    const m = new THREE.Mesh(smokeGeo, mat);
    m.visible = false;
    cockpitGroup.add(m);
    smokeParticles.push({ mesh: m, life: 0, maxLife: 1.4, vx: 0, vy: 0, vz: 0 });
  }

  function spawnSmokePuff() {
    const p = smokeParticles.find((item) => !item.mesh.visible);
    if (!p) return;
    p.mesh.visible = true;
    p.life = 0;
    p.maxLife = 1.1 + Math.random() * 0.6;
    p.mesh.position.set(
      rightHandPivot.position.x - 0.02 + (Math.random() - 0.5) * 0.015,
      rightHandPivot.position.y + 0.095,
      rightHandPivot.position.z - 0.04
    );
    p.mesh.scale.setScalar(0.6);
    p.vx = (Math.random() - 0.5) * 0.05;
    p.vy = 0.14 + Math.random() * 0.06;
    p.vz = 0.04 + Math.random() * 0.04;
  }

  // --- МИР: ТРАССА М-4 И ЗАПРАВКА В ЛОББИ ---
  const roadTex = makeCanvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(14, 0, 8, h);
    ctx.fillRect(w - 22, 0, 8, h);
    ctx.fillStyle = '#f8fafc';
    [w * 0.25, w * 0.5, w * 0.75].forEach((lx) => {
      for (let y = 0; y < h; y += 64) {
        ctx.fillRect(lx - 4, y + 10, 8, 34);
      }
    });
  });
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(1, 28);

  const roadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 520),
    new THREE.MeshLambertMaterial({ map: roadTex })
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set(0, 0.01, -180);
  scene.add(roadMesh);

  const groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshLambertMaterial({ color: 0xc27d48 })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -0.02, -180);
  scene.add(groundMesh);

  const railMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  [-8.3, 8.3].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.65, 520), railMat);
    rail.position.set(rx, 0.35, -180);
    scene.add(rail);
  });

  // АЗС «СУЕТА НЕФТЬ» слева от шоссе
  const lobbyStationGroup = new THREE.Group();
  lobbyStationGroup.position.set(-19, 0, -8);
  scene.add(lobbyStationGroup);

  const lotMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 34),
    new THREE.MeshLambertMaterial({ color: 0x3b4252 })
  );
  lotMesh.rotation.x = -Math.PI / 2;
  lotMesh.position.set(3, 0.02, 4);
  lobbyStationGroup.add(lotMesh);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  [-2.5, 1.5, 5.5, 9.5].forEach((lx) => {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 6.2), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.rotation.z = -0.35;
    line.position.set(lx, 0.03, 12.5);
    lobbyStationGroup.add(line);
  });

  const shopBuilding = new THREE.Mesh(
    new THREE.BoxGeometry(13.5, 3.6, 4.2),
    new THREE.MeshLambertMaterial({ map: shopWallTex })
  );
  shopBuilding.position.set(-2.5, 1.8, -6.5);
  lobbyStationGroup.add(shopBuilding);

  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(15.5, 0.9, 7.5),
    new THREE.MeshLambertMaterial({ color: 0xdc2626 })
  );
  canopyRoof.position.set(-1.5, 4.3, -1.2);
  lobbyStationGroup.add(canopyRoof);

  const canopySign = new THREE.Mesh(
    new THREE.PlaneGeometry(14.8, 0.85),
    new THREE.MeshBasicMaterial({ map: gasSignTex })
  );
  canopySign.position.set(-1.5, 4.3, 2.56);
  lobbyStationGroup.add(canopySign);

  const pillarRedMat = new THREE.MeshLambertMaterial({ color: 0xef4444 });
  const pillarWhiteMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  [-6.5, -1.5, 3.5].forEach((px) => {
    const colBottom = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.8, 0.55), pillarRedMat);
    colBottom.position.set(px, 0.9, -1.2);
    lobbyStationGroup.add(colBottom);

    const colTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.2, 0.45), pillarWhiteMat);
    colTop.position.set(px, 2.9, -1.2);
    lobbyStationGroup.add(colTop);

    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.55, 0.65), pillarRedMat);
    pump.position.set(px + 1.1, 0.78, -1.2);
    lobbyStationGroup.add(pump);
  });

  const totemMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 5.4, 0.45),
    new THREE.MeshBasicMaterial({ map: totemTex })
  );
  totemMesh.position.set(8.4, 2.7, -2.5);
  totemMesh.rotation.y = -0.22;
  lobbyStationGroup.add(totemMesh);

  // Скалы строго за отбойниками
  const rockMat = new THREE.MeshLambertMaterial({ color: 0xb46936 });
  const rockCapMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
  const sceneryProps = [];
  for (let i = 0; i < 34; i++) {
    const g = new THREE.Group();
    const side = i % 2 === 0 ? 1 : -1;
    const minOffset = side < 0 ? 34 : 13;
    const x = side * (minOffset + Math.random() * 48);
    const z = -360 + i * 13;
    const h = 4 + Math.random() * 9;
    const r = 1.4 + Math.random() * 2.2;

    const cone = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.45, r, h, 7), rockMat);
    cone.position.y = h / 2;
    g.add(cone);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.65, 1.8, 7), rockCapMat);
    cap.position.y = h + 0.7;
    g.add(cap);

    g.position.set(x, 0, z);
    scene.add(g);
    sceneryProps.push(g);
  }

  // --- ТРАФИК И СОПЕРНИК ---
  const LANES = [-5.8, -1.95, 1.95, 5.8];
  const TRAFFIC_COLORS = [0xdc2626, 0x2563eb, 0x16a34a, 0xeab308, 0x9333ea, 0x475569, 0xf8fafc];
  const trafficCars = [];

  function buildSimpleCarMesh(colorHex, isTruck) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: colorHex });
    const dark = new THREE.MeshLambertMaterial({ color: 0x1e293b });

    if (isTruck) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 2.0), mat);
      cab.position.set(0, 1.25, -2.3);
      g.add(cab);
      const trailer = new THREE.Mesh(
        new THREE.BoxGeometry(2.35, 2.75, 5.4),
        new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
      );
      trailer.position.set(0, 1.55, 1.4);
      g.add(trailer);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.58, 4.3), mat);
      body.position.set(0, 0.56, 0);
      g.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 2.1), mat);
      top.position.set(0, 1.05, 0.1);
      g.add(top);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.63, 0.44, 2.14), dark);
      glass.position.set(0, 1.05, 0.1);
      g.add(glass);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 12);
    [
      [-0.92, 0.35, -1.4],
      [0.92, 0.35, -1.4],
      [-0.92, 0.35, 1.4],
      [0.92, 0.35, 1.4]
    ].forEach(([wx, wy, wz]) => {
      const w = new THREE.Mesh(wheelGeo, dark);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, wy, wz);
      g.add(w);
    });
    return g;
  }

  for (let i = 0; i < 11; i++) {
    const isTruck = i % 4 === 3;
    const color = TRAFFIC_COLORS[i % TRAFFIC_COLORS.length];
    const mesh = buildSimpleCarMesh(color, isTruck);
    const lane = LANES[i % LANES.length];
    const z = -45 - i * 38;
    mesh.position.set(lane, 0, z);
    scene.add(mesh);
    trafficCars.push({
      mesh,
      lane,
      z,
      speed: isTruck ? 18 + Math.random() * 5 : 22 + Math.random() * 10,
      isTruck,
      passed: false
    });
  }

  const rivalMesh = buildSimpleCarMesh(0xea580c, false);
  scene.add(rivalMesh);

  // --- СВОБОДНАЯ КАМЕРА В ЛОББИ (ОРБИТА 360° + ПРИБЛИЖЕНИЕ / ОТДАЛЕНИЕ) ---
  const lobbyOrbit = {
    yaw: 0.38,
    pitch: 0.18,
    dist: 8.6,
    targetYaw: 0.38,
    targetPitch: 0.18,
    targetDist: 8.6,
    dragging: false,
    lastX: 0,
    lastY: 0,
    pinchDist: 0
  };

  function getTouchDist(t1, t2) {
    return Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
  }

  canvas.addEventListener('touchstart', (e) => {
    if (state.mode !== 'lobby') return;
    if (e.touches.length === 1) {
      lobbyOrbit.dragging = true;
      lobbyOrbit.lastX = e.touches[0].clientX;
      lobbyOrbit.lastY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      lobbyOrbit.dragging = false;
      lobbyOrbit.pinchDist = getTouchDist(e.touches[0], e.touches[1]);
    }
  }, { passive: true });

  canvas.addEventListener('touchmove', (e) => {
    if (state.mode !== 'lobby') return;
    if (e.touches.length === 1 && lobbyOrbit.dragging) {
      const dx = e.touches[0].clientX - lobbyOrbit.lastX;
      const dy = e.touches[0].clientY - lobbyOrbit.lastY;
      lobbyOrbit.lastX = e.touches[0].clientX;
      lobbyOrbit.lastY = e.touches[0].clientY;
      lobbyOrbit.targetYaw -= dx * 0.0075;
      lobbyOrbit.targetPitch = Math.max(0.05, Math.min(0.62, lobbyOrbit.targetPitch + dy * 0.005));
    } else if (e.touches.length === 2) {
      const d = getTouchDist(e.touches[0], e.touches[1]);
      if (lobbyOrbit.pinchDist > 0) {
        const delta = lobbyOrbit.pinchDist - d;
        lobbyOrbit.targetDist = Math.max(4.0, Math.min(19.0, lobbyOrbit.targetDist + delta * 0.032));
      }
      lobbyOrbit.pinchDist = d;
    }
  }, { passive: true });

  canvas.addEventListener('touchend', () => {
    lobbyOrbit.dragging = false;
    lobbyOrbit.pinchDist = 0;
  }, { passive: true });

  canvas.addEventListener('mousedown', (e) => {
    if (state.mode !== 'lobby') return;
    lobbyOrbit.dragging = true;
    lobbyOrbit.lastX = e.clientX;
    lobbyOrbit.lastY = e.clientY;
  });
  window.addEventListener('mousemove', (e) => {
    if (!lobbyOrbit.dragging || state.mode !== 'lobby') return;
    const dx = e.clientX - lobbyOrbit.lastX;
    const dy = e.clientY - lobbyOrbit.lastY;
    lobbyOrbit.lastX = e.clientX;
    lobbyOrbit.lastY = e.clientY;
    lobbyOrbit.targetYaw -= dx * 0.0065;
    lobbyOrbit.targetPitch = Math.max(0.05, Math.min(0.62, lobbyOrbit.targetPitch + dy * 0.0045));
  });
  window.addEventListener('mouseup', () => { lobbyOrbit.dragging = false; });
  canvas.addEventListener('wheel', (e) => {
    if (state.mode !== 'lobby') return;
    lobbyOrbit.targetDist = Math.max(4.0, Math.min(19.0, lobbyOrbit.targetDist + e.deltaY * 0.008));
  }, { passive: true });

  function updateLobbyCamera(dt) {
    const smooth = Math.min(1, dt * 10);
    lobbyOrbit.yaw += (lobbyOrbit.targetYaw - lobbyOrbit.yaw) * smooth;
    lobbyOrbit.pitch += (lobbyOrbit.targetPitch - lobbyOrbit.pitch) * smooth;
    lobbyOrbit.dist += (lobbyOrbit.targetDist - lobbyOrbit.dist) * smooth;

    const focusX = playerCar.group.position.x + 0.5;
    const focusY = 1.05;
    const focusZ = playerCar.group.position.z - 0.6;

    const cx = focusX + Math.sin(lobbyOrbit.yaw) * Math.cos(lobbyOrbit.pitch) * lobbyOrbit.dist;
    const cy = focusY + Math.sin(lobbyOrbit.pitch) * lobbyOrbit.dist;
    const cz = focusZ + Math.cos(lobbyOrbit.yaw) * Math.cos(lobbyOrbit.pitch) * lobbyOrbit.dist;

    camera.position.set(cx, Math.max(0.85, cy), cz);
    camera.lookAt(focusX, focusY, focusZ);
  }

  function setupLobbyScene() {
    state.mode = 'lobby';
    lobbyStationGroup.position.set(-19, 0, -8);
    playerCar.group.position.set(-15.5, 0, 5.2);
    playerCar.group.rotation.set(0, -0.58, 0);
    playerCar.beams.visible = false;
    cockpitGroup.visible = false;
    rivalMesh.visible = false;

    lobbyOrbit.targetYaw = 0.38;
    lobbyOrbit.targetPitch = 0.18;
    lobbyOrbit.targetDist = 8.6;
    updateLobbyCamera(1);
    redrawAllCracks();
  }

  // --- ЗАПУСК ЗАЕЗДА ---
  function startGame() {
    audio.init();
    audio.resume();
    state.mode = 'playing';
    state.score = 0;
    state.distance = 0;
    state.overtakes = 0;
    state.combo = 1;
    state.comboTimer = 0;
    state.runCoins = 0;
    state.hp = 100;
    state.cracks = [];

    state.playerX = 1.95;
    state.speed = 24;
    state.steerInput = 0;
    state.gasPressed = false;
    state.brakePressed = false;
    state.handbrakePressed = false;

    playerCar.group.position.set(state.playerX, 0, 0);
    playerCar.group.rotation.set(0, 0, 0);

    state.rivalX = -1.95;
    state.rivalZ = -20;
    state.rivalSpeed = 43;
    rivalMesh.visible = true;
    rivalMesh.position.set(state.rivalX, 0, state.rivalZ);

    trafficCars.forEach((tc, idx) => {
      tc.lane = LANES[idx % LANES.length];
      tc.z = -55 - idx * 36;
      tc.passed = false;
      tc.mesh.position.set(tc.lane, 0, tc.z);
    });

    applyCameraMode();
    redrawAllCracks();
    updateUI();
  }

  function applyCameraMode() {
    if (state.mode === 'lobby') return;
    cockpitGroup.visible = state.cameraMode === 'cockpit';
    redrawAllCracks();
  }

  // --- HUD И ПРИВЯЗКА К ИНТЕРФЕЙСУ ---
  const makasBanner = document.getElementById('makasBanner');
  const makasTitle = document.getElementById('makasTitle');
  const makasSub = document.getElementById('makasSub');
  let bannerTimer = null;

  function showBanner(title, sub, color) {
    if (!makasBanner || !makasTitle || !makasSub) return;
    makasTitle.textContent = title;
    makasTitle.style.color = color || '#facc15';
    makasSub.textContent = sub || '';
    makasBanner.classList.add('show');
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => {
      makasBanner.classList.remove('show');
    }, 1150);
  }

  function updateMissionUI() {
    const list = I18N[state.lang].missions;
    const m = list[state.missionIndex % list.length];
    const titleEl = document.getElementById('missionTitle');
    const descEl = document.getElementById('missionDesc');
    if (titleEl) titleEl.textContent = m.title;
    if (descEl) descEl.textContent = m.desc;

    for (let i = 0; i < 3; i++) {
      const stepEl = document.getElementById(`mStep${i}`);
      if (!stepEl) continue;
      const ratio = state.missionProgress / m.target;
      if (ratio >= (i + 1) / 3) stepEl.classList.add('done');
      else stepEl.classList.remove('done');
    }
  }

  function advanceMission(type, value) {
    const list = I18N[state.lang].missions;
    const m = list[state.missionIndex % list.length];
    if (m.type !== type) return;
    if (type === 'shashka') state.missionProgress += 1;
    else if (type === 'brake' && value < 90) state.missionProgress = m.target;
    else if (type === 'speed' && value > 165) state.missionProgress = m.target;

    if (state.missionProgress >= m.target) {
      state.coins += m.reward;
      state.runCoins += m.reward;
      localStorage.setItem('sueta_coins', String(state.coins));
      showBanner(`+${m.reward} ₽`, m.title, '#4ade80');
      state.missionIndex += 1;
      state.missionProgress = 0;
    }
    updateMissionUI();
  }

  function updateUI() {
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    const logoEl = document.getElementById('logoTitle');
    if (logoEl) logoEl.innerHTML = `${t('logo1')}<span>${t('logo2')}</span>`;

    setTxt('lblRecord', t('record'));
    setTxt('bestScoreVal', String(state.bestScore));
    setTxt('lobbyHint', t('lobbyHint'));
    setTxt('btnLangLobby', t('langBtn'));
    setTxt('btnLangPause', t('langBtn'));
    setTxt('lobbyCoinsVal', String(state.coins));

    const cars = t('cars');
    setTxt('carBtn0', cars[0]);
    setTxt('carBtn1', cars[1]);
    setTxt('carBtn2', cars[2]);
    setTxt('btnLobbySound', state.soundEnabled ? t('soundOn') : t('soundOff'));
    setTxt('routeTitle', t('routeTitle'));
    setTxt('routeSub', t('routeSub'));
    setTxt('btnPlay', t('play'));

    setTxt('unitKm', t('unitKm'));
    setTxt('unitSpeed', t('unitSpeed'));
    setTxt('btnSkipMission', t('skip'));
    setTxt('btnBrake', t('brake'));
    setTxt('btnGas', t('gas'));

    setTxt('pauseTitle', t('pauseTitle'));
    setTxt('btnResume', t('resume'));
    setTxt('btnRestartPause', t('restart'));
    setTxt('btnCamPause', t('changeCam'));
    setTxt('btnToLobbyPause', t('toGarage'));

    setTxt('crashTitle', t('crashTitle'));
    setTxt('crashSub', t('crashSub'));
    setTxt('lblKazaDist', t('kazaDist'));
    setTxt('lblKazaMakas', t('kazaMakas'));
    setTxt('lblKazaCoins', t('kazaCoins'));
    setTxt('btnCrashRestart', t('retry'));
    setTxt('btnCrashMenu', t('toGarage'));

    const toggleHide = (id, show) => {
      const el = document.getElementById(id);
      if (!el) return;
      if (show) el.classList.remove('hidden');
      else el.classList.add('hidden');
    };

    toggleHide('lobbyModal', state.mode === 'lobby');
    toggleHide('gameHud', state.mode === 'playing');
    toggleHide('pauseModal', state.mode === 'paused');
    toggleHide('crashModal', state.mode === 'crashed');

    updateMissionUI();
  }

  function bindClick(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }

  function cycleLang() {
    const idx = LANGS.indexOf(state.lang);
    state.lang = LANGS[(idx + 1) % LANGS.length];
    localStorage.setItem('sueta_lang', state.lang);
    updateUI();
  }

  bindClick('btnLangLobby', cycleLang);
  bindClick('btnLangPause', cycleLang);
  bindClick('btnPlay', startGame);

  bindClick('btnLobbySound', () => {
    state.soundEnabled = !state.soundEnabled;
    updateUI();
  });

  const skinHexes = [0xf8fafc, 0xdc2626, 0x1e293b];
  [0, 1, 2].forEach((idx) => {
    bindClick(`carBtn${idx}`, () => {
      state.carPreset = idx;
      playerCar.bodyMat.color.setHex(skinHexes[idx]);
      [0, 1, 2].forEach((k) => {
        const b = document.getElementById(`carBtn${k}`);
        if (b) b.classList.toggle('active', k === idx);
      });
    });
  });

  bindClick('btnSkipMission', () => {
    state.missionIndex += 1;
    state.missionProgress = 0;
    updateMissionUI();
  });

  function switchCamera() {
    state.cameraMode = state.cameraMode === 'cockpit' ? 'third' : 'cockpit';
    applyCameraMode();
  }
  bindClick('btnCamView', switchCamera);
  bindClick('btnCamPause', () => {
    switchCamera();
    state.mode = 'playing';
    updateUI();
  });

  bindClick('btnPause', () => {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      updateUI();
    }
  });
  bindClick('btnResume', () => {
    if (state.mode === 'paused') {
      state.mode = 'playing';
      updateUI();
    }
  });
  bindClick('btnRestartPause', startGame);
  bindClick('btnCrashRestart', startGame);

  const goLobby = () => {
    setupLobbyScene();
    updateUI();
  };
  bindClick('btnToLobbyPause', goLobby);
  bindClick('btnCrashMenu', goLobby);

  bindClick('btnSmoke', () => {
    state.rightHandAction = state.rightHandAction === 'smoke' ? 'none' : 'smoke';
    cigGroup.visible = state.rightHandAction === 'smoke';
    phoneGroup.visible = false;
    document.getElementById('btnSmoke')?.classList.toggle('active', state.rightHandAction === 'smoke');
    document.getElementById('btnPhone')?.classList.remove('active');
  });

  bindClick('btnPhone', () => {
    state.rightHandAction = state.rightHandAction === 'phone' ? 'none' : 'phone';
    phoneGroup.visible = state.rightHandAction === 'phone';
    cigGroup.visible = false;
    document.getElementById('btnPhone')?.classList.toggle('active', state.rightHandAction === 'phone');
    document.getElementById('btnSmoke')?.classList.remove('active');
  });

  bindClick('btnHighBeam', () => {
    state.highBeam = !state.highBeam;
    playerCar.beams.visible = state.highBeam;
    document.getElementById('btnHighBeam')?.classList.toggle('active', state.highBeam);
  });

  bindClick('btnHorn', () => {
    audio.playHorn();
  });

  function bindHold(id, onDown, onUp) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      audio.init();
      audio.resume();
      el.classList.add('active');
      onDown();
    });
    const up = (e) => {
      e.preventDefault();
      el.classList.remove('active');
      onUp();
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }

  bindHold('btnLeft', () => { state.steerInput = -1; }, () => { if (state.steerInput < 0) state.steerInput = 0; });
  bindHold('btnRight', () => { state.steerInput = 1; }, () => { if (state.steerInput > 0) state.steerInput = 0; });
  bindHold('btnGas', () => { state.gasPressed = true; }, () => { state.gasPressed = false; });
  bindHold('btnBrake', () => { state.brakePressed = true; }, () => { state.brakePressed = false; });
  bindHold('btnHandbrake', () => { state.handbrakePressed = true; }, () => { state.handbrakePressed = false; });

  // --- ГЛАВНЫЙ ЦИКЛ ---
  let lastTime = performance.now();

  function triggerCrash() {
    state.mode = 'crashed';
    if (state.score > state.bestScore) {
      state.bestScore = Math.floor(state.score);
      localStorage.setItem('sueta_best', String(state.bestScore));
    }
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('kazaDist', `${(state.distance / 1000).toFixed(1)} ${t('unitKm')}`);
    setTxt('kazaMakas', String(state.overtakes));
    setTxt('kazaCoins', `+${state.runCoins} ₽`);
    redrawAllCracks();
    updateUI();
  }

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.mode === 'lobby') {
      updateLobbyCamera(dt);
      trafficCars.forEach((tc) => {
        tc.z -= tc.speed * dt * 0.75;
        if (tc.z < -220) tc.z = 60;
        tc.mesh.position.set(tc.lane, 0, tc.z);
      });
      audio.updateEngine(0, false);
      renderer.render(scene, camera);
      return;
    }

    if (state.mode !== 'playing') {
      audio.updateEngine(0, false);
      renderer.render(scene, camera);
      return;
    }

    // 1. Разгон вперёд и тормоз / задний ход
    if (state.gasPressed) {
      state.speed += 18.5 * dt;
    } else if (state.brakePressed) {
      state.speed -= 34 * dt;
    } else if (state.handbrakePressed) {
      state.speed -= 42 * dt;
    } else {
      if (state.speed > 0) state.speed = Math.max(0, state.speed - 5.2 * dt);
      else state.speed = Math.min(0, state.speed + 8.0 * dt);
    }
    state.speed = Math.max(-11, Math.min(state.maxSpeed, state.speed));
    const absKmh = Math.round(Math.abs(state.speed) * 3.6);

    if (state.brakePressed && state.speed > 0) advanceMission('brake', absKmh);
    if (state.speed > 0 && absKmh > 165) advanceMission('speed', absKmh);

    // 2. Руление
    const steerDir = state.speed >= -0.1 ? 1 : -1;
    const steerRate = 9.0 * (0.35 + Math.min(1, Math.abs(state.speed) / 28) * 0.65);
    state.playerX += state.steerInput * steerDir * steerRate * dt;
    state.playerX = Math.max(-7.1, Math.min(7.1, state.playerX));

    playerCar.group.position.x = state.playerX;
    playerCar.group.rotation.y = -state.steerInput * 0.085 * steerDir;
    playerCar.group.rotation.z = state.steerInput * 0.032;

    playerCar.wheels.forEach((w, idx) => {
      w.children[0].rotation.x -= state.speed * dt * 2.8;
      if (idx < 2) w.rotation.y = -state.steerInput * 0.32;
    });

    // 3. Дорога и окружение
    const moveDz = state.speed * dt;
    if (moveDz > 0) {
      state.distance += moveDz;
      state.score += moveDz * 0.45 * state.combo;
    }

    roadTex.offset.y -= moveDz * 0.058;
    lobbyStationGroup.position.z += moveDz;
    if (lobbyStationGroup.position.z > 80) lobbyStationGroup.position.z = -900;

    sceneryProps.forEach((p) => {
      p.position.z += moveDz;
      if (p.position.z > 30) p.position.z -= 440;
      if (p.position.z < -410) p.position.z += 440;
    });

    // 4. Соперник_77
    const targetRival = 43 + Math.sin(now * 0.0007) * 7 + (state.distance > 600 ? 5 : 0);
    state.rivalSpeed += (targetRival - state.rivalSpeed) * dt * 1.5;
    state.rivalZ += (state.speed - state.rivalSpeed) * dt;
    if (state.rivalZ > 95) state.rivalZ = -85;
    if (state.rivalZ < -165) state.rivalZ = -70;
    rivalMesh.position.set(state.rivalX, 0, state.rivalZ);

    // 5. Трафик, «ШАШКА!» и столкновения
    if (state.hitCooldown > 0) state.hitCooldown -= dt;
    if (state.comboTimer > 0) {
      state.comboTimer -= dt;
      if (state.comboTimer <= 0) state.combo = 1;
    }

    trafficCars.forEach((tc) => {
      tc.z += (state.speed - tc.speed) * dt;
      if (tc.z > 32) {
        tc.z = -260 - Math.random() * 90;
        tc.lane = LANES[Math.floor(Math.random() * LANES.length)];
        tc.passed = false;
      } else if (tc.z < -360) {
        tc.z = 26;
      }
      tc.mesh.position.set(tc.lane, 0, tc.z);

      const dx = state.playerX - tc.lane;
      const absDx = Math.abs(dx);
      const absDz = Math.abs(tc.z);
      const hitHalfZ = tc.isTruck ? 5.6 : 4.15;

      if (absDx < 1.78 && absDz < hitHalfZ && state.hitCooldown <= 0) {
        state.hitCooldown = 0.65;
        const relKmh = Math.abs(state.speed - tc.speed) * 3.6;
        const dmg = relKmh < 75
          ? Math.max(10, Math.round(relKmh * 0.24))
          : Math.min(100, Math.round(relKmh * 0.62));

        state.hp = Math.max(0, state.hp - dmg);
        state.combo = 1;
        state.speed *= 0.62;
        state.playerX += (dx >= 0 ? 1.15 : -1.15);
        state.playerX = Math.max(-7.1, Math.min(7.1, state.playerX));

        state.shakeTime = 0.35;
        state.shakeIntensity = Math.min(0.22, dmg * 0.004);
        addWindshieldCrack(dx >= 0 ? -1 : 1, dmg);
        audio.playCrash(state.hp <= 0 || dmg > 45);

        if (state.hp <= 0) {
          triggerCrash();
          return;
        } else {
          showBanner(`${t('hit')} -${dmg}%`, t('glassCracked'), '#f97316');
        }
      }

      if (!tc.passed && tc.z > 2.2 && absDx >= 1.78 && absDx < 3.45 && state.speed > 0 && absKmh >= 85) {
        tc.passed = true;
        state.overtakes += 1;
        state.combo = Math.min(8, state.combo + 1);
        state.comboTimer = 4.5;
        const pts = 100 * state.combo;
        const cns = 10 * state.combo;
        state.score += pts;
        state.coins += cns;
        state.runCoins += cns;
        localStorage.setItem('sueta_coins', String(state.coins));

        audio.playShashka();
        showBanner(`${t('shashka')} +${pts}`, `${t('shashkaSub')} • x${state.combo}`, '#facc15');
        advanceMission('shashka', 1);
      }
    });

    // 6. Салон: руль, руки, дым, оберег
    steeringPivot.rotation.z = -state.steerInput * 0.68;
    charmPivot.rotation.z = Math.sin(now * 0.005) * 0.08 - state.steerInput * 0.25;

    const targetHandPos = state.rightHandAction === 'smoke'
      ? { x: -0.14, y: 0.90, z: -0.34 }
      : state.rightHandAction === 'phone'
        ? { x: -0.10, y: 0.91, z: -0.36 }
        : { x: 0.14, y: 0.50, z: -0.22 };

    rightHandPivot.position.x += (targetHandPos.x - rightHandPivot.position.x) * Math.min(1, dt * 10);
    rightHandPivot.position.y += (targetHandPos.y - rightHandPivot.position.y) * Math.min(1, dt * 10);
    rightHandPivot.position.z += (targetHandPos.z - rightHandPivot.position.z) * Math.min(1, dt * 10);

    if (state.rightHandAction === 'smoke') {
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
      cigEmberMat.color.setRGB(1.0, 0.25 + pulse * 0.45, 0.02);
      state.smokePuffTimer -= dt;
      if (state.smokePuffTimer <= 0) {
        state.smokePuffTimer = 0.14;
        spawnSmokePuff();
      }
    }

    smokeParticles.forEach((p) => {
      if (!p.mesh.visible) return;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.mesh.visible = false;
        return;
      }
      const prog = p.life / p.maxLife;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.scale.setScalar(0.6 + prog * 2.4);
      p.mesh.material.opacity = (1 - prog) * 0.42;
    });

    // 7. Камера в гонке
    let sx = 0;
    let sy = 0;
    if (state.shakeTime > 0) {
      state.shakeTime -= dt;
      sx = (Math.random() - 0.5) * state.shakeIntensity;
      sy = (Math.random() - 0.5) * state.shakeIntensity;
    }

    if (state.cameraMode === 'cockpit') {
      camera.position.set(state.playerX - 0.36 + sx, 1.15 + sy, -0.05);
      camera.lookAt(state.playerX - 0.34, 1.02, -16);
    } else {
      camera.position.set(state.playerX * 0.92 + sx, 2.35 + sy, 5.4);
      camera.lookAt(state.playerX, 0.95, -12);
    }

    // 8. Обновление HUD
    const gear = state.speed < -0.2 ? 'R' : String(Math.min(6, Math.max(1, Math.ceil(absKmh / 38))));
    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setTxt('scoreVal', String(Math.floor(state.score)));
    setTxt('distVal', (state.distance / 1000).toFixed(1));
    setTxt('multiVal', `x${state.combo}`);
    setTxt('coinVal', String(state.coins));
    setTxt('speedVal', String(absKmh));
    setTxt('gearVal', gear);

    const rpmNorm = state.speed < -0.2 ? 0.35 : ((absKmh % 40) / 40) * 0.8 + (absKmh / 240) * 0.2;
    const litCount = Math.round(rpmNorm * rpmTickNodes.length);
    rpmTickNodes.forEach((node, idx) => {
      node.classList.toggle('lit', idx < litCount);
    });

    const hpBar = document.getElementById('hpBar');
    if (hpBar) {
      hpBar.style.width = `${state.hp}%`;
      hpBar.style.background = state.hp > 50
        ? 'linear-gradient(90deg, #22c55e, #86efac)'
        : state.hp > 25
          ? 'linear-gradient(90deg, #f59e0b, #fde047)'
          : 'linear-gradient(90deg, #ef4444, #fca5a5)';
    }

    const gap = Math.round(-state.rivalZ);
    const row1 = document.getElementById('rowFirst');
    const row2 = document.getElementById('rowSecond');
    if (row1 && row2) {
      if (gap >= 0) {
        row1.classList.add('me');
        row2.classList.remove('me');
        setTxt('nameFirst', t('you'));
        setTxt('gapFirst', `+${gap} м`);
        setTxt('nameSecond', t('rival'));
        setTxt('gapSecond', '');
      } else {
        row1.classList.remove('me');
        row2.classList.add('me');
        setTxt('nameFirst', t('rival'));
        setTxt('gapFirst', '');
        setTxt('nameSecond', t('you'));
        setTxt('gapSecond', `${gap} м`);
      }
    }

    audio.updateEngine(absKmh, true);
    renderer.render(scene, camera);
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    if (crackCanvas) {
      crackCanvas.width = window.innerWidth;
      crackCanvas.height = window.innerHeight;
      redrawAllCracks();
    }
  });

  setupLobbyScene();
  updateUI();
  requestAnimationFrame(animate);
})();
