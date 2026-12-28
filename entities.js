import * as THREE from 'three';
import { createAlgerianVehicle } from './models.js';

export function spawnTrafficAndPedestrians(scene) {
  const allVehicles = [];
  const pedestrians = [];
  const kids = [];
  const roadCoordsZ = [-120, -45, 45, 130];
  const roadCoordsX = [-120, -45, -2, 65, 140];
  const carColors = [0xffffff, 0x2c3e50, 0xc0392b, 0x2980b9, 0x7f8c8d, 0x16a085];

  // 1. سيارات الشرطة الجزائرية 🚓 + سيارات المدينة والطاكسي والرياضية
  for (let i = 0; i < 30; i++) {
    let vType = 'city', maxSpeed = 0.85, col = carColors[i % carColors.length];
    if (i % 5 === 0) { vType = 'police'; maxSpeed = 1.15; col = 0xffffff; } // سيارة شرطة!
    else if (i % 6 === 0) { vType = 'taxi'; maxSpeed = 0.9; }
    else if (i % 4 === 0) { vType = 'sport'; maxSpeed = 1.5; }

    const car = createAlgerianVehicle(vType === 'police' ? 'city' : vType, col);
    // إضافة شريط أزرق وجهاز إنذار للشرطة الجزائرية
    if (vType === 'police') {
      const blueStripe = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.25, 4.55), new THREE.MeshStandardMaterial({ color: 0x0044cc }));
      blueStripe.position.y = 0.72;
      const siren = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x0088ff }));
      siren.position.set(0, 1.66, -0.1);
      car.add(blueStripe, siren);
    }

    const isAxisZ = i % 2 === 0;
    const lane = isAxisZ ? roadCoordsZ[i % roadCoordsZ.length] : roadCoordsX[i % roadCoordsX.length];
    const dir = (Math.floor(i / 4) % 2 === 0) ? 1 : -1;
    const offset = dir * 3.8;
    const posAlong = -160 + (i * 11);

    if (isAxisZ) {
      car.position.set(lane + offset, 0, posAlong);
      car.rotation.y = dir === 1 ? Math.PI : 0;
    } else {
      car.position.set(posAlong, 0, lane + offset);
      car.rotation.y = dir === 1 ? -Math.PI / 2 : Math.PI / 2;
    }
    scene.add(car);
    allVehicles.push({ mesh: car, isAxisZ, dir, aiSpeed: vType === 'sport' ? 0.38 : 0.25, maxDriveSpeed: maxSpeed, type: vType, isParked: false });
  }

  // سيارات مركونة أمام منزلك والحومة
  [
    { x: -12, z: -8, type: 'sport', color: 0xe74c3c, maxS: 1.5 },
    { x: -30, z: 4, type: 'taxi', color: 0xf1c40f, maxS: 0.9 },
    { x: 18, z: 4, type: 'police', color: 0xffffff, maxS: 1.2 }
  ].forEach(p => {
    const car = createAlgerianVehicle(p.type === 'police' ? 'city' : p.type, p.color);
    if (p.type === 'police') {
      const siren = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, 0.3), new THREE.MeshBasicMaterial({ color: 0x0088ff }));
      siren.position.set(0, 1.66, -0.1); car.add(siren);
    }
    car.position.set(p.x, 0, p.z); scene.add(car);
    allVehicles.push({ mesh: car, isAxisZ: true, dir: 1, aiSpeed: 0, maxDriveSpeed: p.maxS, type: p.type, isParked: true });
  });

  // 2. رجال الشرطة + المارة (إناث وذكور) على الأرصفة
  const femaleColors = [0xe84393, 0x9b59b6, 0xe74c3c, 0xf39c12, 0x1abc9c];
  for (let i = 0; i < 40; i++) {
    const isCop = i < 8; // 8 رجال شرطة يتجولون في الأحياء
    const isFemale = !isCop && (i % 2 === 0);
    const ped = new THREE.Group();
    const shirtCol = isCop ? 0x003366 : (isFemale ? femaleColors[i % femaleColors.length] : 0x2c3e50);
    const torso = new THREE.Mesh(new THREE.BoxGeometry(isFemale ? 0.65 : 0.78, 1.1, 0.4), new THREE.MeshStandardMaterial({ color: shirtCol }));
    torso.position.y = 1.3;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.8, 0.38), new THREE.MeshStandardMaterial({ color: isCop ? 0x002244 : 0x1b2631 }));
    legs.position.y = 0.4;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), new THREE.MeshStandardMaterial({ color: 0xe0ac69 }));
    head.position.y = 2.1;
    ped.add(torso, legs, head);

    if (isCop) {
      // قبعة الشرطة الزرقاء
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0x003366 }));
      cap.position.y = 2.42; ped.add(cap);
    } else if (isFemale) {
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.75, 0.54), new THREE.MeshStandardMaterial({ color: i % 4 === 0 ? 0xffffff : 0x2c1e16 }));
      hair.position.set(0, 1.98, -0.05); ped.add(hair);
    }

    const r = roadCoordsX[i % roadCoordsX.length];
    const side = (i % 4 < 2) ? -8.2 : 8.2;
    ped.position.set(-140 + (i * 7), 0.05, r + side);
    scene.add(ped);
    pedestrians.push({ mesh: ped, isZ: false, dir: i % 2 === 0 ? 1 : -1, speed: 0.045 });
  }

  // 3. أطفال صغار يلعبون مباراة كرة قدم في الملعب (موقع الملعب: x=95, z=95)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
  ball.position.set(95, 0.35, 95);
  scene.add(ball);

  for (let k = 0; k < 10; k++) {
    const kid = new THREE.Group();
    const teamColor = k < 5 ? 0x006233 : 0xffffff; // فريق أخضر ضد فريق أبيض
    const kTorso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.3), new THREE.MeshStandardMaterial({ color: teamColor }));
    kTorso.position.y = 0.85;
    const kLegs = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.28), new THREE.MeshStandardMaterial({ color: 0x111111 }));
    kLegs.position.y = 0.25;
    const kHead = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), new THREE.MeshStandardMaterial({ color: 0xe0ac69 }));
    kHead.position.y = 1.42;
    kid.add(kTorso, kLegs, kHead);
    kid.position.set(95 + (Math.random() - 0.5) * 30, 0.06, 95 + (Math.random() - 0.5) * 20);
    scene.add(kid);
    kids.push({ mesh: kid, team: k < 5 ? 1 : -1, speed: 0.08 + Math.random() * 0.04 });
  }

  return { allVehicles, pedestrians, kids, ball };
}
