/* ==========================================================================
   СУЕТА НА ТРАССЕ (SUETA TRAFFIC) — ЧАСТЬ 1 ИЗ 2
   Детализированный встроенный 3D-седан (без сторонних .glb), заправка СУЕТА НЕФТЬ,
   аккуратные руки с пальцами на руле и сигаретой, 4 языка (RU / KZ / EN / TR)
   ========================================================================== */

(() => {
'use strict';

const STORAGE_KEY = 'sueta_traffic_save_v3';

function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { bestScore: 0, coins: 0, sound: true, lang: 'ru' };
  } catch (e) {
    return { bestScore: 0, coins: 0, sound: true, lang: 'ru' };
  }
}

const savedData = loadSave();

const LANG_ORDER = ['ru', 'kz', 'en', 'tr'];

const I18N = {
  ru: {
    langName: 'РУССКИЙ',
    logoTop: 'СУЕТА',
    logoSub: 'НА ТРАССЕ',
    record: 'РЕКОРД',
    play: '▶ ИГРАТЬ',
    routeTitle: 'ТРАССА М-4 • ЗАКАТ',
    routeSub: 'ДУЭЛЬ 1 НА 1 • ПОТОК',
    soundOn: 'ЗВУК: ВКЛ',
    soundOff: 'ЗВУК: ВЫКЛ',
    km: 'км',
    kmh: 'км/ч',
    you: 'ВЫ',
    rival: 'Соперник_77',
    skip: 'СКИП',
    brake: 'ТОРМОЗ',
    gas: 'ГАЗ',
    makasTitle: 'ШАШКА!',
    makasSub: 'ОПАСНЫЙ ОБГОН',
    hitTitle: 'УДАР!',
    hitSub: 'СТЕКЛО ТРЕСНУЛО',
    missionDoneTitle: 'ЗАДАНИЕ ВЫПОЛНЕНО!',
    missionDoneSub: '+50 ₽ • +300 ОЧКОВ',
    missions: [
      { title: 'ШАШКИ', desc: 'Пройди впритирку мимо 3 машин' },
      { title: 'ТОРМОЖЕНИЕ', desc: 'Разгонись >110 и сбрось ниже 85 км/ч' },
      { title: 'СКОРОСТЬ', desc: 'Держи выше 155 км/ч 3 секунды' }
    ],
    pauseTitle: 'ПАУЗА',
    resume: 'ПРОДОЛЖИТЬ',
    restart: 'ЗАНОВО',
    changeCam: 'СМЕНИТЬ КАМЕРУ',
    toGarage: 'В МЕНЮ',
    crashTitle: 'АВАРИЯ!',
    crashSub: 'Машина разбита',
    kazaDist: 'ПУТЬ',
    kazaMakas: 'ШАШКИ',
    kazaCoins: 'НАГРАДА',
    again: '↻ ЕЩЁ РАЗ'
  },
  kz: {
    langName: 'ҚАЗАҚША',
    logoTop: 'ЖОЛДАҒЫ',
    logoSub: 'ҚЫЗЫҚ',
    record: 'РЕКОРД',
    play: '▶ ОЙНАУ',
    routeTitle: 'АЛМАТЫ ТРАССАСЫ',
    routeSub: '1-ГЕ 1 ЖАРЫС • АҒЫН',
    soundOn: 'ДЫБЫС: ҚОСУЛЫ',
    soundOff: 'ДЫБЫС: ӨШІРУЛІ',
    km: 'км',
    kmh: 'км/сағ',
    you: 'СІЗ',
    rival: 'Қарсылас_01',
    skip: 'ӨТКІЗУ',
    brake: 'ТЕЖЕГІШ',
    gas: 'ГАЗ',
    makasTitle: 'ШАШКА!',
    makasSub: 'ҚАУІПТІ БАСЫП ОЗУ',
    hitTitle: 'СОҚҚЫ!',
    hitSub: 'ӘЙНЕК ШЫТЫНАДЫ',
    missionDoneTitle: 'ТАПСЫРМА ОРЫНДАЛДЫ!',
    missionDoneSub: '+50 ₽ • +300 ҰПАЙ',
    missions: [
      { title: 'ШАШКА', desc: '3 көліктің жанынан жақын өт' },
      { title: 'ТЕЖЕЛУ', desc: '110-нан асып, 85 км/сағ төмен түс' },
      { title: 'ЖЫЛДАМДЫҚ', desc: '155 км/сағ жоғары 3 секунд жүр' }
    ],
    pauseTitle: 'ҮЗІЛІС',
    resume: 'ЖАЛҒАСТЫРУ',
    restart: 'ҚАЙТА БАСТАУ',
    changeCam: 'КАМЕРАНЫ АУЫСТЫРУ',
    toGarage: 'МӘЗІРГЕ',
    crashTitle: 'АПАТ!',
    crashSub: 'Көлік қатты соғылды',
    kazaDist: 'ЖОЛ',
    kazaMakas: 'ШАШКА',
    kazaCoins: 'СЫЙАҚЫ',
    again: '↻ ҚАЙТАЛАУ'
  },
  en: {
    langName: 'ENGLISH',
    logoTop: 'HIGHWAY',
    logoSub: 'HUSTLE',
    record: 'BEST',
    play: '▶ PLAY',
    routeTitle: 'HIGHWAY M-4 • SUNSET',
    routeSub: '1V1 DUEL • TRAFFIC',
    soundOn: 'SOUND: ON',
    soundOff: 'SOUND: OFF',
    km: 'km',
    kmh: 'km/h',
    you: 'YOU',
    rival: 'Rival_77',
    skip: 'SKIP',
    brake: 'BRAKE',
    gas: 'GAS',
    makasTitle: 'NEAR MISS!',
    makasSub: 'CLOSE PASS',
    hitTitle: 'IMPACT!',
    hitSub: 'WINDSHIELD CRACKED',
    missionDoneTitle: 'MISSION COMPLETE!',
    missionDoneSub: '+50 ₽ • +300 PTS',
    missions: [
      { title: 'NEAR MISS', desc: 'Pass closely by 3 cars' },
      { title: 'BRAKING', desc: 'Hit >110 then slow below 85 km/h' },
      { title: 'TOP SPEED', desc: 'Stay above 155 km/h for 3 sec' }
    ],
    pauseTitle: 'PAUSED',
    resume: 'RESUME',
    restart: 'RESTART',
    changeCam: 'SWITCH CAMERA',
    toGarage: 'MENU',
    crashTitle: 'CRASH!',
    crashSub: 'Vehicle wrecked',
    kazaDist: 'DISTANCE',
    kazaMakas: 'PASSES',
    kazaCoins: 'REWARD',
    again: '↻ TRY AGAIN'
  },
  tr: {
    langName: 'TÜRKÇE',
    logoTop: 'OTOYOL',
    logoSub: 'KAPIŞMA',
    record: 'REKOR',
    play: '▶ OYNA',
    routeTitle: 'OTOYOL • GÜNBATIMI',
    routeSub: '1E1 KAPIŞMA • TRAFİK',
    soundOn: 'SES: AÇIK',
    soundOff: 'SES: KAPALI',
    km: 'km',
    kmh: 'km/h',
    you: 'SEN',
    rival: 'Rakip_77',
    skip: 'GEÇ',
    brake: 'FREN',
    gas: 'GAZ',
    makasTitle: 'MAKAS!',
    makasSub: 'YAKIN GEÇİŞ',
    hitTitle: 'ÇARPMA!',
    hitSub: 'CAM ÇATLADI',
    missionDoneTitle: 'GÖREV TAMAM!',
    missionDoneSub: '+50 ₽ • +300 PUAN',
    missions: [
      { title: 'MAKAS', desc: '3 arabanın dibinden hızlı geç' },
      { title: 'FREN', desc: '110 üstüne çık ve 85 altına düş' },
      { title: 'HIZ', desc: '155 km/h üstünde 3 saniye git' }
    ],
    pauseTitle: 'DURAKLATILDI',
    resume: 'DEVAM',
    restart: 'BAŞTAN BAŞLA',
    changeCam: 'KAMERA AÇISI',
    toGarage: 'MENÜ',
    crashTitle: 'KAZA!',
    crashSub: 'Araç pert oldu',
    kazaDist: 'YOL',
    kazaMakas: 'MAKAS',
    kazaCoins: 'KAZANÇ',
    again: '↻ TEKRAR'
  }
};

