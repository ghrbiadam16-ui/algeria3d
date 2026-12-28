import * as THREE from 'three';

export function createInteractiveDoor(scene, cx, cz, d, isShop = false) {
  const doorPivot = new THREE.Group();
  // وضع محور الدوران عند مفصلة الباب اليسرى
  doorPivot.position.set(cx - 1.5, 0, cz + d / 2);

  const doorMat = isShop
    ? new THREE.MeshStandardMaterial({ color: 0x5dade2, transparent: true, opacity: 0.75, metalness: 0.6, roughness: 0.1 }) // باب زجاجي للمحلات
    : new THREE.MeshStandardMaterial({ color: 0x6e2c00, roughness: 0.7 }); // باب خشبي للعمارات والمنازل

  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(3.0, 3.4, 0.18), doorMat);
  doorMesh.position.set(1.5, 1.7, 0);
  doorMesh.castShadow = true;

  // مقبض الباب الذهبي
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.35, 0.28), new THREE.MeshStandardMaterial({ color: 0xf1c40f, metalness: 0.9 }));
  handle.position.set(2.7, 1.6, 0);

  doorPivot.add(doorMesh, handle);
  scene.add(doorPivot);

  return {
    pivot: doorPivot,
    x: cx,
    z: cz + d / 2,
    isOpen: false,
    targetAngle: 0
  };
}
