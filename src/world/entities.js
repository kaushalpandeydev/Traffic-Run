import * as THREE from 'three';
import { ORR_SEGMENTS } from '../config/constants.js';
import { clamp, mulberry32 } from '../engine/math.js';
import { getSegment, sampleSpline } from '../engine/spline.js';
import { gameState } from '../game/state.js';

function addCarWheels(group, xOff, zFront, zRear, r = 0.34) {
  const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
  const hubMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.7, roughness: 0.3 });
  const tireGeo = new THREE.CylinderGeometry(r, r, 0.24, 14);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.25, 10);
  hubGeo.rotateZ(Math.PI / 2);

  [
    [-xOff, zFront],
    [xOff, zFront],
    [-xOff, zRear],
    [xOff, zRear],
  ].forEach(([wx, wz]) => {
    const t = new THREE.Mesh(tireGeo, tireMat);
    t.position.set(wx, r, wz);
    const h = new THREE.Mesh(hubGeo, hubMat);
    h.position.set(wx, r, wz);
    group.add(t, h);
  });
}

function makeProfileMesh(pts, width, mat) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  // Extrude is along +Z, profile is X (forward) vs Y (up).
  // Rotate so X -> +Z (forward), Z -> -X (centered width).
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  return new THREE.Mesh(geo, mat);
}

export function makeVehicleMesh(type, colorHex) {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.65 });
  const bumperMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });
  const headMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 });

  let w = 1.8;
  let l = 4.0;

  if (type === 'bmtc_bus') {
    w = 2.55;
    l = 9.0;
    const busPts = [
      [-4.5, 0.42], [4.35, 0.42], [4.5, 0.8], [4.45, 2.2],
      [4.2, 3.35], [-4.3, 3.35], [-4.5, 3.0], [-4.5, 0.42],
    ];
    g.add(makeProfileMesh(busPts, w - 0.1, bodyMat));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.38, l * 0.96), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    stripe.position.y = 1.45;
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 1.05, 0.12), glass);
    frontGlass.position.set(0, 2.45, l * 0.49);
    frontGlass.rotation.x = -0.1;
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, 0.82, l * 0.84), glass);
    sideGlass.position.set(0, 2.45, -0.1);
    const acPod = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.26, 2.8), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
    acPod.position.set(0, 3.5, 0.2);
    const routeBoard = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.32, 0.08), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    routeBoard.position.set(0, 3.12, l * 0.49);
    g.add(stripe, frontGlass, sideGlass, acPod, routeBoard);
    addCarWheels(g, w * 0.48, 2.8, -2.7, 0.46);
  } else if (type === 'auto') {
    w = 1.35;
    l = 2.6;
    const basePts = [
      [-1.25, 0.28], [1.15, 0.28], [1.3, 0.72], [1.05, 1.1],
      [0.35, 1.1], [0.25, 0.65], [-1.2, 0.65],
    ];
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.4 });
    const yellowMat = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
    g.add(makeProfileMesh(basePts, w - 0.1, greenMat));
    const canopyPts = [
      [-1.25, 0.95], [-1.25, 1.85], [-0.4, 1.98], [0.68, 1.9],
      [0.85, 1.1], [0.55, 1.1], [0.4, 1.72], [-0.95, 1.72], [-1.05, 0.95],
    ];
    g.add(makeProfileMesh(canopyPts, w - 0.12, yellowMat));
    const wind = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.56, 0.06), glass);
    wind.position.set(0, 1.46, 0.78);
    wind.rotation.x = -0.25;
    g.add(wind);

    // 3 wheels
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const wGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.18, 12);
    wGeo.rotateZ(Math.PI / 2);
    const wF = new THREE.Mesh(wGeo, tireMat);
    wF.position.set(0, 0.24, 0.95);
    const wRL = new THREE.Mesh(wGeo, tireMat);
    wRL.position.set(-w * 0.46, 0.24, -0.82);
    const wRR = wRL.clone();
    wRR.position.x = w * 0.46;
    g.add(wF, wRL, wRR);
  } else if (type === 'delivery_bike') {
    w = 0.82;
    l = 2.0;
    const tireMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const wGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12);
    wGeo.rotateZ(Math.PI / 2);
    const wF = new THREE.Mesh(wGeo, tireMat);
    wF.position.set(0, 0.26, 0.65);
    const wR = new THREE.Mesh(wGeo, tireMat);
    wR.position.set(0, 0.26, -0.62);
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.9, 6, 8), bumperMat);
    body.rotation.x = Math.PI / 2;
    body.position.set(0, 0.52, 0);
    const rider = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.35, 4, 8), new THREE.MeshLambertMaterial({ color: 0x334155 }));
    rider.position.set(0, 1.08, 0.08);
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
    helm.position.set(0, 1.44, 0.12);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.54), new THREE.MeshBasicMaterial({ color: colorHex }));
    box.position.set(0, 1.08, -0.5);
    g.add(wF, wR, body, rider, helm, box);
  } else {
    let pts;
    if (type === 'suv') {
      w = 2.02;
      l = 4.6;
      pts = [
        [-2.25, 0.34], [2.2, 0.34], [2.28, 0.72], [2.15, 1.12],
        [1.15, 1.2], [0.55, 1.88], [-1.85, 1.88], [-2.22, 1.18], [-2.3, 0.55],
      ];
    } else if (type === 'sedan' || type === 'cab') {
      w = 1.84;
      l = 4.4;
      pts = [
        [-2.15, 0.28], [2.12, 0.28], [2.2, 0.62], [2.05, 0.95],
        [1.05, 1.02], [0.35, 1.54], [-1.05, 1.54], [-1.75, 1.04], [-2.18, 0.95], [-2.2, 0.48],
      ];
    } else {
      // hatchback
      w = 1.74;
      l = 3.75;
      pts = [
        [-1.82, 0.28], [1.8, 0.28], [1.86, 0.62], [1.72, 0.95],
        [0.85, 1.02], [0.22, 1.52], [-1.35, 1.52], [-1.82, 0.95], [-1.86, 0.48],
      ];
    }
    g.add(makeProfileMesh(pts, w - 0.12, bodyMat));

    // Angled front & rear windshields + side windows
    const fWind = new THREE.Mesh(new THREE.BoxGeometry(w * 0.82, 0.58, 0.08), glass);
    fWind.position.set(0, type === 'suv' ? 1.52 : 1.26, type === 'suv' ? 0.86 : 0.72);
    fWind.rotation.x = -0.82;
    const sWin = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, type === 'suv' ? 0.5 : 0.4, l * 0.44), glass);
    sWin.position.set(0, type === 'suv' ? 1.52 : 1.26, -0.35);
    const fBump = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, 0.22, 0.16), bumperMat);
    fBump.position.set(0, 0.42, l * 0.49);
    const rBump = fBump.clone();
    rBump.position.z = -l * 0.49;
    g.add(fWind, sWin, fBump, rBump);

    if (type === 'cab') {
      const pl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      pl.position.set(0, 0.56, -l * 0.5 - 0.02);
      const topSign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.26), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      topSign.position.set(0, 1.66, -0.15);
      g.add(pl, topSign);
    }
    addCarWheels(g, w * 0.47, l * 0.31, -l * 0.31, type === 'suv' ? 0.38 : 0.32);
  }

  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat);
  tlL.position.set(-w * 0.32, 0.76, -l * 0.5 - 0.02);
  const tlR = tlL.clone();
  tlR.position.x = w * 0.32;
  const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.08), headMat);
  hlL.position.set(-w * 0.32, 0.72, l * 0.5 + 0.02);
  const hlR = hlL.clone();
  hlR.position.x = w * 0.32;
  g.add(tlL, tlR, hlL, hlR);

  return { mesh: g, w, l, tailMat };
}

