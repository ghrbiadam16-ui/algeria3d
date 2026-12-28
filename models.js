import * as THREE from 'three';

// 1. تصميم سيارة بهيكل خارجي واقعي وعجلات بجنوط
export function createDetailedCar(bodyColor = 0xffffff) {
  const car = new THREE.Group();

  // الهيكل السفلي والعلوي (سيارة سيدان/رياضية)
  const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: 0.65, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x111a22, metalness: 0.9, roughness: 0.1 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xecf0f1, metalness: 0.85, roughness: 0.2 });

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.58, 4.6), paintMat);
  lowerBody.position.y = 0.65; lowerBody.castShadow = true;

  // غطاء المحرك والصندوق الخلفي المائلان
  const hood = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.15, 1.3), paintMat);
  hood.position.set(0, 0.96, -1.55); hood.rotation.x = 0.08;

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.62, 2.2), glassMat);
  cabin.position.set(0, 1.22, -0.1);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.8), paintMat);
  roof.position.set(0, 1.54, -0.1);

  // المصدات (Pare-chocs) والشبك الأمامي والمرايا
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.35, 0.35), new THREE.MeshStandardMaterial({ color: 0x1c2833 }));
  frontBumper.position.set(0, 0.48, -2.25);
  const rearBumper = frontBumper.clone();
  rearBumper.position.set(0, 0.48, 2.25);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.1), chromeMat);
  grille.position.set(0, 0.72, -2.31);

  // المصابيح الأمامية والخلفية
  const headLightMat = new THREE.MeshBasicMaterial({ color: 0xffffcc });
  const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xff1111 });
  [-0.78, 0.78].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), headLightMat);
    hl.position.set(lx, 0.75, -2.31);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.1), tailLightMat);
    tl.position.set(lx, 0.75, 2.31);
    // مرايا جانبية
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.14, 0.18), paintMat);
    mirror.position.set(lx * 1.35, 1.05, -0.85);
    car.add(hl, tl, mirror);
  });

  car.add(lowerBody, hood, cabin, roof, frontBumper, rearBumper, grille);

  // العجلات الأربع بإطارات مطاطية وجنوط معدنية
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 24);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.85 });
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.34, 16);

  [[-1.12, 1.42], [1.12, 1.42], [-1.12, -1.42], [1.12, -1.42]].forEach(([wx, wz]) => {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(tire, rim);
    wheelGroup.position.set(wx, 0.42, wz);
    car.add(wheelGroup);
  });

  return car;
}

// 2. تصميم المسجد الكبير مع المرادف (المئذنة) والقبة والأقواس
export function createDetailedMosque(scene, mx, mz) {
  const mosque = new THREE.Group();
  const whiteWall = new THREE.MeshStandardMaterial({ color: 0xfdfefe, roughness: 0.5 });
  const greenTile = new THREE.MeshStandardMaterial({ color: 0x006233, roughness: 0.3, metalness: 0.2 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf1c40f, metalness: 0.8, roughness: 0.2 });

  // قاعة الصلاة الرئيسية
  const hall = new THREE.Mesh(new THREE.BoxGeometry(28, 13, 28), whiteWall);
  hall.position.y = 6.5; hall.castShadow = true;

  // القبة الخضراء المزخرفة والهلال الذهبي
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9.5, 32, 20, 0, Math.PI * 2, 0, Math.PI / 2), greenTile);
  dome.position.y = 13;
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.22, 12, 24), goldMat);
  crescent.position.y = 23.5;

  // المرادف / المئذنة الشاهقة (Minaret) بشرفات الأذان
  const minaret = new THREE.Mesh(new THREE.BoxGeometry(4.8, 48, 4.8), whiteWall);
  minaret.position.set(16, 24, 10); minaret.castShadow = true;

  // شرفات المئذنة
  [22, 36, 46].forEach(by => {
    const balc = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.8, 6.2), greenTile);
    balc.position.set(16, by, 10);
    mosque.add(balc);
  });

  const minTop = new THREE.Mesh(new THREE.SphereGeometry(2.4, 20, 16, 0, Math.PI * 2, 0, Math.PI / 2), greenTile);
  minTop.position.set(16, 48, 10);
  const minCrescent = crescent.clone();
  minCrescent.scale.set(0.7, 0.7, 0.7);
  minCrescent.position.set(16, 51.2, 10);

  // رواق الأقواس الأمامية
  for (let ax = -10; ax <= 10; ax += 5) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 7, 16), whiteWall);
    col.position.set(ax, 3.5, 16);
    mosque.add(col);
  }
  const porticoRoof = new THREE.Mesh(new THREE.BoxGeometry(26, 1.2, 5), greenTile);
  porticoRoof.position.set(0, 7.5, 15.5);

  mosque.add(hall, dome, crescent, minaret, minTop, minCrescent, porticoRoof);
  mosque.position.set(mx, 0, mz);
  scene.add(mosque);
  return mosque;
}

