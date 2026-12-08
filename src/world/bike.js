import * as THREE from 'three';

export function buildBulletBike() {
  const g = new THREE.Group();
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.25, metalness: 0.55 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3, metalness: 0.7 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.9 });
  const jacketMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });

  const wGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.18, 12);
  wGeo.rotateZ(Math.PI / 2);
  const wR = new THREE.Mesh(wGeo, tireMat);
  wR.position.set(0, 0.35, -0.72);
  const wF = new THREE.Mesh(wGeo, tireMat);
  wF.position.set(0, 0.35, 0.76);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 1.45), tireMat);
  frame.position.set(0, 0.62, 0);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.78), tankMat);
  tank.position.set(0, 0.94, 0.14);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.72), goldMat);
  stripe.position.set(0, 0.96, 0.14);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 8), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.28, 0.44, -0.32);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.88, 8), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.14, 0.58);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.36), jacketMat);
  torso.position.set(0, 1.32, -0.18);
  torso.rotation.x = 0.2;
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), helmetMat);
  helmet.position.set(0, 1.76, -0.05);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  tail.position.set(0, 0.86, -0.82);

  g.add(wR, wF, frame, tank, stripe, exhaust, bar, torso, helmet, tail);
  return g;
}

export function buildChromeHandlebarRig() {
  const rig = new THREE.Group();
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
  const grip = new THREE.MeshLambertMaterial({ color: 0x111827 });

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.96, 10), chrome);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, -0.34, -0.68);
  const gL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.18, 8), grip);
  gL.rotation.z = Math.PI / 2;
  gL.position.set(-0.42, -0.34, -0.68);
  const gR = gL.clone();
  gR.position.x = 0.42;

  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.06, 16), chrome);
  bezel.rotation.x = Math.PI / 2.6;
  bezel.position.set(0, -0.27, -0.74);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.082, 16), new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  dial.position.set(0, -0.25, -0.708);
  dial.rotation.x = -0.3;
  const needle = new THREE.Mesh(new THREE.PlaneGeometry(0.012, 0.065), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
  needle.position.set(0, -0.25, -0.705);
  needle.rotation.z = -0.5;

  rig.add(bar, gL, gR, bezel, dial, needle);
  return rig;
}
