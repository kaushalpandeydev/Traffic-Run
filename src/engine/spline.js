import { ORR_FLYOVERS, ORR_SEGMENTS, ROAD_WIDTH, ROUTE_SCALE } from '../config/constants.js';
import { clamp, lerp, lerpAng, smoothstep } from './math.js';

export function getSegment(ratio, segments = ORR_SEGMENTS) {
  for (let i = 0; i < segments.length; i++) {
    if (ratio >= segments[i].start && ratio < segments[i].end) return i;
  }
  return segments.length - 1;
}

export function getFlyoverY(ratio, flyovers = ORR_FLYOVERS) {
  let maxY = 0;
  for (const f of flyovers) {
    const h = f.height * smoothstep(f.up0, f.up1, ratio) * (1 - smoothstep(f.down0, f.down1, ratio));
    if (h > maxY) maxY = h;
  }
  return maxY;
}

export function buildSpline(coords, routeScale = ROUTE_SCALE, flyovers = ORR_FLYOVERS) {
  const [lng0, lat0] = coords[0];
  const cosLat = Math.cos((lat0 * Math.PI) / 180);
  const raw = coords.map(([lng, lat]) => ({
    x: (lng - lng0) * 111320 * cosLat * routeScale,
    z: -(lat - lat0) * 110540 * routeScale,
  }));

  // Bevel sharp corners slightly so road mesh never twists
  const pts = [raw[0]];
  for (let i = 1; i < raw.length - 1; i++) {
    const p = raw[i - 1];
    const c = raw[i];
    const n = raw[i + 1];
    const d1 = Math.hypot(c.x - p.x, c.z - p.z);
    const d2 = Math.hypot(n.x - c.x, n.z - c.z);
    const bev = Math.min(18, d1 * 0.35, d2 * 0.35);
    if (bev > 4) {
      pts.push({ x: c.x - ((c.x - p.x) / d1) * bev, z: c.z - ((c.z - p.z) / d1) * bev });
      pts.push({ x: c.x + ((n.x - c.x) / d2) * bev, z: c.z + ((n.z - c.z) / d2) * bev });
    } else {
      pts.push(c);
    }
  }
  pts.push(raw[raw.length - 1]);

  // Catmull-Rom densification
  const dense = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const steps = Math.max(4, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) / 6));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      dense.push({
        x: 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        z: 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3),
      });
    }
  }
  dense.push(pts[pts.length - 1]);

  const samples = [];
  let totalDist = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < dense.length; i++) {
    if (i > 0) totalDist += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z);
    minX = Math.min(minX, dense[i].x);
    maxX = Math.max(maxX, dense[i].x);
    minZ = Math.min(minZ, dense[i].z);
    maxZ = Math.max(maxZ, dense[i].z);
    samples.push({
      x: dense[i].x,
      y: 0,
      z: dense[i].z,
      dist: totalDist,
      tx: 0,
      tz: 1,
      rx: 1,
      rz: 0,
      heading: 0,
      pitch: 0,
    });
  }
  for (let i = 0; i < samples.length; i++) {
    samples[i].y = 0.08 + getFlyoverY(totalDist > 0 ? samples[i].dist / totalDist : 0, flyovers);
  }
  for (let i = 0; i < samples.length; i++) {
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(samples.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const dy = next.y - prev.y;
    const hLen = Math.hypot(dx, dz) || 1;
    samples[i].tx = dx / hLen;
    samples[i].tz = dz / hLen;
    samples[i].rx = -samples[i].tz;
    samples[i].rz = samples[i].tx;
    samples[i].heading = Math.atan2(samples[i].tx, samples[i].tz);
    samples[i].pitch = -Math.atan2(dy, hLen);
  }
  return { samples, totalDist, bounds: { minX, maxX, minZ, maxZ } };
}

export function sampleSpline(spline, dist) {
  const s = spline.samples;
  const d = clamp(dist, 0, spline.totalDist);
  let lo = 0;
  let hi = s.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (s[mid].dist <= d) lo = mid;
    else hi = mid;
  }
  const a = s[lo];
  const b = s[hi];
  const t = clamp((d - a.dist) / ((b.dist - a.dist) || 1), 0, 1);
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
    tx: lerp(a.tx, b.tx, t),
    tz: lerp(a.tz, b.tz, t),
    rx: lerp(a.rx, b.rx, t),
    rz: lerp(a.rz, b.rz, t),
    heading: lerpAng(a.heading, b.heading, t),
    pitch: lerp(a.pitch, b.pitch, t),
    dist: d,
  };
}

export function findNearestIdx(spline, x, z, hint) {
  const s = spline.samples;
  let best = clamp(hint, 0, s.length - 1);
  let bestD2 = Infinity;
  const start = Math.max(0, best - 60);
  const end = Math.min(s.length - 1, best + 60);
  for (let i = start; i <= end; i++) {
    const d2 = (x - s[i].x) ** 2 + (z - s[i].z) ** 2;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  if (bestD2 > 625) {
    for (let i = 0; i < s.length; i++) {
      const d2 = (x - s[i].x) ** 2 + (z - s[i].z) ** 2;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = i;
      }
    }
  }
  return best;
}

export function isClearOfRoad(x, z, radius, spline) {
  const minD2 = (ROAD_WIDTH * 0.5 + radius + 3.5) ** 2;
  const s = spline.samples;
  for (let i = 0; i < s.length; i++) {
    if ((x - s[i].x) ** 2 + (z - s[i].z) ** 2 < minD2) return false;
  }
  return true;
}
