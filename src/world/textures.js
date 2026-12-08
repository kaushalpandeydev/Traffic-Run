import * as THREE from 'three';
import { mulberry32 } from '../engine/math.js';

export function makeSkyTex(topCol, midCol, horCol) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, topCol);
  grad.addColorStop(0.45, midCol);
  grad.addColorStop(0.72, horCol);
  grad.addColorStop(1.0, horCol);
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  return new THREE.CanvasTexture(c);
}

export function makeSignTex(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 192;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 1024, 192);
  g.strokeStyle = '#ffffff';
  g.lineWidth = 10;
  g.strokeRect(10, 10, 1004, 172);
  g.fillStyle = fg;
  g.font = '800 42px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 512, 98);
  return new THREE.CanvasTexture(c);
}

export function makeShopSignTex(text, bg, fg) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg;
  g.lineWidth = 6;
  g.strokeRect(6, 6, 500, 116);
  g.fillStyle = fg;
  g.font = '800 34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, 66);
  return new THREE.CanvasTexture(c);
}

export function makeFacadeTex(base, win, cols, rows) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      g.fillStyle = win;
      g.fillRect(col * cw + 5, r * ch + 6, cw - 10, ch - 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeAsphaltTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#353940';
  g.fillRect(0, 0, 512, 512);

  const tracks = [72, 130, 198, 314, 382, 440];
  tracks.forEach((tx) => {
    const grad = g.createLinearGradient(tx - 18, 0, tx + 18, 0);
    grad.addColorStop(0, 'rgba(20, 23, 28, 0)');
    grad.addColorStop(0.5, 'rgba(20, 23, 28, 0.25)');
    grad.addColorStop(1, 'rgba(20, 23, 28, 0)');
    g.fillStyle = grad;
    g.fillRect(tx - 18, 0, 36, 512);
  });

  const rand = mulberry32(1337);
  for (let i = 0; i < 14000; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    g.fillStyle = rand() > 0.55 ? 'rgba(255,255,255,0.06)' : 'rgba(10,12,15,0.12)';
    g.fillRect(x, y, 1.6, 1.6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makeChevronTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 256, 64);
  g.fillStyle = '#dc2626';
  for (let x = -64; x < 320; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x + 32, 0);
    g.lineTo(x + 64, 64);
    g.lineTo(x + 32, 64);
    g.closePath();
    g.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function makePotholeTex(isLarge, seed) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const rand = mulberry32(seed);
  const cx = 128;
  const cy = 128;

  // High-contrast broken light-grey asphalt rim so potholes pop against #353940 road
  g.fillStyle = '#9ca3af';
  g.fillRect(0, 0, 256, 256);

  const grad = g.createRadialGradient(cx, cy, isLarge ? 16 : 14, cx, cy, 122);
  if (isLarge) {
    grad.addColorStop(0.0, '#09090b');
    grad.addColorStop(0.36, '#27170e');
    grad.addColorStop(0.62, '#5c3a24');
    grad.addColorStop(0.78, '#d1d5db');
    grad.addColorStop(0.92, '#6b7280');
    grad.addColorStop(1.0, '#374151');
  } else {
    grad.addColorStop(0.0, '#18110c');
    grad.addColorStop(0.45, '#4b2e1e');
    grad.addColorStop(0.72, '#cbd5e1');
    grad.addColorStop(0.88, '#64748b');
    grad.addColorStop(1.0, '#374151');
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);

  // Subtle muddy water sheen in center
  g.fillStyle = isLarge ? 'rgba(56, 189, 248, 0.16)' : 'rgba(148, 163, 184, 0.14)';
  g.beginPath();
  g.arc(cx - 8, cy - 6, isLarge ? 36 : 26, 0, Math.PI * 2);
  g.fill();

  for (let i = 0; i < 200; i++) {
    const ang = rand() * Math.PI * 2;
    const dist = rand() * 114;
    g.fillStyle = rand() > 0.5 ? '#1f1610' : '#94a3b8';
    g.fillRect(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, 3 + rand() * 4, 2 + rand() * 4);
  }

  g.strokeStyle = 'rgba(15, 23, 42, 0.92)';
  g.lineWidth = isLarge ? 3.2 : 2.4;
  for (let i = 0; i < 14; i++) {
    const ang = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    g.beginPath();
    g.moveTo(cx + Math.cos(ang) * 44, cy + Math.sin(ang) * 44);
    g.lineTo(cx + Math.cos(ang + 0.08) * 86, cy + Math.sin(ang + 0.08) * 86);
    g.lineTo(cx + Math.cos(ang - 0.06) * 124, cy + Math.sin(ang - 0.06) * 124);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

// Custom strictly convex/star-shaped radial fan BufferGeometry (12 perimeter vertices)
export function makeRadialFanGeo(radius, rand) {
  const segs = 12;
  const pos = [0, 0, 0];
  const uvs = [0.5, 0.5];
  const idx = [];
  const rim = [];
  for (let i = 0; i < segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const r = radius * (0.80 + rand() * 0.34);
    const x = Math.cos(ang) * r;
    const z = Math.sin(ang) * r;
    pos.push(x, 0, z);
    uvs.push(0.5 + x / (radius * 2.3), 0.5 + z / (radius * 2.3));
    rim.push({ x, z });
  }
  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    idx.push(0, next + 1, i + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return { geo, rim };
}

export function buildPotholeMesh(isLarge, radius, seed, mat) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();
  const { geo, rim } = makeRadialFanGeo(radius, rand);
  group.add(new THREE.Mesh(geo, mat));

  const inner = makeRadialFanGeo(radius * (isLarge ? 0.58 : 0.50), rand);
  const innerMat = new THREE.MeshLambertMaterial({
    color: isLarge ? 0x09090b : 0x1a110c,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6,
  });
  const innerMesh = new THREE.Mesh(inner.geo, innerMat);
  innerMesh.position.y = 0.015;
  group.add(innerMesh);

  const rubbleMat = new THREE.MeshLambertMaterial({ color: 0x6b7280 });
  const asphaltChunkMat = new THREE.MeshLambertMaterial({ color: 0x9ca3af });
  const chunkCount = isLarge ? 6 : 3;
  for (let i = 0; i < chunkCount; i++) {
    const p = rim[Math.floor(rand() * rim.length)];
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry((isLarge ? 0.16 : 0.11) + rand() * 0.08, 0),
      rand() > 0.45 ? rubbleMat : asphaltChunkMat
    );
    chunk.scale.set(1.25, 0.55, 1.0);
    chunk.position.set(p.x * 0.92, 0.05, p.z * 0.92);
    group.add(chunk);
  }
  return group;
}
