import * as THREE from 'three';

function makeWheel() {
  const w = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });

  const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 10, 20), tireMat);
  tire.rotation.y = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 14), rimMat);
  rim.rotation.z = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 10), rimMat);
  hub.rotation.z = Math.PI / 2;
  w.add(tire, rim, hub);
  return w;
}

export function buildBulletBike() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.35 });
  const tankMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.18, metalness: 0.7 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.8 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.12, metalness: 0.92 });
  const seatMat = new THREE.MeshLambertMaterial({ color: 0x292524 });
  const jacketMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const pantsMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.2 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.1, metalness: 0.8 });

  // Wheels
  const wR = makeWheel();
  wR.position.set(0, 0.365, -0.74);
  const wF = makeWheel();
  wF.position.set(0, 0.365, 0.78);

  // Curved Fenders
  const fenderGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.18, 12, 1, true, -0.9, 1.8);
  fenderGeo.rotateZ(Math.PI / 2);
  const fF = new THREE.Mesh(fenderGeo, tankMat);
  fF.position.set(0, 0.37, 0.78);
  const fR = new THREE.Mesh(fenderGeo, tankMat);
  fR.position.set(0, 0.39, -0.74);
  fR.rotation.x = -0.25;

  // Frame & Finned Engine Block
  const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.36, 12), chromeMat);
  engine.position.set(0, 0.52, 0.06);
  const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 12), chromeMat);
  crank.rotation.z = Math.PI / 2;
  crank.position.set(0, 0.42, 0.04);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 1.25), frameMat);
  chassis.position.set(0, 0.62, -0.05);

  // Sculpted Teardrop Tank & Pinstripe
  const tank = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), tankMat);
  tank.scale.set(0.88, 0.68, 1.45);
  tank.position.set(0, 0.92, 0.2);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.285, 12, 10), goldMat);
  stripe.scale.set(0.9, 0.14, 1.38);
  stripe.position.set(0, 0.93, 0.2);

  // Seat
  const seat = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.48, 6, 10), seatMat);
  seat.rotation.x = Math.PI / 2;
  seat.scale.set(1.1, 1.0, 0.65);
  seat.position.set(0, 0.83, -0.35);

  // Pea-shooter Chrome Exhaust
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.25, 10), chromeMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.23, 0.4, -0.34);

  // Telescopic Front Forks, Headlight & Handlebars
  [-0.12, 0.12].forEach((fx) => {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.82, 8), chromeMat);
    fork.position.set(fx, 0.74, 0.62);
    fork.rotation.x = -0.35;
    g.add(fork);
  });
  const headHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.16, 12), chromeMat);
  headHousing.rotation.x = Math.PI / 2;
  headHousing.position.set(0, 0.96, 0.66);
  const headLens = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), new THREE.MeshBasicMaterial({ color: 0xfef9c3 }));
  headLens.position.set(0, 0.96, 0.745);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.86, 8), chromeMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.12, 0.46);
  [-0.36, 0.36].forEach((gx) => {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 8), frameMat);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 1.12, 0.46);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), chromeMat);
    mirror.position.set(gx * 0.92, 1.22, 0.48);
    g.add(grip, mirror);
  });

  // Taillight
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  tail.position.set(0, 0.78, -0.96);

  // Sculpted Rider
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.19, 0.38, 6, 10), jacketMat);
  torso.scale.set(1.15, 1.0, 0.8);
  torso.position.set(0, 1.26, -0.18);
  torso.rotation.x = 0.28;

  [-0.22, 0.22].forEach((sx) => {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.42, 4, 8), jacketMat);
    arm.position.set(sx * 1.15, 1.24, 0.12);
    arm.rotation.x = 1.12;
    arm.rotation.z = sx > 0 ? 0.22 : -0.22;
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.44, 4, 8), pantsMat);
    leg.position.set(sx, 0.72, -0.05);
    leg.rotation.x = -0.35;
    g.add(arm, leg);
  });

  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), helmetMat);
  helmet.scale.set(0.95, 1.02, 1.08);
  helmet.position.set(0, 1.69, -0.02);
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.1, 12, 1, true, -0.9, 1.8), visorMat);
  visor.position.set(0, 1.69, 0.01);

  g.add(
    wR, wF, fF, fR, engine, crank, chassis, tank, stripe, seat,
    exhaust, headHousing, headLens, bar, tail, torso, helmet, visor
  );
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
