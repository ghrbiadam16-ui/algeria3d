import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x38bdf8);
scene.fog = new THREE.FogExp2(0x7dd3fc, 0.0048);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 250);
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'low-power' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
document.body.appendChild(renderer.domElement);

function updateViewport() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}
window.addEventListener('resize', updateViewport);
setTimeout(updateViewport, 200);


const hemi = new THREE.HemisphereLight(0xbae6fd, 0x365314, 0.9);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfffbeb, 1.8);
sun.position.set(80, 130, 60); sun.castShadow = false;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);


// === محرك الأصوات الواقعية (Web Audio API) ===
let audioCtx = null, soundEnabled = true;
function initAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
function playTone(freq, type, dur, vol = 0.08, slideFreq = null) {
  if (!soundEnabled || !audioCtx) return;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  if (slideFreq) osc.frequency.exponentialRampToValueAtTime(slideFreq, audioCtx.currentTime + dur);
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(); osc.stop(audioCtx.currentTime + dur);
}
// صوت زقزقة العصافير
function playBirdChirp() {
  playTone(2400 + Math.random() * 800, 'sine', 0.12, 0.03, 3400);
  setTimeout(() => playTone(2800 + Math.random() * 600, 'sine', 0.14, 0.03, 2100), 130);
}
// صوت خطوات المشي والقفز والشراء
function playStep() { playTone(110, 'triangle', 0.06, 0.04, 60); }
function playJumpSound() { playTone(180, 'sine', 0.22, 0.08, 420); }
function playBuySound() { playTone(600, 'sine', 0.1, 0.08); setTimeout(() => playTone(900, 'sine', 0.18, 0.08), 100); }
function playEngineSound(speed) {
  if (Math.abs(speed) > 0.03) playTone(55 + Math.abs(speed) * 140, 'sawtooth', 0.09, 0.035);
}

document.addEventListener('touchstart', initAudio, { once: true });
const sndBtn = document.getElementById('snd-btn');
if (sndBtn) {
  sndBtn.addEventListener('touchstart', e => {
    e.preventDefault(); initAudio(); soundEnabled = !soundEnabled;
    sndBtn.innerText = soundEnabled ? '🔊' : '🔇';
  });
}

// === السحاب المتحرك في السماء ===
const clouds = [];
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.88 });
for (let i = 0; i < 20; i++) {
  const cg = new THREE.Group();
  for (let j = 0; j < 3; j++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(4.5 + j * 1.5, 1), cloudMat);
    puff.position.set(j * 5, (j % 2) * 1.2, 0);
    puff.scale.y = 0.45;
    cg.add(puff);
  }
  cg.position.set((Math.random() - 0.5) * 450, 72 + Math.random() * 20, (Math.random() - 0.5) * 450);
  scene.add(cg); clouds.push(cg);
}

// === العصافير الطائرة في السماء ===
const birds = [];
const birdMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
for (let i = 0; i < 16; i++) {
  const bird = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.6, 8), birdMat);
  body.rotation.x = Math.PI / 2;
  const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), birdMat); wingL.position.set(-0.28, 0, 0);
  const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), birdMat); wingR.position.set(0.28, 0, 0);
  bird.add(body, wingL, wingR);
  bird.position.set((Math.random() - 0.5) * 200, 18 + Math.random() * 18, (Math.random() - 0.5) * 200);
  scene.add(bird);
  birds.push({ group: bird, wingL, wingR, angle: Math.random() * Math.PI * 2, radius: 15 + Math.random() * 35, cx: bird.position.x, cz: bird.position.z, speed: 0.015 + Math.random() * 0.015 });
}

// === منظور الشخص الثالث (قريب / متوسط / بعيد) + لمس الشاشة ===
let camMode = 0; // 0: متوسط، 1: قريب، 2: بعيد
let camPitch = 0.28, touchStartY = 0;
const camBtn = document.getElementById('cam-btn');
if (camBtn) {
  camBtn.addEventListener('touchstart', e => {
    e.preventDefault(); camMode = (camMode + 1) % 3;
  });
}

const colliders = [], vendors = [], doors = [], cars = [], peds = [], kids = [], crowd = [], carLights = [], bMap = [];
let tvObj = null;