const state = {
  lang: I18N[savedData.lang] ? savedData.lang : 'ru',
  mode: 'lobby',
  soundEnabled: savedData.sound !== false,
  thirdPerson: false,

  hp: 100,
  hitCooldown: 0,

  speed: 0,
  vx: 0,
  vz: 0,
  steer: 0,
  steerVisual: 0,
  wheelSpin: 0,
  x: 1.85,
  y: 0,
  z: 0,
  heading: 0,
  rpm: 950,
  gear: 1,
  throttle: 0,
  brake: 0,
  handbrake: 0,

  distance: 0,
  score: 0,
  bestScore: savedData.bestScore || 0,
  coins: savedData.coins || 0,
  runCoins: 0,
  makasCount: 0,
  combo: 1,
  comboTimer: 0,

  smoking: false,
  phoneOpen: false,
  highBeam: false,
  charmAngle: 0,
  charmVel: 0,

  rivalZ: -20,
  rivalX: -1.85,
  rivalTargetX: -1.85,
  rivalSpeed: 34,

  missionIndex: 0,
  missionProgress: 0
};

function t() {
  return I18N[state.lang] || I18N.ru;
}

function writeSave() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      bestScore: state.bestScore,
      coins: state.coins,
      sound: state.soundEnabled,
      lang: state.lang
    }));
  } catch (e) {}
}

function applyLanguage() {
  const dict = t();
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };

  const logoEl = document.getElementById('logoTitle');
  if (logoEl) logoEl.innerHTML = `${dict.logoTop}<span>${dict.logoSub}</span>`;

  setTxt('lblRecord', dict.record);
  setTxt('btnPlay', dict.play);
  setTxt('routeTitle', dict.routeTitle);
  setTxt('routeSub', dict.routeSub);
  setTxt('btnLangLobby', `🌐 ${dict.langName}`);
  setTxt('btnLangPause', `🌐 ${dict.langName}`);
  setTxt('btnLobbySound', state.soundEnabled ? dict.soundOn : dict.soundOff);

  setTxt('unitKm', dict.km);
  setTxt('unitSpeed', dict.kmh);
  setTxt('btnSkipMission', dict.skip);
  setTxt('btnBrake', dict.brake);
  setTxt('btnGas', dict.gas);

  setTxt('pauseTitle', dict.pauseTitle);
  setTxt('btnResume', dict.resume);
  setTxt('btnRestartPause', dict.restart);
  setTxt('btnCamPause', dict.changeCam);
  setTxt('btnToLobbyPause', dict.toGarage);

  setTxt('crashTitle', dict.crashTitle);
  setTxt('crashSub', dict.crashSub);
  setTxt('lblKazaDist', dict.kazaDist);
  setTxt('lblKazaMakas', dict.kazaMakas);
  setTxt('lblKazaCoins', dict.kazaCoins);
  setTxt('btnCrashRestart', dict.again);
  setTxt('btnCrashMenu', dict.toGarage);

  updateMissionUI();
}

const controls = { left: false, right: false, gas: false, brake: false, handbrake: false };

// --- ШКАЛА ТАХОМЕТРА В HUD ---
const rpmTicksEl = document.getElementById('rpmTicks');
const rpmTickNodes = [];
if (rpmTicksEl) {
  for (let i = 0; i < 20; i++) {
    const tick = document.createElement('div');
    tick.className = 'rpm-tick' + (i >= 15 ? ' red' : '');
    rpmTicksEl.appendChild(tick);
    rpmTickNodes.push(tick);
  }
}

// --- THREE.JS РЕНДЕРЕР ---
const canvas = document.getElementById('gameCanvas');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;

const scene = new THREE.Scene();

function createSunsetSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0.0, '#4a5d8a');
  g.addColorStop(0.42, '#b87456');
  g.addColorStop(0.72, '#e89254');
  g.addColorStop(0.92, '#f9c270');
  g.addColorStop(1.0, '#ffe0a3');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const sunGrad = ctx.createRadialGradient(256, 174, 4, 256, 174, 58);
  sunGrad.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
  sunGrad.addColorStop(0.45, 'rgba(255, 200, 115, 0.4)');
  sunGrad.addColorStop(1, 'rgba(255, 175, 85, 0)');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(185, 110, 142, 130);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

scene.background = createSunsetSkyTexture();
scene.fog = new THREE.FogExp2(0xd68c5c, 0.0019);

const hemiLight = new THREE.HemisphereLight(0xffe4c4, 0x5c3c28, 0.9);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff0dd, 1.05);
dirLight.position.set(28, 48, 34);
scene.add(dirLight);

// --- ТЕКСТУРЫ ---
function createRoadTexture() {
  const w = 1024;
  const h = 1024;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#2b2930';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 11000; i++) {
    const v = 38 + Math.floor(Math.random() * 20);
    ctx.fillStyle = `rgb(${v},${v - 2},${v + 2})`;
    ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }

  ctx.fillStyle = '#facc15';
  ctx.fillRect(42, 0, 14, h);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(w - 56, 0, 14, h);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
  [w * 0.28, w * 0.50, w * 0.72].forEach((lx) => {
    for (let y = 20; y < h; y += 160) {
      ctx.fillRect(lx - 6, y, 12, 82);
    }
  });

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createDesertTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4834e';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(232, 170, 110, 0.24)' : 'rgba(130, 78, 38, 0.24)';
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 5, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 3);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createPlateTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#111827';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('А777МР 77', 128, 44);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createPetrolBannerTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 82, 512, 14);
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('СУЕТА НЕФТЬ', 256, 60);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createPetrolTotemTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(0, 0, 256, 512);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('СУЕТА', 128, 60);
  ctx.fillText('НЕФТЬ', 128, 96);

  [['АИ-100', '76,90'], ['АИ-95', '61,40'], ['ДТ', '68,80']].forEach((f, idx) => {
    const y = 148 + idx * 112;
    ctx.fillStyle = '#450a0a';
    ctx.fillRect(16, y, 224, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(f[0], 26, y + 52);
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(f[1], 230, y + 54);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

function createSignTex(top, sub) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 232);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px sans-serif';
  ctx.fillText(top, 34, 96);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 32px sans-serif';
  ctx.fillText(sub, 34, 178);
  const tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  return tex;
}

const roadMat = new THREE.MeshLambertMaterial({ map: createRoadTexture() });
const desertMat = new THREE.MeshLambertMaterial({ map: createDesertTexture() });
const railMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
const rockMat = new THREE.MeshLambertMaterial({ color: 0xb06e40 });
const rockCapMat = new THREE.MeshLambertMaterial({ color: 0x824b26 });
const plateTex = createPlateTexture();
const petrolBannerTex = createPetrolBannerTex();
const petrolTotemTex = createPetrolTotemTex();
const antalyaSignTex = createSignTex('МОСКВА 160', 'Воронеж • Ростов');
const sahilSignTex = createSignTex('ТРАССА М-4', 'Развязка • Центр ↗');

// --- ЗАПРАВКА СУЕТА НЕФТЬ ДЛЯ ЛОББИ (ЦЕЛИКОМ В КАДРЕ) ---
function createPetrolStation() {
  const st = new THREE.Group();

  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.16, 48),
    new THREE.MeshLambertMaterial({ color: 0x334155 })
  );
  apron.position.set(0, -0.02, -4);
  st.add(apron);

  [-4.8, 0, 4.8].forEach((xLine) => {
    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 7.0),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(xLine, 0.07, 1.8);
    st.add(line);
  });

  const shop = new THREE.Mesh(
    new THREE.BoxGeometry(21, 4.5, 7.5),
    new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
  );
  shop.position.set(-1.0, 2.25, -16);
  const shopRoofTrim = new THREE.Mesh(
    new THREE.BoxGeometry(21.4, 0.55, 7.9),
    new THREE.MeshLambertMaterial({ color: 0xb91c1c })
  );
  shopRoofTrim.position.set(-1.0, 4.35, -16);

  const shopWin = new THREE.Mesh(
    new THREE.PlaneGeometry(17.5, 2.3),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  shopWin.position.set(-1.0, 1.85, -12.22);
  st.add(shop, shopRoofTrim, shopWin);

  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(22, 1.25, 11),
    new THREE.MeshLambertMaterial({ color: 0x991b1b })
  );
  roof.position.set(-1.0, 5.2, -7.5);
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(21.4, 1.15),
    new THREE.MeshBasicMaterial({ map: petrolBannerTex })
  );
  banner.position.set(-1.0, 5.2, -1.98);
  st.add(roof, banner);

  [-7.5, -1.0, 5.5].forEach((xOff) => {
    const col = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 4.7, 0.55),
      new THREE.MeshLambertMaterial({ color: 0xf1f5f9 })
    );
    col.position.set(xOff, 2.35, -7.5);
    const pump = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 1.75, 0.75),
      new THREE.MeshLambertMaterial({ color: 0xdc2626 })
    );
    pump.position.set(xOff, 0.88, -6.2);
    st.add(col, pump);
  });

  const totem = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 8.4, 0.45),
    new THREE.MeshBasicMaterial({ map: petrolTotemTex })
  );
  totem.position.set(12.2, 4.2, -6.5);
  st.add(totem);

  return st;
}

