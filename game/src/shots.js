// The screenshot scenes behind ?shot=title|play|action|gameover. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (swim toward the eel nearest the coral, shoot it with a small lead), so the
// frame is what a short game really looks like and the same seed always gives the same
// frame. The gameover scene first plays well to build a real score, then stops shooting
// and lets the eels eat the coral, as a spent player would.
import { CORAL, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 6;
const OVER_PLAY_SECONDS = 42;
const OVER_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;

/**
 * Where the autopilot wants to be and shoot: the eel closest to the coral is the
 * biggest threat, so the diver chases it and leads the shot by its swim time.
 */
function autopilot(state) {
  let threat = null;
  let threatDist = Infinity;
  for (let index = 0; index < state.eels.length; index += 1) {
    const eel = state.eels[index];
    if (!eel.active) continue;
    const dist = Math.hypot(eel.x - CORAL.x, eel.y - CORAL.y);
    if (dist < threatDist) {
      threatDist = dist;
      threat = eel;
    }
  }
  const player = state.player;
  if (threat === null) {
    return { move: { x: 0, y: -1 }, aim: { x: CORAL.x, y: 300 }, firing: false };
  }
  // Lead the shot: where the eel will be when the bubble gets there, including the
  // sideways wobble it is swimming with right now.
  const flight = Math.hypot(threat.x - player.x, threat.y - player.y) / 760;
  const nx = (CORAL.x - threat.x) / Math.max(1, threatDist);
  const ny = (CORAL.y - threat.y) / Math.max(1, threatDist);
  const wobbleNow = Math.sin(state.elapsed * threat.wobbleFreq + threat.phase) * threat.wobbleAmp;
  const velX = nx * threat.speed + -ny * wobbleNow;
  const velY = ny * threat.speed + nx * wobbleNow;
  const aimX = threat.x + velX * flight;
  const aimY = threat.y + velY * flight;
  // Swim toward a point just off the eel, so shots stay short and the diver stays clear.
  const dx = threat.x - player.x;
  const dy = threat.y - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  const hold = 170;
  const moveX = dist > hold ? dx / dist : 0;
  const moveY = dist > hold ? dy / dist : 0;
  return { move: { x: moveX, y: moveY }, aim: { x: aimX, y: aimY }, firing: dist < 560 };
}

/** A casual autopilot for the play scene: it hunts, but it lets eels pile up. */
function casualPilot(state) {
  const pilot = autopilot(state);
  pilot.aim.x += 22;
  pilot.aim.y -= 14;
  pilot.firing = pilot.firing && Math.sin(state.elapsed * 0.9) > -0.2;
  return pilot;
}

/** A sloppy autopilot for the action scene: it still hunts, but its aim wanders. */
function sloppyPilot(state) {
  const pilot = autopilot(state);
  pilot.aim.x += 20;
  pilot.aim.y -= 10;
  pilot.firing = pilot.firing && Math.sin(state.elapsed * 1.3) > -0.3;
  return pilot;
}

/** How many eels are actually visible inside the frame (not still entering). */
function onScreenEels(state) {
  let count = 0;
  for (const eel of state.eels) {
    if (eel.active && eel.x > 0 && eel.x < 1280 && eel.y > 0 && eel.y < 720) count += 1;
  }
  return count;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
      world.step(STEP, { x: 0, y: 0 }, { x: CORAL.x, y: 300 }, false, true);
    }
    return { screen: SCREEN_TITLE, best: 1240 };
  }
  if (name === 'play') {
    // Stop mid-wave-2, while the field is still crowded.
    for (let index = 0; index < 30 / STEP; index += 1) {
      const pilot = casualPilot(world.state);
      world.step(STEP, pilot.move, pilot.aim, pilot.firing, false);
      if (world.state.wave >= 2 && onScreenEels(world.state) >= 5) break;
    }
    return { screen: SCREEN_PLAY, best: Math.max(1240, world.state.score) };
  }
  if (name === 'action') {
    // Stop mid-wave-3 or later, while the field is crowded and the combo is hot.
    for (let index = 0; index < 75 / STEP; index += 1) {
      const pilot = sloppyPilot(world.state);
      world.step(STEP, pilot.move, pilot.aim, pilot.firing, false);
      if (world.state.lives === 0) break;
      if (world.state.wave >= 3 && onScreenEels(world.state) >= 7 && world.state.combo >= 2) break;
    }
    return { screen: SCREEN_PLAY, best: Math.max(1240, world.state.score) };
  }
  if (name === 'gameover') {
    for (let index = 0; index < OVER_PLAY_SECONDS / STEP; index += 1) {
      const pilot = autopilot(world.state);
      world.step(STEP, pilot.move, pilot.aim, pilot.firing, false);
    }
    for (let index = 0; index < OVER_LIMIT_SECONDS / STEP; index += 1) {
      if (world.step(STEP, { x: 0, y: 0 }, { x: CORAL.x, y: 300 }, false, false) & EVENT_OVER) break;
    }
    return { screen: SCREEN_OVER, best: Math.max(1240, world.state.score) };
  }
  for (let index = 0; index < TITLE_SECONDS / STEP; index += 1) {
    world.step(STEP, { x: 0, y: 0 }, { x: CORAL.x, y: 300 }, false, true);
  }
  return { screen: SCREEN_TITLE, best: 1240 };
}