function createGTACharacter(opts = {}) {
  const { shirtColor = 0xffffff, pantsColor = 0x1d4ed8, skinColor = 0xb97a57, hairColor = 0x111111, isFemale = false, isCop = false, scale = 1.0, hasPhone = false } = opts;
  const char = new THREE.Group();
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: isCop ? 0x003366 : shirtColor, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: isCop ? 0x002244 : pantsColor, roughness: 0.75 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.8 });

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(isFemale ? 0.24 : 0.31, isFemale ? 0.2 : 0.25, 0.72, 16), shirtMat);
  chest.position.y = 1.38; chest.castShadow = false;
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.25 : 0.32, 16, 12), shirtMat);
  shoulders.scale.set(1.25, 0.55, 0.85); shoulders.position.y = 1.68;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.18, 12), skinMat); neck.position.y = 1.82;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.23, 20, 20), skinMat);
  head.scale.set(0.92, 1.08, 0.98); head.position.y = 2.05; head.castShadow = false;

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat); eyeL.position.set(-0.08, 2.08, -0.2);
  const eyeR = eyeL.clone(); eyeR.position.x = 0.08;

  if (isCop) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.24, 0.14, 16), shirtMat); cap.position.y = 2.24;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0x111111 })); visor.position.set(0, 2.19, -0.22);
    char.add(cap, visor);
  } else if (isFemale) {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), hairMat);
    hair.scale.set(1.05, 1.35, 1.1); hair.position.set(0, 2.02, 0.05); char.add(hair);
  } else {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 16, 16, 0, Math.PI * 2, 0, Math.PI / 1.8), hairMat);
    hair.position.y = 2.07; char.add(hair);
  }

  function makeArm(side) {
    const armGrp = new THREE.Group(); armGrp.position.set(side * (isFemale ? 0.31 : 0.38), 1.66, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.085, 0.25, 12), shirtMat); sleeve.position.y = -0.12;
    const foreArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.45, 12), skinMat); foreArm.position.y = -0.44;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), skinMat); hand.position.y = -0.68;
    armGrp.add(sleeve, foreArm, hand); return armGrp;
  }
  const leftArm = makeArm(-1), rightArm = makeArm(1);
  if (hasPhone) {
    rightArm.rotation.x = Math.PI / 2.6;
    const phone = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    phone.position.set(0, -0.7, -0.06); rightArm.add(phone);
  }

  function makeLeg(side) {
    const legGrp = new THREE.Group(); legGrp.position.set(side * 0.14, 1.02, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.09, 0.88, 14), pantsMat); thigh.position.y = -0.44; thigh.castShadow = false;
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), shoeMat); shoe.position.set(0, -0.92, -0.06);
    legGrp.add(thigh, shoe); return legGrp;
  }
  const lLeg = makeLeg(-1), rLeg = makeLeg(1);

  char.add(chest, shoulders, neck, head, eyeL, eyeR, leftArm, rightArm, lLeg, rLeg);
  char.scale.set(scale, scale, scale);
  return { group: char, lLeg, rLeg, leftArm, rightArm, shirtMat };
}

function addWall(x, y, z, w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z); m.castShadow = false; m.receiveShadow = false; scene.add(m);
  colliders.push({ minX: x - w/2, maxX: x + w/2, minZ: z - d/2, maxZ: z + d/2 });
}

function makeSign(txt, bg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const ctx = c.getContext('2d'); ctx.fillStyle = bg; ctx.fillRect(0,0,512,128);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(4,4,504,120);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 38px Arial'; ctx.textAlign = 'center'; ctx.fillText(txt, 256, 78);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
}

function addDoor(cx, cz, d, shop) {
  const piv = new THREE.Group(); piv.position.set(cx - 1.5, 0, cz + d/2);
  const mat = shop ? new THREE.MeshStandardMaterial({ color: 0x5dade2, transparent: true, opacity: 0.75 }) : new THREE.MeshStandardMaterial({ color: 0x6e2c00 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.4, 0.18), mat); m.position.set(1.5, 1.7, 0);
  piv.add(m); scene.add(piv);
  doors.push({ piv, x: cx, z: cz + d/2, open: false, ang: 0 });
}

function addVendor(x, z, col, lbl, price, heal) {
  const v = createGTACharacter({ shirtColor: col, pantsColor: 0x1e293b });
  v.group.position.set(x, 0, z); scene.add(v.group);
  vendors.push({ x, z, lbl, price, heal });
}
const ground = new THREE.Mesh(new THREE.PlaneGeometry(800, 800), new THREE.MeshStandardMaterial({ color: 0x3b5e2b, roughness: 0.85 }));
ground.rotation.x = -Math.PI/2; ground.receiveShadow = false; scene.add(ground);

const rCan = document.createElement('canvas'); rCan.width = 256; rCan.height = 256;
const rCtx = rCan.getContext('2d'); rCtx.fillStyle = '#2c3e50'; rCtx.fillRect(0,0,256,256);
rCtx.fillStyle = '#f1c40f'; rCtx.fillRect(124,0,8,110); rCtx.fillRect(124,145,8,110);
rCtx.fillStyle = '#d21034'; rCtx.fillRect(0,0,18,128); rCtx.fillRect(238,0,18,128);
rCtx.fillStyle = '#fff'; rCtx.fillRect(0,128,18,128); rCtx.fillRect(238,128,18,128);
const rTex = new THREE.CanvasTexture(rCan); rTex.wrapS = rTex.wrapT = THREE.RepeatWrapping; rTex.repeat.set(1, 40);
const rMat = new THREE.MeshStandardMaterial({ map: rTex });

const roadsZ = [-120, -45, 45, 130], roadsX = [-120, -45, -2, 65, 140];
roadsZ.forEach(p => { const r = new THREE.Mesh(new THREE.PlaneGeometry(18, 800), rMat); r.rotation.x = -Math.PI/2; r.position.set(p, 0.03, 0); scene.add(r); });
roadsX.forEach(p => { const r = new THREE.Mesh(new THREE.PlaneGeometry(800, 18), rMat); r.rotation.x = -Math.PI/2; r.position.set(0, 0.04, p); scene.add(r); });

const tTrunk = new THREE.MeshStandardMaterial({ color: 0x5d4037 }), tLeaf = new THREE.MeshStandardMaterial({ color: 0x1e8449, roughness: 0.6 });
for (let i = -140; i <= 140; i += 24) {
  if (roadsX.some(r => Math.abs(i - r) < 12)) continue;
  roadsZ.forEach(rz => {
    [-10, 10].forEach(off => {
      const tr = new THREE.Group();
      const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.4, 8), tTrunk); tk.position.y = 1.2;
      const cr = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.0, 12), tLeaf); cr.position.y = 3.2; cr.castShadow = false;
      tr.add(tk, cr); tr.position.set(rz + off, 0, i); scene.add(tr);
    });
  });
}

