import * as THREE from 'three';
import { buildWorld } from './world.js';
import { spawnTrafficAndPedestrians } from './entities.js';
import { enhanceVisuals } from './graphics.js';

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xaed6f1, 0.0032);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 450);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
document.body.appendChild(renderer.domElement);

const { skyMat, clouds } = enhanceVisuals(scene, renderer);

const hemiLight = new THREE.HemisphereLight(0xaed6f1, 0x3b4d2b, 0.9);
scene.add(hemiLight);

const sun = new THREE.DirectionalLight(0xfff5e4, 1.8);
sun.position.set(90, 140, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 10; sun.shadow.camera.far = 350;
const d = 140;
sun.shadow.camera.left = -d; sun.shadow.camera.right = d;
sun.shadow.camera.top = d; sun.shadow.camera.bottom = -d;
sun.shadow.bias = -0.0005;
scene.add(sun);

const { colliders, vendors, buildingsMap, crowd, doors, homeTVScreen } = buildWorld(scene);
const { allVehicles, pedestrians, kids, ball } = spawnTrafficAndPedestrians(scene);

const carLights = [];
allVehicles.forEach(v => {
  v.mesh.traverse(child => {
    if (child.isMesh && child.material && child.material.isMeshBasicMaterial) carLights.push(child);
  });
});

function checkCollision(nx, nz, r = 0.5) {
  for (const d of doors) {
    if (!d.isOpen && Math.abs(nx - d.x) < 1.55 + r && Math.abs(nz - d.z) < 0.35 + r) return true;
  }
  for (const c of colliders) {
    if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) return true;
  }
  return false;
}

// الشخصية بأطراف متحركة واقعية + هاتف
const player = new THREE.Group();
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.44), new THREE.MeshStandardMaterial({ color: 0x006233, roughness: 0.5 }));
torso.position.y = 1.38; torso.castShadow = true;

const legGeo = new THREE.BoxGeometry(0.32, 0.85, 0.36);
const legMat = new THREE.MeshStandardMaterial({ color: 0x1b2631, roughness: 0.7 });
const leftLeg = new THREE.Mesh(legGeo, legMat); leftLeg.position.set(-0.22, 0.42, 0); leftLeg.castShadow = true;
const rightLeg = new THREE.Mesh(legGeo, legMat); rightLeg.position.set(0.22, 0.42, 0); rightLeg.castShadow = true;

const armGeo = new THREE.BoxGeometry(0.24, 0.75, 0.24);
const skinMat = new THREE.MeshStandardMaterial({ color: 0xdca577, roughness: 0.6 });
const leftArm = new THREE.Mesh(armGeo, skinMat); leftArm.position.set(-0.55, 1.4, 0); leftArm.castShadow = true;
const rightArm = new THREE.Mesh(armGeo, skinMat); rightArm.position.set(0.55, 1.45, -0.22); rightArm.rotation.x = Math.PI / 3;

const head = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), skinMat);
head.position.y = 2.22; head.castShadow = true;

const phoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.34), new THREE.MeshBasicMaterial({ color: 0x00ffff }));
phoneMesh.position.set(0.55, 1.62, -0.52);

player.add(torso, leftLeg, rightLeg, leftArm, rightArm, head, phoneMesh);
player.position.set(-20, 0, -10);
scene.add(player);

const keys = { up: false, down: false, left: false, right: false };
let vy = 0, isGrounded = true, drivenVehicle = null, nearestVehicle = null, carSpeed = 0;
let camYaw = 0, touchStartX = 0, money = 2500, health = 100, nearVendor = null, nearDoor = null;
let gameMinutes = 10 * 60;

document.addEventListener('touchstart', (e) => {
  if (e.target.tagName !== 'BUTTON' && !e.target.classList.contains('btn')) touchStartX = e.touches[0].clientX;
});
document.addEventListener('touchmove', (e) => {
  if (e.target.tagName !== 'BUTTON' && !e.target.classList.contains('btn')) {
    camYaw -= (e.touches[0].clientX - touchStartX) * 0.008; touchStartX = e.touches[0].clientX;
  }
});

['up','down','left','right'].forEach(k => {
  const el = document.getElementById(k);
  el.addEventListener('touchstart', (e) => { e.preventDefault(); keys[k] = true; });
  el.addEventListener('touchend', (e) => { e.preventDefault(); keys[k] = false; });
});

