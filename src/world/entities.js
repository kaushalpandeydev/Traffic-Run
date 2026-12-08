import * as THREE from 'three';
import { SEGMENTS } from '../config/constants.js';
import { clamp, mulberry32 } from '../engine/math.js';
import { getSegment, sampleSpline } from '../engine/spline.js';
import { gameState } from '../game/state.js';
import { buildPotholeMesh, makePotholeTex } from './textures.js';

export function makeVehicleMesh(type, colorHex) {
  const g = new THREE.Group();
  const glass = new THREE.MeshLambertMaterial({ color: 0x1e293b });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
  let w = 1.8;
  let h = 1.4;
  let l = 4.0;

  if (type === 'bmtc_bus') {
    w = 2.6;
    h = 3.2;
    l = 9.2;
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), new THREE.MeshLambertMaterial({ color: colorHex }));
    b.position.y = h * 0.5 + 0.4;
    const st = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.45, l * 0.96), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    st.position.y = 1.8;
    g.add(b, st);
  } else if (type === 'auto') {
    w = 1.35;
    h = 1.65;
    l = 2.6;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.85, l), new THREE.MeshLambertMaterial({ color: 0x15803d }));
    base.position.y = 0.65;
    const top = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.8, l * 0.78), new THREE.MeshLambertMaterial({ color: 0xfacc15 }));
    top.position.set(0, 1.42, -0.1);
    g.add(base, top);
  } else if (type === 'delivery_bike') {
    w = 0.8;
    h = 1.3;
    l = 2.0;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.7, 1.7), new THREE.MeshLambertMaterial({ color: 0x1e293b }));
    b.position.y = 0.55;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshLambertMaterial({ color: colorHex }));
    box.position.set(0, 1.15, -0.45);
    g.add(b, box);
  } else {
    if (type === 'suv') {
      w = 2.05;
      h = 1.85;
      l = 4.6;
    } else if (type === 'sedan' || type === 'cab') {
      w = 1.82;
      h = 1.42;
      l = 4.35;
    } else {
      w = 1.72;
      h = 1.38;
      l = 3.7;
    }
    const low = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.52, l), new THREE.MeshLambertMaterial({ color: colorHex }));
    low.position.y = h * 0.26 + 0.32;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, h * 0.44, l * 0.56), glass);
    cab.position.set(0, h * 0.72 + 0.22, -0.15);
    g.add(low, cab);
    if (type === 'cab') {
      const pl = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.08), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      pl.position.set(0, 0.55, -l * 0.5 - 0.02);
      g.add(pl);
    }
  }
  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat);
  tlL.position.set(-w * 0.32, 0.75, -l * 0.5 - 0.02);
  const tlR = tlL.clone();
  tlR.position.x = w * 0.32;
  g.add(tlL, tlR);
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

  const rand = mulberry32(mode.id === 'rush' ? 884422 : 991122);

  // Segment-calibrated Organic Brown Potholes (Small ~65%, Large ~35%)
  const smallPotMat = new THREE.MeshLambertMaterial({
    map: makePotholeTex(false, 101),
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const largePotMat = new THREE.MeshLambertMaterial({
    map: makePotholeTex(true, 202),
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  let pd = 65;
  while (pd < spline.totalDist - 55) {
    const seg = SEGMENTS[getSegment(pd / spline.totalDist)];
    const pt = sampleSpline(spline, pd);
    const isLarge = rand() < 0.35;
    const r = isLarge ? 1.55 + rand() * 0.30 : 0.95 + rand() * 0.20;
    const lat = isLarge ? -3.2 - rand() * 6.8 : -2.2 - rand() * 8.8;
    const holder = new THREE.Group();
    const m = buildPotholeMesh(isLarge, r, Math.floor(pd * 17), isLarge ? largePotMat : smallPotMat);
    m.rotation.y = rand() * Math.PI * 2;
    holder.add(m);
    const px = pt.x + pt.rx * lat;
    const pz = pt.z + pt.rz * lat;
    holder.position.set(px, pt.y + 0.06, pz);
    holder.rotation.order = 'YXZ';
    holder.rotation.set(pt.pitch, pt.heading, 0);
    entityGroup.add(holder);
    gameState.potholes.push({ x: px, z: pz, r, size: isLarge ? 'large' : 'small', cd: 0 });
    pd += (seg.potholeStep / mode.potholeMult) * (0.75 + rand() * 0.5);
  }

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

  function spawnSide(lanes, dir, baseStep, baseGap) {
    const last = lanes.map(() => -999);
    const step = baseStep / mode.trafficMult;
    const gap = baseGap / (0.85 + 0.15 * mode.trafficMult);
    for (let d = 50; d < spline.totalDist - 40; d += step) {
      const segIdx = getSegment(d / spline.totalDist);
      const seg = SEGMENTS[segIdx];
      const prob = clamp(seg.trafficProb * mode.trafficMult, 0.18, 0.85);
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