const hx = -20, hz = -22, hw = 20, hd = 16;
const hMat = new THREE.MeshStandardMaterial({ color: 0xfef9e7 });
const hFl = new THREE.Mesh(new THREE.PlaneGeometry(hw, hd), new THREE.MeshStandardMaterial({ color: 0xd7bde2 }));
hFl.rotation.x = -Math.PI/2; hFl.position.set(hx, 0.07, hz); scene.add(hFl);
addWall(hx, 2.5, hz - hd/2, hw, 5, 0.5, hMat);
addWall(hx - hw/2, 2.5, hz, 0.5, 5, hd, hMat);
addWall(hx + hw/2, 2.5, hz, 0.5, 5, hd, hMat);
const hs = (hw - 3.2)/2;
addWall(hx - hw/2 + hs/2, 2.5, hz + hd/2, hs, 5, 0.5, hMat);
addWall(hx + hw/2 - hs/2, 2.5, hz + hd/2, hs, 5, 0.5, hMat);
addWall(hx - 2, 2.5, hz - 3, 0.4, 5, 10, new THREE.MeshStandardMaterial({ color: 0xf5eef8 }));
const hRoof = new THREE.Mesh(new THREE.BoxGeometry(hw+0.4, 0.4, hd+0.4), hMat); hRoof.position.set(hx, 5.1, hz); scene.add(hRoof);
addDoor(hx, hz, hd, false);
const hSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), makeSign('🏠 منزلي الفاخر 🏠', '#006233'));
hSign.position.set(hx, 4.3, hz + hd/2 + 0.3); scene.add(hSign);
addWall(hx - 6.5, 0.45, hz - 4.5, 4.2, 0.9, 4.8, new THREE.MeshStandardMaterial({ color: 0x1f618d }));
addWall(hx + 5.5, 0.5, hz - 4, 6.5, 1.0, 1.6, new THREE.MeshStandardMaterial({ color: 0x6c3483 }));
addWall(hx + 4.5, 1.8, hz + 5.5, 4.2, 2.2, 0.3, new THREE.MeshStandardMaterial({ color: 0x111111 }));
const tvC = document.createElement('canvas'); tvC.width = 256; tvC.height = 128;
const tvCtx = tvC.getContext('2d'); const tvTex = new THREE.CanvasTexture(tvC);
const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.9), new THREE.MeshBasicMaterial({ map: tvTex }));
scr.position.set(hx + 4.5, 1.8, hz + 5.33); scr.rotation.y = Math.PI; scene.add(scr);
tvObj = { ctx: tvCtx, tex: tvTex, on: false, ch: 0 };
bMap.push({ x: hx, z: hz });

const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b4f72, metalness: 0.1, roughness: 0.1 });
const balcMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f7 });

function buildBlock(cx, cz, w, d, fls, col, type, lbl, bg) {
  const wMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5, metalness: 0.1 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: 0xd5d8dc }));
  fl.rotation.x = -Math.PI/2; fl.position.set(cx, 0.06, cz); scene.add(fl);
  addWall(cx, 2.25, cz - d/2, w, 4.5, 0.5, wMat);
  addWall(cx - w/2, 2.25, cz, 0.5, 4.5, d, wMat);
  addWall(cx + w/2, 2.25, cz, 0.5, 4.5, d, wMat);
  const sw = (w - 3.2)/2;
  addWall(cx - w/2 + sw/2, 2.25, cz + d/2, sw, 4.5, 0.5, wMat);
  addWall(cx + w/2 - sw/2, 2.25, cz + d/2, sw, 4.5, 0.5, wMat);
  addDoor(cx, cz, d, type !== 'apt');

  if (fls > 1) {
    const h = fls * 4.2;
    const up = new THREE.Mesh(new THREE.BoxGeometry(w, h - 4.5, d), wMat);
    up.position.set(cx, 4.5 + (h - 4.5)/2, cz); up.castShadow = false; scene.add(up);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), new THREE.MeshStandardMaterial({ color: 0x2c3e50 }));
    crown.position.set(cx, h + 0.35, cz); scene.add(crown);
    for (let f = 1; f < fls; f++) {
      const y = f * 4.2 + 2.0;
      [-w/3.4, w/3.4].forEach(ox => {
        const wF = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.16), glassMat); wF.position.set(cx + ox, y, cz + d/2 + 0.05);
        const bF = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.25, 1.0), balcMat); bF.position.set(cx + ox, y - 1.1, cz + d/2 + 0.5);
        const wB = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.16), glassMat); wB.position.set(cx + ox, y, cz - d/2 - 0.05);
        const bB = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.25, 1.0), balcMat); bB.position.set(cx + ox, y - 1.1, cz - d/2 - 0.5);
        scene.add(wF, bF, wB, bB);
      });
      [-d/3.4, d/3.4].forEach(oz => {
        const wR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.2), glassMat); wR.position.set(cx + w/2 + 0.05, y, cz + oz);
        const wL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.2), glassMat); wL.position.set(cx - w/2 - 0.05, y, cz + oz);
        scene.add(wR, wL);
      });
    }
  } else {
    const rf = new THREE.Mesh(new THREE.BoxGeometry(w+0.3, 0.4, d+0.3), wMat); rf.position.set(cx, 4.6, cz); scene.add(rf);
  }
  if (lbl) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(w - 1, 1.5), makeSign(lbl, bg));
    s.position.set(cx, 4.1, cz + d/2 + 0.3); scene.add(s);
  }
  if (type === 'pharm') { addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0x2ecc71 })); addVendor(cx, cz - 3.6, 0xffffff, 'دواء 💊', 150, 100); }
  else if (type === 'cafe') { addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0x6e472b })); addVendor(cx, cz - 3.6, 0xffffff, 'قهوة ☕', 50, 20); }
  else if (type === 'bake') { addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0xd35400 })); addVendor(cx, cz - 3.6, 0xfdfefe, 'كرواسون وخبز 🥐', 40, 25); }
  else if (type === 'karan') { addWall(cx, 0.6, cz - 2.5, 4.5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0xc0392b })); addVendor(cx, cz - 3.6, 0xd21034, 'كرانطيطا 🥪', 60, 40); }
  else if (type === 'cloth') {
    addWall(cx, 0.6, cz - 2.5, 7, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    addVendor(cx - 2.4, cz - 3.6, 0x006233, 'طقم لاكوست 🐊', 450, 20);
    addVendor(cx, cz - 3.6, 0x0284c7, 'صباط لاريني 👟', 350, 15);
    addVendor(cx + 2.4, cz - 3.6, 0xffffff, 'قبعة كاسكيت 🧢', 150, 10);
  }
  bMap.push({ x: cx, z: cz });
}

