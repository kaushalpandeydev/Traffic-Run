import { BIKE, SEGMENTS } from '../config/constants.js';
import { clamp } from '../engine/math.js';
import { getSegment } from '../engine/spline.js';
import { gameState } from './state.js';

let miniCanvas = null;
let miniCtx = null;

function ensureMiniCanvas() {
  if (!miniCanvas) {
    miniCanvas = document.getElementById('miniGps');
    miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;
  }
}

export function updateHUD() {
  const { player, routeSpline, timeLeft, state, audio, nearMissCount } = gameState;
  if (!player || !routeSpline) return;

  const tEl = document.getElementById('hudTimer');
  tEl.textContent = timeLeft.toFixed(1) + 's';
  tEl.classList.toggle('urgent', timeLeft <= 15 && state === 'PLAYING');
  document.getElementById('hudSpeed').textContent = Math.round(Math.abs(player.speed) * 3.4);
  document.getElementById('hudGear').textContent = 'G' + audio.gear;
  document.getElementById('hudNearMiss').textContent = nearMissCount;

  const ratio = clamp(player.dist / routeSpline.totalDist, 0, 1);
  const remM = Math.max(0, Math.round(routeSpline.totalDist - player.dist));
  const remTxt = remM >= 1000 ? (remM / 1000).toFixed(2) + ' km' : remM + ' m';
  document.getElementById('hudDist').textContent = remTxt;
  document.getElementById('hudProgress').style.width = Math.round(ratio * 100) + '%';

  const seg = SEGMENTS[getSegment(ratio)];
  document.getElementById('hudSegmentName').textContent = seg.name;
  document.getElementById('hudHornBar').style.width = ((1 - clamp(player.hornCd / BIKE.hornCd, 0, 1)) * 100) + '%';
  const nitroEl = document.getElementById('hudNitroBar');
  if (nitroEl) nitroEl.style.width = clamp(player.nitro, 0, 100) + '%';

  // Mini GPS
  ensureMiniCanvas();
  if (!miniCtx) return;
  const mw = miniCanvas.width;
  const mh = miniCanvas.height;
  const b = routeSpline.bounds;
  const pad = 12;
  miniCtx.clearRect(0, 0, mw, mh);
  const sc = Math.min((mw - pad * 2) / ((b.maxX - b.minX) || 1), (mh - pad * 2) / ((b.maxZ - b.minZ) || 1));
  const ox = (mw - (b.maxX - b.minX) * sc) * 0.5 - b.minX * sc;
  const oy = (mh - (b.maxZ - b.minZ) * sc) * 0.5 - b.minZ * sc;
  const s = routeSpline.samples;
  miniCtx.beginPath();
  miniCtx.moveTo(s[0].x * sc + ox, s[0].z * sc + oy);
  for (let i = 4; i < s.length; i += 4) miniCtx.lineTo(s[i].x * sc + ox, s[i].z * sc + oy);
  miniCtx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  miniCtx.lineWidth = 3;
  miniCtx.stroke();
  const end = s[s.length - 1];
  miniCtx.fillStyle = '#34d399';
  miniCtx.beginPath();
  miniCtx.arc(end.x * sc + ox, end.z * sc + oy, 4, 0, Math.PI * 2);
  miniCtx.fill();
  miniCtx.save();
  miniCtx.translate(player.x * sc + ox, player.z * sc + oy);
  miniCtx.rotate(-player.heading + Math.PI);
  miniCtx.fillStyle = '#fbbf24';
  miniCtx.beginPath();
  miniCtx.moveTo(0, -6);
  miniCtx.lineTo(4.5, 5);
  miniCtx.lineTo(-4.5, 5);
  miniCtx.closePath();
  miniCtx.fill();
  miniCtx.restore();
}

export function finishRun(won, reason = 'timeout') {
  gameState.state = won ? 'FINISHED' : 'FAILED';
  gameState.audio.update(0.016, 0, false, false);
  gameState.audio.playFinish(won);

  document.getElementById('statTime').textContent = gameState.timeLeft.toFixed(1) + 's';
  document.getElementById('statNear').textContent = gameState.nearMissCount;
  document.getElementById('statPotholes').textContent = gameState.potholesHit;
  document.getElementById('statFalls').textContent = gameState.fallsCount;
  document.getElementById('resSub').textContent = `${gameState.currentMode.label}`;

  const badge = document.getElementById('resBadge');
  badge.textContent = won ? 'Run Complete' : reason === 'crash' ? 'Crashed' : "Time's Up";
  badge.className = won
    ? 'inline-block px-3 py-1 rounded-full text-xs font-bold uppercase mb-3 bg-emerald-500/25 text-emerald-300 border border-emerald-400/40'
    : 'inline-block px-3 py-1 rounded-full text-xs font-bold uppercase mb-3 bg-rose-500/25 text-rose-300 border border-rose-400/40';
  document.getElementById('resTitle').textContent = won
    ? 'Reached the Finish!'
    : reason === 'crash'
      ? 'Crashed into Traffic!'
      : 'Out of Time!';
  document.getElementById('resultOverlay').classList.remove('hidden');
}