document.getElementById('jump').addEventListener('touchstart', (e) => {
  e.preventDefault(); if (!drivenVehicle && isGrounded) { vy = 0.28; isGrounded = false; }
});
const phoneUI = document.getElementById('phone-ui');
document.getElementById('phone-btn').addEventListener('touchstart', (e) => {
  e.preventDefault(); phoneUI.style.display = phoneUI.style.display === 'block' ? 'none' : 'block';
});
document.getElementById('close-phone').addEventListener('touchstart', (e) => { e.preventDefault(); phoneUI.style.display = 'none'; });
document.getElementById('tp-home').addEventListener('touchstart', (e) => {
  e.preventDefault(); drivenVehicle = null; player.visible = true; player.position.set(-20, 0, -20); phoneUI.style.display = 'none';
});
document.getElementById('tp-stadium').addEventListener('touchstart', (e) => {
  e.preventDefault(); drivenVehicle = null; player.visible = true; player.position.set(95, 0, 75); phoneUI.style.display = 'none';
});
document.getElementById('call-car').addEventListener('touchstart', (e) => {
  e.preventDefault();
  const sportCar = allVehicles.find(v => v.type === 'sport');
  if (sportCar) { sportCar.isParked = true; sportCar.mesh.position.set(player.position.x + 3.5, 0, player.position.z); }
  phoneUI.style.display = 'none';
});

const tvBtn = document.getElementById('tv-btn');
const sleepBtn = document.getElementById('sleep-btn');
const chBtn = document.getElementById('ch-btn');
chBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (homeTVScreen) homeTVScreen.channel = (homeTVScreen.channel + 1) % 3;
});
tvBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (homeTVScreen) {
    homeTVScreen.isOn = !homeTVScreen.isOn;
    tvBtn.innerText = homeTVScreen.isOn ? '📺 إطفاء التلفاز' : '📺 مشاهدة التلفاز';
  }
});
sleepBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  gameMinutes = 7 * 60; health = 100;
  document.getElementById('health-fill').style.width = '100%';
  if (homeTVScreen) homeTVScreen.isOn = false;
  document.body.style.opacity = '0.1';
  setTimeout(() => { document.body.style.opacity = '1'; }, 600);
});

const buyBtn = document.getElementById('buy-btn');
buyBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (nearVendor && money >= nearVendor.price) {
    money -= nearVendor.price; health = Math.min(100, health + nearVendor.heal);
    document.getElementById('money').innerText = String(money).padStart(8, '0') + ' DA';
    document.getElementById('health-fill').style.width = health + '%';
    if (nearVendor.itemLabel.includes('لباس')) torso.material.color.setHex(0xffffff);
  }
});

const doorBtn = document.getElementById('door-btn');
doorBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (nearDoor) { nearDoor.isOpen = !nearDoor.isOpen; nearDoor.targetAngle = nearDoor.isOpen ? -Math.PI / 2 : 0; }
});

const carBtn = document.getElementById('car-btn');
carBtn.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (drivenVehicle) {
    player.position.set(drivenVehicle.mesh.position.x + 2.5, 0, drivenVehicle.mesh.position.z);
    drivenVehicle.isParked = true; drivenVehicle = null; player.visible = true; carSpeed = 0;
  } else if (nearestVehicle) {
    drivenVehicle = nearestVehicle; player.visible = false; carSpeed = 0;
  }
});

const mapCtx = document.getElementById('minimap').getContext('2d');
function drawMinimap(target) {
  mapCtx.clearRect(0, 0, 100, 100); mapCtx.save(); mapCtx.translate(50, 50); mapCtx.rotate(camYaw);
  mapCtx.fillStyle = '#444';
  [-120, -40, 40, 120].forEach(p => {
    mapCtx.fillRect(-200, p - target.position.z - 4, 400, 8);
    mapCtx.fillRect(p - target.position.x - 4, -200, 8, 400);
  });
  mapCtx.fillStyle = '#7f8c8d';
  buildingsMap.forEach(b => mapCtx.fillRect(b.x - target.position.x - 4, b.z - target.position.z - 4, 8, 8));
  mapCtx.fillStyle = '#2ecc71'; mapCtx.fillRect(85 - target.position.x - 10, 85 - target.position.z - 7, 20, 14);
  mapCtx.restore();
  mapCtx.fillStyle = '#fff'; mapCtx.beginPath(); mapCtx.moveTo(50, 44); mapCtx.lineTo(46, 54); mapCtx.lineTo(54, 54); mapCtx.fill();
}