buildBlock(-28, 15, 11, 10, 1, 0xfef9e7, 'cafe', '☕ مقهى الحومة ☕', '#006233');
buildBlock(-15, 15, 10, 10, 1, 0xfadbd8, 'karan', '🥪 كركوطي كرانطيطا 🥪', '#d21034');
buildBlock(-2, 15, 11, 10, 1, 0xffffff, 'pharm', '➕ صيدلية 💊', '#27ae60');
buildBlock(11, 15, 11, 10, 1, 0xfdebd0, 'bake', '🥖 مخبزة وكرواسون 🥐', '#d35400');
buildBlock(24, 15, 11, 10, 1, 0xebf5fb, 'cloth', '👕 بوتيك ملابس 👕', '#2980b9');

const bCols = [0xfdfefe, 0xf5eef8, 0xebedef, 0xfdebd0];
let idx = 0;
for (let x = -140; x <= 140; x += 20) {
  for (let z = -140; z <= 140; z += 20) {
    if (roadsZ.some(r => Math.abs(x - r) < 15) || roadsX.some(r => Math.abs(z - r) < 15)) continue;
    if (Math.abs(x + 20) < 18 && Math.abs(z + 22) < 16) continue;
    if (z > 6 && z < 25 && x > -38 && x < 35) continue;
    if (x > 55 && z > 60) continue;
    if (Math.abs(x) < 22 && z < -65 && z > -110) continue;
    buildBlock(x, z, 12, 11, 6 + (idx % 7), bCols[idx % bCols.length], 'apt', '', '');
    idx++;
  }
}

const mosq = new THREE.Group();
const mHall = new THREE.Mesh(new THREE.BoxGeometry(26, 12, 26), new THREE.MeshStandardMaterial({ color: 0xfdfefe })); mHall.position.y = 6;
const mDome = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshStandardMaterial({ color: 0x006233 })); mDome.position.y = 12;
const mMin = new THREE.Mesh(new THREE.BoxGeometry(4.5, 45, 4.5), new THREE.MeshStandardMaterial({ color: 0xfdfefe })); mMin.position.set(15, 22.5, 8);
mosq.add(mHall, mDome, mMin); mosq.position.set(0, 0, -90); scene.add(mosq);

const sx = 95, sz = 95;
const pitch = new THREE.Mesh(new THREE.PlaneGeometry(46, 32), new THREE.MeshStandardMaterial({ color: 0x27ae60 }));
pitch.rotation.x = -Math.PI/2; pitch.position.set(sx, 0.06, sz); scene.add(pitch);
addWall(sx, 2, sz - 19, 50, 4, 4, new THREE.MeshStandardMaterial({ color: 0x7f8c8d }));
addWall(sx, 2, sz + 19, 50, 4, 4, new THREE.MeshStandardMaterial({ color: 0x7f8c8d }));
for (let i = 0; i < 40; i++) {
  const fan = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), new THREE.MeshStandardMaterial({ color: [0x006233, 0xffffff, 0xd21034][i % 3] }));
  fan.position.set(sx - 18 + (i % 20) * 1.8, 4.7, sz + (i < 20 ? -18.5 : 18.5)); scene.add(fan);
  crowd.push({ m: fan, y: 4.7, ph: i * 0.5 });
}
const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
ball.position.set(sx, 0.35, sz); scene.add(ball);
for (let k = 0; k < 10; k++) {
  const kd = createGTACharacter({ shirtColor: k < 5 ? 0x006233 : 0xffffff, pantsColor: 0x111111, scale: 0.65 });
  kd.group.position.set(sx + (Math.random()-0.5)*25, 0.06, sz + (Math.random()-0.5)*18);
  scene.add(kd.group); kids.push(kd.group);
}