// 3. تصميم النوافذ العاكسة للشمس والشرفات (البلكونات) على جميع جهات كل بناية
function createSunReflectionEnvMap() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  // تدرج السماء مع قرص الشمس الساطع للانعكاس على الزجاج
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#1e88e5');
  grad.addColorStop(0.55, '#81d4fa');
  grad.addColorStop(0.6, '#fff9c4');
  grad.addColorStop(1, '#37474f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);
  // وهج الشمس
  const sunGlow = ctx.createRadialGradient(180, 38, 2, 180, 38, 36);
  sunGlow.addColorStop(0, '#ffffff');
  sunGlow.addColorStop(0.4, 'rgba(255, 245, 180, 0.85)');
  sunGlow.addColorStop(1, 'rgba(255, 245, 180, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, 256, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

const sunEnvMap = createSunReflectionEnvMap();
const reflectiveGlassMat = new THREE.MeshPhysicalMaterial({
  color: 0x1a5276,
  metalness: 0.9,
  roughness: 0.06,
  reflectivity: 1.0,
  clearcoat: 1.0,
  clearcoatRoughness: 0.05,
  envMap: sunEnvMap,
  envMapIntensity: 2.2
});
const frameMat = new THREE.MeshStandardMaterial({ color: 0x2c3e50, roughness: 0.5 });
const balcMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f7, roughness: 0.6 });

export function addBuildingFacadeDetails(scene, cx, cz, w, d, floors) {
  for (let f = 1; f < floors; f++) {
    const y = f * 4.5 + 2.1;

    // الواجهة الأمامية والخلفية (نوافذ + بلكونات)
    [-w / 3.4, w / 3.4].forEach(ox => {
      // الواجهة الأمامية (+Z)
      const fWin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.16), reflectiveGlassMat);
      fWin.position.set(cx + ox, y, cz + d / 2 + 0.05);
      const fFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.4, 0.1), frameMat);
      fFrame.position.set(cx + ox, y, cz + d / 2 + 0.02);

      const fBalcFloor = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 1.15), balcMat);
      fBalcFloor.position.set(cx + ox, y - 1.15, cz + d / 2 + 0.55);
      const fBalcRail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.85, 0.14), balcMat);
      fBalcRail.position.set(cx + ox, y - 0.68, cz + d / 2 + 1.05);
      scene.add(fWin, fFrame, fBalcFloor, fBalcRail);

      // الواجهة الخلفية (-Z)
      const bWin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 0.16), reflectiveGlassMat);
      bWin.position.set(cx + ox, y, cz - d / 2 - 0.05);
      const bBalcFloor = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, 1.15), balcMat);
      bBalcFloor.position.set(cx + ox, y - 1.15, cz - d / 2 - 0.55);
      const bBalcRail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.85, 0.14), balcMat);
      bBalcRail.position.set(cx + ox, y - 0.68, cz - d / 2 - 1.05);
      scene.add(bWin, bBalcFloor, bBalcRail);
    });

    // الواجهتان الجانبيتان (يمين +X ويسار -X) بنوافذ عاكسة للشمس
    [-d / 3.4, d / 3.4].forEach(oz => {
      const rWin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.2), reflectiveGlassMat);
      rWin.position.set(cx + w / 2 + 0.05, y, cz + oz);
      const lWin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 2.2), reflectiveGlassMat);
      lWin.position.set(cx - w / 2 - 0.05, y, cz + oz);
      scene.add(rWin, lWin);
    });
  }
}