const lobbyGroup = new THREE.Group();
lobbyGroup.add(createPetrolStation());

const lobbyGround = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), desertMat);
lobbyGround.rotation.x = -Math.PI / 2;
lobbyGround.position.y = -0.05;
lobbyGroup.add(lobbyGround);

for (let i = 0; i < 12; i++) {
  const rock = new THREE.Group();
  const h = 6 + (i % 4) * 2.5;
  const r = 1.8 + (i % 3) * 0.7;
  const body = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
  body.position.y = h * 0.5;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 1.4, 7), rockCapMat);
  cap.position.y = h + 0.4;
  rock.add(body, cap);
  rock.position.set(-45 + i * 9, 0, -45 - (i % 3) * 14);
  lobbyGroup.add(rock);
}
scene.add(lobbyGroup);

// --- ДЕТАЛИЗИРОВАННАЯ 3D-МОДЕЛЬ КЛАССИЧЕСКОГО СЕДАНА (БЕЗ E63) ---
const playerWheels = [];

function buildRealisticSedanMesh(bodyColorHex, hasSpoiler) {
  const car = new THREE.Group();
  const paintMat = new THREE.MeshStandardMaterial({ color: bodyColorHex, metalness: 0.45, roughness: 0.28 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.3, roughness: 0.65 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.12 });

  // Контактная тень под машиной
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 4.9),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.48 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  car.add(shadow);

  // Нижняя часть кузова (пороги + двери)
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.46, 4.52), paintMat);
  lowerBody.position.set(0, 0.52, 0);
  car.add(lowerBody);

  // Рельефный капот с уклоном вперед
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.16, 1.42), paintMat);
  hood.position.set(0, 0.80, -1.52);
  hood.rotation.x = 0.04;
  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 1.25), paintMat);
  hoodBulge.position.set(0, 0.89, -1.48);
  car.add(hood, hoodBulge);

  // Багажник сзади
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.16, 1.05), paintMat);
  trunk.position.set(0, 0.80, 1.70);
  car.add(trunk);

  // Салонная капсула со скошенным лобовым и задним стеклом
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.56), paintMat);
  cabinRoof.position.set(0, 1.36, 0.12);
  car.add(cabinRoof);

  // Стойки крыши (A, B, C)
  [[-0.71, -0.78, -0.46], [0.71, -0.78, -0.46]].forEach(([px, pz, rotX]) => {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.07), paintMat);
    aPillar.position.set(px, 1.10, pz);
    aPillar.rotation.x = rotX;
    car.add(aPillar);
  });
  [[-0.71, 0.12], [0.71, 0.12]].forEach(([px, pz]) => {
    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.10), darkMat);
    bPillar.position.set(px, 1.10, pz);
    car.add(bPillar);
  });
  [[-0.71, 1.02, 0.46], [0.71, 1.02, 0.46]].forEach(([px, pz, rotX]) => {
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.12), paintMat);
    cPillar.position.set(px, 1.10, pz);
    cPillar.rotation.x = rotX;
    car.add(cPillar);
  });

  // Тонированные стекла (лобовое, заднее, боковые)
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.54), glassMat);
  frontGlass.position.set(0, 1.10, -0.79);
  frontGlass.rotation.x = -0.46;
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.54), glassMat);
  rearGlass.position.set(0, 1.10, 1.03);
  rearGlass.rotation.y = Math.PI;
  rearGlass.rotation.x = -0.46;
  const sideGlassL = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.46, 1.72), glassMat);
  sideGlassL.position.set(-0.73, 1.10, 0.12);
  const sideGlassR = sideGlassL.clone();
  sideGlassR.position.x = 0.73;
  car.add(frontGlass, rearGlass, sideGlassL, sideGlassR);

  // Расширители колесных арок
  [[-0.93, -1.42], [0.93, -1.42], [-0.93, 1.42], [0.93, 1.42]].forEach(([ax, az]) => {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.86), paintMat);
    arch.position.set(ax, 0.56, az);
    car.add(arch);
  });

  // Бамперы с хромированной накладкой
  const fBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.24), darkMat);
  fBumper.position.set(0, 0.36, -2.28);
  const fChrome = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.04, 0.25), chromeMat);
  fChrome.position.set(0, 0.42, -2.28);

  const rBumper = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.22, 0.24), darkMat);
  rBumper.position.set(0, 0.36, 2.28);
  const rChrome = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.04, 0.25), chromeMat);
  rChrome.position.set(0, 0.42, 2.28);
  car.add(fBumper, fChrome, rBumper, rChrome);

  // Решетка радиатора с хромом и двойные фары с поворотниками
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.24, 0.06), darkMat);
  grille.position.set(0, 0.64, -2.26);
  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.27, 0.05), chromeMat);
  grilleFrame.position.set(0, 0.64, -2.255);

  const headMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const turnMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
  [-0.68, 0.68].forEach((hx) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.17, 0.06), headMat);
    lamp.position.set(hx, 0.64, -2.26);
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.17, 0.06), turnMat);
    turn.position.set(hx + (hx < 0 ? -0.21 : 0.21), 0.64, -2.26);
    car.add(lamp, turn);
  });

  const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.13), new THREE.MeshBasicMaterial({ map: plateTex }));
  fPlate.rotation.y = Math.PI;
  fPlate.position.set(0, 0.36, -2.41);
  car.add(grilleFrame, grille, fPlate);

  // Задние фонари, выхлопная труба и номер А777МР 77
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  [-0.64, 0.64].forEach((tx) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.17, 0.06), tailMat);
    tail.position.set(tx, 0.66, 2.26);
    car.add(tail);
  });
  const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.14), new THREE.MeshBasicMaterial({ map: plateTex }));
  rPlate.position.set(0, 0.65, 2.27);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.25, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(-0.58, 0.24, 2.34);
  car.add(rPlate, exhaust);

  // Боковые зеркала и ручки дверей
  [-0.98, 0.98].forEach((mx) => {
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.12), darkMat);
    mir.position.set(mx, 0.94, -0.74);
    const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.14), chromeMat);
    h1.position.set(mx * 0.96, 0.72, -0.15);
    const h2 = h1.clone();
    h2.position.z = 0.68;
    car.add(mir, h1, h2);
  });

  if (hasSpoiler) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.06, 0.24), paintMat);
    wing.position.set(0, 1.24, 2.08);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.16), darkMat);
    legL.position.set(-0.66, 1.06, 2.08);
    const legR = legL.clone();
    legR.position.x = 0.66;
    car.add(wing, legL, legR);
  }

  // Литые многоспицевые колеса
  const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.25, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.23, 0.23, 0.26, 16);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.27, 12);
  hubGeo.rotateZ(Math.PI / 2);

  [[-0.89, 0.34, -1.42], [0.89, 0.34, -1.42], [-0.89, 0.34, 1.42], [0.89, 0.34, 1.42]].forEach((p) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(p[0], p[1], p[2]);
    const tire = new THREE.Mesh(tireGeo, darkMat);
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const hub = new THREE.Mesh(hubGeo, darkMat);
    wGroup.add(tire, rim, hub);
    car.add(wGroup);
    if (!hasSpoiler) playerWheels.push(wGroup);
  });

  return car;
}