function makeCar(type, col) {
  const c = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.65, 4.5), new THREE.MeshStandardMaterial({ color: type === 'taxi' ? 0xf1c40f : col, metalness: 0.1, roughness: 0.2 }));
  body.position.y = 0.7; body.castShadow = false;
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.6, 2.2), new THREE.MeshStandardMaterial({ color: 0x111111 })); cab.position.set(0, 1.3, -0.1);
  const hl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffcc })); hl.position.set(0, 0.75, -2.26);
  const tl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.18, 0.1), new THREE.MeshBasicMaterial({ color: 0xff1111 })); tl.position.set(0, 0.75, 2.26);
  carLights.push(hl, tl); c.add(body, cab, hl, tl);
  if (type === 'police') {
    const sr = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x0088ff })); sr.position.set(0, 1.65, -0.1); c.add(sr);
  }
  const wGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 16), wMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
  [[-1.12,1.4],[1.12,1.4],[-1.12,-1.4],[1.12,-1.4]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wGeo, wMat); w.rotation.z = Math.PI/2; w.position.set(wx, 0.42, wz); c.add(w);
  });
  return c;
}

for (let i = 0; i < 24; i++) {
  const type = i % 5 === 0 ? 'police' : (i % 6 === 0 ? 'taxi' : (i % 4 === 0 ? 'sport' : 'city'));
  const car = makeCar(type, [0xffffff, 0xc0392b, 0x2980b9, 0x2c3e50][i % 4]);
  const isZ = i % 2 === 0, lane = isZ ? roadsZ[i % roadsZ.length] : roadsX[i % roadsX.length], dir = i % 4 < 2 ? 1 : -1;
  if (isZ) { car.position.set(lane + dir * 3.8, 0, -150 + i * 13); car.rotation.y = dir === 1 ? Math.PI : 0; }
  else { car.position.set(-150 + i * 13, 0, lane + dir * 3.8); car.rotation.y = dir === 1 ? -Math.PI/2 : Math.PI/2; }
  scene.add(car);
  cars.push({ m: car, isZ, dir, ai: type === 'sport' ? 0.38 : 0.25, max: type === 'sport' ? 1.5 : 0.95, type, park: false });
}
const myCar = makeCar('sport', 0xe74c3c); myCar.position.set(-12, 0, -8); scene.add(myCar);
cars.push({ m: myCar, isZ: true, dir: 1, ai: 0, max: 1.55, type: 'sport', park: true });

for (let i = 0; i < 30; i++) {
  const isCop = i < 6, isFem = !isCop && i % 2 === 0;
  const npc = createGTACharacter({
    shirtColor: isFem ? [0xe84393, 0x9b59b6, 0xe74c3c, 0xf39c12][i % 4] : [0x2c3e50, 0x16a085, 0xd35400][i % 3],
    pantsColor: isFem ? 0x1e293b : 0x334155, isFemale: isFem, isCop: isCop
  });
  npc.group.position.set(-130 + i * 8, 0.05, roadsX[i % roadsX.length] + (i % 2 === 0 ? -8.2 : 8.2));
  scene.add(npc.group);
  peds.push({ m: npc.group, lLeg: npc.lLeg, rLeg: npc.rLeg, dir: i % 2 === 0 ? 1 : -1 });
}


const pObj = createGTACharacter({ shirtColor: 0xffffff, pantsColor: 0x1d4ed8, skinColor: 0xb97a57, hasPhone: true });
const player = pObj.group, lLeg = pObj.lLeg, rLeg = pObj.rLeg;

// قبعة (Casquette Lacoste)
const capGroup = new THREE.Group();
const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.245, 16, 16, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshStandardMaterial({ color: 0x006233 }));
capDome.position.y = 2.09;
const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.2), new THREE.MeshStandardMaterial({ color: 0x006233 }));
capVisor.position.set(0, 2.09, -0.22);
capGroup.add(capDome, capVisor);
capGroup.visible = false;
player.add(capGroup);

// شعار تمساح لاكوست الأخضر على الصدر + خطوط الأكمام
const croc = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.04), new THREE.MeshBasicMaterial({ color: 0x16a34a }));
croc.position.set(-0.14, 1.52, -0.28);
croc.visible = false;
player.add(croc);

// صباط لاريني (Baskets Requin / TN باللون الأسود والأزرق/الأبيض)
const shoeL = lLeg.children[1], shoeR = rLeg.children[1];
player.position.set(-20, 0, -10); scene.add(player);

function hit(nx, nz, r = 0.5) {
  for (const d of doors) if (!d.open && Math.abs(nx - d.x) < 1.55 + r && Math.abs(nz - d.z) < 0.35 + r) return true;
  for (const c of colliders) if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) return true;
  return false;
}


let isSprinting = false, superSpeed = false, moonJump = false;
const sprintBtn = document.getElementById('sprint-btn');
if (sprintBtn) {
  sprintBtn.addEventListener('touchstart', e => {
    e.preventDefault();
    isSprinting = !isSprinting;
    sprintBtn.style.border = isSprinting ? '3px solid #facc15' : '2px solid rgba(255,255,255,0.9)';
  });
}

