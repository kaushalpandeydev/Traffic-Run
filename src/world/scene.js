import * as THREE from 'three';
import { mulberry32 } from '../engine/math.js';
import { gameState } from '../game/state.js';
import { makeSkyTex } from './textures.js';
import { buildBulletBike, buildChromeHandlebarRig } from './bike.js';

export function initThree(wrapEl) {
  const { currentMode } = gameState;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(currentMode.fogColor, currentMode.fogDensity);

  const camera = new THREE.PerspectiveCamera(64, window.innerWidth / window.innerHeight, 0.15, 520);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  wrapEl.appendChild(renderer.domElement);

  // Sky Dome (Procedural Gradient CanvasTexture)
  const skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(420, 24, 16),
    new THREE.MeshBasicMaterial({
      map: makeSkyTex(currentMode.skyTop, currentMode.skyMid, currentMode.skyHorizon),
      side: THREE.BackSide,
      fog: false,
    })
  );
  scene.add(skyDome);

  const hemiLight = new THREE.HemisphereLight(
    currentMode.hemiSky,
    currentMode.hemiGround,
    currentMode.hemiIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(currentMode.sunColor, currentMode.sunIntensity);
  sunLight.position.set(...currentMode.sunPos);
  scene.add(sunLight);

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(14, 16, 16),
    new THREE.MeshBasicMaterial({ color: currentMode.sunDiscColor, fog: false })
  );
  sunDisc.position.set(currentMode.sunPos[0] * 1.4, currentMode.sunPos[1] * 0.95, currentMode.sunPos[2] * 1.4);
  scene.add(sunDisc);

  // Opaque Low-Poly 3D Cloud Clusters
  const cloudMat = new THREE.MeshLambertMaterial({ color: currentMode.cloudColor });
  const randC = mulberry32(77);
  for (let i = 0; i < 22; i++) {
    const cg = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(12 + randC() * 9, 8, 6), cloudMat);
      puff.scale.set(1.8, 0.55, 1.2);
      puff.position.set((j - 1) * 14, randC() * 4, (randC() - 0.5) * 8);
      cg.add(puff);
    }
    cg.position.set(-400 + randC() * 800, 96 + randC() * 32, -400 + randC() * 800);
    scene.add(cg);
  }

  // Solid Ground Terrain (y = -0.25m)
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshLambertMaterial({ color: 0x5c7f47 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.25;
  scene.add(ground);

  const bikeMesh = buildBulletBike();
  scene.add(bikeMesh);
  const fpRig = buildChromeHandlebarRig();
  camera.add(fpRig);

  // High-speed peripheral wind/speed streaks attached to camera
  const speedLines = new THREE.Group();
  const streakGeo = new THREE.BoxGeometry(0.025, 0.025, 2.2);
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    const rad = 2.6 + (i % 3) * 0.7;
    const streak = new THREE.Mesh(streakGeo, streakMat);
    streak.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.65, -4 - (i % 5) * 2.5);
    speedLines.add(streak);
  }
  speedLines.visible = false;
  camera.add(speedLines);

  scene.add(camera);
  fpRig.visible = false;

  gameState.scene = scene;
  gameState.camera = camera;
  gameState.renderer = renderer;
  gameState.skyDome = skyDome;
  gameState.sunLight = sunLight;
  gameState.sunDisc = sunDisc;
  gameState.hemiLight = hemiLight;
  gameState.cloudMat = cloudMat;
  gameState.bikeMesh = bikeMesh;
  gameState.fpRig = fpRig;
  gameState.speedLines = speedLines;
}

export function applyModeVisuals(mode) {
  gameState.currentMode = mode;
  const { skyDome, scene, sunLight, sunDisc, hemiLight, cloudMat } = gameState;

  if (skyDome) {
    if (skyDome.material.map) skyDome.material.map.dispose();
    skyDome.material.map = makeSkyTex(mode.skyTop, mode.skyMid, mode.skyHorizon);
    skyDome.material.needsUpdate = true;
  }
  if (scene && scene.fog) {
    scene.fog.color.setHex(mode.fogColor);
    scene.fog.density = mode.fogDensity;
  }
  if (sunLight) {
    sunLight.color.setHex(mode.sunColor);
    sunLight.intensity = mode.sunIntensity;
    sunLight.position.set(...mode.sunPos);
  }
  if (sunDisc) {
    sunDisc.material.color.setHex(mode.sunDiscColor);
    sunDisc.position.set(mode.sunPos[0] * 1.4, mode.sunPos[1] * 0.95, mode.sunPos[2] * 1.4);
  }
  if (hemiLight) {
    hemiLight.color.setHex(mode.hemiSky);
    hemiLight.groundColor.setHex(mode.hemiGround);
    hemiLight.intensity = mode.hemiIntensity;
  }
  if (cloudMat) cloudMat.color.setHex(mode.cloudColor);

  const btnOrr = document.getElementById('modeOrr');
  const btnVarthur = document.getElementById('modeVarthur');
  const btnEmpty = document.getElementById('modeEmpty');
  if (btnOrr && btnVarthur && btnEmpty) {
    btnOrr.classList.toggle('selected-rush', mode.id === 'orr');
    btnVarthur.classList.toggle('selected-rush', mode.id === 'varthur');
    btnEmpty.classList.toggle('selected-day', mode.id === 'empty');
  }
}