// --- АККУРАТНЫЙ САЛОН С РЕАЛИСТИЧНЫМИ РУКАМИ И ПАЛЬЦАМИ ---
const cockpitGroup = new THREE.Group();
const dashMat = new THREE.MeshLambertMaterial({ color: 0x181512 });
const woodMat = new THREE.MeshLambertMaterial({ color: 0x5c341d });

const dashboard = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.32, 0.52), dashMat);
dashboard.position.set(0, 0.78, -0.82);
const dashWood = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.08, 0.04), woodMat);
dashWood.position.set(0, 0.82, -0.55);
cockpitGroup.add(dashboard, dashWood);

const pillarMat = new THREE.MeshLambertMaterial({ color: 0xd6c7b2 });
const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.07), pillarMat);
pillarL.position.set(-0.74, 1.15, -0.68);
pillarL.rotation.x = -0.45;
const pillarR = pillarL.clone();
pillarR.position.x = 0.74;
const roofHeader = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 0.18), pillarMat);
roofHeader.position.set(0, 1.42, -0.52);
cockpitGroup.add(pillarL, pillarR, roofHeader);

function createGaugeTex(label) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(96, 36);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 64, 96);
  return new THREE.CanvasTexture(c);
}

const gaugeL = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ map: createGaugeTex('RPM') }));
gaugeL.position.set(-0.46, 0.89, -0.55);
const gaugeR = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), new THREE.MeshBasicMaterial({ map: createGaugeTex('KM/H') }));
gaugeR.position.set(-0.26, 0.89, -0.55);
cockpitGroup.add(gaugeL, gaugeR);

const mirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.03), dashMat);
mirrorFrame.position.set(0.04, 1.35, -0.54);
const mirrorGlass = new THREE.Mesh(
  new THREE.PlaneGeometry(0.29, 0.07),
  new THREE.MeshBasicMaterial({ color: 0xf4a261 })
);
mirrorGlass.position.set(0.04, 1.35, -0.522);
cockpitGroup.add(mirrorFrame, mirrorGlass);

const charmPivot = new THREE.Group();
charmPivot.position.set(0.04, 1.31, -0.53);
const beadMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });
for (let i = 0; i < 7; i++) {
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), beadMat);
  b.position.y = -i * 0.022;
  charmPivot.add(b);
}
const charmMedal = new THREE.Mesh(
  new THREE.CylinderGeometry(0.026, 0.026, 0.008, 16),
  new THREE.MeshBasicMaterial({ color: 0xfacc15 })
);
charmMedal.rotation.x = Math.PI / 2;
charmMedal.position.y = -0.17;
charmPivot.add(charmMedal);
cockpitGroup.add(charmPivot);

// Руль + анатомическая левая рука в темном рукаве с пальцами
const steeringPivot = new THREE.Group();
steeringPivot.position.set(-0.36, 0.86, -0.46);
steeringPivot.rotation.x = -0.35;

const wheelRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.18, 0.021, 12, 28),
  new THREE.MeshLambertMaterial({ color: 0x111827 })
);
const wheelSpoke = new THREE.Mesh(
  new THREE.BoxGeometry(0.34, 0.038, 0.024),
  new THREE.MeshLambertMaterial({ color: 0x1f2937 })
);
steeringPivot.add(wheelRing, wheelSpoke);

const skinMat = new THREE.MeshLambertMaterial({ color: 0xd99b72 });
const sleeveMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });

const leftHandOnWheel = new THREE.Group();
leftHandOnWheel.position.set(-0.145, 0.095, 0.005);
leftHandOnWheel.rotation.z = 0.55;

// Ладонь и 4 пальца, обхватывающие обод руля
const palmL = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.068, 0.032), skinMat);
leftHandOnWheel.add(palmL);
for (let f = 0; f < 4; f++) {
  const finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.042, 8), skinMat);
  finger.rotation.x = Math.PI / 2;
  finger.position.set(0.015, -0.022 + f * 0.015, -0.018);
  leftHandOnWheel.add(finger);
}
// Запястье и рукав кофты, уходящий вниз к плечу
const wristL = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.11, 10), skinMat);
wristL.position.set(-0.04, -0.07, 0.06);
wristL.rotation.set(0.75, 0, -0.45);
const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, 0.28, 10), sleeveMat);
sleeveL.position.set(-0.12, -0.19, 0.18);
sleeveL.rotation.set(0.85, 0, -0.45);
leftHandOnWheel.add(wristL, sleeveL);
steeringPivot.add(leftHandOnWheel);
cockpitGroup.add(steeringPivot);

// Правая рука (аккуратная кисть с пальцами для сигареты или смартфона)
const rightHandPivot = new THREE.Group();
rightHandPivot.position.set(-0.04, 0.86, -0.42);
cockpitGroup.add(rightHandPivot);

const palmR = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.066, 0.030), skinMat);
const wristR = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.027, 0.11, 10), skinMat);
wristR.position.set(0.04, -0.07, 0.06);
wristR.rotation.set(0.75, 0, 0.45);
const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.046, 0.28, 10), sleeveMat);
sleeveR.position.set(0.12, -0.19, 0.18);
sleeveR.rotation.set(0.85, 0, 0.45);
rightHandPivot.add(palmR, wristR, sleeveR);

// Указательный и средний пальцы, между которыми зажата сигарета
const indexFingerR = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0065, 0.052, 8), skinMat);
indexFingerR.position.set(-0.015, 0.046, -0.012);
indexFingerR.rotation.set(-0.45, 0, 0.22);
const middleFingerR = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0065, 0.052, 8), skinMat);
middleFingerR.position.set(-0.003, 0.046, -0.014);
middleFingerR.rotation.set(-0.45, 0, 0.08);
rightHandPivot.add(indexFingerR, middleFingerR);

function createPhoneStreamTexture() {
  const c = document.createElement('canvas');
  c.width = 180;
  c.height = 320;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 180, 320);
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(12, 14, 76, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('ЭФИР 170', 16, 31);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(16, 56, 148, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('ТРАССА М-4 ↑', 28, 88);

  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.fillRect(12, 195, 156, 110);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 12px sans-serif';
  ctx.fillText('Братан наваливай!', 18, 220);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Салам из Алматы!', 18, 244);
  ctx.fillText('Шашки огонь 🔥', 18, 268);
  return new THREE.CanvasTexture(c);
}

const phoneProp = new THREE.Group();
const phoneCase = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.185, 0.014), new THREE.MeshLambertMaterial({ color: 0x0f172a }));
const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.086, 0.174), new THREE.MeshBasicMaterial({ map: createPhoneStreamTexture() }));
phoneScreen.position.z = 0.008;
phoneProp.add(phoneCase, phoneScreen);
phoneProp.position.set(-0.02, 0.07, -0.02);
phoneProp.visible = false;
rightHandPivot.add(phoneProp);