// تفعيل الأسرار الجميلة من الهاتف
document.querySelectorAll('.cbtn').forEach(btn => {
  btn.addEventListener('touchstart', e => {
    e.preventDefault();
    const c = btn.dataset.c;
    if (c === 'flouss') {
      money += 1000000;
      document.getElementById('money').innerText = money + ' DA';
      playBuySound();
    } else if (c === 'moon') {
      moonJump = !moonJump;
      btn.style.opacity = moonJump ? '0.7' : '1';
      playJumpSound();
    } else if (c === 'turbo') {
      superSpeed = !superSpeed;
      btn.style.opacity = superSpeed ? '0.7' : '1';
      playBuySound();
    } else if (c === 'time') {
      mins = (mins + 720) % 1440; // تبديل فوري بين الليل والنهار
    } else if (c === 'gold') {
      const goldCar = makeCar('sport', 0xfacc15);
      goldCar.position.set(player.position.x + 3.5, 0, player.position.z);
      scene.add(goldCar);
      cars.push({ m: goldCar, isZ: true, dir: 1, ai: 0, max: 2.2, type: 'sport', park: true });
      playBuySound();
    }
    phUI.style.display = 'none';
  });
});

const keys = { up: false, down: false, left: false, right: false };
let vy = 0, gnd = true, drv = null, nearCar = null, spd = 0, yaw = 0, tx = 0, money = 2500, hp = 100, nearV = null, nearD = null, mins = 600, targetFPS = 60, lastT = 0;

document.addEventListener('touchstart', e => { if (e.target.tagName !== 'BUTTON' && !e.target.classList.contains('btn')) { tx = e.touches[0].clientX; touchStartY = e.touches[0].clientY; } });
document.addEventListener('touchmove', e => { if (e.target.tagName !== 'BUTTON' && !e.target.classList.contains('btn')) { yaw -= (e.touches[0].clientX - tx) * 0.009;
    if (!drv) player.rotation.y = yaw; camPitch = Math.max(0.05, Math.min(1.1, camPitch + (e.touches[0].clientY - touchStartY) * 0.005)); tx = e.touches[0].clientX; touchStartY = e.touches[0].clientY; } });
['up','down','left','right'].forEach(k => {
  const el = document.getElementById(k);
  el.addEventListener('touchstart', e => { e.preventDefault(); keys[k] = true; });
  el.addEventListener('touchend', e => { e.preventDefault(); keys[k] = false; });
});
document.getElementById('jump').addEventListener('touchstart', e => { e.preventDefault(); if (!drv && gnd) { vy = moonJump ? 0.58 : 0.28; gnd = false; playJumpSound(); } });

const setUI = document.getElementById('set-ui');
if (document.getElementById('set-btn')) {
  document.getElementById('set-btn').addEventListener('touchstart', e => { e.preventDefault(); setUI.style.display = setUI.style.display === 'block' ? 'none' : 'block'; });
  document.getElementById('cls-set').addEventListener('touchstart', e => { e.preventDefault(); setUI.style.display = 'none'; });
  document.querySelectorAll('.qbtn').forEach(b => b.addEventListener('touchstart', e => {
    e.preventDefault(); const q = b.dataset.q;
    renderer.setPixelRatio(q === 'low' ? 1 : (window.devicePixelRatio || 2));
    renderer.shadowMap.enabled = q !== 'low';
    scene.fog.density = q === 'ultra' ? 0.002 : 0.0035;
  }));
  document.querySelectorAll('.fbtn').forEach(b => b.addEventListener('touchstart', e => { e.preventDefault(); targetFPS = parseInt(b.dataset.f); }));
}

const phUI = document.getElementById('phone-ui');
document.getElementById('ph-btn').addEventListener('touchstart', e => { e.preventDefault(); phUI.style.display = phUI.style.display === 'block' ? 'none' : 'block'; });
document.getElementById('cls-ph').addEventListener('touchstart', e => { e.preventDefault(); phUI.style.display = 'none'; });
document.getElementById('tp-home').addEventListener('touchstart', e => { e.preventDefault(); drv = null; player.visible = true; player.position.set(-20, 0, -22); phUI.style.display = 'none'; });
document.getElementById('tp-stad').addEventListener('touchstart', e => { e.preventDefault(); drv = null; player.visible = true; player.position.set(95, 0, 75); phUI.style.display = 'none'; });
document.getElementById('tp-mosq').addEventListener('touchstart', e => { e.preventDefault(); drv = null; player.visible = true; player.position.set(0, 0, -70); phUI.style.display = 'none'; });
document.getElementById('call-car').addEventListener('touchstart', e => { e.preventDefault(); myCar.position.set(player.position.x + 3.5, 0, player.position.z); phUI.style.display = 'none'; });

const tvBtn = document.getElementById('tv-btn'), chBtn = document.getElementById('ch-btn'), slpBtn = document.getElementById('slp-btn');
tvBtn.addEventListener('touchstart', e => { e.preventDefault(); tvObj.on = !tvObj.on; });
chBtn.addEventListener('touchstart', e => { e.preventDefault(); tvObj.ch = (tvObj.ch + 1) % 3; });
slpBtn.addEventListener('touchstart', e => { e.preventDefault(); mins = 420; hp = 100; document.getElementById('hp-fill').style.width = '100%'; tvObj.on = false; });

