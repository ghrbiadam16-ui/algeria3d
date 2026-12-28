import * as THREE from 'three';
import { createDetailedMosque, addBuildingFacadeDetails } from './models.js';
import { createInteractiveDoor } from './doors.js';

export function buildWorld(scene) {
  const colliders = [];
  const vendors = [];
  const buildingsMap = [];
  const crowd = [];
  const doors = [];
  let homeTVScreen = null;

  function addWall(x, y, z, w, h, d, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    scene.add(m);
    colliders.push({ minX: x - w/2, maxX: x + w/2, minZ: z - d/2, maxZ: z + d/2 });
  }

  function createSign(text, bg, fg = '#fff') {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = fg; ctx.font = 'bold 38px Arial'; ctx.textAlign = 'center';
    ctx.fillText(text, 256, 78);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) });
  }

  function createVendor(x, z, shirtColor, itemLabel, price, heal) {
    const v = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.1, 0.45), new THREE.MeshStandardMaterial({ color: shirtColor }));
    body.position.y = 1.35;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.4), new THREE.MeshStandardMaterial({ color: 0x2c3e50 }));
    legs.position.y = 0.42;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.52, 0.52), new THREE.MeshStandardMaterial({ color: 0xdca577 }));
    head.position.y = 2.2;
    v.add(body, legs, head); v.position.set(x, 0, z);
    scene.add(v);
    vendors.push({ x, z, itemLabel, price, heal });
  }

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x4a6b2c }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const rCan = document.createElement('canvas'); rCan.width = 256; rCan.height = 256;
  const rCtx = rCan.getContext('2d');
  rCtx.fillStyle = '#2c3e50'; rCtx.fillRect(0, 0, 256, 256);
  rCtx.fillStyle = '#f1c40f'; rCtx.fillRect(124, 0, 8, 110); rCtx.fillRect(124, 145, 8, 110);
  rCtx.fillStyle = '#bdc3c7'; rCtx.fillRect(0, 0, 24, 256); rCtx.fillRect(232, 0, 24, 256);
  const rTex = new THREE.CanvasTexture(rCan);
  rTex.wrapS = rTex.wrapT = THREE.RepeatWrapping; rTex.repeat.set(1, 45);
  const roadMat = new THREE.MeshStandardMaterial({ map: rTex });

  // شارع الحومة يمر مباشرة بين منزلك (z=-22) والحومة المقابلة (z=+15)
  const roadCoordsZ = [-120, -45, 45, 130];
  const roadCoordsX = [-120, -45, -2, 65, 140];
  roadCoordsZ.forEach(pos => {
    const rz = new THREE.Mesh(new THREE.PlaneGeometry(18, 900), roadMat);
    rz.rotation.x = -Math.PI / 2; rz.position.set(pos, 0.03, 0); scene.add(rz);
  });
  roadCoordsX.forEach(pos => {
    const rx = new THREE.Mesh(new THREE.PlaneGeometry(900, 18), roadMat);
    rx.rotation.x = -Math.PI / 2; rx.position.set(0, 0.04, pos); scene.add(rx);
  });

  // 1. منزلك الكبير والفاخر من الداخل (موقع: x=-20, z=-22، بابه يطل مباشرة على الشارع والحومة المقابلة!)
  const hx = -20, hz = -22, hw = 20, hd = 16;
  const hWallMat = new THREE.MeshStandardMaterial({ color: 0xfef9e7 });
  const hFloor = new THREE.Mesh(new THREE.PlaneGeometry(hw, hd), new THREE.MeshStandardMaterial({ color: 0xd7bde2 }));
  hFloor.rotation.x = -Math.PI / 2; hFloor.position.set(hx, 0.07, hz); scene.add(hFloor);
  // سجادة جزائرية فاخرة في الصالون
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshStandardMaterial({ color: 0x922b21 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(hx + 3, 0.08, hz + 1); scene.add(rug);

  addWall(hx, 2.5, hz - hd/2, hw, 5, 0.5, hWallMat);
  addWall(hx - hw/2, 2.5, hz, 0.5, 5, hd, hWallMat);
  addWall(hx + hw/2, 2.5, hz, 0.5, 5, hd, hWallMat);
  const hSide = (hw - 3.2) / 2;
  addWall(hx - hw/2 + hSide/2, 2.5, hz + hd/2, hSide, 5, 0.5, hWallMat);
  addWall(hx + hw/2 - hSide/2, 2.5, hz + hd/2, hSide, 5, 0.5, hWallMat);
  // جدار داخلي يفصل غرفة النوم عن الصالون مع ممر واسع
  addWall(hx - 2, 2.5, hz - 3, 0.4, 5, 10, new THREE.MeshStandardMaterial({ color: 0xf5eef8 }));
  const hRoof = new THREE.Mesh(new THREE.BoxGeometry(hw + 0.5, 0.5, hd + 0.5), hWallMat);
  hRoof.position.set(hx, 5.2, hz); scene.add(hRoof);

  const hDoorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 0.6), new THREE.MeshStandardMaterial({ color: 0x6e2c00 }));
  hDoorFrame.position.set(hx, 3.6, hz + hd/2); scene.add(hDoorFrame);
  doors.push(createInteractiveDoor(scene, hx, hz, hd, false));
  const hSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.6), createSign('🏠 فيلا ومنزل العائلة 🏠', '#006233'));
  hSign.position.set(hx, 4.3, hz + hd/2 + 0.3); scene.add(hSign);

  // أثاث غرفة النوم الفاخرة (يسار المنزل)
  addWall(hx - 6.5, 0.45, hz - 4.5, 4.2, 0.9, 4.8, new THREE.MeshStandardMaterial({ color: 0x1f618d })); // سرير ملكي
  addWall(hx - 6.5, 0.95, hz - 6.2, 3.6, 0.25, 1.0, new THREE.MeshStandardMaterial({ color: 0xffffff })); // وسائد
  addWall(hx - 8.8, 1.8, hz + 2, 1.2, 3.6, 3.5, new THREE.MeshStandardMaterial({ color: 0x5d4037 })); // خزانة ملابس

  // أثاث الصالون الكبير والتلفاز (يمين المنزل)
  addWall(hx + 5.5, 0.5, hz - 4, 6.5, 1.0, 1.6, new THREE.MeshStandardMaterial({ color: 0x6c3483 })); // أريكة كبيرة
  addWall(hx + 8.5, 0.5, hz + 1, 1.6, 1.0, 5.5, new THREE.MeshStandardMaterial({ color: 0x6c3483 })); // أريكة جانبية
  addWall(hx + 4.5, 0.4, hz - 0.5, 3.2, 0.8, 2.0, new THREE.MeshStandardMaterial({ color: 0x784212 })); // طاولة وسط
  // التلفاز الكبير (موقع: x=-15.5, z=-16)
  addWall(hx + 4.5, 1.8, hz + 5.5, 4.2, 2.2, 0.3, new THREE.MeshStandardMaterial({ color: 0x111111 }));
  const tvCan = document.createElement('canvas'); tvCan.width = 256; tvCan.height = 128;
  const tvCtx = tvCan.getContext('2d'); tvCtx.fillStyle = '#050505'; tvCtx.fillRect(0,0,256,128);
  const tvTex = new THREE.CanvasTexture(tvCan);
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 1.9), new THREE.MeshBasicMaterial({ map: tvTex }));
  screenMesh.position.set(hx + 4.5, 1.8, hz + 5.33); screenMesh.rotation.y = Math.PI;
  scene.add(screenMesh);
  homeTVScreen = { mesh: screenMesh, canvas: tvCan, ctx: tvCtx, tex: tvTex, isOn: false, channel: 0 };
  buildingsMap.push({ x: hx, z: hz, w: hw, d: hd });
  function createWalkInBuilding(cx, cz, w, d, floors, wallColor, type, label = '', bg = '#006233') {
    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xd5d8dc });
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
    fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0.06, cz); scene.add(fl);

    const h = floors * 4.5;
    addWall(cx, 2.25, cz - d/2, w, 4.5, 0.5, wallMat);
    addWall(cx - w/2, 2.25, cz, 0.5, 4.5, d, wallMat);
    addWall(cx + w/2, 2.25, cz, 0.5, 4.5, d, wallMat);
    const sideW = (w - 3.2) / 2;
    addWall(cx - w/2 + sideW/2, 2.25, cz + d/2, sideW, 4.5, 0.5, wallMat);
    addWall(cx + w/2 - sideW/2, 2.25, cz + d/2, sideW, 4.5, 0.5, wallMat);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 0.6), new THREE.MeshStandardMaterial({ color: 0x6e2c00 }));
    doorFrame.position.set(cx, 3.6, cz + d/2); scene.add(doorFrame);
    doors.push(createInteractiveDoor(scene, cx, cz, d, type !== 'apartment'));

    if (floors > 1) {
      const upper = new THREE.Mesh(new THREE.BoxGeometry(w, h - 4.5, d), wallMat);
      upper.position.set(cx, 4.5 + (h - 4.5)/2, cz); upper.castShadow = true; scene.add(upper);
      addBuildingFacadeDetails(scene, cx, cz, w, d, floors);
    } else {
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.4, d + 0.3), wallMat);
      roof.position.set(cx, 4.6, cz); scene.add(roof);
    }

    if (label) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(w - 1, 1.5), createSign(label, bg));
      sign.position.set(cx, 4.1, cz + d/2 + 0.3); scene.add(sign);
    }

    if (type === 'pharmacy') {
      addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0x2ecc71 }));
      createVendor(cx, cz - 3.6, 0xffffff, 'دواء وعلاج 💊', 150, 100);
    } else if (type === 'cafe') {
      addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0x6e472b }));
      createVendor(cx, cz - 3.6, 0xffffff, 'قهوة إكسبريس ☕', 50, 20);
    } else if (type === 'bakery') {
      addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0xd35400 }));
      createVendor(cx, cz - 3.6, 0xfdfefe, 'خبز وكرواسون 🥐', 40, 25);
    } else if (type === 'karantika') {
      addWall(cx, 0.6, cz - 2.5, 4.5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0xc0392b }));
      createVendor(cx, cz - 3.6, 0xd21034, 'ساندويتش كرانطيطا 🥪', 60, 40);
    } else if (type === 'clothes') {
      addWall(cx, 0.6, cz - 2.5, 5, 1.2, 1, new THREE.MeshStandardMaterial({ color: 0x34495e }));
      createVendor(cx, cz - 3.6, 0x3498db, 'لباس رياضي جزائري 🇩🇿', 400, 30);
    } else {
      addWall(cx - 2.5, 0.5, cz - 2, 2.2, 1, 1.2, new THREE.MeshStandardMaterial({ color: 0x7f8c8d }));
    }
    buildingsMap.push({ x: cx, z: cz, w, d });
  }

  // 2. الحومة التاعك المقابلة لمنزلك مباشرة (z = +15 إلى +50)
  createWalkInBuilding(-28, 15, 11, 10, 1, 0xfef9e7, 'cafe', '☕ مقهى الحومة ☕', '#006233');
  createWalkInBuilding(-15, 15, 10, 10, 1, 0xfadbd8, 'karantika', '🥪 كركوطي كرانطيطا 🥪', '#d21034');
  createWalkInBuilding(-2, 15, 11, 10, 1, 0xffffff, 'pharmacy', '➕ صيدلية الحومة 💊', '#27ae60');
  createWalkInBuilding(11, 15, 11, 10, 1, 0xfdebd0, 'bakery', '🥖 مخبزة وكرواسون 🥐', '#d35400');
  createWalkInBuilding(24, 15, 11, 10, 1, 0xebf5fb, 'clothes', '👕 بوتيك الحومة 👕', '#2980b9');

  // 3. تكثيف العمارات السكنية في كامل المدينة (أكثر من 80 عمارة!)
  const bColors = [0xfdfefe, 0xf5eef8, 0xebedef, 0xfdebd0, 0xd6eaf8];
  let idx = 0;
  for (let x = -160; x <= 160; x += 18) {
    for (let z = -160; z <= 160; z += 18) {
      if (roadCoordsZ.some(r => Math.abs(x - r) < 15) || roadCoordsX.some(r => Math.abs(z - r) < 15)) continue;
      if (Math.abs(x + 20) < 18 && Math.abs(z + 22) < 16) continue; // منزلك
      if (z > 6 && z < 25 && x > -38 && x < 35) continue; // الحومة المقابلة
      if (x > 55 && z > 60) continue; // الملعب

      const fls = 2 + (idx % 4);
      createWalkInBuilding(x, z, 11, 10, fls, bColors[idx % bColors.length], 'apartment', 'عمارة سكنية', '#34495e');
      idx++;
    }
  }

  // 4. الملعب الكبير + الجماهير (موقع: x=95, z=95)
  const sx = 95, sz = 95;
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(46, 32), new THREE.MeshStandardMaterial({ color: 0x27ae60 }));
  pitch.rotation.x = -Math.PI / 2; pitch.position.set(sx, 0.06, sz); scene.add(pitch);
  const lines = new THREE.Mesh(new THREE.RingGeometry(4.5, 5, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  lines.rotation.x = -Math.PI / 2; lines.position.set(sx, 0.08, sz); scene.add(lines);
  [-22, 22].forEach(gx => {
    const goal = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.8, 7), new THREE.MeshStandardMaterial({ color: 0xffffff, wireframe: true }));
    goal.position.set(sx + gx, 1.4, sz); scene.add(goal);
  });
  const standMat = new THREE.MeshStandardMaterial({ color: 0x7f8c8d });
  addWall(sx, 2, sz - 19, 50, 4, 4, standMat);
  addWall(sx, 2, sz + 19, 50, 4, 4, standMat);
  const fanColors = [0x006233, 0xffffff, 0xd21034];
  for (let i = 0; i < 60; i++) {
    const fan = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.4, 0.6), new THREE.MeshStandardMaterial({ color: fanColors[i % 3] }));
    const side = i < 30 ? -18.5 : 18.5;
    const fx = sx - 22 + (i % 30) * 1.5;
    fan.position.set(fx, 4.7, sz + side);
    scene.add(fan);
    crowd.push({ mesh: fan, baseY: 4.7, phase: i * 0.5 });
  }

  createDetailedMosque(scene, 0, -90);
  return { colliders, vendors, buildingsMap, crowd, doors, homeTVScreen };
}