// Сигарета с желтым фильтром, белой бумагой, огоньком и струйкой дыма
const cigProp = new THREE.Group();
const cigFilter = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.024, 8), new THREE.MeshBasicMaterial({ color: 0xd97706 }));
cigFilter.position.set(0, -0.028, 0.018);
cigFilter.rotation.x = 0.65;
const cigPaper = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.062, 8), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
cigPaper.position.set(0, 0.006, -0.008);
cigPaper.rotation.x = 0.65;
const cigEmber = new THREE.Mesh(new THREE.SphereGeometry(0.0048, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
cigEmber.position.set(0, 0.031, -0.027);
const cigSmoke = new THREE.Mesh(
  new THREE.PlaneGeometry(0.018, 0.085),
  new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
);
cigSmoke.position.set(0, 0.075, -0.027);
cigProp.add(cigFilter, cigPaper, cigEmber, cigSmoke);
cigProp.position.set(-0.009, 0.052, -0.015);
cigProp.visible = false;
rightHandPivot.add(cigProp);
// --- ИГРОК И КАМЕРА (В ЛОББИ ОТДАЛЕНА, ЧТОБЫ БЫЛА ВИДНА ВСЯ ЗАПРАВКА) ---
const playerRoot = new THREE.Group();
scene.add(playerRoot);

const playerExteriorMesh = buildRealisticSedanMesh(0xe2e8f0, false);
playerRoot.add(playerExteriorMesh);
playerRoot.add(cockpitGroup);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 900);
playerRoot.add(camera);

function syncDamageVisuals() {
  const crackEl = document.getElementById('windshieldCrack');
  if (crackEl) {
    crackEl.classList.remove('stage1', 'stage2');
    // Трещины показываются ТОЛЬКО в салоне (1-е лицо)
    if (state.mode === 'race' && !state.thirdPerson) {
      if (state.hp <= 40) {
        crackEl.classList.add('stage2');
      } else if (state.hp < 85) {
        crackEl.classList.add('stage1');
      }
    }
  }

  const hpBar = document.getElementById('hpBar');
  if (hpBar) {
    hpBar.style.width = `${Math.max(0, state.hp)}%`;
    hpBar.style.background = state.hp > 55
      ? 'linear-gradient(90deg, #22c55e, #86efac)'
      : state.hp > 25
        ? 'linear-gradient(90deg, #f59e0b, #fde047)'
        : 'linear-gradient(90deg, #dc2626, #f87171)';
  }
}

function syncCameraAndCockpit() {
  if (state.mode === 'lobby') {
    if (camera.parent !== scene) scene.add(camera);
    playerExteriorMesh.visible = true;
    cockpitGroup.visible = false;
    playerRoot.position.set(-2.2, 0, 2.8);
    playerRoot.rotation.set(0, -0.58, 0);
    // Отдаленная камера в лобби: целиком видны и машина, и вся заправка СУЕТА НЕФТЬ
    camera.fov = 56;
    camera.updateProjectionMatrix();
    camera.position.set(3.8, 2.7, 13.8);
    camera.lookAt(-0.4, 1.8, -6.5);
    syncDamageVisuals();
    return;
  }

  if (camera.parent !== playerRoot) playerRoot.add(camera);

  if (state.thirdPerson) {
    playerExteriorMesh.visible = true;
    cockpitGroup.visible = false;
    camera.fov = 68;
    camera.updateProjectionMatrix();
    camera.position.set(0, 2.15, 5.6);
    camera.rotation.set(-0.14, 0, 0);
  } else {
    playerExteriorMesh.visible = false;
    cockpitGroup.visible = true;
    camera.fov = 72;
    camera.updateProjectionMatrix();
    camera.position.set(-0.36, 1.12, -0.12);
    camera.rotation.set(-0.07, 0, 0);
  }
  syncDamageVisuals();
}

// --- РОВНАЯ 4-ПОЛОСНАЯ ТРАССА БЕЗ ПРЕПЯТСТВИЙ НА ДОРОГЕ ---
const ROAD_HALF_WIDTH = 7.4;
const SEGMENT_LEN = 45;
const highwayGroup = new THREE.Group();
scene.add(highwayGroup);
const roadSegments = [];

function getRoadCenterX(z) {
  return Math.sin(z * 0.0012) * 28;
}

function getRoadSlopeX(z) {
  return 0.0012 * 28 * Math.cos(z * 0.0012);
}

function createRoadsideRock() {
  const g = new THREE.Group();
  const h = 5 + Math.random() * 6;
  const r = 1.5 + Math.random() * 1.2;
  const body = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), rockMat);
  body.position.y = h * 0.5;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(r * 0.55, 1.3, 7), rockCapMat);
  cap.position.y = h + 0.35;
  g.add(body, cap);
  return g;
}

function buildRoadSegment(segIndex) {
  const zStart = -segIndex * SEGMENT_LEN;
  const zEnd = zStart - SEGMENT_LEN;
  const zMid = (zStart + zEnd) * 0.5;
  const cx = getRoadCenterX(zMid);
  const yaw = Math.atan2(-getRoadSlopeX(zMid), -1);

  const seg = new THREE.Group();

  const road = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2, 0.24, SEGMENT_LEN + 1.2), roadMat);
  road.position.set(cx, -0.12, zMid);
  road.rotation.y = yaw;
  seg.add(road);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(320, SEGMENT_LEN + 2), desertMat);
  ground.position.set(cx, -0.22, zMid);
  ground.rotation.order = 'YXZ';
  ground.rotation.y = yaw;
  ground.rotation.x = -Math.PI / 2;
  seg.add(ground);

  [-1, 1].forEach((side) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.45, SEGMENT_LEN + 1.0), railMat);
    rail.position.set(cx + side * (ROAD_HALF_WIDTH + 0.55), 0.55, zMid);
    rail.rotation.y = yaw;
    seg.add(rail);
  });

  for (let i = 0; i < 3; i++) {
    const side = (segIndex + i) % 2 === 0 ? 1 : -1;
    const rock = createRoadsideRock();
    const distFromCenter = ROAD_HALF_WIDTH + 14 + ((segIndex * 17 + i * 23) % 35);
    rock.position.set(
      cx + side * distFromCenter,
      -0.2,
      zStart - (i + 0.5) * (SEGMENT_LEN / 3)
    );
    seg.add(rock);
  }

  if (segIndex > 0 && segIndex % 8 === 0) {
    const arch = new THREE.Group();
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 6.4, 8), railMat);
    pL.position.set(-ROAD_HALF_WIDTH - 0.6, 3.2, 0);
    const pR = pL.clone();
    pR.position.x = ROAD_HALF_WIDTH + 0.6;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_HALF_WIDTH * 2 + 1.4, 0.22, 0.22), railMat);
    beam.position.set(0, 6.2, 0);

    const s1 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.1), new THREE.MeshBasicMaterial({ map: sahilSignTex }));
    s1.position.set(-2.6, 5.4, 0.15);
    const s2 = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 2.1), new THREE.MeshBasicMaterial({ map: antalyaSignTex }));
    s2.position.set(2.6, 5.4, 0.15);

    arch.add(pL, pR, beam, s1, s2);
    arch.position.set(cx, 0, zMid);
    arch.rotation.y = yaw;
    seg.add(arch);
  }

  return seg;
}