const buyBtn = document.getElementById('buy-btn');
buyBtn.addEventListener('touchstart', e => {
  e.preventDefault();
  if (nearV && money >= nearV.price) {
    money -= nearV.price; playBuySound(); hp = Math.min(100, hp + nearV.heal);
    document.getElementById('money').innerText = money + ' DA';
    document.getElementById('hp-fill').style.width = hp + '%';
    if (nearV.lbl.includes('لاكوست')) {
      pObj.shirtMat.color.setHex(0xffffff);
      pObj.group.children[1].material.color.setHex(0xffffff);
      croc.visible = true;
    } else if (nearV.lbl.includes('لاريني')) {
      shoeL.material.color.setHex(0x0ea5e9);
      shoeR.material.color.setHex(0x0ea5e9);
      shoeL.scale.set(1.15, 1.2, 1.15);
      shoeR.scale.set(1.15, 1.2, 1.15);
    } else if (nearV.lbl.includes('قبعة')) {
      capGroup.visible = true;
    }
  }
});

const doorBtn = document.getElementById('door-btn');
doorBtn.addEventListener('touchstart', e => { e.preventDefault(); if (nearD) { nearD.open = !nearD.open; nearD.ang = nearD.open ? -Math.PI/2 : 0; } });

const carBtn = document.getElementById('car-btn');
carBtn.addEventListener('touchstart', e => {
  e.preventDefault();
  if (drv) { player.position.set(drv.m.position.x + 2.5, 0, drv.m.position.z); drv.park = true; drv = null; player.visible = true; spd = 0; }
  else if (nearCar) { drv = nearCar; player.visible = false; spd = 0; }
});

const mCtx = document.getElementById('minimap').getContext('2d');
function drawMap(t) {
  mCtx.clearRect(0,0,95,95); mCtx.save(); mCtx.translate(47.5,47.5); mCtx.rotate(yaw);
  mCtx.fillStyle = '#475569';
  roadsZ.forEach(p => mCtx.fillRect(p - t.position.x - 4, -200, 8, 400));
  roadsX.forEach(p => mCtx.fillRect(-200, p - t.position.z - 4, 400, 8));
  mCtx.fillStyle = '#94a3b8'; bMap.forEach(b => mCtx.fillRect(b.x - t.position.x - 4, b.z - t.position.z - 4, 8, 8));
  mCtx.fillStyle = '#22c55e'; mCtx.fillRect(95 - t.position.x - 10, 95 - t.position.z - 7, 20, 14);
  mCtx.restore();
  mCtx.fillStyle = '#fff'; mCtx.beginPath(); mCtx.moveTo(47.5, 42); mCtx.lineTo(44, 51); mCtx.lineTo(51, 51); mCtx.fill();
}

