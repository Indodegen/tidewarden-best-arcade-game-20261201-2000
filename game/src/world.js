// TIDEWARDEN's rules and state, with no drawing and no browser in it: the diver, the
// pool of ink eels spiralling toward the Heart Coral, bubbles, pearls, waves, score and
// lives. step() advances one fixed step and returns what happened as bit flags, so the
// caller can react (sound, announcements) without the world knowing about screens.
// Nothing here allocates after createWorld returns.

import { BULLET, COMBO_MAX, COMBO_STEP, CORAL, EEL, FIELD, LIVES, PEARL, PLAYER, POOL, PROXIMITY_BONUS, WAVE } from './config.js';

export const KIND_NORMAL = 'normal';
export const KIND_SWIFT = 'swift';
export const KIND_ARMORED = 'armored';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';

export const EVENT_SHOT = 1;
export const EVENT_KILL = 2;
export const EVENT_CORAL_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;
export const EVENT_POWER = 32;
export const EVENT_BOMB = 64;

const KIND_LIST = [KIND_NORMAL, KIND_SWIFT, KIND_ARMORED, KIND_SPLITTER];

function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

export function createWorld(random) {
  const player = { x: FIELD.width / 2, y: 380, fireTimer: 0 };
  const eels = [];
  for (let index = 0; index < POOL.eels; index += 1) {
    eels.push({ active: false, kind: KIND_NORMAL, hp: 1, x: 0, y: 0, speed: 0, radius: 0, points: 0, phase: 0, wobbleFreq: 0, wobbleAmp: 0 });
  }
  const bullets = [];
  for (let index = 0; index < POOL.bullets; index += 1) {
    bullets.push({ active: false, x: 0, y: 0, vx: 0, vy: 0 });
  }
  const particles = [];
  for (let index = 0; index < POOL.particles; index += 1) {
    particles.push({ active: false, kind: 'spark', x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 0, color: '#ffffff' });
  }
  const pearls = [];
  for (let index = 0; index < POOL.pearls; index += 1) {
    pearls.push({ active: false, kind: 'bomb', x: 0, y: 0, vx: 0, vy: 0, life: 0 });
  }
  const state = {
    player,
    eels,
    bullets,
    particles,
    pearls,
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 0,
    bestCombo: 0,
    waveState: 'lull',
    spawnLeft: 0,
    spawnTimer: 0,
    lullTimer: 0,
    pearlTimer: PEARL.interval,
    pearlKind: 'bomb',
    elapsed: 0,
    coralFlash: 0,
    graceTimer: 0,
    shake: 0,
    bombFlash: 0,
    banner: '',
    bannerSub: '',
    bannerTimer: 0,
    bubbleTimer: 0,
    shotsFired: 0,
    shotsHit: 0,
    kills: 0,
  };

  function free(pool) {
    for (let index = 0; index < pool.length; index += 1) if (!pool[index].active) return pool[index];
    return null;
  }

  function spawnParticle(kind, x, y, vx, vy, life, size, color) {
    const particle = free(particles);
    if (particle === null) return;
    particle.active = true;
    particle.kind = kind;
    particle.x = x;
    particle.y = y;
    particle.vx = vx;
    particle.vy = vy;
    particle.life = life;
    particle.maxLife = life;
    particle.size = size;
    particle.color = color;
  }

  function burst(x, y, color, count, speed, kind) {
    for (let index = 0; index < count; index += 1) {
      const angle = random() * Math.PI * 2;
      const power = speed * (0.3 + random() * 0.7);
      spawnParticle(kind, x, y, Math.cos(angle) * power, Math.sin(angle) * power, 0.35 + random() * 0.45, 3 + random() * 5, color);
    }
  }

  function inkBurst(x, y) {
    burst(x, y, '#2c1e44', 10, 90, 'ink');
    burst(x, y, '#7df9ff', 6, 160, 'spark');
  }

  function waveCount(wave) {
    return WAVE.baseCount + WAVE.perWave * wave;
  }

  function spawnInterval(wave) {
    return Math.max(WAVE.minSpawnInterval, WAVE.spawnInterval - WAVE.spawnShrink * (wave - 1));
  }

  function pickKind(wave) {
    const roll = random();
    if (wave >= WAVE.splitterFrom && roll < 0.14) return KIND_SPLITTER;
    if (wave >= WAVE.armoredFrom && roll < 0.34) return KIND_ARMORED;
    if (wave >= WAVE.swiftFrom && roll < 0.58) return KIND_SWIFT;
    return KIND_NORMAL;
  }

  function spawnEel(kind) {
    const eel = free(eels);
    if (eel === null) return;
    const spec = EEL[kind];
    // Enter from a random edge point, never within 160 px of the coral.
    let x = 0;
    let y = 0;
    for (let attempt = 0; attempt < 8; attempt += 1) {
      // Fewer eels enter over the top, so they rarely cross the HUD strip.
      const roll = random();
      const side = roll < 0.15 ? 0 : roll < 0.4 ? 1 : roll < 0.7 ? 2 : 3;
      if (side === 0) {
        x = random() * FIELD.width;
        y = -24;
      } else if (side === 1) {
        x = random() * FIELD.width;
        y = FIELD.height + 24;
      } else if (side === 2) {
        x = -24;
        y = random() * FIELD.height;
      } else {
        x = FIELD.width + 24;
        y = random() * FIELD.height;
      }
      if (distance(x, y, CORAL.x, CORAL.y) > 220) break;
    }
    eel.active = true;
    eel.kind = kind;
    eel.hp = spec.hp;
    eel.x = x;
    eel.y = y;
    eel.speed = spec.speed * (1 + WAVE.speedPerWave * (state.wave - 1)) * (0.9 + random() * 0.2);
    eel.radius = spec.radius;
    eel.points = spec.points;
    eel.phase = random() * Math.PI * 2;
    eel.wobbleFreq = 1.4 + random() * 1.6;
    eel.wobbleAmp = 34 + random() * 42;
  }

  function spawnMini(x, y) {
    const eel = free(eels);
    if (eel === null) return;
    const spec = EEL.mini;
    eel.active = true;
    eel.kind = KIND_MINI;
    eel.hp = spec.hp;
    eel.x = x + (random() - 0.5) * 30;
    eel.y = y + (random() - 0.5) * 30;
    eel.speed = spec.speed * (1 + WAVE.speedPerWave * (state.wave - 1));
    eel.radius = spec.radius;
    eel.points = spec.points;
    eel.phase = random() * Math.PI * 2;
    eel.wobbleFreq = 2.2 + random() * 1.4;
    eel.wobbleAmp = 50 + random() * 40;
  }

  function spawnPearl() {
    const pearl = free(pearls);
    if (pearl === null) return;
    pearl.active = true;
    pearl.kind = state.pearlKind;
    state.pearlKind = state.pearlKind === 'bomb' ? 'heart' : 'bomb';
    pearl.x = 120 + random() * (FIELD.width - 240);
    pearl.y = 60 + random() * 120;
    pearl.vx = (random() - 0.5) * 30;
    pearl.vy = PEARL.drift;
    pearl.life = 12;
  }

  function comboMultiplier() {
    return 1 + Math.min(state.combo, (COMBO_MAX - 1) / COMBO_STEP) * COMBO_STEP;
  }

  function killPoints(eel) {
    const closeness = Math.max(0, 1 - distance(eel.x, eel.y, CORAL.x, CORAL.y) / 700);
    return Math.round((eel.points + PROXIMITY_BONUS * closeness) * comboMultiplier());
  }

  function killEel(eel, award) {
    eel.active = false;
    state.kills += 1;
    inkBurst(eel.x, eel.y);
    if (eel.kind === KIND_SPLITTER) {
      spawnMini(eel.x, eel.y);
      spawnMini(eel.x, eel.y);
    }
    if (!award) return 0;
    const points = killPoints(eel);
    state.score += points;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    return points;
  }

  function detonateBomb() {
    let cleared = 0;
    for (let index = 0; index < eels.length; index += 1) {
      const eel = eels[index];
      if (!eel.active) continue;
      cleared += 1;
      killEel(eel, true);
    }
    state.bombFlash = 1;
    state.shake = 1;
    spawnParticle('ring', FIELD.width / 2, FIELD.height / 2, 0, 0, 0.6, 10, '#ffffff');
    return cleared;
  }

  function startWave(wave) {
    state.wave = wave;
    state.waveState = 'spawning';
    state.spawnLeft = waveCount(wave);
    state.spawnTimer = 0.4;
    state.banner = `WAVE ${wave}`;
    state.bannerSub = wave === 1 ? 'The eels are coming — guard the Heart Coral!' : pickWaveTaunt(wave);
    state.bannerTimer = 2.2;
  }

  function pickWaveTaunt(wave) {
    const taunts = [
      'They swim faster now.',
      'Armored eels join the hunt.',
      'Splitters! Watch the little ones.',
      'The tide turns against you.',
      'No mercy in deep water.',
    ];
    return taunts[Math.min(taunts.length - 1, wave - 2)] ?? 'Hold the reef!';
  }

  function reset() {
    player.x = FIELD.width / 2;
    player.y = 380;
    player.fireTimer = 0;
    for (const eel of eels) eel.active = false;
    for (const bullet of bullets) bullet.active = false;
    for (const particle of particles) particle.active = false;
    for (const pearl of pearls) pearl.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.bestCombo = 0;
    state.waveState = 'lull';
    state.spawnLeft = 0;
    state.spawnTimer = 0;
    state.lullTimer = 1.4;
    state.pearlTimer = PEARL.interval;
    state.pearlKind = 'bomb';
    state.elapsed = 0;
    state.coralFlash = 0;
    state.graceTimer = 0;
    state.shake = 0;
    state.bombFlash = 0;
    state.banner = 'TIDEWARDEN';
    state.bannerSub = '';
    state.bannerTimer = 0;
    state.bubbleTimer = 0;
    state.shotsFired = 0;
    state.shotsHit = 0;
    state.kills = 0;
  }

  function fireBullet(aimX, aimY) {
    const bullet = free(bullets);
    if (bullet === null) return false;
    const dx = aimX - player.x;
    const dy = aimY - player.y;
    const length = Math.hypot(dx, dy) || 1;
    bullet.active = true;
    bullet.x = player.x + (dx / length) * (PLAYER.radius + 8);
    bullet.y = player.y + (dy / length) * (PLAYER.radius + 8);
    bullet.vx = (dx / length) * BULLET.speed;
    bullet.vy = (dy / length) * BULLET.speed;
    player.fireTimer = BULLET.interval;
    state.shotsFired += 1;
    return true;
  }

  /** Age and drift every particle by one step. */
  function ageParticles(dt) {
    for (let index = 0; index < particles.length; index += 1) {
      const particle = particles[index];
      if (!particle.active) continue;
      particle.life -= dt;
      if (particle.life <= 0) {
        particle.active = false;
        continue;
      }
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      if (particle.kind === 'bubble') particle.y -= 14 * dt;
      else if (particle.kind === 'ink') {
        particle.vx *= 1 - 1.4 * dt;
        particle.vy *= 1 - 1.4 * dt;
      }
    }
  }

  /**
   * One fixed step. `move` is {x, y} in -1..1, `aim` the mouse in field space, `firing`
   * whether the trigger is held. With `harmless` set (the title screen's backdrop) eels
   * swim but nothing scores and the coral cannot be bitten.
   */
  function step(dt, move, aim, firing, harmless) {
    let events = 0;
    // The reef is lost: only the water keeps moving.
    if (!harmless && state.lives <= 0) {
      ageParticles(dt);
      return 0;
    }
    state.elapsed += dt;
    if (state.coralFlash > 0) state.coralFlash = Math.max(0, state.coralFlash - dt * 2.2);
    if (state.graceTimer > 0) state.graceTimer = Math.max(0, state.graceTimer - dt);
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.8);
    if (state.bombFlash > 0) state.bombFlash = Math.max(0, state.bombFlash - dt * 2.5);
    if (state.bannerTimer > 0) state.bannerTimer = Math.max(0, state.bannerTimer - dt);

    // The diver swims, clamped inside the water above the sand.
    player.aimX = aim.x;
    player.aimY = aim.y;
    const length = Math.hypot(move.x, move.y) || 1;
    const nx = move.x / length;
    const ny = move.y / length;
    const moving = move.x !== 0 || move.y !== 0;
    player.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, player.x + (moving ? nx : 0) * PLAYER.speed * dt));
    player.y = Math.min(FIELD.sandY - PLAYER.radius - 6, Math.max(PLAYER.radius + 56, player.y + (moving ? ny : 0) * PLAYER.speed * dt));
    if (moving && random() < dt * 6) {
      spawnParticle('bubble', player.x - nx * 14, player.y + 10, (random() - 0.5) * 12, -34 - random() * 20, 1.1, 2.5 + random() * 2.5, '#bfefff');
    }

    // Firing.
    player.fireTimer -= dt;
    if (firing && !harmless && player.fireTimer <= 0) {
      if (fireBullet(aim.x, aim.y)) events |= EVENT_SHOT;
    }

    // Waves: spawn the queue, then wait for the field to clear before the next wave.
    if (harmless) {
      state.spawnTimer -= dt;
      let active = 0;
      for (const eel of eels) if (eel.active) active += 1;
      if (state.spawnTimer <= 0 && active < 9) {
        spawnEel(pickKind(1));
        state.spawnTimer = 0.9 + random() * 0.7;
      }
    } else if (state.waveState === 'lull') {
      state.lullTimer -= dt;
      if (state.lullTimer <= 0) startWave(state.wave);
    } else if (state.waveState === 'spawning') {
      state.spawnTimer -= dt;
      if (state.spawnTimer <= 0 && state.spawnLeft > 0) {
        spawnEel(pickKind(state.wave));
        state.spawnLeft -= 1;
        state.spawnTimer = spawnInterval(state.wave);
      }
      if (state.spawnLeft === 0) state.waveState = 'fighting';
    } else if (state.waveState === 'fighting') {
      let active = 0;
      for (const eel of eels) if (eel.active) active += 1;
      if (active === 0) {
        const bonus = 50 * state.wave;
        state.score += bonus;
        state.waveState = 'lull';
        state.lullTimer = WAVE.lull;
        state.wave += 1;
        state.banner = `WAVE ${state.wave - 1} CLEAR!`;
        state.bannerSub = `Wave bonus +${bonus}`;
        state.bannerTimer = 2.2;
        events |= EVENT_WAVE;
      }
    }

    // Pearls drift in on a timer.
    state.pearlTimer -= dt;
    if (state.pearlTimer <= 0) {
      spawnPearl();
      state.pearlTimer = PEARL.interval;
    }

    // Ambient bubbles rising from the reef.
    state.bubbleTimer -= dt;
    if (state.bubbleTimer <= 0) {
      spawnParticle('bubble', 40 + random() * (FIELD.width - 80), FIELD.sandY - 6, (random() - 0.5) * 10, -26 - random() * 30, 2.4 + random() * 1.6, 2 + random() * 3.5, '#bfefff');
      state.bubbleTimer = 0.14 + random() * 0.2;
    }

    // Bullets fly; a bullet that leaves the field without a hit breaks the combo.
    for (let index = 0; index < bullets.length; index += 1) {
      const bullet = bullets[index];
      if (!bullet.active) continue;
      bullet.x += bullet.vx * dt;
      bullet.y += bullet.vy * dt;
      if (bullet.x < -30 || bullet.x > FIELD.width + 30 || bullet.y < -30 || bullet.y > FIELD.height + 30) {
        bullet.active = false;
        if (!harmless && state.combo > 0) state.combo = 0;
        continue;
      }
      for (let other = 0; other < eels.length; other += 1) {
        const eel = eels[other];
        if (!eel.active) continue;
        if (distance(bullet.x, bullet.y, eel.x, eel.y) > eel.radius + BULLET.radius) continue;
        bullet.active = false;
        state.shotsHit += 1;
        eel.hp -= 1;
        burst(bullet.x, bullet.y, '#7df9ff', 5, 140, 'spark');
        if (eel.hp <= 0) {
          killEel(eel, !harmless);
          events |= EVENT_KILL;
        } else {
          events |= EVENT_KILL;
        }
        break;
      }
      if (!bullet.active) continue;
      for (let other = 0; other < pearls.length; other += 1) {
        const pearl = pearls[other];
        if (!pearl.active) continue;
        if (distance(bullet.x, bullet.y, pearl.x, pearl.y) > PEARL.radius + BULLET.radius) continue;
        bullet.active = false;
        pearl.active = false;
        events |= collectPearl(pearl);
        break;
      }
    }

    // Eels spiral toward the coral, wobbling side to side as they swim.
    for (let index = 0; index < eels.length; index += 1) {
      const eel = eels[index];
      if (!eel.active) continue;
      const dx = CORAL.x - eel.x;
      const dy = CORAL.y - eel.y;
      const dist = Math.hypot(dx, dy) || 1;
      const wobble = Math.sin(state.elapsed * eel.wobbleFreq + eel.phase) * eel.wobbleAmp;
      eel.x += ((dx / dist) * eel.speed + (-dy / dist) * wobble) * dt;
      eel.y += ((dy / dist) * eel.speed + (dx / dist) * wobble) * dt;
      if (random() < dt * 2.5) {
        spawnParticle('ink', eel.x, eel.y, (random() - 0.5) * 16, 12 + random() * 14, 0.9, 3 + random() * 4, '#241a33');
      }
      if (harmless) {
        if (dist < CORAL.radius + eel.radius) {
          eel.active = false;
          spawnParticle('ink', CORAL.x, CORAL.y - 30, 0, -20, 0.8, 8, '#241a33');
        }
        continue;
      }
      if (dist < CORAL.radius + eel.radius * 0.5) {
        eel.active = false;
        inkBurst(eel.x, eel.y);
        if (state.graceTimer > 0) continue;
        state.lives -= 1;
        state.coralFlash = 1;
        state.graceTimer = PLAYER.coralGrace;
        state.shake = 1;
        state.combo = 0;
        events |= EVENT_CORAL_HIT;
        if (state.lives <= 0) {
          state.lives = 0;
          events |= EVENT_OVER;
          return events;
        }
      }
    }

    // Pearls drift and fade; touching one collects it.
    for (let index = 0; index < pearls.length; index += 1) {
      const pearl = pearls[index];
      if (!pearl.active) continue;
      pearl.life -= dt;
      pearl.x += pearl.vx * dt + Math.sin(state.elapsed * 2 + index) * 12 * dt;
      pearl.y += pearl.vy * dt;
      if (pearl.life <= 0 || pearl.y > FIELD.sandY) {
        pearl.active = false;
        continue;
      }
      if (!harmless && distance(player.x, player.y, pearl.x, pearl.y) < PLAYER.radius + PEARL.radius + 6) {
        pearl.active = false;
        events |= collectPearl(pearl);
      }
    }

    // Particles age and drift.
    ageParticles(dt);

    return events;
  }

  function collectPearl(pearl) {
    if (pearl.kind === 'bomb') {
      detonateBomb();
      return EVENT_BOMB;
    }
    state.lives = Math.min(LIVES, state.lives + 1);
    burst(pearl.x, pearl.y, '#ff5d8f', 12, 150, 'spark');
    return EVENT_POWER;
  }

  reset();
  return { state, reset, step, startWave, detonateBomb };
}