function updateHighway() {
  const curSeg = Math.floor(-state.z / SEGMENT_LEN);
  const minSeg = curSeg - 2;
  const maxSeg = curSeg + 14;

  for (let i = roadSegments.length - 1; i >= 0; i--) {
    if (roadSegments[i].segIndex < minSeg || roadSegments[i].segIndex > maxSeg) {
      highwayGroup.remove(roadSegments[i].mesh);
      roadSegments.splice(i, 1);
    }
  }

  const existing = new Set(roadSegments.map((s) => s.segIndex));
  for (let s = minSeg; s <= maxSeg; s++) {
    if (!existing.has(s)) {
      const mesh = buildRoadSegment(s);
      highwayGroup.add(mesh);
      roadSegments.push({ segIndex: s, mesh });
    }
  }
}

// --- ПОПУТНЫЙ ТРАФИК (ДЕТАЛИЗИРОВАННЫЕ МАШИНЫ) И СОПЕРНИК ---
const LANE_OFFSETS = [-5.4, -1.85, 1.85, 5.4];
const TRAFFIC_COLORS = [0xf8fafc, 0xfacc15, 0x38bdf8, 0xef4444, 0x94a3b8, 0x22c55e];
const trafficCars = [];

const rivalMesh = buildRealisticSedanMesh(0xdb2777, true);
highwayGroup.add(rivalMesh);

function createTrafficVehicle(zPos, laneOffset) {
  const color = TRAFFIC_COLORS[Math.floor(Math.random() * TRAFFIC_COLORS.length)];
  const mesh = buildRealisticSedanMesh(color, false);
  highwayGroup.add(mesh);
  trafficCars.push({
    mesh,
    z: zPos,
    laneOffset,
    speed: 14 + Math.random() * 10,
    halfW: 0.94,
    halfD: 2.25,
    makasAwarded: false
  });
}

function resetTraffic() {
  while (trafficCars.length > 0) {
    highwayGroup.remove(trafficCars.pop().mesh);
  }
  for (let i = 1; i <= 14; i++) {
    const lane = LANE_OFFSETS[(i * 3 + Math.floor(Math.random() * 2)) % LANE_OFFSETS.length];
    createTrafficVehicle(-i * 34 - 30, lane);
  }
}

// --- БАННЕР И ЗАДАНИЯ ---
const makasBannerEl = document.getElementById('makasBanner');
const makasTitleEl = document.getElementById('makasTitle');
const makasSubEl = document.getElementById('makasSub');
let makasTimer = 0;

function showMakas(title, sub) {
  if (!makasBannerEl) return;
  if (makasTitleEl) makasTitleEl.textContent = title;
  if (makasSubEl) makasSubEl.textContent = sub;
  makasBannerEl.classList.add('show');
  makasTimer = 1.5;
}

const MISSION_META = [
  { target: 3, type: 'makas' },
  { target: 1, type: 'brake' },
  { target: 3, type: 'speed' }
];
let reachedHighSpeed = false;

function updateMissionUI() {
  const dict = t();
  const idx = state.missionIndex % MISSION_META.length;
  const meta = MISSION_META[idx];
  const mText = dict.missions[idx];

  const tEl = document.getElementById('missionTitle');
  const dEl = document.getElementById('missionDesc');
  if (tEl) tEl.textContent = mText.title;
  if (dEl) dEl.textContent = mText.desc;

  for (let i = 0; i < 3; i++) {
    const st = document.getElementById('mStep' + i);
    if (st) st.classList.toggle('done', Math.floor((state.missionProgress / meta.target) * 3) > i);
  }
}

function addMissionProgress(val) {
  const dict = t();
  const idx = state.missionIndex % MISSION_META.length;
  const meta = MISSION_META[idx];
  state.missionProgress += val;
  if (state.missionProgress >= meta.target) {
    state.runCoins += 50;
    state.coins += 50;
    state.score += 300;
    showMakas(dict.missionDoneTitle, dict.missionDoneSub);
    state.missionIndex = (state.missionIndex + 1) % MISSION_META.length;
    state.missionProgress = 0;
    reachedHighSpeed = false;
    writeSave();
  }
  updateMissionUI();
}

// --- ЗВУК ---
let audioCtx = null;
let osc1 = null;
let osc2 = null;
let gainNode = null;

function initAudio() {
  if (audioCtx || !state.soundEnabled) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audioCtx = new Ctx();
  osc1 = audioCtx.createOscillator();
  osc2 = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  gainNode = audioCtx.createGain();

  osc1.type = 'sawtooth';
  osc2.type = 'triangle';
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  gainNode.gain.value = 0.0001;

  osc1.connect(filter);
  osc2.connect(filter);
  filter.connect(gainNode);
  gainNode.connect(audioCtx.destination);
  osc1.start();
  osc2.start();
}

function playEffectSound(isCrash) {
  initAudio();
  if (!audioCtx || !state.soundEnabled) return;
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const now = audioCtx.currentTime;
  const o = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  if (isCrash) {
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(120, now);
    o.frequency.exponentialRampToValueAtTime(26, now + 0.28);
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 0.31);
  } else {
    o.type = 'square';
    o.frequency.setValueAtTime(430, now);
    o.frequency.setValueAtTime(530, now + 0.12);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
    o.connect(g);
    g.connect(audioCtx.destination);
    o.start(now);
    o.stop(now + 0.33);
  }
}

function updateAudio() {
  if (!audioCtx || !gainNode) return;
  if (!state.soundEnabled || state.mode !== 'race') {
    gainNode.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.05);
    return;
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  const now = audioCtx.currentTime;
  const freq = 32 + (state.rpm / 7000) * 120;
  osc1.frequency.setTargetAtTime(freq, now, 0.04);
  osc2.frequency.setTargetAtTime(freq * 0.5, now, 0.04);
  gainNode.gain.setTargetAtTime(0.05 + state.throttle * 0.075, now, 0.05);
}

function triggerCrash() {
  const dict = t();
  state.mode = 'crash';
  state.hp = 0;
  syncDamageVisuals();
  playEffectSound(true);

  const finalScore = Math.floor(state.score);
  if (finalScore > state.bestScore) state.bestScore = finalScore;
  writeSave();

  const kDist = document.getElementById('kazaDist');
  const kMakas = document.getElementById('kazaMakas');
  const kCoins = document.getElementById('kazaCoins');
  if (kDist) kDist.textContent = `${(state.distance / 1000).toFixed(1)} ${dict.km}`;
  if (kMakas) kMakas.textContent = `${state.makasCount}`;
  if (kCoins) kCoins.textContent = `+${state.runCoins} ₽`;

  const crashModal = document.getElementById('crashModal');
  if (crashModal) crashModal.classList.remove('hidden');
}