// 4. تشكيلة سيارات جزائرية (طاكسي، رياضية سريعة، فورقون، وسيارات المدينة)
export function createAlgerianVehicle(vehicleType = 'city', customColor = 0xffffff) {
  const car = new THREE.Group();
  const isTaxi = vehicleType === 'taxi';
  const isSport = vehicleType === 'sport';
  const isVan = vehicleType === 'van';

  const bodyColor = isTaxi ? 0xf1c40f : customColor;
  const paintMat = new THREE.MeshStandardMaterial({ color: bodyColor, metalness: isSport ? 0.85 : 0.6, roughness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x111a22, metalness: 0.9, roughness: 0.1 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xecf0f1, metalness: 0.85, roughness: 0.2 });

  const w = isVan ? 2.35 : 2.2;
  const h = isVan ? 1.55 : (isSport ? 0.5 : 0.62);
  const l = isVan ? 5.0 : (isSport ? 4.8 : 4.5);

  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), paintMat);
  lowerBody.position.y = h / 2 + 0.38; lowerBody.castShadow = true;
  car.add(lowerBody);

  if (!isVan) {
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, isSport ? 0.48 : 0.62, 2.2), glassMat);
    cabin.position.set(0, h + 0.65, -0.1);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.08, 1.8), paintMat);
    roof.position.set(0, h + 0.96, -0.1);
    car.add(cabin, roof);

    // جناح خلفي (Spoiler) للسيارات الرياضية السريعة
    if (isSport) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.35), new THREE.MeshStandardMaterial({ color: 0x111111 }));
      wing.position.set(0, h + 0.72, l / 2 - 0.2);
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.2), wing.material);
      leg1.position.set(-0.7, h + 0.52, l / 2 - 0.2);
      const leg2 = leg1.clone(); leg2.position.x = 0.7;
      car.add(wing, leg1, leg2);
    }

    // لافتة TAXI للسيارة الجزائرية الصفراء
    if (isTaxi) {
      const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.26, 0.35), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      taxiSign.position.set(0, h + 1.12, -0.1);
      car.add(taxiSign);
    }
  } else {
    // زجاج أمامي للفورقون
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 0.15), glassMat);
    windshield.position.set(0, 1.45, -l / 2 + 0.1);
    car.add(windshield);
  }

  // مصابيح أمامية وخلفية
  const hlMat = new THREE.MeshBasicMaterial({ color: isSport ? 0x00ffff : 0xffffcc });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff1111 });
  [-0.78, 0.78].forEach(lx => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), hlMat);
    hl.position.set(lx, 0.72, -l / 2 - 0.02);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.1), tlMat);
    tl.position.set(lx, 0.72, l / 2 + 0.02);
    car.add(hl, tl);
  });

  // العجلات بجنوط معدنية
  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 20);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x171717 });
  const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.34, 14);
  const zWheel = l / 2 - 0.85;
  [[-1.12, zWheel], [1.12, zWheel], [-1.12, -zWheel], [1.12, -zWheel]].forEach(([wx, wz]) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(tireGeo, tireMat); tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(rimGeo, chromeMat); rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim); wg.position.set(wx, 0.42, wz);
    car.add(wg);
  });

  return car;
}
