// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred. Everything is procedural canvas
// art: gradient water, god rays, sand, swaying seaweed, a branching Heart Coral, dark
// ink eels with glowing eyes, and a bright HUD with the score on top, the wave at the
// left and three hearts at the right.
import { CORAL, FIELD, FONT, LIVES, PALETTE, PEARL, PLAYER } from './config.js';
import { KIND_ARMORED, KIND_MINI, KIND_SPLITTER, KIND_SWIFT } from './world.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const LIFE_SIZE = 22;
const LIFE_GAP = 10;

function heartPath(context, x, y, size) {
  const s = size / 20;
  context.beginPath();
  context.moveTo(x, y + 6 * s);
  context.bezierCurveTo(x, y + 2 * s, x - 5 * s, y - 2 * s, x - 9 * s, y - 2 * s);
  context.bezierCurveTo(x - 13 * s, y - 2 * s, x - 13 * s, y + 4 * s, x - 13 * s, y + 4 * s);
  context.bezierCurveTo(x - 13 * s, y + 8 * s, x - 8 * s, y + 12 * s, x, y + 17 * s);
  context.bezierCurveTo(x + 8 * s, y + 12 * s, x + 13 * s, y + 8 * s, x + 13 * s, y + 4 * s);
  context.bezierCurveTo(x + 13 * s, y + 4 * s, x + 13 * s, y - 2 * s, x + 9 * s, y - 2 * s);
  context.bezierCurveTo(x + 5 * s, y - 2 * s, x, y + 2 * s, x, y + 6 * s);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  // Fixed decoration, generated once from a fixed seed so every frame matches.
  const decorRandom = createRandom(20261201);
  const speckles = [];
  for (let index = 0; index < 140; index += 1) {
    speckles.push({ x: decorRandom() * FIELD.width, y: FIELD.sandY + decorRandom() * (FIELD.height - FIELD.sandY), r: 1 + decorRandom() * 2.4 });
  }
  const seaweed = [];
  for (let index = 0; index < 9; index += 1) {
    seaweed.push({ x: 60 + index * 140 + decorRandom() * 60, height: 60 + decorRandom() * 90, sway: 0.6 + decorRandom() * 0.9, phase: decorRandom() * Math.PI * 2 });
  }
  const rocks = [];
  for (let index = 0; index < 6; index += 1) {
    rocks.push({ x: 90 + decorRandom() * (FIELD.width - 180), y: FIELD.sandY + 18 + decorRandom() * 34, rx: 26 + decorRandom() * 34, ry: 12 + decorRandom() * 14 });
  }
  const coralBranches = [];
  (function growCoral(x, y, angle, length, width, depth) {
    const tipX = x + Math.cos(angle) * length;
    const tipY = y + Math.sin(angle) * length;
    coralBranches.push({ x1: x, y1: y, x2: tipX, y2: tipY, width, depth });
    if (depth === 0) return;
    const spread = 0.55 + decorRandom() * 0.35;
    growCoral(tipX, tipY, angle - spread, length * (0.62 + decorRandom() * 0.16), width * 0.62, depth - 1);
    growCoral(tipX, tipY, angle + spread * 0.8, length * (0.62 + decorRandom() * 0.16), width * 0.62, depth - 1);
    if (decorRandom() < 0.5) growCoral(tipX, tipY, angle + (decorRandom() - 0.5) * 0.5, length * 0.55, width * 0.55, depth - 1);
  })(CORAL.x, FIELD.sandY + 6, -Math.PI / 2, 74, 22, 3);

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    context.font = `${weight || 700} ${size}px ${FONT}`;
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.shadowColor = 'rgba(2, 20, 32, 0.85)';
    context.shadowBlur = 6;
    context.shadowOffsetY = 2;
    context.fillText(value, x, y);
    context.shadowBlur = 0;
    context.shadowOffsetY = 0;
  }

  function drawWater(state) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, PALETTE.waterTop);
    gradient.addColorStop(0.55, PALETTE.waterMid);
    gradient.addColorStop(1, PALETTE.waterDeep);
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);

    // God rays swaying slowly from the surface.
    context.fillStyle = PALETTE.ray;
    for (let index = 0; index < 5; index += 1) {
      const baseX = 140 + index * 240 + Math.sin(state.elapsed * 0.24 + index * 1.7) * 36;
      context.beginPath();
      context.moveTo(baseX, 0);
      context.lineTo(baseX + 90, 0);
      context.lineTo(baseX + 190, FIELD.height);
      context.lineTo(baseX + 60, FIELD.height);
      context.closePath();
      context.fill();
    }

    // Sand floor with speckles and rocks.
    context.fillStyle = PALETTE.sand;
    context.fillRect(0, FIELD.sandY, FIELD.width, FIELD.height - FIELD.sandY);
    context.fillStyle = PALETTE.sandDark;
    for (const speckle of speckles) {
      context.beginPath();
      context.arc(speckle.x, speckle.y, speckle.r, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = '#8a6f45';
    for (const rock of rocks) {
      context.beginPath();
      context.ellipse(rock.x, rock.y, rock.rx, rock.ry, 0, 0, Math.PI * 2);
      context.fill();
    }

    // Swaying seaweed at the edges, kept clear of the coral's centre stage.
    context.strokeStyle = '#1f8f5f';
    context.lineCap = 'round';
    for (const strand of seaweed) {
      if (Math.abs(strand.x - CORAL.x) < 150) continue;
      const sway = Math.sin(state.elapsed * strand.sway + strand.phase) * 18;
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(strand.x, FIELD.sandY + 4);
      context.quadraticCurveTo(strand.x + sway * 0.4, FIELD.sandY - strand.height * 0.55, strand.x + sway, FIELD.sandY - strand.height);
      context.stroke();
    }
  }

  function drawCoral(state) {
    const hurt = 1 - state.lives / LIVES;
    const pulse = 0.75 + Math.sin(state.elapsed * 2.2) * 0.25;
    const glow = context.createRadialGradient(CORAL.x, CORAL.y - 20, 10, CORAL.x, CORAL.y - 20, 190);
    glow.addColorStop(0, `rgba(255, 111, 145, ${0.32 * pulse})`);
    glow.addColorStop(1, 'rgba(255, 111, 145, 0)');
    context.fillStyle = glow;
    context.fillRect(CORAL.x - 200, CORAL.y - 220, 400, 400);

    context.lineCap = 'round';
    for (const branch of coralBranches) {
      const depthMix = branch.depth / 3;
      context.strokeStyle = hurt > 0.5 ? PALETTE.coralHurt : depthMix > 0.5 ? PALETTE.coral : PALETTE.coralHot;
      context.lineWidth = Math.max(3, branch.width * (1 - hurt * 0.45));
      context.beginPath();
      context.moveTo(branch.x1, branch.y1);
      context.lineTo(branch.x2, branch.y2);
      context.stroke();
    }
    // Glowing polyps on the branch tips.
    context.fillStyle = hurt > 0.5 ? '#c98a9a' : '#ffd166';
    for (const branch of coralBranches) {
      if (branch.depth !== 0) continue;
      context.beginPath();
      context.arc(branch.x2, branch.y2, 4.5 + pulse * 1.5, 0, Math.PI * 2);
      context.fill();
    }
    // The heart of the coral: a pulsing core the eels are after.
    const core = context.createRadialGradient(CORAL.x, CORAL.y - 6, 2, CORAL.x, CORAL.y - 6, 26);
    core.addColorStop(0, '#fff0f3');
    core.addColorStop(0.5, PALETTE.coral);
    core.addColorStop(1, 'rgba(255, 111, 145, 0)');
    context.fillStyle = core;
    context.beginPath();
    context.arc(CORAL.x, CORAL.y - 6, 26 * (0.9 + pulse * 0.2), 0, Math.PI * 2);
    context.fill();
  }

  function drawEel(state, eel) {
    const heading = Math.atan2(CORAL.y - eel.y, CORAL.x - eel.x);
    const wiggle = Math.sin(state.elapsed * 7 + eel.phase) * 5;
    const px = -Math.sin(heading);
    const py = Math.cos(heading);
    // Segmented body trailing behind the head, wiggling as it swims.
    for (let segment = 2; segment >= 0; segment -= 1) {
      const back = segment * eel.radius * 0.95;
      const sway = Math.sin(state.elapsed * 7 + eel.phase - segment * 0.9) * 4;
      const cx = eel.x - Math.cos(heading) * back + px * sway;
      const cy = eel.y - Math.sin(heading) * back + py * sway;
      const radius = eel.radius * (1 - segment * 0.22);
      context.fillStyle = segment === 0 ? PALETTE.eel : PALETTE.eelBelly;
      context.beginPath();
      context.arc(cx, cy, radius, 0, Math.PI * 2);
      context.fill();
    }
    // Armored eels wear a cracked shell ring; splitters show a twin glow.
    if (eel.kind === KIND_ARMORED) {
      context.strokeStyle = '#8f7fb0';
      context.lineWidth = 3;
      context.beginPath();
      context.arc(eel.x, eel.y, eel.radius - 3, heading - 1.2, heading + 1.2);
      context.stroke();
    } else if (eel.kind === KIND_SPLITTER) {
      context.fillStyle = '#b388ff';
      context.beginPath();
      context.arc(eel.x - Math.cos(heading) * eel.radius * 0.5, eel.y - Math.sin(heading) * eel.radius * 0.5, 4, 0, Math.PI * 2);
      context.fill();
    }
    // Glowing eyes at the front, always facing the coral.
    const eyeX = eel.x + Math.cos(heading) * eel.radius * 0.45;
    const eyeY = eel.y + Math.sin(heading) * eel.radius * 0.45;
    context.fillStyle = PALETTE.eelEye;
    context.beginPath();
    context.arc(eyeX + px * 5 + wiggle * 0.3, eyeY + py * 5, 3.4, 0, Math.PI * 2);
    context.arc(eyeX - px * 5 + wiggle * 0.3, eyeY - py * 5, 3.4, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#1a1026';
    context.beginPath();
    context.arc(eyeX + px * 5 + Math.cos(heading) * 1.4, eyeY + py * 5 + Math.sin(heading) * 1.4, 1.6, 0, Math.PI * 2);
    context.arc(eyeX - px * 5 + Math.cos(heading) * 1.4, eyeY - py * 5 + Math.sin(heading) * 1.4, 1.6, 0, Math.PI * 2);
    context.fill();
  }

  function drawDiver(state) {
    const player = state.player;
    const aimX = player.aimX ?? FIELD.width / 2;
    const aimY = player.aimY ?? FIELD.height / 3;
    const angle = Math.atan2(aimY - player.y, aimX - player.x);
    // Blink while the coral is in its grace second after a bite.
    if (state.graceTimer > 0 && Math.floor(state.elapsed * 10) % 2 === 0) return;
    context.save();
    context.translate(player.x, player.y);
    context.rotate(angle);
    // Fins trail behind.
    context.fillStyle = '#ff9e5e';
    context.beginPath();
    context.moveTo(-14, -8);
    context.lineTo(-30, -16);
    context.lineTo(-28, -2);
    context.closePath();
    context.moveTo(-14, 8);
    context.lineTo(-30, 16);
    context.lineTo(-28, 2);
    context.closePath();
    context.fill();
    // Body and tank.
    context.fillStyle = PALETTE.diverSuit;
    context.beginPath();
    context.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#e9f6ff';
    context.fillRect(-16, -4, 10, 8);
    // Harpoon gun pointing at the aim.
    context.strokeStyle = '#3a2b3d';
    context.lineWidth = 5;
    context.beginPath();
    context.moveTo(10, 0);
    context.lineTo(30, 0);
    context.stroke();
    context.strokeStyle = PALETTE.bullet;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(30, 0);
    context.lineTo(36, 0);
    context.stroke();
    // Helmet with a glass visor.
    context.fillStyle = PALETTE.diver;
    context.beginPath();
    context.arc(6, 0, 12, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#bfefff';
    context.beginPath();
    context.arc(10, 0, 7, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function drawPearl(pearl) {
    const bob = Math.sin(pearl.life * 3) * 3;
    const glow = context.createRadialGradient(pearl.x, pearl.y + bob, 2, pearl.x, pearl.y + bob, 44);
    glow.addColorStop(0, pearl.kind === 'bomb' ? 'rgba(255, 179, 217, 0.55)' : 'rgba(255, 93, 143, 0.55)');
    glow.addColorStop(1, 'rgba(255, 179, 217, 0)');
    context.fillStyle = glow;
    context.fillRect(pearl.x - 46, pearl.y + bob - 46, 92, 92);
    context.fillStyle = PALETTE.pearl;
    context.beginPath();
    context.arc(pearl.x, pearl.y + bob, PEARL.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.pearlRing;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(pearl.x, pearl.y + bob, PEARL.radius + 6, 0, Math.PI * 2);
    context.stroke();
    if (pearl.kind === 'bomb') {
      text('✦', pearl.x, pearl.y + bob + 8, 20, '#c2185b', 'center', 900);
    } else {
      heartPath(context, pearl.x, pearl.y + bob - 2, 16);
      context.fillStyle = PALETTE.heart;
      context.fill();
    }
  }

  function drawParticles(state) {
    for (const particle of state.particles) {
      if (!particle.active) continue;
      const alpha = Math.max(0, particle.life / particle.maxLife);
      if (particle.kind === 'bubble') {
        context.strokeStyle = `rgba(190, 240, 255, ${0.75 * alpha})`;
        context.lineWidth = 1.5;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        context.stroke();
      } else if (particle.kind === 'ink') {
        context.fillStyle = `rgba(36, 26, 51, ${0.6 * alpha})`;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size * (1.6 - alpha * 0.6), 0, Math.PI * 2);
        context.fill();
      } else if (particle.kind === 'ring') {
        context.strokeStyle = `rgba(255, 255, 255, ${alpha})`;
        context.lineWidth = 4;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size + (1 - alpha) * 420, 0, Math.PI * 2);
        context.stroke();
      } else {
        context.fillStyle = particle.color;
        context.globalAlpha = alpha;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.size * alpha + 1, 0, Math.PI * 2);
        context.fill();
        context.globalAlpha = 1;
      }
    }
  }

  function drawHud(state, best) {
    // Top strip so the numbers stay readable over bright water.
    const strip = context.createLinearGradient(0, 0, 0, 64);
    strip.addColorStop(0, 'rgba(3, 24, 38, 0.72)');
    strip.addColorStop(1, 'rgba(3, 24, 38, 0)');
    context.fillStyle = strip;
    context.fillRect(0, 0, FIELD.width, 64);

    text(`WAVE ${state.wave}`, 28, 44, 30, PALETTE.text, 'left', 800);
    text(`BEST ${Math.max(best, state.score).toLocaleString('en-US')}`, 28, 70, 16, PALETTE.muted, 'left', 600);
    text(`SCORE ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 46, 36, PALETTE.text, 'center', 900);
    if (state.combo >= 2) {
      const mult = (1 + Math.min(state.combo, 16) * 0.25).toFixed(2).replace(/\.?0+$/, '');
      text(`COMBO x${mult}  ·  ${state.combo} HITS`, FIELD.width / 2, 72, 18, PALETTE.banner, 'center', 800);
    }
    text('LIVES', FIELD.width - 28 - LIVES * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP - 14, 44, 22, PALETTE.muted, 'right', 700);
    for (let life = 0; life < LIVES; life += 1) {
      const x = FIELD.width - 28 - (LIVES - life) * (LIFE_SIZE + LIFE_GAP) + LIFE_GAP;
      heartPath(context, x, 26, LIFE_SIZE);
      context.fillStyle = life < state.lives ? PALETTE.heart : PALETTE.heartEmpty;
      context.fill();
      context.strokeStyle = 'rgba(244, 254, 255, 0.5)';
      context.lineWidth = 1.5;
      context.stroke();
    }

    // Wave banner, fading out over its timer.
    if (state.bannerTimer > 0 && state.banner) {
      const alpha = Math.min(1, state.bannerTimer / 0.6);
      context.globalAlpha = alpha;
      text(state.banner, FIELD.width / 2, 240, 64, PALETTE.banner, 'center', 900);
      if (state.bannerSub) text(state.bannerSub, FIELD.width / 2, 282, 22, PALETTE.text, 'center', 600);
      context.globalAlpha = 1;
    }
  }

  function drawPanel(title, lines, prompt) {
    context.fillStyle = PALETTE.panel;
    const width = 640;
    const height = 150 + lines.length * 36;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.beginPath();
    context.roundRect(x, y, width, height, 18);
    context.fill();
    context.strokeStyle = 'rgba(125, 249, 255, 0.45)';
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 72, 52, PALETTE.text, 'center', 900);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 118 + index * 36, 21, PALETTE.muted, 'center', 600);
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.banner, 'center', 800);
  }

  /** Paint one frame: the reef, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.deep;
    context.fillRect(0, 0, canvas.width, canvas.height);
    const shakeX = state.shake > 0 ? Math.sin(state.elapsed * 91) * state.shake * 9 : 0;
    const shakeY = state.shake > 0 ? Math.cos(state.elapsed * 83) * state.shake * 7 : 0;
    context.setTransform(view.scale, 0, 0, view.scale, view.x + shakeX * view.scale, view.y + shakeY * view.scale);
    drawWater(state);
    drawCoral(state);
    for (const pearl of state.pearls) if (pearl.active) drawPearl(pearl);
    for (const eel of state.eels) if (eel.active) drawEel(state, eel);
    for (const bullet of state.bullets) {
      if (!bullet.active) continue;
      const glow = context.createRadialGradient(bullet.x, bullet.y, 1, bullet.x, bullet.y, 14);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.4, PALETTE.bullet);
      glow.addColorStop(1, 'rgba(125, 249, 255, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(bullet.x, bullet.y, 14, 0, Math.PI * 2);
      context.fill();
    }
    drawDiver(state);
    drawParticles(state);

    // Coral bite flash: a red vignette that says exactly why a heart is gone.
    if (state.coralFlash > 0) {
      const flash = context.createRadialGradient(FIELD.width / 2, FIELD.height / 2, 200, FIELD.width / 2, FIELD.height / 2, 720);
      flash.addColorStop(0, 'rgba(255, 40, 70, 0)');
      flash.addColorStop(1, `rgba(255, 40, 70, ${0.5 * state.coralFlash})`);
      context.fillStyle = flash;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (state.bombFlash > 0) {
      context.fillStyle = `rgba(255, 255, 255, ${0.35 * state.bombFlash})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }

    if (screen === SCREEN_TITLE) {
      context.fillStyle = 'rgba(3, 24, 38, 0.45)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawPanel('TIDEWARDEN', ['Guard the Heart Coral. Ink eels spiral in from the deep.', 'Move with WASD or arrows · Aim with the mouse · Hold click to shoot', 'Kills pay more the closer the eel is to the coral — risk pays.', `Best score ${best.toLocaleString('en-US')}`], 'Click or press SPACE to dive in');
      return;
    }
    drawHud(state, best);
    if (screen === SCREEN_PAUSED) {
      drawPanel('PAUSED', ['The eels wait for no one — except now.'], 'Press P to keep diving');
    } else if (screen === SCREEN_OVER) {
      context.fillStyle = 'rgba(3, 24, 38, 0.5)';
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      const lines = [
        `FINAL SCORE  ${state.score.toLocaleString('en-US')}`,
        `BEST  ${Math.max(best, state.score).toLocaleString('en-US')}`,
        `Waves survived ${Math.max(0, state.wave - 1)}  ·  Eels sunk ${state.kills}  ·  Best combo ${state.bestCombo}`,
      ];
      drawPanel('GAME OVER', lines, 'Press SPACE to dive again');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
