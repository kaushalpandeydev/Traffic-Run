import * as THREE from 'three';
import { BIKE, FOOTPATH_W, ROAD_WIDTH, SEGMENTS } from '../config/constants.js';
import { clamp, lerp, lerpAng, normAng } from '../engine/math.js';
import { findNearestIdx, getSegment, sampleSpline } from '../engine/spline.js';
import { spawnDynamicEntities, spawnSparks } from '../world/entities.js';
import { finishRun } from './hud.js';
import { gameState } from './state.js';

export function resetPlayer() {
  const { routeSpline, currentMode, camPos, camLook } = gameState;
  const st = routeSpline.samples[1];
  const lat = -6.5;
  const player = {
    x: st.x + st.rx * lat,
    y: st.y,
    z: st.z + st.rz * lat,
    vx: 0,
    vz: 0,
    speed: 0,
    heading: st.heading,
    pitch: st.pitch,
    lean: 0,
    wobble: 0,
    grace: 0,
    hornCd: 0,
    nearIdx: 1,
    dist: 0,
    lat,
    wrongSide: false,
    fallTimer: 0,
    fallDir: 1,
    fallRoll: 0,
    nitro: 100,
    boosting: false,
  };
  gameState.player = player;
  gameState.camHeading = player.heading;
  camPos.set(player.x - Math.sin(player.heading) * 5.2, player.y + 2.35, player.z - Math.cos(player.heading) * 5.2);
  camLook.set(player.x + Math.sin(player.heading) * 18, player.y + 1.15, player.z + Math.cos(player.heading) * 18);
  gameState.timeLeft = currentMode.targetTime;
  gameState.potholesHit = 0;
  gameState.fallsCount = 0;
  gameState.nearMissCount = 0;
  gameState.lastSegIdx = -1;
  gameState.camShake = 0;
  gameState.steerSmooth = 0;
}

export function startGame() {
  gameState.audio.init();
  spawnDynamicEntities(gameState.routeSpline, gameState.currentMode);
  resetPlayer();
  gameState.state = 'PLAYING';
  document.getElementById('menuOverlay').classList.add('hidden');
  document.getElementById('resultOverlay').classList.add('hidden');
  document.getElementById('hudOverlay').classList.remove('hidden');
}

export function triggerHorn() {
  const { state, player, audio, cows, traffic, routeSpline } = gameState;
  if (state !== 'PLAYING' || !player || player.hornCd > 0 || player.fallTimer > 0) return;
  player.hornCd = BIKE.hornCd;
  audio.playHorn();
  const r2 = BIKE.hornRadius * BIKE.hornRadius;
  for (const cow of cows) {
    if ((cow.x - player.x) ** 2 + (cow.z - player.z) ** 2 <= r2) {
      cow.scared = 2.8;
      cow.sDir = cow.lat >= -6.5 ? 1 : -1;
    }
  }
  const halfW = ROAD_WIDTH * 0.5;
  for (const v of traffic) {
    if (v.type !== 'auto') continue;
    if ((v.x - player.x) ** 2 + (v.z - player.z) ** 2 <= r2) {
      const pt = sampleSpline(routeSpline, v.dist);
      const pLat = (player.x - pt.x) * pt.rx + (player.z - pt.z) * pt.rz;
      v.targetLat = clamp(v.lat + (v.lat >= pLat ? 1 : -1) * 2.8, -halfW + 1.5, halfW - 1.5);
      v.nudge = 1.6;
    }
  }
}