// --- ФИЗИКА МАШИНЫ, ВРАЩЕНИЕ КОЛЕС И ТРАФИК ---
function updateRace(dt) {
  const dict = t();

  if (state.hitCooldown > 0) state.hitCooldown = Math.max(0, state.hitCooldown - dt);

  state.throttle += ((controls.gas ? 1 : 0) - state.throttle) * Math.min(1, dt * 10);
  state.brake += ((controls.brake ? 1 : 0) - state.brake) * Math.min(1, dt * 12);
  state.handbrake += ((controls.handbrake ? 1 : 0) - state.handbrake) * Math.min(1, dt * 14);

  const steerIn = (controls.left ? 1 : 0) - (controls.right ? 1 : 0);
  state.steer += (steerIn - state.steer) * Math.min(1, dt * (steerIn !== 0 ? 4.6 : 6.2));
  state.steerVisual += (state.steer - state.steerVisual) * Math.min(1, dt * 14);

  steeringPivot.rotation.z = state.steerVisual * 1.95;

  const targetRightY = state.phoneOpen ? 1.02 : state.smoking ? 0.94 : 0.80;
  const targetRightZ = state.phoneOpen ? -0.36 : state.smoking ? -0.40 : -0.44;
  rightHandPivot.position.y += (targetRightY - rightHandPivot.position.y) * Math.min(1, dt * 10);
  rightHandPivot.position.z += (targetRightZ - rightHandPivot.position.z) * Math.min(1, dt * 10);

  const sinH = Math.sin(state.heading);
  const cosH = Math.cos(state.heading);
  let forwardSpeed = -state.vx * sinH - state.vz * cosH;
  let lateralSpeed = state.vx * cosH - state.vz * sinH;

  forwardSpeed += state.throttle * 34.0 * dt;
  if (state.brake > 0.05) {
    forwardSpeed -= state.brake * (forwardSpeed > 1 ? 38.0 : 14.0) * dt;
  }
  if (state.handbrake > 0.05) {
    forwardSpeed *= Math.max(0, 1 - state.handbrake * 1.6 * dt);
  }

  forwardSpeed *= Math.max(0, 1 - (0.16 + 0.0035 * Math.abs(forwardSpeed)) * dt);
  forwardSpeed = Math.max(-20, Math.min(90, forwardSpeed));

  const yawRate = state.steer * Math.min(1, Math.abs(forwardSpeed) / 5.5) * 1.68;
  state.heading += yawRate * dt;
  state.heading = Math.max(-0.48, Math.min(0.48, state.heading));

  lateralSpeed *= Math.max(0, 1 - (5.8 * (1 - state.handbrake * 0.7)) * dt);

  const nSin = Math.sin(state.heading);
  const nCos = Math.cos(state.heading);
  state.vx = -forwardSpeed * nSin + lateralSpeed * nCos;
  state.vz = -forwardSpeed * nCos - lateralSpeed * nSin;

  state.x += state.vx * dt;
  state.z += state.vz * dt;

  const roadCenter = getRoadCenterX(state.z);
  const maxOff = ROAD_HALF_WIDTH - 0.95;
  if (state.x - roadCenter > maxOff) {
    state.x = roadCenter + maxOff;
    state.heading *= 0.5;
  } else if (state.x - roadCenter < -maxOff) {
    state.x = roadCenter - maxOff;
    state.heading *= 0.5;
  }

  state.speed = forwardSpeed;
  state.distance += Math.abs(forwardSpeed) * dt;
  if (forwardSpeed > 6) {
    state.score += forwardSpeed * dt * 1.5 * state.combo;
  }

  state.wheelSpin -= forwardSpeed * dt * 2.8;
  for (let i = 0; i < playerWheels.length; i++) {
    playerWheels[i].rotation.x = state.wheelSpin;
  }

  const kmh = Math.abs(state.speed) * 3.6;
  const thresholds = [0, 48, 86, 128, 172, 220, 275];
  let gear = 1;
  for (let i = 1; i < thresholds.length; i++) {
    if (kmh > thresholds[i]) gear = Math.min(6, i + 1);
  }
  state.gear = state.speed < -0.5 ? -1 : gear;

  const p0 = thresholds[Math.max(0, gear - 1)];
  const p1 = thresholds[Math.min(6, gear)];
  const ratio = Math.max(0, Math.min(1, (kmh - p0) / Math.max(20, p1 - p0)));
  state.rpm += (1000 + ratio * 5600 + state.throttle * 400 - state.rpm) * Math.min(1, dt * 10);

  playerRoot.position.set(state.x, 0, state.z);
  playerRoot.rotation.set(0, state.heading, 0);

  const targetCharm = -yawRate * 0.55;
  state.charmVel += (targetCharm - state.charmAngle) * 30 * dt;
  state.charmVel *= Math.max(0, 1 - 4.0 * dt);
  state.charmAngle += state.charmVel * dt;
  charmPivot.rotation.z = state.charmAngle;

  const meta = MISSION_META[state.missionIndex % MISSION_META.length];
  if (meta.type === 'brake') {
    if (kmh > 110) reachedHighSpeed = true;
    if (reachedHighSpeed && kmh < 85 && kmh > 10) addMissionProgress(1);
  } else if (meta.type === 'speed') {
    if (kmh >= 155) addMissionProgress(dt);
  }

  const gap = state.z - state.rivalZ;
  const targetRivalSpd = gap > 55 ? 27 : gap < -40 ? 45 : 35;
  state.rivalSpeed += (targetRivalSpd - state.rivalSpeed) * Math.min(1, dt * 1.5);
  state.rivalZ -= state.rivalSpeed * dt;

  for (let i = 0; i < trafficCars.length; i++) {
    const tc = trafficCars[i];
    if (Math.abs(tc.z - state.rivalZ) < 16 && Math.abs(tc.laneOffset - state.rivalTargetX) < 2.2) {
      state.rivalTargetX = LANE_OFFSETS[(LANE_OFFSETS.indexOf(state.rivalTargetX) + 1) % LANE_OFFSETS.length];
    }
  }
  state.rivalX += (state.rivalTargetX - state.rivalX) * Math.min(1, dt * 4);
  rivalMesh.position.set(getRoadCenterX(state.rivalZ) + state.rivalX, 0, state.rivalZ);
  rivalMesh.rotation.y = Math.atan2(-getRoadSlopeX(state.rivalZ), -1);

  for (let i = 0; i < trafficCars.length; i++) {
    const tc = trafficCars[i];
    tc.z -= tc.speed * dt;

    if (tc.z > state.z + 30) {
      tc.z = state.z - 360 - Math.random() * 140;
      tc.laneOffset = LANE_OFFSETS[Math.floor(Math.random() * LANE_OFFSETS.length)];
      tc.makasAwarded = false;
    }

    const wx = getRoadCenterX(tc.z) + tc.laneOffset;
    tc.mesh.position.set(wx, 0, tc.z);
    tc.mesh.rotation.y = Math.atan2(-getRoadSlopeX(tc.z), -1);

    const dx = Math.abs(state.x - wx);
    const dz = Math.abs(state.z - tc.z);

    if (dx < 0.90 + tc.halfW && dz < 2.15 + tc.halfD) {
      const relSpeedKmh = Math.abs(state.speed - tc.speed) * 3.6;

      if (dz > dx) {
        state.z += state.z >= tc.z ? 2.2 : -2.2;
      } else {
        state.x += state.x >= wx ? 1.4 : -1.4;
      }
      state.vx *= 0.45;
      state.vz = -tc.speed * 0.85;
      state.combo = 1;

      if (state.hitCooldown <= 0) {
        state.hitCooldown = 0.7;
        const damage = relSpeedKmh > 125 ? 100 : Math.max(12, Math.round(relSpeedKmh * 0.48));
        state.hp = Math.max(0, state.hp - damage);
        syncDamageVisuals();

        if (state.hp <= 0) {
          triggerCrash();
          return;
        } else {
          playEffectSound(true);
          showMakas(`${dict.hitTitle} -${damage}%`, dict.hitSub);
        }
      }
    } else if (!tc.makasAwarded && kmh >= 80 && dz < 3.5 && dx < 0.92 + tc.halfW + 1.55) {
      tc.makasAwarded = true;
      state.makasCount++;
      const pts = 100 * state.combo;
      const reward = 15 * state.combo;
      state.score += pts;
      state.coins += reward;
      state.runCoins += reward;
      state.combo = Math.min(10, state.combo + 1);
      state.comboTimer = 4.5;
      showMakas(`${dict.makasTitle} +${pts}`, `${dict.makasSub} • x${state.combo}`);
      if (meta.type === 'makas') addMissionProgress(1);
    }
  }

  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  if (makasTimer > 0) {
    makasTimer -= dt;
    if (makasTimer <= 0 && makasBannerEl) makasBannerEl.classList.remove('show');
  }
}