export function spawnDynamicEntities(spline, mode) {
  const { scene } = gameState;
  if (gameState.entityGroup) scene.remove(gameState.entityGroup);
  const entityGroup = new THREE.Group();
  scene.add(entityGroup);
  gameState.entityGroup = entityGroup;
  gameState.traffic = [];
  gameState.potholes = [];
  gameState.cows = [];
  gameState.sparks = [];

  const rand = mulberry32(mode.id === 'orr' ? 884422 : 991122);

  // Empty Map: no traffic or cows
  if (mode.trafficMult <= 0) return;

  // Wandering Cows (ground level & HSR Relief Stretch)
  const cowWhite = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
  const cowBrown = new THREE.MeshLambertMaterial({ color: 0x78350f });
  for (let d = 130; d < spline.totalDist - 60; d += 165 + rand() * 110) {
    const pt = sampleSpline(spline, d);
    if (pt.y > 0.8) continue;
    const lat = -3.0 - rand() * 7.5;
    const cg = new THREE.Group();
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 1.85), cowWhite);
    b.position.y = 1.05;
    const sp = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.45, 0.75), cowBrown);
    sp.position.set(0, 1.15, -0.1);
    const hd = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.65), cowWhite);
    hd.position.set(0, 1.45, 1.05);
    cg.add(b, sp, hd);
    const cx = pt.x + pt.rx * lat;
    const cz = pt.z + pt.rz * lat;
    cg.position.set(cx, pt.y, cz);
    entityGroup.add(cg);
    gameState.cows.push({
      mesh: cg,
      dist: d,
      lat,
      x: cx,
      z: cz,
      speed: 0.9 + rand() * 0.5,
      dir: rand() < 0.5 ? 1 : -1,
      scared: 0,
      sDir: 1,
    });
  }

  // Segment-calibrated Two-Way Traffic
  const colors = [0xffffff, 0x94a3b8, 0xe11d48, 0x0284c7, 0x334155];
  function pickSpec(segIdx) {
    const r = rand();
    if (segIdx === 0) {
      if (r < 0.28) return { type: 'cab', color: 0xf8fafc, spd: 13 + rand() * 3.5 };
      if (r < 0.48) return { type: 'bmtc_bus', color: rand() < 0.55 ? 0x0284c7 : 0xdc2626, spd: 8.5 + rand() * 2 };
      if (r < 0.68) return { type: 'delivery_bike', color: rand() < 0.5 ? 0xf97316 : 0xe11d48, spd: 14 + rand() * 3.5 };
    } else if (segIdx === 1) {
      if (r < 0.30) return { type: 'bmtc_bus', color: rand() < 0.55 ? 0x0284c7 : 0xdc2626, spd: 7.5 + rand() * 2 };
      if (r < 0.55) return { type: 'suv', color: rand() < 0.5 ? 0x1e293b : 0xf1f5f9, spd: 10.5 + rand() * 3 };
    } else if (segIdx === 2) {
      if (r < 0.35) return { type: 'auto', color: 0xfacc15, spd: 10.5 + rand() * 3 };
      if (r < 0.62) return { type: 'cab', color: 0xf8fafc, spd: 12.5 + rand() * 3.5 };
    } else {
      if (r < 0.40) return { type: 'auto', color: 0xfacc15, spd: 11 + rand() * 3 };
    }
    if (r < 0.78) return { type: 'sedan', color: colors[Math.floor(rand() * colors.length)], spd: 12.5 + rand() * 3.5 };
    return { type: 'hatchback', color: colors[Math.floor(rand() * colors.length)], spd: 12 + rand() * 4 };
  }

  const segments = mode.segments || ORR_SEGMENTS;
  function spawnSide(lanes, dir, baseStep, baseGap) {
    const last = lanes.map(() => -999);
    const step = baseStep / mode.trafficMult;
    const gap = baseGap / (0.85 + 0.15 * mode.trafficMult);
    for (let d = 50; d < spline.totalDist - 40; d += step) {
      const ratio = d / spline.totalDist;
      const segIdx = getSegment(ratio, segments);
      const seg = segments[segIdx];
      const isBottleneck = (ratio > 0.18 && ratio < 0.28) || (ratio > 0.45 && ratio < 0.58);
      const prob = clamp(seg.trafficProb * mode.trafficMult * (isBottleneck ? 1.15 : 1.0), 0.18, 0.88);
      const open = Math.floor(rand() * lanes.length);
      for (let li = 0; li < lanes.length; li++) {
        if (li === open || d - last[li] < gap || rand() > prob) continue;
        last[li] = d;
        const spec = pickSpec(segIdx);
        const spd = spec.spd * seg.speedScale * mode.speedMult;
        const v = makeVehicleMesh(spec.type, spec.color);
        entityGroup.add(v.mesh);
        const pt = sampleSpline(spline, d);
        gameState.traffic.push({
          dir,
          type: spec.type,
          mesh: v.mesh,
          tailMat: v.tailMat,
          w: v.w,
          l: v.l,
          dist: d,
          lat: lanes[li],
          targetLat: lanes[li],
          speed: spd,
          baseSpeed: spd,
          weave: 1.5 + rand() * 3,
          nudge: 0,
          nearCd: 0,
          x: pt.x + pt.rx * lanes[li],
          z: pt.z + pt.rz * lanes[li],
          heading: pt.heading,
        });
      }
    }
  }
  spawnSide([-10.0, -6.5, -3.0], 1, 34, 52);
  spawnSide([3.0, 6.5, 10.0], -1, 30, 46);
}

const sparkGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });

export function spawnSparks(x, y, z) {
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.position.set(x, y + 0.85, z);
    gameState.entityGroup.add(m);
    gameState.sparks.push({
      mesh: m,
      baseY: y,
      vx: (Math.random() - 0.5) * 14,
      vy: 3 + Math.random() * 6,
      vz: (Math.random() - 0.5) * 14,
      life: 0.4,
    });
  }
}