export function stepPhysics(dt) {
  const { player, audio, keys, routeSpline, sparks, entityGroup, potholes, cows, traffic } = gameState;
  if (gameState.state !== 'PLAYING' || !player) {
    audio.update(dt, 0, false, false);
    return;
  }

  gameState.timeLeft -= dt;
  if (gameState.timeLeft <= 0) {
    gameState.timeLeft = 0;
    finishRun(false);
    return;
  }
  if (player.hornCd > 0) player.hornCd = Math.max(0, player.hornCd - dt);
  if (player.grace > 0) player.grace = Math.max(0, player.grace - dt);

  for (let i = sparks.length - 1; i >= 0; i--) {
    const spk = sparks[i];
    spk.life -= dt;
    if (spk.life <= 0) {
      entityGroup.remove(spk.mesh);
      sparks.splice(i, 1);
    } else {
      spk.vy -= 18 * dt;
      spk.mesh.position.x += spk.vx * dt;
      spk.mesh.position.y = Math.max(spk.baseY + 0.05, spk.mesh.position.y + spk.vy * dt);
      spk.mesh.position.z += spk.vz * dt;
    }
  }

  // Fallen / Wipeout State (Large Pothole)
  if (player.fallTimer > 0) {
    player.fallTimer -= dt;
    player.speed *= Math.max(0, 1 - 4.2 * dt);
    player.vx = Math.sin(player.heading) * player.speed;
    player.vz = Math.cos(player.heading) * player.speed;
    player.x += player.vx * dt;
    player.z += player.vz * dt;
    player.nearIdx = findNearestIdx(routeSpline, player.x, player.z, player.nearIdx);
    const spFall = routeSpline.samples[player.nearIdx];
    player.dist = spFall.dist;
    player.y = lerp(player.y, spFall.y, clamp(18 * dt, 0, 1));
    player.pitch = lerp(player.pitch, spFall.pitch, clamp(10 * dt, 0, 1));
    player.fallRoll = lerp(player.fallRoll, player.fallDir * 1.4, clamp(9 * dt, 0, 1));
    if (Math.abs(player.speed) > 2.5 && Math.random() < 0.35) spawnSparks(player.x, player.y, player.z);

    if (player.fallTimer <= 0) {
      player.fallTimer = 0;
      player.fallRoll = 0;
      player.lean = 0;
      player.speed = 0;
      player.vx = 0;
      player.vz = 0;
      player.grace = 1.2;
      player.x += spFall.tx * 2.2;
      player.z += spFall.tz * 2.2;
    }
    gameState.camShake = Math.max(0, gameState.camShake - 1.2 * dt);
    audio.update(dt, 0, true, false);
    return;
  }

  if (keys.horn) {
    triggerHorn();
    keys.horn = false;
  }

  const throttle = (keys.up ? 1 : 0) - (keys.down ? 1 : 0);
  const canBoost = keys.boost && throttle >= 0 && player.nitro > 1;
  player.boosting = canBoost;
  if (canBoost) {
    player.nitro = Math.max(0, player.nitro - 38 * dt);
    player.speed += BIKE.boostAccel * dt;
    gameState.camShake = Math.max(gameState.camShake, 0.045);
  } else {
    player.nitro = Math.min(100, player.nitro + 8 * dt);
    if (throttle > 0) player.speed += BIKE.accel * dt;
    else if (throttle < 0) player.speed -= (player.speed > 0.5 ? BIKE.brake : BIKE.accel * 0.55) * dt;
    else {
      player.speed -= player.speed * BIKE.drag * dt;
      if (Math.abs(player.speed) < 0.2) player.speed = 0;
    }
  }
  const topSpeed = canBoost ? BIKE.boostSpeed : BIKE.maxSpeed;
  if (!canBoost && player.speed > BIKE.maxSpeed) {
    player.speed = lerp(player.speed, BIKE.maxSpeed, clamp(2.5 * dt, 0, 1));
  }
  player.speed = clamp(player.speed, -8, topSpeed);

  const rawSteer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0);
  gameState.steerSmooth = lerp(gameState.steerSmooth, rawSteer, clamp(16 * dt, 0, 1));
  const speedNorm = clamp(Math.abs(player.speed) / BIKE.maxSpeed, 0, 1);
  const steerSens = lerp(1.0, 0.72, speedNorm) * clamp(Math.abs(player.speed) / 5, 0.35, 1.0);
  const dirSign = player.speed >= -0.5 ? 1 : -1;

  let wobble = 0;
  if (player.wobble > 0) {
    player.wobble -= dt;
    wobble = Math.sin(performance.now() * 0.04) * 1.1 * (player.wobble / 0.45);
  }
  player.heading = normAng(player.heading + (gameState.steerSmooth * BIKE.turnRate * steerSens * dirSign + wobble) * dt);

  // Gentle Curve-Follow Assist (only when not actively steering)
  player.nearIdx = findNearestIdx(routeSpline, player.x, player.z, player.nearIdx);
  const sp = routeSpline.samples[player.nearIdx];
  if (rawSteer === 0 && player.speed > 4) {
    const diff = normAng(sp.heading - player.heading);
    if (Math.abs(diff) < 0.65) {
      player.heading = normAng(player.heading + diff * clamp(1.4 * dt, 0, 1));
    }
  }

  player.lean = lerp(player.lean, -gameState.steerSmooth * steerSens * 0.48, 14 * dt);
  const grip = clamp(BIKE.grip * dt, 0, 1);
  player.vx = lerp(player.vx, Math.sin(player.heading) * player.speed, grip);
  player.vz = lerp(player.vz, Math.cos(player.heading) * player.speed, grip);
  player.x += player.vx * dt;
  player.z += player.vz * dt;

  player.dist = sp.dist;
  player.y = lerp(player.y, sp.y, clamp(18 * dt, 0, 1));
  player.pitch = lerp(player.pitch, sp.pitch, clamp(10 * dt, 0, 1));

  const segIdx = getSegment(player.dist / routeSpline.totalDist);
  if (segIdx !== gameState.lastSegIdx) {
    gameState.lastSegIdx = segIdx;
  }
  if (player.dist >= routeSpline.totalDist - 18) {
    finishRun(true);
    return;
  }

  const lat = (player.x - sp.x) * sp.rx + (player.z - sp.z) * sp.rz;
  player.lat = lat;
  player.wrongSide = lat > 1.2;
  if (Math.abs(lat) < 1.05 && Math.abs(player.speed) > 3) gameState.camShake = Math.max(gameState.camShake, 0.07);

  const halfW = ROAD_WIDTH * 0.5;
  const maxLat = halfW + FOOTPATH_W - 0.6;
  if (Math.abs(lat) > halfW) player.speed *= 1 - 1.4 * dt;
  if (Math.abs(lat) > maxLat) {
    const clampedLat = Math.sign(lat) * maxLat;
    player.x = sp.x + sp.rx * clampedLat;
    player.z = sp.z + sp.rz * clampedLat;
    player.heading = lerpAng(player.heading, sp.heading, 0.25);
    player.speed *= 0.92;
  }

  // Potholes: Small (Shake + Bump) vs Large (1.8s Fall)
  for (const p of potholes) {
    if (p.cd > 0) p.cd -= dt;
    if (p.cd <= 0 && player.grace <= 0 && (player.x - p.x) ** 2 + (player.z - p.z) ** 2 < (p.r + 0.45) ** 2) {
      gameState.potholesHit++;
      if (p.size === 'large') {
        p.cd = 2.6;
        gameState.fallsCount++;
        player.fallTimer = 1.8;
        player.fallDir = gameState.steerSmooth !== 0 ? Math.sign(gameState.steerSmooth) : Math.random() < 0.5 ? 1 : -1;
        player.fallRoll = 0;
        player.wobble = 0;
        gameState.camShake = Math.max(gameState.camShake, 0.58);
        spawnSparks(player.x, player.y, player.z);
        spawnSparks(player.x, player.y, player.z);
        audio.playCrash();
        break;
      } else {
        p.cd = 0.9;
        player.speed *= 0.75;
        player.wobble = 0.45;
        gameState.camShake = Math.max(gameState.camShake, 0.36);
        audio.playPothole();
      }
    }
  }

  // Cows
  for (const cow of cows) {
    const pt = sampleSpline(routeSpline, cow.dist);
    if (cow.scared > 0) {
      cow.scared -= dt;
      cow.lat += cow.sDir * 7.5 * dt;
    } else {
      cow.lat += cow.dir * cow.speed * dt;
      if (cow.lat > -2.0) cow.dir = -1;
      if (cow.lat < -11.5) cow.dir = 1;
    }
    cow.lat = clamp(cow.lat, -halfW - 2, halfW + 2);
    cow.x = pt.x + pt.rx * cow.lat;
    cow.z = pt.z + pt.rz * cow.lat;
    cow.mesh.position.set(cow.x, pt.y, cow.z);
    const ms = cow.scared > 0 ? cow.sDir : cow.dir;
    cow.mesh.rotation.y = Math.atan2(pt.rx * ms, pt.rz * ms);
    if (player.grace <= 0 && (player.x - cow.x) ** 2 + (player.z - cow.z) ** 2 < 2.8) {
      player.speed = Math.max(5, player.speed * 0.5);
      player.grace = 0.6;
      gameState.camShake = Math.max(gameState.camShake, 0.35);
      spawnSparks(player.x, player.y, player.z);
      audio.playScrape();
    }
  }

  // Two-Way Traffic AI, Forgiving Collisions & Near-Miss Bonus
  for (const veh of traffic) {
    if (veh.nearCd > 0) veh.nearCd -= dt;
    let tSpd = veh.baseSpeed;
    for (const o of traffic) {
      if (o === veh || o.dir !== veh.dir) continue;
      const dd = (o.dist - veh.dist) * veh.dir;
      if (dd > 0 && dd < 14 && Math.abs(o.lat - veh.lat) < 2.2) tSpd = Math.min(tSpd, o.speed * 0.9);
    }
    veh.speed = lerp(veh.speed, tSpd, 3 * dt);
    veh.tailMat.color.setHex(tSpd < veh.speed - 0.5 ? 0xff2a2a : 0x991b1b);

    veh.dist += veh.dir * veh.speed * dt;
    if (veh.dir === 1 && veh.dist > routeSpline.totalDist - 25) veh.dist = 20;
    else if (veh.dir === -1 && veh.dist < 20) veh.dist = routeSpline.totalDist - 25;

    if (veh.type === 'auto') {
      if (veh.nudge > 0) veh.nudge -= dt;
      else {
        veh.weave -= dt;
        if (veh.weave <= 0) {
          veh.weave = 2 + Math.random() * 2.5;
          const minL = veh.dir === 1 ? -10.5 : 2.5;
          const maxL = veh.dir === 1 ? -2.5 : 10.5;
          veh.targetLat = clamp(veh.lat + (Math.random() - 0.5) * 4, minL, maxL);
        }
      }
    }
    veh.lat = lerp(veh.lat, veh.targetLat, 2.4 * dt);

    const pt = sampleSpline(routeSpline, veh.dist);
    veh.x = pt.x + pt.rx * veh.lat;
    veh.z = pt.z + pt.rz * veh.lat;
    veh.heading = normAng(pt.heading + (veh.dir === -1 ? Math.PI : 0));
    veh.mesh.position.set(veh.x, pt.y, veh.z);
    veh.mesh.rotation.order = 'YXZ';
    veh.mesh.rotation.set(veh.dir * pt.pitch, veh.heading, 0);

    const rx = player.x - veh.x;
    const rz = player.z - veh.z;
    const cH = Math.cos(-veh.heading);
    const sH = Math.sin(-veh.heading);
    const lx = rx * cH + rz * sH;
    const lz = -rx * sH + rz * cH;
    const cx = clamp(lx, -veh.w * 0.5, veh.w * 0.5);
    const cz = clamp(lz, -veh.l * 0.5, veh.l * 0.5);
    const dx = lx - cx;
    const dz = lz - cz;
    const d2 = dx * dx + dz * dz;

    if (player.grace <= 0 && d2 < 0.58 * 0.58) {
      gameState.camShake = Math.max(gameState.camShake, 0.65);
      spawnSparks(player.x, player.y, player.z);
      audio.playCrash();
      finishRun(false, 'crash');
      return;
    } else if (veh.nearCd <= 0 && player.grace <= 0 && player.speed > 18 && d2 > 0.58 * 0.58 && d2 < 2.2 * 2.2) {
      veh.nearCd = 3.0;
      gameState.nearMissCount++;
      player.nitro = Math.min(100, player.nitro + 25);
      player.speed = Math.min(BIKE.boostSpeed, player.speed + 3.5);
      audio.playNearMiss();
    }
  }

  gameState.camShake = Math.max(0, gameState.camShake - 1.4 * dt);
  audio.update(dt, clamp(Math.abs(player.speed) / BIKE.maxSpeed, 0, 1), true, keys.up);
}

