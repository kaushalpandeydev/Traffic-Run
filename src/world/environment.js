import * as THREE from 'three';
import { FOOTPATH_W, ROAD_WIDTH, SIGNBOARDS } from '../config/constants.js';
import { mulberry32 } from '../engine/math.js';
import { isClearOfRoad, sampleSpline } from '../engine/spline.js';
import { gameState } from '../game/state.js';
import { makeAsphaltTex, makeChevronTex, makeFacadeTex, makeSignTex } from './textures.js';

export function buildStaticWorld(spline) {
  const { scene } = gameState;
  if (gameState.worldGroup) scene.remove(gameState.worldGroup);
  const worldGroup = new THREE.Group();
  scene.add(worldGroup);
  gameState.worldGroup = worldGroup;

  const s = spline.samples;
  const halfW = ROAD_WIDTH * 0.5;
  const rand = mulberry32(42077);

  function ribbon(lOff, rOff, yOff, matOrColor, polyOffset = false) {
    const pos = [];
    const uvs = [];
    const idx = [];
    for (let i = 0; i < s.length; i++) {
      const p = s[i];
      const vCoord = p.dist / 16;
      pos.push(p.x + p.rx * lOff, p.y + yOff, p.z + p.rz * lOff);
      pos.push(p.x + p.rx * rOff, p.y + yOff, p.z + p.rz * rOff);
      uvs.push(0, vCoord, 1, vCoord);
      if (i < s.length - 1) {
        const b = i * 2;
        // Winding order so FrontSide faces upward (+Y)
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat =
      typeof matOrColor === 'number'
        ? new THREE.MeshLambertMaterial({
            color: matOrColor,
            side: THREE.FrontSide,
            polygonOffset: polyOffset,
            polygonOffsetFactor: polyOffset ? -2 : 0,
            polygonOffsetUnits: polyOffset ? -2 : 0,
          })
        : matOrColor;
    return new THREE.Mesh(geo, mat);
  }

  // 100% Opaque Daylight Tarmac Road (FrontSide)
  const asphaltMat = new THREE.MeshLambertMaterial({
    map: makeAsphaltTex(),
    side: THREE.FrontSide,
  });
  worldGroup.add(ribbon(-halfW, halfW, 0, asphaltMat));
  worldGroup.add(ribbon(-halfW - FOOTPATH_W, -halfW, 0.16, 0xcbd5e1, true));
  worldGroup.add(ribbon(halfW, halfW + FOOTPATH_W, 0.16, 0xcbd5e1, true));
  worldGroup.add(ribbon(-halfW + 0.15, -halfW + 0.35, 0.025, 0xfacc15, true));
  worldGroup.add(ribbon(halfW - 0.35, halfW - 0.15, 0.025, 0xfacc15, true));
  worldGroup.add(ribbon(-0.85, 0.85, 0.05, 0x1e293b, true));

  // Continuous 1.4m Solid Concrete Bridge Deck Slabs, Parapets, Chevrons, Piers & Service Roads
  const deckThick = 1.4;
  const fasciaMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8, side: THREE.DoubleSide });
  const parapetMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const chevronMat = new THREE.MeshBasicMaterial({
    map: makeChevronTex(),
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const pierMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const serviceMat = new THREE.MeshLambertMaterial({ color: 0x475569 });

  const slabPos = [];
  const slabIdx = [];
  let vCursor = 0;
  const pushQuad = (a, b, c, d) => {
    slabPos.push(...a, ...b, ...c, ...d);
    slabIdx.push(vCursor, vCursor + 1, vCursor + 2, vCursor, vCursor + 2, vCursor + 3);
    vCursor += 4;
  };
  const deckHalf = halfW + FOOTPATH_W;
  for (let i = 0; i < s.length - 1; i++) {
    const p0 = s[i];
    const p1 = s[i + 1];
    if (p0.y > 0.14 || p1.y > 0.14) {
      const bot0 = Math.max(-0.2, p0.y - deckThick);
      const bot1 = Math.max(-0.2, p1.y - deckThick);
      const lTop0 = [p0.x - p0.rx * deckHalf, p0.y + 0.16, p0.z - p0.rz * deckHalf];
      const rTop0 = [p0.x + p0.rx * deckHalf, p0.y + 0.16, p0.z + p0.rz * deckHalf];
      const lBot0 = [p0.x - p0.rx * deckHalf, bot0, p0.z - p0.rz * deckHalf];
      const rBot0 = [p0.x + p0.rx * deckHalf, bot0, p0.z + p0.rz * deckHalf];
      const lTop1 = [p1.x - p1.rx * deckHalf, p1.y + 0.16, p1.z - p1.rz * deckHalf];
      const rTop1 = [p1.x + p1.rx * deckHalf, p1.y + 0.16, p1.z + p1.rz * deckHalf];
      const lBot1 = [p1.x - p1.rx * deckHalf, bot1, p1.z - p1.rz * deckHalf];
      const rBot1 = [p1.x + p1.rx * deckHalf, bot1, p1.z + p1.rz * deckHalf];
      pushQuad(lTop0, lBot0, lBot1, lTop1);
      pushQuad(rTop1, rBot1, rBot0, rTop0);
      pushQuad(lBot0, rBot0, rBot1, lBot1);
    }
  }
  if (slabPos.length > 0) {
    const slabGeo = new THREE.BufferGeometry();
    slabGeo.setAttribute('position', new THREE.Float32BufferAttribute(slabPos, 3));
    slabGeo.setIndex(slabIdx);
    slabGeo.computeVertexNormals();
    worldGroup.add(new THREE.Mesh(slabGeo, fasciaMat));
  }

  for (let i = 1; i < s.length - 1; i++) {
    const p = s[i];
    if (p.y > 0.25) {
      const segLen = Math.hypot(s[i + 1].x - p.x, s[i + 1].z - p.z) + 0.45;
      [-halfW - 0.35, halfW + 0.35].forEach((off) => {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.15, segLen), parapetMat);
        wall.position.set(p.x + p.rx * off, p.y + 0.58, p.z + p.rz * off);
        wall.rotation.order = 'YXZ';
        wall.rotation.set(p.pitch, p.heading, 0);
        worldGroup.add(wall);
        if (i % 2 === 0) {
          const strip = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, segLen * 0.9), chevronMat);
          strip.position.set(p.x + p.rx * off, p.y + 0.96, p.z + p.rz * off);
          strip.rotation.order = 'YXZ';
          strip.rotation.set(p.pitch, p.heading, 0);
          worldGroup.add(strip);
        }
      });
      if (p.y > 1.6 && i % 4 === 0) {
        [-halfW * 0.55, halfW * 0.55].forEach((po) => {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, p.y + 0.25, 2.2), pierMat);
          pier.position.set(p.x + p.rx * po, (p.y - 0.25) * 0.5, p.z + p.rz * po);
          pier.rotation.y = p.heading;
          worldGroup.add(pier);
        });
        const under = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH + 14, 24), serviceMat);
        under.rotation.x = -Math.PI / 2;
        under.rotation.z = -p.heading;
        under.position.set(p.x, -0.05, p.z);
        worldGroup.add(under);
      }
    }
  }

  // Instanced Yellow-and-Black Center Divider Blocks & White Dashed Lanes
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const yMats = [];
  const bMats = [];
  const dashMats = [];
  for (let i = 1; i < s.length - 1; i += 2) {
    dummy.position.set(s[i].x, s[i].y + 0.07, s[i].z);
    dummy.rotation.set(s[i].pitch, s[i].heading, 0);
    dummy.updateMatrix();
    if (Math.floor(i / 2) % 2 === 0) yMats.push(dummy.matrix.clone());
    else bMats.push(dummy.matrix.clone());
  }
  const divGeo = new THREE.BoxGeometry(1.45, 0.09, 2.8);
  const yInst = new THREE.InstancedMesh(
    divGeo,
    new THREE.MeshLambertMaterial({ color: 0xfacc15, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    yMats.length
  );
  yMats.forEach((m, i) => yInst.setMatrixAt(i, m));
  const bInst = new THREE.InstancedMesh(
    divGeo,
    new THREE.MeshLambertMaterial({ color: 0x0f172a, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    bMats.length
  );
  bMats.forEach((m, i) => bInst.setMatrixAt(i, m));
  worldGroup.add(yInst, bInst);

  for (let i = 2; i < s.length - 2; i += 3) {
    [-8.6, -4.8, 4.8, 8.6].forEach((lx) => {
      dummy.position.set(s[i].x + s[i].rx * lx, s[i].y + 0.03, s[i].z + s[i].rz * lx);
      dummy.rotation.set(s[i].pitch, s[i].heading, 0);
      dummy.updateMatrix();
      dashMats.push(dummy.matrix.clone());
    });
  }
  const dashGeo = new THREE.PlaneGeometry(0.2, 2.7);
  dashGeo.rotateX(-Math.PI / 2);
  const dashInst = new THREE.InstancedMesh(
    dashGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    dashMats.length
  );
  dashMats.forEach((m, i) => dashInst.setMatrixAt(i, m));
  worldGroup.add(dashInst);

  // Overhead Green-and-White Bangalore Highway Signboards
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  SIGNBOARDS.forEach((sb) => {
    const pt = sampleSpline(spline, Math.max(14, sb.ratio * spline.totalDist));
    const g = new THREE.Group();
    g.position.set(pt.x, pt.y, pt.z);
    g.rotation.y = pt.heading;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 7.6, 8), steelMat);
    pL.position.set(-halfW - 1.2, 3.8, 0);
    const pR = pL.clone();
    pR.position.x = halfW + 1.2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 3.2, 0.45, 0.45), steelMat);
    beam.position.set(0, 7.2, 0);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(17.5, 2.7, 0.26),
      new THREE.MeshBasicMaterial({ map: makeSignTex(sb.text, '#046c4e', '#ffffff') })
    );
    board.position.set(0, 7.35, 0);
    g.add(pL, pR, beam, board);
    worldGroup.add(g);
  });

  // Finish Arch
  const fin = sampleSpline(spline, spline.totalDist - 12);
  const arch = new THREE.Group();
  arch.position.set(fin.x, fin.y, fin.z);
  arch.rotation.y = fin.heading;
  const fpL = new THREE.Mesh(new THREE.BoxGeometry(1, 8, 1), new THREE.MeshLambertMaterial({ color: 0x059669 }));
  fpL.position.set(-halfW - 1, 4, 0);
  const fpR = fpL.clone();
  fpR.position.x = halfW + 1;
  const fBoard = new THREE.Mesh(
    new THREE.BoxGeometry(ROAD_WIDTH + 2.4, 2.4, 0.35),
    new THREE.MeshBasicMaterial({ map: makeSignTex('🏁 FINISH • HSR LAYOUT 27TH MAIN', '#065f46', '#fde047') })
  );
  fBoard.position.set(0, 7.2, 0);
  arch.add(fpL, fpR, fBoard);
  worldGroup.add(arch);

  // Zone-Based Bangalore Cityscape & Agara Lake
  const techMat = new THREE.MeshStandardMaterial({
    map: makeFacadeTex('#1e3a5f', '#7dd3fc', 6, 10),
    roughness: 0.25,
    metalness: 0.4,
  });
  const commMat = new THREE.MeshLambertMaterial({ map: makeFacadeTex('#e2e8f0', '#38bdf8', 5, 6) });
  const aptMats = [
    new THREE.MeshLambertMaterial({ map: makeFacadeTex('#fed7aa', '#334155', 4, 5) }),
    new THREE.MeshLambertMaterial({ map: makeFacadeTex('#fef08a', '#334155', 4, 5) }),
    new THREE.MeshLambertMaterial({ map: makeFacadeTex('#e2e8f0', '#334155', 4, 5) }),
  ];
  const metroMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const leafGreen = new THREE.MeshLambertMaterial({ color: 0x16a34a });
  const leafOrange = new THREE.MeshLambertMaterial({ color: 0xf97316 });
  const shopColors = [0xe11d48, 0x0284c7, 0xd97706, 0x059669];

  function addTree(tx, tz, mat) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 3.2, 6), trunkMat);
    tr.position.set(tx, 1.6, tz);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.7, 0), mat);
    cr.position.set(tx, 4.5, tz);
    worldGroup.add(tr, cr);
  }

  // Shimmering Blue Agara Lake (Zone 3)
  const lakePt = sampleSpline(spline, spline.totalDist * 0.66);
  const lake = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 140),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.35 })
  );
  lake.rotation.x = -Math.PI / 2;
  lake.position.set(lakePt.x + lakePt.rx * 88, -0.05, lakePt.z + lakePt.rz * 88);
  worldGroup.add(lake);

  for (let d = 16; d < spline.totalDist - 16; d += 22) {
    const ratio = d / spline.totalDist;
    const pt = sampleSpline(spline, d);

    // Namma Metro Portal Viaduct (Zone 1: Ecospace -> Bellandur)
    if (ratio < 0.30 && Math.floor(d / 22) % 2 === 0) {
      const sOff = halfW + 4.4;
      const pLx = pt.x - pt.rx * sOff;
      const pLz = pt.z - pt.rz * sOff;
      const pRx = pt.x + pt.rx * sOff;
      const pRz = pt.z + pt.rz * sOff;
      if (isClearOfRoad(pLx, pLz, 1.0, spline) && isClearOfRoad(pRx, pRz, 1.0, spline)) {
        const h = Math.max(10.2, pt.y + 9.2);
        const pL = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), metroMat);
        pL.position.set(pLx, h * 0.5, pLz);
        pL.rotation.y = pt.heading;
        const pR = new THREE.Mesh(new THREE.BoxGeometry(1.8, h, 1.8), metroMat);
        pR.position.set(pRx, h * 0.5, pRz);
        pR.rotation.y = pt.heading;
        const beam = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 10.5, 1.3, 1.9), metroMat);
        beam.position.set(pt.x, h, pt.z);
        beam.rotation.y = pt.heading;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 46), metroMat);
        deck.position.set(pt.x, h + 1.3, pt.z);
        deck.rotation.y = pt.heading;
        worldGroup.add(pL, pR, beam, deck);
      }
    }

    [-1, 1].forEach((side) => {
      if (ratio > 0.56 && ratio < 0.76 && side === 1) {
        if (rand() < 0.65) {
          const tx = pt.x + pt.rx * (halfW + 6.5);
          const tz = pt.z + pt.rz * (halfW + 6.5);
          if (isClearOfRoad(tx, tz, 2.2, spline)) addTree(tx, tz, rand() < 0.4 ? leafOrange : leafGreen);
        }
        return;
      }
      let bw, bh, bd, mat;
      let shop = false;
      if (ratio < 0.26) {
        bw = 12 + rand() * 8;
        bh = 22 + rand() * 24;
        bd = 14 + rand() * 8;
        mat = techMat;
      } else if (ratio < 0.56) {
        bw = 10 + rand() * 6;
        bh = 10 + rand() * 14;
        bd = 12 + rand() * 6;
        mat = commMat;
        shop = rand() < 0.45;
      } else {
        bw = 9 + rand() * 5;
        bh = 8 + rand() * 10;
        bd = 10 + rand() * 5;
        mat = aptMats[Math.floor(rand() * aptMats.length)];
        shop = rand() < 0.55;
      }

      const rad = Math.hypot(bw, bd) * 0.5;
      const off = halfW + FOOTPATH_W + rad + 4 + rand() * 6;
      const bx = pt.x + pt.rx * side * off;
      const bz = pt.z + pt.rz * side * off;
      if (isClearOfRoad(bx, bz, rad, spline)) {
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), mat);
        bldg.position.set(bx, bh * 0.5, bz);
        bldg.rotation.y = pt.heading;
        worldGroup.add(bldg);
        if (shop) {
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(0.3, 1.1, bd * 0.6),
            new THREE.MeshBasicMaterial({ color: shopColors[Math.floor(rand() * shopColors.length)] })
          );
          board.position.set(bx - pt.rx * side * (bw * 0.5 + 0.2), 3.3, bz - pt.rz * side * (bw * 0.5 + 0.2));
          board.rotation.y = pt.heading;
          worldGroup.add(board);
        }
      }
      if (rand() < 0.42) {
        const tx = pt.x + pt.rx * side * (halfW + 5.8);
        const tz = pt.z + pt.rz * side * (halfW + 5.8);
        if (isClearOfRoad(tx, tz, 2.2, spline)) addTree(tx, tz, rand() < 0.35 ? leafOrange : leafGreen);
      }
    });
  }
}