let t = 0;
function animate() {
  requestAnimationFrame(animate);
  t += 0.12;
  gameMinutes = (gameMinutes + 0.06) % 1440;
  const hrs = Math.floor(gameMinutes / 60);
  const mins = Math.floor(gameMinutes % 60);
  const isNight = (hrs >= 19 || hrs < 6);
  const isSunset = (hrs >= 17 && hrs < 19) || (hrs >= 6 && hrs < 8);

  document.getElementById('clock').innerText = `🕒 ${String(hrs).padStart(2,'0')}:${String(mins).padStart(2,'0')} ${isNight ? '🌙' : '☀️'}`;

  if (isNight) {
    skyMat.uniforms.topColor.value.setHex(0x02050a);
    skyMat.uniforms.bottomColor.value.setHex(0x0b1628);
    scene.fog.color.setHex(0x060b14);
    sun.intensity = 0.08; hemiLight.intensity = 0.16;
    carLights.forEach(l => l.visible = false);
  } else if (isSunset) {
    skyMat.uniforms.topColor.value.setHex(0x4a235a);
    skyMat.uniforms.bottomColor.value.setHex(0xe67e22);
    scene.fog.color.setHex(0xd35400);
    sun.intensity = 0.85; hemiLight.intensity = 0.5;
    carLights.forEach(l => l.visible = true);
  } else {
    skyMat.uniforms.topColor.value.setHex(0x1a5276);
    skyMat.uniforms.bottomColor.value.setHex(0xaed6f1);
    scene.fog.color.setHex(0xaed6f1);
    sun.intensity = 1.8; hemiLight.intensity = 0.9;
    carLights.forEach(l => l.visible = true);
  }

  // حركة السحب في السماء
  clouds.forEach(c => {
    c.position.x += 0.04;
    if (c.position.x > 240) c.position.x = -240;
  });

  if (homeTVScreen) {
    if (homeTVScreen.isOn) {
      const ctx = homeTVScreen.ctx;
      ctx.fillStyle = '#006233'; ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(128, 0, 128, 128);
      ctx.fillStyle = '#d21034'; ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center';
      const programs = ['⚽ مباراة الخضر مباشر 🇩🇿', '📰 نشرة أخبار الثامنة', '🎬 مسلسل جزائري كوميدي'];
      ctx.fillText(programs[homeTVScreen.channel], 128, 55);
      ctx.fillStyle = '#f1c40f'; ctx.fillRect((t * 30) % 256, 95, 45, 16);
      homeTVScreen.tex.needsUpdate = true;
    } else {
      homeTVScreen.ctx.fillStyle = '#080808'; homeTVScreen.ctx.fillRect(0, 0, 256, 128);
      homeTVScreen.tex.needsUpdate = true;
    }
  }

  const obj = drivenVehicle ? drivenVehicle.mesh : player;

  allVehicles.forEach(v => {
    if (v === drivenVehicle || v.isParked) return;
    if (v.mesh.position.distanceTo(obj.position) < 6.5) return;
    if (v.isAxisZ) {
      v.mesh.position.z += v.dir * v.aiSpeed;
      if (v.mesh.position.z > 180) v.mesh.position.z = -180;
      if (v.mesh.position.z < -180) v.mesh.position.z = 180;
    } else {
      v.mesh.position.x += v.dir * v.aiSpeed;
      if (v.mesh.position.x > 180) v.mesh.position.x = -180;
      if (v.mesh.position.x < -180) v.mesh.position.x = 180;
    }
  });

  pedestrians.forEach(p => {
    if (p.isZ) { p.mesh.position.z += p.dir * p.speed; if (Math.abs(p.mesh.position.z) > 160) p.dir *= -1; }
    else { p.mesh.position.x += p.dir * p.speed; if (Math.abs(p.mesh.position.x) > 160) p.dir *= -1; }
  });

  doors.forEach(d => { d.pivot.rotation.y += (d.targetAngle - d.pivot.rotation.y) * 0.15; });
  // مباراة الأطفال في الملعب (x=95, z=95)
  ball.position.x = 95 + Math.sin(t * 0.5) * 16;
  ball.position.z = 95 + Math.cos(t * 0.35) * 9;
  ball.rotation.z -= 0.1;
  kids.forEach((k, idx) => {
    const targetX = ball.position.x + Math.cos(idx + t * 0.4) * 3;
    const targetZ = ball.position.z + Math.sin(idx + t * 0.4) * 3;
    k.mesh.position.x += (targetX - k.mesh.position.x) * 0.04;
    k.mesh.position.z += (targetZ - k.mesh.position.z) * 0.04;
    k.mesh.position.y = 0.06 + Math.abs(Math.sin(t * 2 + idx)) * 0.15;
  });
  crowd.forEach(c => { c.mesh.position.y = c.baseY + Math.abs(Math.sin(t + c.phase)) * 0.35; });

  if (!drivenVehicle) {
    let mx = 0, mz = 0;
    if (keys.up) mz -= 1; if (keys.down) mz += 1; if (keys.left) mx -= 1; if (keys.right) mx += 1;
    if (mx !== 0 || mz !== 0) {
      const a = Math.atan2(mx, mz) + camYaw;
      player.rotation.y = a;
      const nx = player.position.x + Math.sin(a) * 0.22;
      const nz = player.position.z + Math.cos(a) * 0.22;
      if (!checkCollision(nx, player.position.z)) player.position.x = nx;
      if (!checkCollision(player.position.x, nz)) player.position.z = nz;
      // تحريك الأرجل والذراع اليسرى أثناء المشي
      leftLeg.rotation.x = Math.sin(t * 1.6) * 0.6;
      rightLeg.rotation.x = -Math.sin(t * 1.6) * 0.6;
      leftArm.rotation.x = -Math.sin(t * 1.6) * 0.5;
    } else {
      leftLeg.rotation.x = 0; rightLeg.rotation.x = 0; leftArm.rotation.x = 0;
    }
    player.position.y += vy;
    if (player.position.y > 0) vy -= 0.016; else { player.position.y = 0; vy = 0; isGrounded = true; }

    nearVendor = vendors.find(v => Math.hypot(player.position.x - v.x, player.position.z - v.z) < 3.2);
    buyBtn.style.display = nearVendor ? 'block' : 'none';
    if (nearVendor) buyBtn.innerText = `🛒 ${nearVendor.itemLabel} (${nearVendor.price} DA)`;

    nearDoor = doors.find(d => Math.hypot(player.position.x - d.x, player.position.z - d.z) < 3.5);
    doorBtn.style.display = nearDoor ? 'block' : 'none';

    const nearTV = Math.hypot(player.position.x - (-15.5), player.position.z - (-17.5)) < 4.0;
    const nearBed = Math.hypot(player.position.x - (-26.5), player.position.z - (-26.5)) < 4.5;
    tvBtn.style.display = nearTV ? 'block' : 'none'; chBtn.style.display = (nearTV && homeTVScreen && homeTVScreen.isOn) ? 'block' : 'none';
    sleepBtn.style.display = nearBed ? 'block' : 'none';

    nearestVehicle = null;
    let minDist = 5.2;
    for (const v of allVehicles) {
      const d = player.position.distanceTo(v.mesh.position);
      if (d < minDist) { minDist = d; nearestVehicle = v; }
    }
    carBtn.style.display = nearestVehicle ? 'block' : 'none';
  } else {
    buyBtn.style.display = 'none'; doorBtn.style.display = 'none'; tvBtn.style.display = 'none'; sleepBtn.style.display = 'none'; chBtn.style.display = 'none';
    const maxS = drivenVehicle.maxDriveSpeed;
    const accel = drivenVehicle.type === 'sport' ? 0.045 : 0.025;
    if (keys.up) carSpeed = Math.min(carSpeed + accel, maxS);
    else if (keys.down) carSpeed = Math.max(carSpeed - accel, -0.45);
    else carSpeed *= 0.96;

    if (Math.abs(carSpeed) > 0.02) {
      const dir = carSpeed > 0 ? 1 : -1;
      if (keys.left) drivenVehicle.mesh.rotation.y += 0.045 * dir;
      if (keys.right) drivenVehicle.mesh.rotation.y -= 0.045 * dir;
    }
    const nx = drivenVehicle.mesh.position.x - Math.sin(drivenVehicle.mesh.rotation.y) * carSpeed;
    const nz = drivenVehicle.mesh.position.z - Math.cos(drivenVehicle.mesh.rotation.y) * carSpeed;
    if (!checkCollision(nx, nz, 1.5)) { drivenVehicle.mesh.position.x = nx; drivenVehicle.mesh.position.z = nz; }
    else carSpeed = -carSpeed * 0.4;
    camYaw = drivenVehicle.mesh.rotation.y;
    carBtn.style.display = 'block';
  }

  const dist = drivenVehicle ? 10.5 : 6.2, height = drivenVehicle ? 4.2 : 2.9;
  camera.position.lerp(new THREE.Vector3(obj.position.x + Math.sin(camYaw)*dist, obj.position.y + height, obj.position.z + Math.cos(camYaw)*dist), 0.18);
  camera.lookAt(obj.position.x, obj.position.y + 1.5, obj.position.z);

  drawMinimap(obj);
  renderer.render(scene, camera);
}
animate();
