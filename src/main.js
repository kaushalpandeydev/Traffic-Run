import './style.css';
import { BAKED_GPS, MODES } from './config/constants.js';
import { buildSpline } from './engine/spline.js';
import { updateHUD } from './game/hud.js';
import { resetPlayer, startGame, stepPhysics, updateCamera } from './game/physics.js';
import { gameState, showError } from './game/state.js';
import { spawnDynamicEntities } from './world/entities.js';
import { buildStaticWorld } from './world/environment.js';
import { applyModeVisuals, initThree } from './world/scene.js';

// Global Error Handlers
window.addEventListener('error', (e) => {
  showError(`${e.message || 'Unknown error'} (Line ${e.lineno || '?'})`);
});
window.addEventListener('unhandledrejection', (e) => {
  showError(e.reason?.message || e.reason || 'Unhandled rejection');
});

function toggleCam() {
  gameState.camMode = gameState.camMode === 'THIRD' ? 'FIRST' : 'THIRD';
  document.getElementById('btnCamToggle').textContent =
    gameState.camMode === 'THIRD' ? '[C] 3RD PERSON' : '[C] 1ST PERSON';
}

function toggleMute() {
  gameState.audio.init();
  gameState.audio.setMuted(!gameState.audio.muted);
  document.getElementById('muteIcon').textContent = gameState.audio.muted ? '🔇' : '🔊';
}

function goMenu() {
  gameState.state = 'MENU';
  if (gameState.speedLines) gameState.speedLines.visible = false;
  gameState.audio.update(0.016, 0, false, false);
  document.getElementById('hudOverlay').classList.add('hidden');
  document.getElementById('resultOverlay').classList.add('hidden');
  document.getElementById('menuOverlay').classList.remove('hidden');
}

// Keyboard Input
window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  if ((e.code === 'Enter' || e.code === 'Space') && gameState.state !== 'PLAYING') {
    startGame();
    return;
  }
  if (e.code === 'KeyW' || e.code === 'ArrowUp') gameState.keys.up = true;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') gameState.keys.down = true;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') gameState.keys.left = true;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') gameState.keys.right = true;
  if (e.code === 'Space') gameState.keys.horn = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') gameState.keys.boost = true;
  if (e.code === 'KeyC' && gameState.state === 'PLAYING') toggleCam();
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyR' && gameState.state !== 'MENU') startGame();
  if (e.code === 'Escape' && gameState.state !== 'MENU') goMenu();
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'KeyW' || e.code === 'ArrowUp') gameState.keys.up = false;
  if (e.code === 'KeyS' || e.code === 'ArrowDown') gameState.keys.down = false;
  if (e.code === 'KeyA' || e.code === 'ArrowLeft') gameState.keys.left = false;
  if (e.code === 'KeyD' || e.code === 'ArrowRight') gameState.keys.right = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') gameState.keys.boost = false;
});

// Touch Controls
function bindTouch(id, key, isHorn = false) {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener(
    'touchstart',
    (e) => {
      e.preventDefault();
      el.classList.add('active');
      if (isHorn) gameState.keys.horn = true;
      else gameState.keys[key] = true;
    },
    { passive: false }
  );
  const end = (e) => {
    e.preventDefault();
    el.classList.remove('active');
    if (!isHorn) gameState.keys[key] = false;
  };
  el.addEventListener('touchend', end, { passive: false });
  el.addEventListener('touchcancel', end, { passive: false });
}

bindTouch('tLeft', 'left');
bindTouch('tRight', 'right');
bindTouch('tGas', 'up');
bindTouch('tBrake', 'down');
bindTouch('tHorn', 'horn', true);

if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
  document.getElementById('touchSteer').classList.remove('hidden');
  document.getElementById('touchPedal').classList.remove('hidden');
}

// UI Buttons
document.getElementById('modeAfternoon').addEventListener('click', () => applyModeVisuals(MODES.afternoon));
document.getElementById('modeRush').addEventListener('click', () => applyModeVisuals(MODES.rush));
document.getElementById('btnStart').addEventListener('click', startGame);
document.getElementById('btnCamToggle').addEventListener('click', toggleCam);
document.getElementById('btnRetryHud').addEventListener('click', startGame);
document.getElementById('btnResRetry').addEventListener('click', startGame);
document.getElementById('btnMute').addEventListener('click', toggleMute);
document.getElementById('btnMenuHud').addEventListener('click', goMenu);
document.getElementById('btnResMenu').addEventListener('click', goMenu);

window.addEventListener('resize', () => {
  const { camera, renderer } = gameState;
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Boot Immediately
const wrapEl = document.getElementById('canvasWrap');
initThree(wrapEl);
gameState.routeSpline = buildSpline(BAKED_GPS);
buildStaticWorld(gameState.routeSpline);
spawnDynamicEntities(gameState.routeSpline, gameState.currentMode);
resetPlayer();

const FIXED_DT = 1 / 60;
let lastT = performance.now();
let accum = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - lastT) / 1000, 0.05);
  lastT = now;
  accum += dt;
  while (accum >= FIXED_DT) {
    stepPhysics(FIXED_DT);
    accum -= FIXED_DT;
  }

  const { state, player, camera, skyDome, scene, renderer } = gameState;
  if (state === 'MENU' && player) {
    const t = now * 0.0003;
    camera.position.set(player.x + Math.sin(t) * 14, player.y + 5.5, player.z + Math.cos(t) * 14);
    camera.lookAt(player.x, player.y + 1.5, player.z);
    if (skyDome) skyDome.position.copy(camera.position);
  } else {
    updateCamera(dt);
  }
  if (state === 'PLAYING') updateHUD();
  renderer.render(scene, camera);
}

requestAnimationFrame(loop);
