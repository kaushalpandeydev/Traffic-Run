import * as THREE from 'three';
import { FOOTPATH_W, MODES, ROAD_WIDTH, VARTHUR_GPS } from '../config/constants.js';
import { VARTHUR_POIS } from '../config/varthurOsmData.js';
import { mulberry32 } from '../engine/math.js';
import { isClearOfRoad, sampleSpline } from '../engine/spline.js';
import { gameState } from '../game/state.js';
import { makeAsphaltTex, makeChevronTex, makeFacadeTex, makeShopSignTex, makeSignTex } from './textures.js';

export function buildStaticWorld(spline, mode = MODES.bengaluru) {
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

  const isVarthur = mode.routeKey === 'varthur';
  const signboards = mode.signboards || MODES.bengaluru.signboards;
  const finishText = mode.finishText || MODES.bengaluru.finishText;
  const rumblerRatios = mode.rumblerRatios || MODES.bengaluru.rumblerRatios;

  // Overhead Green-and-White Bangalore Highway Signboards
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
  signboards.forEach((sb) => {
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
    new THREE.MeshBasicMaterial({ map: makeSignTex(finishText, '#065f46', '#fde047') })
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
  const leafDark = new THREE.MeshLambertMaterial({ color: 0x15803d });
  const leafPink = new THREE.MeshLambertMaterial({ color: 0xf472b6 });
  const leafOrange = new THREE.MeshLambertMaterial({ color: 0xf97316 });

  const techSignMats = [
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('ECOSPACE IT PARK', '#0f172a', '#38bdf8') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('ORR TECH CORRIDOR', '#1e293b', '#facc15') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('BELLANDUR TECH', '#0f172a', '#34d399') }),
  ];
  const indiranagarSignMats = [
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('THIRD WAVE COFFEE', '#1e293b', '#fde68a') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('100FT RD BISTRO', '#7c2d12', '#ffffff') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('INDIRANAGAR CAFE', '#065f46', '#fde047') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('CMH DARSHINI', '#b91c1c', '#fef08a') }),
  ];
  const sobhaSignMat = new THREE.MeshBasicMaterial({
    map: makeShopSignTex('SOBHA DREAM ACRES', '#0f172a', '#34d399'),
  });
  const darshiniSignMats = [
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('UDUPI DARSHINI', '#b91c1c', '#fef08a') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('FILTER COFFEE', '#78350f', '#fde68a') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('HSR BAKERY', '#047857', '#ffffff') }),
    new THREE.MeshBasicMaterial({ map: makeShopSignTex('TIFFINS & CHAI', '#1d4ed8', '#fef08a') }),
  ];

  const poleMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const whiteTopMat = new THREE.MeshLambertMaterial({
    color: 0x94a3b8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const tarPatchMat = new THREE.MeshLambertMaterial({
    color: 0x1e293b,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const rumblerMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const puddleMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.12,
    metalness: 0.65,
    transparent: true,
    opacity: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0f172a,
    transparent: true,
    opacity: 0.22,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });

  function addTree(tx, tz, mat, isCanopy = false) {
    const h = isCanopy ? 4.4 : 3.2;
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, h, 6), trunkMat);
    tr.position.set(tx, h * 0.5, tz);
    const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(isCanopy ? 4.2 : 2.7, 0), mat);
    cr.scale.set(isCanopy ? 1.45 : 1.0, isCanopy ? 0.72 : 1.0, isCanopy ? 1.45 : 1.0);
    cr.position.set(tx, h + (isCanopy ? 1.4 : 1.3), tz);
    worldGroup.add(tr, cr);
  }

  function addLake(ratioTarget, sideSign) {
    const lPt = sampleSpline(spline, spline.totalDist * ratioTarget);
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 140),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.35 })
    );
    lake.rotation.x = -Math.PI / 2;
    lake.position.set(lPt.x + lPt.rx * sideSign * 88, -0.05, lPt.z + lPt.rz * sideSign * 88);
    worldGroup.add(lake);

    // Marsh / hyacinth patches & lakeside fence posts along the edge
    const marshMat = new THREE.MeshLambertMaterial({ color: 0x65a30d });
    const fenceMat = new THREE.MeshLambertMaterial({ color: 0x64748b });
    for (let k = -3; k <= 3; k++) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(7 + rand() * 5, 7), marshMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(
        lPt.x + lPt.rx * sideSign * (24 + rand() * 14) + lPt.tx * k * 24,
        -0.02,
        lPt.z + lPt.rz * sideSign * (24 + rand() * 14) + lPt.tz * k * 24
      );
      worldGroup.add(m);

      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.5, 0.22), fenceMat);
      post.position.set(
        lPt.x + lPt.rx * sideSign * (halfW + FOOTPATH_W + 1.2) + lPt.tx * k * 22,
        0.75,
        lPt.z + lPt.rz * sideSign * (halfW + FOOTPATH_W + 1.2) + lPt.tz * k * 22
      );
      worldGroup.add(post);
    }
  }

  function addPetrolPump(px, pz, heading, brand) {
    const pg = new THREE.Group();
    pg.position.set(px, 0, pz);
    pg.rotation.y = heading;

    const isBP = /bharat/i.test(brand);
    const isHP = /hindustan/i.test(brand);
    const canopyCol = isBP ? 0xfacc15 : isHP ? 0xdc2626 : 0xf97316;
    const accentCol = isBP ? 0x1d4ed8 : isHP ? 0x1e3a8a : 0x0f172a;

    const pad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.16, 14), new THREE.MeshLambertMaterial({ color: 0x94a3b8 }));
    pad.position.y = 0.08;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(14, 0.75, 11), new THREE.MeshLambertMaterial({ color: canopyCol }));
    canopy.position.y = 5.2;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(14.1, 0.25, 11.1), new THREE.MeshBasicMaterial({ color: accentCol }));
    trim.position.y = 5.55;

    const pillarGeo = new THREE.CylinderGeometry(0.22, 0.25, 5.0, 8);
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    [[-5.5, -4], [5.5, -4], [-5.5, 4], [5.5, 4]].forEach(([cx, cz]) => {
      const pil = new THREE.Mesh(pillarGeo, pillarMat);
      pil.position.set(cx, 2.5, cz);
      pg.add(pil);
    });

    const pumpMat = new THREE.MeshLambertMaterial({ color: canopyCol });
    [-2.5, 2.5].forEach((ix) => {
      const island = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.5, 2.4), pumpMat);
      island.position.set(ix, 0.85, 0);
      pg.add(island);
    });

    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 6.4, 2.2),
      new THREE.MeshBasicMaterial({ map: makeShopSignTex(brand.toUpperCase().slice(0, 18), isBP ? '#eab308' : isHP ? '#b91c1c' : '#ea580c', '#ffffff') })
    );
    pylon.position.set(-7.2, 3.2, 5.8);

    pg.add(pad, canopy, trim, pylon);
    worldGroup.add(pg);
  }

  function addPark(px, pz, heading) {
    const pk = new THREE.Group();
    pk.position.set(px, 0, pz);
    pk.rotation.y = heading;

    const lawn = new THREE.Mesh(new THREE.BoxGeometry(20, 0.14, 20), new THREE.MeshLambertMaterial({ color: 0x22c55e }));
    lawn.position.y = 0.07;
    const path = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 19), new THREE.MeshLambertMaterial({ color: 0xd6d3d1 }));
    path.position.y = 0.08;
    pk.add(lawn, path);

    [[-6, -6], [6, -5], [-5, 6], [6, 5], [0, -7]].forEach(([tx, tz], idx) => {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 3.2, 6), trunkMat);
      tr.position.set(tx, 1.6, tz);
      const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), idx % 2 === 0 ? leafGreen : leafPink);
      cr.position.set(tx, 4.4, tz);
      pk.add(tr, cr);
    });
    worldGroup.add(pk);
  }

  // Lakes & Route-Specific Landmarks
  if (isVarthur) {
    // Project real OSM Petrol Pumps, Parks & Named Buildings along Indiranagar -> Varthur
    const [lon0, lat0] = VARTHUR_GPS[0];
    const cosLat = Math.cos((lat0 * Math.PI) / 180);
    const scale = mode.routeScale || 0.34;
    const projectPoi = (lon, lat) => ({
      x: (lon - lon0) * 111320 * cosLat * scale,
      z: -(lat - lat0) * 110540 * scale,
    });
    const placeClearPoi = (lon, lat, ratio, radius, builder) => {
      const p = projectPoi(lon, lat);
      const sp = sampleSpline(spline, ratio * spline.totalDist);
      let px = p.x;
      let pz = p.z;
      if (!isClearOfRoad(px, pz, radius, spline)) {
        const latOff = (px - sp.x) * sp.rx + (pz - sp.z) * sp.rz;
        const side = latOff >= 0 ? 1 : -1;
        const safeOff = halfW + FOOTPATH_W + radius + 4.5;
        px = sp.x + sp.rx * side * safeOff;
        pz = sp.z + sp.rz * side * safeOff;
      }
      if (isClearOfRoad(px, pz, radius, spline)) builder(px, pz, sp.heading);
    };

    VARTHUR_POIS.petrolPumps.forEach((pp) => {
      placeClearPoi(pp.lon, pp.lat, pp.ratio, 8.5, (x, z, h) => addPetrolPump(x, z, h, pp.name));
    });
    VARTHUR_POIS.parks.forEach((pk) => {
      placeClearPoi(pk.lon, pk.lat, pk.ratio, 10.5, (x, z, h) => addPark(x, z, h));
    });
    VARTHUR_POIS.buildings.forEach((b) => {
      placeClearPoi(b.lon, b.lat, b.ratio, 7.5, (x, z, h) => {
        const bh = 14 + rand() * 14;
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(11, bh, 12), commMat);
        bldg.position.set(x, bh * 0.5, z);
        bldg.rotation.y = h;
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(10.2, 1.8, 0.35),
          new THREE.MeshBasicMaterial({ map: makeShopSignTex(b.name.toUpperCase().slice(0, 20), '#0f172a', '#fde68a') })
        );
        sign.position.set(x, bh * 0.72, z);
        sign.rotation.y = h;
        worldGroup.add(bldg, sign);
      });
    });

    // Varthur Lake (Zone 4, right side)
    addLake(0.84, 1);

    // HAL Airport Runway, Perimeter Wall & ATC Control Tower (Zone 2, right side)
    const halPt = sampleSpline(spline, spline.totalDist * 0.40);
    const halGroup = new THREE.Group();
    halGroup.position.set(halPt.x + halPt.rx * 62, 0, halPt.z + halPt.rz * 62);
    halGroup.rotation.y = halPt.heading;

    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 240),
      new THREE.MeshLambertMaterial({ color: 0x334155 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.y = -0.05;
    const atcBase = new THREE.Mesh(
      new THREE.CylinderGeometry(2.6, 3.6, 24, 10),
      new THREE.MeshLambertMaterial({ color: 0xe2e8f0 })
    );
    atcBase.position.set(-22, 12, -20);
    const atcCab = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 3.2, 4.2, 10),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.5 })
    );
    atcCab.position.set(-22, 25.5, -20);
    const planeFuselage = new THREE.Mesh(
      new THREE.CapsuleGeometry(1.4, 14, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 })
    );
    planeFuselage.rotation.x = Math.PI / 2;
    planeFuselage.position.set(0, 2.2, 18);
    const planeWing = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.25, 3.2),
      new THREE.MeshLambertMaterial({ color: 0xcbd5e1 })
    );
    planeWing.position.set(0, 2.1, 18);
    halGroup.add(runway, atcBase, atcCab, planeFuselage, planeWing);
    worldGroup.add(halGroup);
  } else {
    // Bellandur Lake (Zone 2) & Agara Lake (Zone 3)
    addLake(0.24, 1);
    addLake(0.66, 1);
  }

  // Yellow/white rumbler strips before flyovers
  rumblerRatios.forEach((rPos) => {
    const rPt = sampleSpline(spline, spline.totalDist * rPos);
    for (let sIdx = 0; sIdx < 4; sIdx++) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH * 0.44, 0.45), rumblerMat);
      strip.rotation.x = -Math.PI / 2;
      strip.rotation.z = -rPt.heading;
      strip.position.set(
        rPt.x - rPt.rx * (halfW * 0.52) + rPt.tx * (sIdx * 1.4),
        rPt.y + 0.035,
        rPt.z - rPt.rz * (halfW * 0.52) + rPt.tz * (sIdx * 1.4)
      );
      worldGroup.add(strip);
    }
  });

  for (let d = 16; d < spline.totalDist - 16; d += 22) {
    const ratio = d / spline.totalDist;
    const pt = sampleSpline(spline, d);

    // White-topping concrete patches & tarred repair patches on ORR
    if (ratio > 0.26 && ratio < 0.62 && Math.floor(d / 22) % 3 === 0) {
      const wt = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH * 0.45, 16), whiteTopMat);
      wt.rotation.x = -Math.PI / 2;
      wt.rotation.z = -pt.heading;
      wt.position.set(pt.x - pt.rx * (halfW * 0.5), pt.y + 0.015, pt.z - pt.rz * (halfW * 0.5));
      worldGroup.add(wt);
    } else if (rand() < 0.28) {
      const tp = new THREE.Mesh(new THREE.PlaneGeometry(3.2 + rand() * 3.5, 4 + rand() * 5), tarPatchMat);
      tp.rotation.x = -Math.PI / 2;
      tp.rotation.z = -pt.heading;
      const tLat = -2 - rand() * 8;
      tp.position.set(pt.x + pt.rx * tLat, pt.y + 0.02, pt.z + pt.rz * tLat);
      worldGroup.add(tp);
    }

    // Water puddles near lakes
    if (
      (!isVarthur && ((ratio > 0.20 && ratio < 0.30) || (ratio > 0.60 && ratio < 0.72))) ||
      (isVarthur && ratio > 0.78 && ratio < 0.90)
    ) {
      if (rand() < 0.4) {
        const pud = new THREE.Mesh(new THREE.CircleGeometry(1.4 + rand() * 1.1, 10), puddleMat);
        pud.rotation.x = -Math.PI / 2;
        const pLat = -halfW + 1.8 + rand() * 3.2;
        pud.position.set(pt.x + pt.rx * pLat, pt.y + 0.025, pt.z + pt.rz * pLat);
        worldGroup.add(pud);
      }
    }

    // Warm Bengaluru streetlights along footpaths
    if (Math.floor(d / 22) % 2 === 0 && pt.y < 1.2) {
      const lOff = halfW + 1.1;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6.2, 6), poleMat);
      pole.position.set(pt.x - pt.rx * lOff, pt.y + 3.1, pt.z - pt.rz * lOff);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.12), poleMat);
      arm.position.set(pt.x - pt.rx * (lOff - 0.8), pt.y + 6.1, pt.z - pt.rz * (lOff - 0.8));
      arm.rotation.y = pt.heading;
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.35), lampGlowMat);
      bulb.position.set(pt.x - pt.rx * (lOff - 1.5), pt.y + 6.0, pt.z - pt.rz * (lOff - 1.5));
      bulb.rotation.y = pt.heading;
      worldGroup.add(pole, arm, bulb);
    }

    // Namma Metro Portal Viaduct (ORR Zone 1 only)
    if (!isVarthur && ratio < 0.30 && Math.floor(d / 22) % 2 === 0) {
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
      // Skip buildings on lake / HAL runway sides
      if (!isVarthur && ratio > 0.56 && ratio < 0.76 && side === 1) {
        if (rand() < 0.65) {
          const tx = pt.x + pt.rx * (halfW + 6.5);
          const tz = pt.z + pt.rz * (halfW + 6.5);
          if (isClearOfRoad(tx, tz, 2.2, spline)) addTree(tx, tz, rand() < 0.4 ? leafOrange : leafGreen);
        }
        return;
      }
      if (isVarthur && ((ratio > 0.28 && ratio < 0.50) || (ratio > 0.78 && ratio < 0.90)) && side === 1) {
        if (rand() < 0.6) {
          const tx = pt.x + pt.rx * (halfW + 6.5);
          const tz = pt.z + pt.rz * (halfW + 6.5);
          if (isClearOfRoad(tx, tz, 2.2, spline)) addTree(tx, tz, rand() < 0.4 ? leafOrange : leafGreen);
        }
        return;
      }

      let bw, bh, bd, mat;
      let shop = false;
      if (isVarthur) {
        if (ratio < 0.24) {
          bw = 9 + rand() * 5;
          bh = 9 + rand() * 9;
          bd = 11 + rand() * 5;
          mat = commMat;
          shop = true;
        } else if (ratio < 0.74) {
          bw = 11 + rand() * 6;
          bh = 12 + rand() * 16;
          bd = 12 + rand() * 6;
          mat = ratio < 0.56 ? techMat : commMat;
          shop = rand() < 0.45;
        } else {
          // Sobha Dream Acres / Varthur high-rise apartments
          bw = 13 + rand() * 6;
          bh = 22 + rand() * 18;
          bd = 13 + rand() * 6;
          mat = aptMats[Math.floor(rand() * aptMats.length)];
          shop = rand() < 0.35;
        }
      } else if (ratio < 0.26) {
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
        if (!isVarthur && ratio < 0.26 && rand() < 0.5) {
          const tSign = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 2.2, bd * 0.72),
            techSignMats[Math.floor(rand() * techSignMats.length)]
          );
          tSign.position.set(bx - pt.rx * side * (bw * 0.5 + 0.25), bh * 0.78, bz - pt.rz * side * (bw * 0.5 + 0.25));
          tSign.rotation.y = pt.heading;
          worldGroup.add(tSign);
        } else if (isVarthur && ratio > 0.88 && rand() < 0.65) {
          const sSign = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, bd * 0.72), sobhaSignMat);
          sSign.position.set(bx - pt.rx * side * (bw * 0.5 + 0.25), bh * 0.75, bz - pt.rz * side * (bw * 0.5 + 0.25));
          sSign.rotation.y = pt.heading;
          worldGroup.add(sSign);
        } else if (shop) {
          const signs = isVarthur && ratio < 0.24 ? indiranagarSignMats : darshiniSignMats;
          const board = new THREE.Mesh(
            new THREE.BoxGeometry(0.35, 1.4, bd * 0.7),
            signs[Math.floor(rand() * signs.length)]
          );
          board.position.set(bx - pt.rx * side * (bw * 0.5 + 0.25), 3.4, bz - pt.rz * side * (bw * 0.5 + 0.25));
          board.rotation.y = pt.heading;
          worldGroup.add(board);
        }
      }
      // Dense rain-tree canopies with pink Tabebuia blossoms & dappled shadows (HSR on ORR, Indiranagar 100ft Rd on Varthur)
      if ((!isVarthur && ratio > 0.76) || (isVarthur && ratio < 0.24)) {
        const tx = pt.x + pt.rx * side * (halfW + 4.8);
        const tz = pt.z + pt.rz * side * (halfW + 4.8);
        if (isClearOfRoad(tx, tz, 2.2, spline)) {
          const cMat = rand() < 0.35 ? leafPink : rand() < 0.65 ? leafDark : leafGreen;
          addTree(tx, tz, cMat, true);
          if (rand() < 0.55) {
            const sh = new THREE.Mesh(new THREE.CircleGeometry(4.5, 8), shadowMat);
            sh.rotation.x = -Math.PI / 2;
            sh.position.set(pt.x + pt.rx * side * (halfW * 0.48), pt.y + 0.025, pt.z + pt.rz * side * (halfW * 0.48));
            worldGroup.add(sh);
          }
        }
      } else if (rand() < 0.42) {
        const tx = pt.x + pt.rx * side * (halfW + 5.8);
        const tz = pt.z + pt.rz * side * (halfW + 5.8);
        if (isClearOfRoad(tx, tz, 2.2, spline)) addTree(tx, tz, rand() < 0.35 ? leafOrange : leafGreen);
      }
    });
  }
}