// --- ОБНОВЛЕНИЕ HUD ---
function updateHud() {
  const dict = t();
  const kmh = Math.round(Math.abs(state.speed) * 3.6);
  const scoreInt = Math.floor(state.score);

  const speedEl = document.getElementById('speedVal');
  const gearEl = document.getElementById('gearVal');
  const scoreEl = document.getElementById('scoreVal');
  const distEl = document.getElementById('distVal');
  const multiEl = document.getElementById('multiVal');
  const coinEl = document.getElementById('coinVal');

  if (speedEl) speedEl.textContent = `${kmh}`;
  if (gearEl) gearEl.textContent = state.gear === -1 ? 'R' : `${state.gear}`;
  if (scoreEl) scoreEl.textContent = `${scoreInt}`;
  if (distEl) distEl.textContent = `${(state.distance / 1000).toFixed(1)}`;
  if (multiEl) multiEl.textContent = `x${state.combo}`;
  if (coinEl) coinEl.textContent = `${state.runCoins}`;

  const lit = Math.round((state.rpm / 7000) * rpmTickNodes.length);
  for (let i = 0; i < rpmTickNodes.length; i++) {
    rpmTickNodes[i].classList.toggle('lit', i < lit);
  }

  const diffM = Math.round(state.rivalZ - state.z);
  const r1 = document.getElementById('rowFirst');
  const r2 = document.getElementById('rowSecond');
  const n1 = document.getElementById('nameFirst');
  const n2 = document.getElementById('nameSecond');
  const g1 = document.getElementById('gapFirst');
  const g2 = document.getElementById('gapSecond');

  if (r1 && r2 && n1 && n2 && g1 && g2) {
    if (diffM >= 0) {
      r1.classList.add('me');
      r2.classList.remove('me');
      n1.textContent = dict.you;
      g1.textContent = '';
      n2.textContent = dict.rival;
      g2.textContent = `-${diffM} m`;
    } else {
      r1.classList.remove('me');
      r2.classList.add('me');
      n1.textContent = dict.rival;
      g1.textContent = '';
      n2.textContent = dict.you;
      g2.textContent = `${diffM} m`;
    }
  }
}

// --- ПЕРЕКЛЮЧЕНИЕ РЕЖИМОВ ---
const lobbyModal = document.getElementById('lobbyModal');
const gameHud = document.getElementById('gameHud');
const pauseModal = document.getElementById('pauseModal');
const crashModal = document.getElementById('crashModal');

function enterLobby() {
  state.mode = 'lobby';
  state.hp = 100;
  lobbyGroup.visible = true;
  highwayGroup.visible = false;
  if (lobbyModal) lobbyModal.classList.remove('hidden');
  if (gameHud) gameHud.classList.add('hidden');
  if (pauseModal) pauseModal.classList.add('hidden');
  if (crashModal) crashModal.classList.add('hidden');

  const bEl = document.getElementById('bestScoreVal');
  const cEl = document.getElementById('lobbyCoinsVal');
  if (bEl) bEl.textContent = `${state.bestScore}`;
  if (cEl) cEl.textContent = `${state.coins}`;

  applyLanguage();
  syncCameraAndCockpit();
}

function startNewRace() {
  state.mode = 'race';
  state.hp = 100;
  lobbyGroup.visible = false;
  highwayGroup.visible = true;
  if (lobbyModal) lobbyModal.classList.add('hidden');
  if (gameHud) gameHud.classList.remove('hidden');
  if (pauseModal) pauseModal.classList.add('hidden');
  if (crashModal) crashModal.classList.add('hidden');

  state.z = 0;
  state.x = getRoadCenterX(0) + 1.85;
  state.heading = Math.atan2(-getRoadSlopeX(0), -1);
  state.vx = 0;
  state.vz = 0;
  state.speed = 0;
  state.distance = 0;
  state.score = 0;
  state.runCoins = 0;
  state.makasCount = 0;
  state.combo = 1;
  state.rivalZ = -20;
  state.rivalX = -1.85;

  applyLanguage();
  updateHighway();
  resetTraffic();
  syncCameraAndCockpit();
  initAudio();
}

function cycleLanguage() {
  const nextIdx = (LANG_ORDER.indexOf(state.lang) + 1) % LANG_ORDER.length;
  state.lang = LANG_ORDER[nextIdx];
  applyLanguage();
  writeSave();
}

document.getElementById('btnLangLobby')?.addEventListener('click', cycleLanguage);
document.getElementById('btnLangPause')?.addEventListener('click', cycleLanguage);

function bindHold(id, key) {
  const el = document.getElementById(id);
  if (!el) return;
  const down = (e) => {
    if (e.cancelable) e.preventDefault();
    controls[key] = true;
    el.classList.add('active');
    initAudio();
  };
  const up = (e) => {
    if (e && e.cancelable) e.preventDefault();
    controls[key] = false;
    el.classList.remove('active');
  };
  el.addEventListener('touchstart', down, { passive: false });
  el.addEventListener('touchend', up, { passive: false });
  el.addEventListener('touchcancel', up, { passive: false });
  el.addEventListener('mousedown', down);
  window.addEventListener('mouseup', up);
}
bindHold('btnLeft', 'left');
bindHold('btnRight', 'right');
bindHold('btnGas', 'gas');
bindHold('btnBrake', 'brake');
bindHold('btnHandbrake', 'handbrake');

document.getElementById('btnLobbySound')?.addEventListener('click', () => {
  state.soundEnabled = !state.soundEnabled;
  applyLanguage();
  writeSave();
});

document.getElementById('btnPlay')?.addEventListener('click', startNewRace);
document.getElementById('btnSkipMission')?.addEventListener('click', () => {
  state.missionIndex = (state.missionIndex + 1) % MISSION_META.length;
  state.missionProgress = 0;
  updateMissionUI();
});

const btnSmoke = document.getElementById('btnSmoke');
const btnPhone = document.getElementById('btnPhone');
const btnHighBeam = document.getElementById('btnHighBeam');
const btnHorn = document.getElementById('btnHorn');

btnSmoke?.addEventListener('click', () => {
  state.smoking = !state.smoking;
  if (state.smoking) state.phoneOpen = false;
  cigProp.visible = state.smoking;
  phoneProp.visible = state.phoneOpen;
  btnSmoke.classList.toggle('active', state.smoking);
  btnPhone?.classList.remove('active');
});

btnPhone?.addEventListener('click', () => {
  state.phoneOpen = !state.phoneOpen;
  if (state.phoneOpen) state.smoking = false;
  phoneProp.visible = state.phoneOpen;
  cigProp.visible = state.smoking;
  btnPhone.classList.toggle('active', state.phoneOpen);
  btnSmoke?.classList.remove('active');
});

btnHighBeam?.addEventListener('click', () => {
  state.highBeam = !state.highBeam;
  dirLight.intensity = state.highBeam ? 1.65 : 1.05;
  btnHighBeam.classList.toggle('active', state.highBeam);
});

btnHorn?.addEventListener('click', () => playEffectSound(false));

document.getElementById('btnCamView')?.addEventListener('click', () => {
  state.thirdPerson = !state.thirdPerson;
  syncCameraAndCockpit();
});

document.getElementById('btnPause')?.addEventListener('click', () => {
  state.mode = 'paused';
  pauseModal?.classList.remove('hidden');
});

document.getElementById('btnResume')?.addEventListener('click', () => {
  state.mode = 'race';
  pauseModal?.classList.add('hidden');
});

document.getElementById('btnRestartPause')?.addEventListener('click', startNewRace);
document.getElementById('btnCamPause')?.addEventListener('click', () => {
  state.thirdPerson = !state.thirdPerson;
  syncCameraAndCockpit();
});
document.getElementById('btnToLobbyPause')?.addEventListener('click', enterLobby);
document.getElementById('btnCrashRestart')?.addEventListener('click', startNewRace);
document.getElementById('btnCrashMenu')?.addEventListener('click', enterLobby);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- СТАРТ В ЛОББИ ---
enterLobby();

let lastTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
  lastTime = now;

  if (state.mode === 'race') {
    updateRace(dt);
    updateHighway();
    updateHud();
  }
  updateAudio();
  renderer.render(scene, camera);
}

requestAnimationFrame(animate);
})();