export function updateCamera(dt) {
  const { player, bikeMesh, fpRig, camera, camMode, camShake, camPos, camLook, skyDome, speedLines } = gameState;
  if (!player) return;
  const isFallen = player.fallTimer > 0;
  const rollAngle = isFallen ? player.fallRoll : player.lean;
  const bikeY = isFallen ? player.y - Math.abs(player.fallRoll) * 0.16 : player.y;
  bikeMesh.position.set(player.x, bikeY, player.z);
  bikeMesh.rotation.order = 'YXZ';
  bikeMesh.rotation.set(player.pitch, player.heading, rollAngle);

  const speedRatio = clamp(Math.max(0, player.speed) / BIKE.maxSpeed, 0, 1.25);
  const targetFov = player.boosting ? 90 : lerp(64, 84, clamp(speedRatio, 0, 1));
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = lerp(camera.fov, targetFov, clamp(8 * dt, 0, 1));
    camera.updateProjectionMatrix();
  }

  if (speedLines) {
    const showStreaks = !isFallen && (speedRatio > 0.65 || player.boosting);
    speedLines.visible = showStreaks;
    if (showStreaks) {
      const streakVel = 45 + speedRatio * 40;
      for (const child of speedLines.children) {
        child.position.z += streakVel * dt;
        if (child.position.z > 1) child.position.z = -14 - Math.random() * 6;
      }
    }
  }

  const sx = camShake > 0 ? (Math.random() - 0.5) * camShake : 0;
  const sy = camShake > 0 ? (Math.random() - 0.5) * camShake : 0;

  if (camMode === 'FIRST') {
    bikeMesh.visible = false;
    fpRig.visible = !isFallen;
    const eyeH = isFallen ? lerp(1.54, 0.55, Math.min(1, Math.abs(player.fallRoll) / 1.4)) : 1.54;
    camera.position.set(player.x + sx * 0.35, player.y + eyeH + sy * 0.35, player.z);
    camera.lookAt(
      player.x + Math.sin(player.heading) * 20,
      player.y + eyeH - 0.12 - Math.sin(player.pitch) * 18,
      player.z + Math.cos(player.heading) * 20
    );
    camera.rotateZ(isFallen ? -player.fallRoll * 0.75 : -player.lean * 0.55);
  } else {
    bikeMesh.visible = true;
    fpRig.visible = false;
    gameState.camHeading = lerpAng(gameState.camHeading, player.heading, clamp(8.5 * dt, 0, 1));
    const back = 4.9 + clamp(speedRatio, 0, 1.2) * 1.35;
    const camH = isFallen ? 1.55 : 2.25;
    camPos.lerp(
      new THREE.Vector3(
        player.x - Math.sin(gameState.camHeading) * back + sx,
        player.y + camH + sy,
        player.z - Math.cos(gameState.camHeading) * back
      ),
      clamp(12 * dt, 0, 1)
    );
    camLook.lerp(
      new THREE.Vector3(
        player.x + Math.sin(player.heading) * 18,
        player.y + (isFallen ? 0.55 : 1.15) - Math.sin(player.pitch) * 10,
        player.z + Math.cos(player.heading) * 18
      ),
      clamp(14 * dt, 0, 1)
    );
    camera.position.copy(camPos);
    camera.lookAt(camLook);
    camera.rotateZ(isFallen ? -player.fallRoll * 0.2 : -player.lean * 0.22);
  }
  if (skyDome) skyDome.position.copy(camera.position);
}
