import * as THREE from 'three';
import { MODES } from '../config/constants.js';
import { BulletAudio } from '../engine/audio.js';

export function showError(msg) {
  const b = document.getElementById('errorBanner');
  const t = document.getElementById('errorText');
  if (b && t) {
    t.textContent = String(msg);
    b.classList.remove('hidden');
  }
}

export const gameState = {
  audio: new BulletAudio(),
  scene: null,
  camera: null,
  renderer: null,
  skyDome: null,
  sunLight: null,
  sunDisc: null,
  hemiLight: null,
  cloudMat: null,
  worldGroup: null,
  entityGroup: null,
  bikeMesh: null,
  fpRig: null,
  routeSpline: null,
  builtRouteKey: 'orr',
  traffic: [],
  potholes: [],
  cows: [],
  sparks: [],
  currentMode: MODES.bengaluru,
  state: 'MENU', // 'MENU' | 'PLAYING' | 'RESULT'
  camMode: 'THIRD', // 'THIRD' | 'FIRST'
  player: null,
  timeLeft: 75,
  potholesHit: 0,
  fallsCount: 0,
  nearMissCount: 0,
  lastSegIdx: -1,
  toastTimer: 0,
  camShake: 0,
  steerSmooth: 0,
  camPos: new THREE.Vector3(),
  camLook: new THREE.Vector3(),
  camHeading: 0,
  keys: { up: false, down: false, left: false, right: false, horn: false, boost: false },
  speedLines: null,
};
