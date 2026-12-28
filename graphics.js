import * as THREE from 'three';

export function enhanceVisuals(scene, renderer) {
  // 1. إعدادات المعالجة اللونية والظلال السينمائية
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // 2. قبة سماء متدرجة (Sky Dome Shader)
  const skyGeo = new THREE.SphereGeometry(380, 32, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1a5276) },
      bottomColor: { value: new THREE.Color(0xaed6f1) }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), 0.6), 0.0)), 1.0);
      }
    `
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDome);

  // 3. سحب ثلاثية الأبعاد في السماء
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 18; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 4; j++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(4 + Math.random() * 4, 1), cloudMat);
      puff.position.set(j * 4.5, Math.random() * 1.5, (Math.random() - 0.5) * 3);
      puff.scale.y = 0.55;
      cloud.add(puff);
    }
    cloud.position.set((Math.random() - 0.5) * 450, 65 + Math.random() * 25, (Math.random() - 0.5) * 450);
    scene.add(cloud);
    clouds.push(cloud);
  }

  // 4. أرصفة جزائرية مخططة بالأحمر والأبيض وممرات الراجلين
  const curbCanvas = document.createElement('canvas');
  curbCanvas.width = 128; curbCanvas.height = 32;
  const cCtx = curbCanvas.getContext('2d');
  cCtx.fillStyle = '#d21034'; cCtx.fillRect(0, 0, 64, 32);
  cCtx.fillStyle = '#ffffff'; cCtx.fillRect(64, 0, 64, 32);
  const curbTex = new THREE.CanvasTexture(curbCanvas);
  curbTex.wrapS = curbTex.wrapT = THREE.RepeatWrapping;
  curbTex.repeat.set(90, 1);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.6 });

  const roadCoords = [-120, -40, 40, 120];
  roadCoords.forEach(pos => {
    [-9.1, 9.1].forEach(offset => {
      const cz = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 420), curbMat);
      cz.position.set(pos + offset, 0.11, 0);
      cz.receiveShadow = true;
      const cx = new THREE.Mesh(new THREE.BoxGeometry(420, 0.22, 0.45), curbMat);
      cx.position.set(0, 0.11, pos + offset);
      cx.receiveShadow = true;
      scene.add(cz, cx);
    });
  });

  return { skyMat, clouds };
}