let t = 0;
function loop(now) {
  requestAnimationFrame(loop);
  if (now && now - lastT < (1000 / targetFPS) - 1) return;
  lastT = now || 0;
  t += 0.12; mins = (mins + 0.05) % 1440;
  const h = Math.floor(mins / 60), m = Math.floor(mins % 60), night = h >= 19 || h < 6;
  document.getElementById('clock').innerText = '🕒 ' + String(h).padStart(2,'0') + ':' + String(m).padStart(2,'0') + (night ? ' 🌙' : ' ☀️');

  if (night) { scene.background.setHex(0x060b14); scene.fog.color.setHex(0x060b14); sun.intensity = 0.08; hemi.intensity = 0.15; carLights.forEach(l => l.visible = false); }
  else { scene.background.setHex(0x38bdf8); scene.fog.color.setHex(0x7dd3fc); sun.intensity = 1.8; hemi.intensity = 0.9; carLights.forEach(l => l.visible = true); }

  if (tvObj) {
    const ctx = tvObj.ctx;
    if (tvObj.on) {
      ctx.fillStyle = '#006233'; ctx.fillRect(0,0,256,128); ctx.fillStyle = '#fff'; ctx.fillRect(128,0,128,128);
      ctx.fillStyle = '#d21034'; ctx.font = 'bold 24px Arial'; ctx.textAlign = 'center';
      ctx.fillText(['⚽ مباراة الخضر 🇩🇿', '📰 أخبار الجزائر', '🎬 كوميديا جزائرية'][tvObj.ch], 128, 60);
    } else { ctx.fillStyle = '#080808'; ctx.fillRect(0,0,256,128); }
    tvObj.tex.needsUpdate = true;
  }

  
  // حركة السحاب والعصافير وزقزقتها نهاراً
  clouds.forEach(c => { c.position.x += 0.04; if (c.position.x > 250) c.position.x = -250; });
  birds.forEach((b, idx) => {
    b.group.visible = !night;
    b.angle += b.speed;
    const nx = b.cx + Math.cos(b.angle) * b.radius;
    const nz = b.cz + Math.sin(b.angle) * b.radius;
    b.group.rotation.y = Math.atan2(nx - b.group.position.x, nz - b.group.position.z);
    b.group.position.x = nx; b.group.position.z = nz;
    b.wingL.rotation.z = Math.sin(t * 2.5 + idx) * 0.6;
    b.wingR.rotation.z = -Math.sin(t * 2.5 + idx) * 0.6;
  });
  if (!night && Math.random() < 0.004) playBirdChirp();

  const obj = drv ? drv.m : player;
  cars.forEach(v => {
    if (v === drv || v.park || v.m.position.distanceTo(obj.position) < 6.5) return;
    if (v.isZ) { v.m.position.z += v.dir * v.ai; if (Math.abs(v.m.position.z) > 180) v.m.position.z *= -1; }
    else { v.m.position.x += v.dir * v.ai; if (Math.abs(v.m.position.x) > 180) v.m.position.x *= -1; }
  });
  peds.forEach((p, idx) => {
    p.m.position.x += p.dir * 0.045;
    p.m.rotation.y = p.dir > 0 ? -Math.PI/2 : Math.PI/2;
    p.lLeg.rotation.x = Math.sin(t*1.5 + idx)*0.5; p.rLeg.rotation.x = -Math.sin(t*1.5 + idx)*0.5;
    if (Math.abs(p.m.position.x) > 160) p.dir *= -1;
  });
  doors.forEach(d => { d.piv.rotation.y += (d.ang - d.piv.rotation.y) * 0.15; });
  crowd.forEach(c => { c.m.position.y = c.y + Math.abs(Math.sin(t + c.ph)) * 0.35; });
  ball.position.x = 95 + Math.sin(t * 0.5) * 16; ball.position.z = 95 + Math.cos(t * 0.35) * 9;
  kids.forEach((k, i) => {
    k.position.x += (ball.position.x + Math.cos(i + t * 0.4) * 3 - k.position.x) * 0.04;
    k.position.z += (ball.position.z + Math.sin(i + t * 0.4) * 3 - k.position.z) * 0.04;
  });

  if (!drv) {
    let mx = 0, mz = 0;
    if (keys.up) mz -= 1; if (keys.down) mz += 1; if (keys.left) mx -= 1; if (keys.right) mx += 1;
    if (mx !== 0 || mz !== 0) {
      const a = Math.atan2(mx, mz) + yaw; player.rotation.y = a;
      const moveSpd = (superSpeed ? 0.55 : (isSprinting ? 0.36 : 0.22));
      const nx = player.position.x + Math.sin(a) * moveSpd, nz = player.position.z + Math.cos(a) * moveSpd;
      if (!hit(nx, player.position.z)) player.position.x = nx;
      if (!hit(player.position.x, nz)) player.position.z = nz;
      if (Math.sin(t * 1.6) > 0.95) playStep();
      lLeg.rotation.x = Math.sin(t * 1.6) * 0.6; rLeg.rotation.x = -Math.sin(t * 1.6) * 0.6;
    } else { lLeg.rotation.x = 0; rLeg.rotation.x = 0; }
    player.position.y += vy; if (player.position.y > 0) vy -= 0.016; else { player.position.y = 0; vy = 0; gnd = true; }

    nearV = vendors.find(v => Math.hypot(player.position.x - v.x, player.position.z - v.z) < 3.2);
    buyBtn.style.display = nearV ? 'block' : 'none';
    if (nearV) buyBtn.innerText = '🛒 ' + nearV.lbl + ' (' + nearV.price + ' DA)';

    nearD = doors.find(d => Math.hypot(player.position.x - d.x, player.position.z - d.z) < 3.5);
    doorBtn.style.display = nearD ? 'block' : 'none';

    const nTV = Math.hypot(player.position.x - (-15.5), player.position.z - (-17.5)) < 4.2;
    const nBed = Math.hypot(player.position.x - (-26.5), player.position.z - (-26.5)) < 4.5;
    tvBtn.style.display = nTV ? 'block' : 'none';
    chBtn.style.display = (nTV && tvObj.on) ? 'block' : 'none';
    slpBtn.style.display = nBed ? 'block' : 'none';

    nearCar = cars.find(v => player.position.distanceTo(v.m.position) < 5.2);
    carBtn.style.display = nearCar ? 'block' : 'none';
  } else {
    buyBtn.style.display = 'none'; doorBtn.style.display = 'none'; tvBtn.style.display = 'none'; slpBtn.style.display = 'none'; chBtn.style.display = 'none';
    const acc = drv.type === 'sport' ? 0.045 : 0.025;
    if (keys.up) spd = Math.min(spd + acc, drv.max);
    else if (keys.down) spd = Math.max(spd - acc, -0.45);
    else spd *= 0.96;
    if (Math.abs(spd) > 0.02) {
      const d = spd > 0 ? 1 : -1;
      if (keys.left) drv.m.rotation.y += 0.045 * d;
      if (keys.right) drv.m.rotation.y -= 0.045 * d;
    }
    const nx = drv.m.position.x - Math.sin(drv.m.rotation.y) * spd, nz = drv.m.position.z - Math.cos(drv.m.rotation.y) * spd;
    if (!hit(nx, nz, 1.5)) { drv.m.position.x = nx; drv.m.position.z = nz; } else spd = -spd * 0.4;
    playEngineSound(spd); yaw = drv.m.rotation.y; carBtn.style.display = 'block';
  }

  const modeDist = [4.6, 2.8, 8.5][camMode];
  const dst = drv ? 10.5 : modeDist;
  const hgt = drv ? 4.2 : (1.75 + Math.sin(camPitch) * dst);
  const shoulderOffset = drv ? 0 : 0.65; // إزاحة الكتف مثل فري فاير
  const camX = obj.position.x + Math.sin(yaw)*dst + Math.cos(yaw)*shoulderOffset;
  const camZ = obj.position.z + Math.cos(yaw)*dst - Math.sin(yaw)*shoulderOffset;
  camera.position.lerp(new THREE.Vector3(camX, obj.position.y + hgt, camZ), 0.22);
  camera.lookAt(obj.position.x - Math.sin(yaw)*4 + Math.cos(yaw)*shoulderOffset, obj.position.y + 1.65 - camPitch*1.5, obj.position.z - Math.cos(yaw)*4 - Math.sin(yaw)*shoulderOffset);
  drawMap(obj); renderer.render(scene, camera);
}
loop();
