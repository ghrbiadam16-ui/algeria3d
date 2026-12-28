import * as THREE from 'three';

export function buildInteriorsAndPhysics(scene) {
  const colliders = []; // مصفوفة الجدران الفيزيائية لمنع الاختراق
  const vendors = [];   // البائعين داخل المحلات

  function addWall(x, y, z, w, h, d, mat) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    scene.add(mesh);
    // تسجيل حدود الجدار في نظام الفيزياء
    colliders.push({ minX: x - w/2, maxX: x + w/2, minZ: z - d/2, maxZ: z + d/2 });
  }

  function createSign(text, bg, fg) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = fg; ctx.font = 'bold 40px Arial'; ctx.textAlign = 'center';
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
    v.add(body, legs, head);
    v.position.set(x, 0, z);
    scene.add(v);
    vendors.push({ x, z, itemLabel, price, heal });
  }

  // دالة بناء محل مفتوح من الأمام بجدران فيزيائية
  function buildShopShell(cx, cz, w, d, wallColor, signText, signBg) {
    const wallMat = new THREE.MeshStandardMaterial({ color: wallColor });
    const floorMat = new THREE.MeshStandardMaterial({ color: 0xbdc3c7 });
    // أرضية المحل
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorMat);
    floor.rotation.x = -Math.PI/2; floor.position.set(cx, 0.05, cz); scene.add(floor);
    // السقف
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w+0.4, 0.5, d+0.4), wallMat);
    roof.position.set(cx, 5.2, cz); scene.add(roof);
    // الجدار الخلفي والأيمن والأيسر
    addWall(cx, 2.5, cz - d/2, w, 5, 0.5, wallMat);
    addWall(cx - w/2, 2.5, cz, 0.5, 5, d, wallMat);
    addWall(cx + w/2, 2.5, cz, 0.5, 5, d, wallMat);
    // الجدار الأمامي بفتحة باب واسعة في المنتصف (عرض الباب 4 أمتار)
    const sideW = (w - 4) / 2;
    addWall(cx - w/2 + sideW/2, 2.5, cz + d/2, sideW, 5, 0.5, wallMat);
    addWall(cx + w/2 - sideW/2, 2.5, cz + d/2, sideW, 5, 0.5, wallMat);
    // اللافتة
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w - 1, 1.8), createSign(signText, signBg, '#fff'));
    sign.position.set(cx, 4.3, cz + d/2 + 0.3); scene.add(sign);
  }

  // 1. مقهى الحومة ☕ (موقع: x=-26, z=-22)
  buildShopShell(-26, -22, 12, 10, 0xfef9e7, '☕ مقهى الحومة ☕', '#006233');
  addWall(-26, 0.6, -25, 6, 1.2, 1.2, new THREE.MeshStandardMaterial({ color: 0x6e472b })); // كونتوار
  createVendor(-26, -26.2, 0xffffff, 'قهوة إكسبريس ☕', 50, 15);
  // طاولات وكراسي داخل المقهى
  [[-29, -20], [-23, -20]].forEach(([tx, tz]) => {
    addWall(tx, 0.5, tz, 1.5, 1, 1.5, new THREE.MeshStandardMaterial({ color: 0x8e44ad }));
  });

  // 2. صيدلية 💊 (موقع: x=26, z=-22)
  buildShopShell(26, -22, 12, 10, 0xffffff, '➕ صيدلية الحومة 💊', '#27ae60');
  addWall(26, 0.6, -25, 6, 1.2, 1.2, new THREE.MeshStandardMaterial({ color: 0x2ecc71 }));
  // رفوف أدوية
  addWall(21, 1.8, -22, 0.6, 3.5, 7, new THREE.MeshStandardMaterial({ color: 0xecf0f1 }));
  createVendor(26, -26.2, 0xffffff, 'علبة دواء (علاج كامل) 💊', 200, 100);

  // 3. مخبزة وبائع الخبز والكرواسون 🥖🥐 (موقع: x=-26, z=22)
  buildShopShell(-26, 22, 12, 10, 0xfdebd0, '🥖 مخبزة وكرواسون 🥐', '#d35400');
  addWall(-26, 0.6, 19, 6, 1.2, 1.2, new THREE.MeshStandardMaterial({ color: 0xba4a00 }));
  // خبز وكرواسون على الطاولة
  for (let i = -2; i <= 2; i++) {
    const bread = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.25, 0.9), new THREE.MeshStandardMaterial({ color: 0xe67e22 }));
    bread.position.set(-26 + i, 1.35, 19); scene.add(bread);
  }
  createVendor(-26, 17.8, 0xfdfefe, 'خبز وكرواسون طازج 🥐', 40, 20);

  // 4. بائع الكرانطيطا (الكركوطي) 🥪 (موقع: x=-12, z=10)
  buildShopShell(-12, 10, 8, 8, 0xfadbd8, '🥪 كركوطي كرانطيطا سخونة 🥪', '#d21034');
  addWall(-12, 0.6, 7.5, 4.5, 1.2, 1.2, new THREE.MeshStandardMaterial({ color: 0xc0392b }));
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.15, 20), new THREE.MeshStandardMaterial({ color: 0xf1c40f }));
  tray.position.set(-12, 1.3, 7.5); scene.add(tray);
  createVendor(-12, 6.4, 0xd21034, 'ساندويتش كرانطيطا + هريسة 🥪', 60, 35);

  // 5. بائع الملابس 👕 (موقع: x=14, z=-10)
  buildShopShell(14, -10, 10, 8, 0xebf5fb, '👕 بوتيك ملابس الشباب 👟', '#2980b9');
  addWall(14, 0.6, -12.5, 5, 1.2, 1.2, new THREE.MeshStandardMaterial({ color: 0x34495e }));
  // علاقات ملابس ملونة
  [0xe74c3c, 0x006233, 0x3498db, 0xf1c40f].forEach((c, idx) => {
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 1.2), new THREE.MeshStandardMaterial({ color: c }));
    rack.position.set(10.2, 1.5, -12 + idx * 1.5); scene.add(rack);
  });
  createVendor(14, -13.5, 0x3498db, 'تريكو المنتخب الوطني 🇩🇿', 500, 50);

  return { colliders, vendors };
}
