import { drawAditya, drawChairman, drawKatana } from './characters';
import type { Attack, Fighter } from './combat';
import { runes, type Rune } from './runes';
import { view, type Stage } from './world';

const wrap = (n: number, width: number) => ((n % width) + width) % width;

const pixels = (ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
};

function castleDoor(ctx: CanvasRenderingContext2D, x: number, y: number, open: boolean, light: string) {
  pixels(ctx, '#211e29', x - 18, y - 41, 36, 41);
  pixels(ctx, '#786773', x - 13, y - 44, 26, 9);
  pixels(ctx, '#635b69', x - 16, y - 35, 32, 35);
  pixels(ctx, open ? '#16151d' : '#443744', x - 11, y - 34, 22, 34);
  for (let step = 0; step < 5; step++) {
    const top = y - step * 6 - 5;
    if (open) pixels(ctx, step % 2 ? '#85727b' : '#a38a8a', x - 10 + step * 2, top, 20 - step * 2, 2);
    else pixels(ctx, '#28212d', x - 10 + step * 5, y - 34, 2, 34);
  }
  if (open) pixels(ctx, light, x + 4, y - 33, 4, 3);
}

type Actor = { x: number; y: number; left: boolean; phase: number; airborne: boolean };
type Frame = {
  camera: number; width: number; time: number; stage: number; checkpoint: boolean; finished: boolean;
  hero: Actor; cat: Actor; foes: Fighter[]; exitOpen: boolean; invulnerable: boolean;
  forged: boolean; altar?: [number, number]; barrier?: number; charge: string;
  rune?: { kind: Rune; x: number; y: number }; attack: Attack;
  forgeGlow: number; swing: number; swingLeft: boolean;
  hurt: boolean; fade: number; reborn: boolean; clearing: number;
  dust: { x: number; y: number; life: number; color: string }[];
  hits: { x: number; y: number; life: number; color: string; text: string }[];
};

const steel = '#d1cad6';

function forgeStation(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, time: number, forged: boolean) {
  pixels(ctx, '#292038', x - 18, y - 8, 36, 8);
  pixels(ctx, '#7a637e', x - 14, y - 15, 28, 3);
  pixels(ctx, '#513e5c', x - 9, y - 12, 18, 8);
  pixels(ctx, '#b797a6', x - 12, y - 8, 24, 3);
  pixels(ctx, '#4b3549', x + 15, y - 27, 3, 27);
  pixels(ctx, '#413048', x + 11, y - 29, 13, 9);
  pixels(ctx, color, x + 14, y - 27, 7, 5);
  if (forged) return;
  for (let i = 0; i < 7; i++) {
    const yShift = wrap(i * 6 + time * 25, 26);
    pixels(ctx, i % 2 ? color : '#fff3cd', x - 11 + (i * 7 % 21), y - 17 - yShift, i % 3 ? 1 : 2, 2);
  }
}

function arch(ctx: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string) {
  pixels(ctx, color, x + 5, y, width - 10, 6);
  pixels(ctx, color, x + 2, y + 5, width - 4, 7);
  pixels(ctx, color, x, y + 11, width, height - 11);
}

function stormSky(ctx: CanvasRenderingContext2D, stage: Stage, frame: Frame) {
  const {width, camera, time, clearing} = frame;
  pixels(ctx, stage.palette[0], 0, 0, width, view.height);
  if (clearing) {
    ctx.globalAlpha = clearing;
    const horizon = ['#606c98','#7782ad','#9296b8','#ada4bc','#c9aeba','#e1baba','#f0c8b0','#f7d8ad'];
    for (let y = 0; y < 181; y += 13) {
      pixels(ctx, horizon[Math.min(7, Math.floor(y / 23))], 0, y, width, 13);
    }
    const sunX = width * .69;
    const sunY = 139 - 45 * clearing;
    pixels(ctx, '#ffedbd50', sunX - 45, sunY - 15, 90, 30);
    pixels(ctx, '#fff1c159', sunX - 31, sunY - 22, 62, 44);
    for (let band = -16; band <= 16; band += 2) {
      const half = Math.sqrt(18 ** 2 - band ** 2);
      pixels(ctx, '#fff0bc', sunX - half, sunY + band, Math.round(half * 2), 2);
    }
    for (let i = 0; i < 11; i++) {
      const x = wrap(i * 71 + time * 8, width + 18) - 9;
      const y = 38 + i * 29 % 88 + Math.sin(time * 3 + i) * 5;
      pixels(ctx, '#fff8dd', x, y, 2, 2);
      if (i % 3 === 0) pixels(ctx, '#ffe5af', x - 1, y + 1, 4, 1);
    }
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 1 - clearing;
  for (let i = -1; i < Math.ceil(width / 63) + 1; i++) {
    const origin = i * 63 - wrap(camera * .15 + time * 7, 63);
    const x = origin + (origin < width * .69 ? -1 : 1) * clearing ** 1.4 * 85;
    const y = 33 + (i * 61 % 29) - clearing * 23;
    pixels(ctx, '#303348', x - 12, y, 76, 16);
    pixels(ctx, '#383b50', x + 8, y - 10, 52, 11);
    pixels(ctx, '#252a3e', x - 3, y + 15, 87, 7);
  }
  for (let i = 0; i < Math.ceil(width / 3); i++) {
    const x = wrap(i * 79 + time * 35, width + 16) - 8;
    const y = wrap(i * 47 + time * 182, 185);
    pixels(ctx, '#c1c7e44a', x, y, 1, 6);
    pixels(ctx, '#c1c7e42b', x - 1, y + 5, 1, 4);
  }
  ctx.globalAlpha = 1;

}

function castle(ctx: CanvasRenderingContext2D, stage: Stage, frame: Frame) {
  const {width, camera, time} = frame;
  const [, mortar, wall, soil, trim, light] = stage.palette;
  const leftWall = frame.stage === 0 ? Math.max(0, 83 - camera * .8) : 0;
  if (frame.stage < 4) {
    if (leftWall) {
      pixels(ctx, '#292936', leftWall - 16, 38, 17, 146);
      pixels(ctx, '#565063', leftWall - 19, 28, 23, 12);
      pixels(ctx, '#252637', leftWall - 17, 21, 5, 10);
      pixels(ctx, '#252637', leftWall - 6, 21, 5, 10);
    }
    pixels(ctx, wall, leftWall, 17, width - leftWall, 165);
    pixels(ctx, '#171925', leftWall, 0, width - leftWall, 23);
    for (let y = 28; y < 179; y += 12) {
      pixels(ctx, mortar, leftWall, y, width - leftWall, 1);
      for (let x = leftWall + wrap(-camera * .6 + (y % 24 ? 14 : 0), 29); x < width; x += 29) {
        pixels(ctx, mortar, x, y, 1, 12);
      }
    }
    const bayWidth = 98;
    const firstBay = leftWall + wrap(-camera * .62, bayWidth) - bayWidth;
    ctx.save();
    ctx.beginPath();
    ctx.rect(leftWall, 17, width - leftWall, 165);
    ctx.clip();
    for (let x = firstBay; x < width; x += bayWidth) {
      pixels(ctx, '#262632', x, 19, 12, 165);
      pixels(ctx, '#393847', x + 2, 20, 4, 165);
      arch(ctx, x + 25, 53, 37, 78, '#665966');
      arch(ctx, x + 29, 57, 29, 70, '#242939');
      pixels(ctx, '#45465c', x + 34, 85, 19, 3);
      pixels(ctx, '#5b5061', x + 42, 62, 3, 65);
      pixels(ctx, '#696473', x + 24, 127, 39, 4);
      if (frame.stage > 1) {
        pixels(ctx, frame.stage === 3 ? '#6d3947' : '#473753', x + 67, 44, 15, 51);
        pixels(ctx, '#b18483', x + 72, 44, 2, 45);
      }
      const flicker = Math.floor(time * 8 + x) % 3;
      pixels(ctx, '#d4957730', x + 4, 77, 24, 30);
      pixels(ctx, soil, x + 12, 94, 10, 4);
      pixels(ctx, light, x + 15, 85 + flicker, 4, 9 - flicker);
    }
    ctx.restore();
  } else {
    for (let x = -32 + wrap(-camera * .7, 53); x < width; x += 53) {
      pixels(ctx, '#343445', x, 147, 43, 39);
      pixels(ctx, '#4b495d', x + 5, 137, 13, 14);
      pixels(ctx, '#434256', x + 29, 137, 12, 14);
      pixels(ctx, trim, x + 5, 137, 13, 2);
    }
    const vent = stage.exit[0] + 23 - camera;
    if (!frame.finished || frame.clearing < 1) {
      ctx.globalAlpha = 1 - frame.clearing;
      for (let i = 0; i < 17; i++) {
        const height = wrap(i * 13 + time * 46, 188);
        const drift = Math.sin(i * 1.2 + height * .06) * (4 + height * .1);
        pixels(ctx, i % 2 ? '#50517291' : '#9996b790', vent + drift - height * .035, 168 - height, 7 + height / 10, 7);
      }
      ctx.globalAlpha = 1;
    }
  }
}

function drawTerrain(ctx: CanvasRenderingContext2D, stage: Stage, camera: number, width: number) {
  const [, , , soil, turf] = stage.palette;
  for (const [x, y, w, h] of [...stage.ground, ...stage.shelves]) {
    if (x + w < camera || x > camera + width) continue;
    const screen = x - camera;
    pixels(ctx, '#201f31', screen + 2, y + 3, w, h);
    pixels(ctx, soil, screen, y, w, h);
    pixels(ctx, turf, screen, y, w, 3);
    pixels(ctx, '#ffffff20', screen, y, w, 1);
    for (let dx = 4; dx < w - 3; dx += 8) {
      const pattern = (dx * 13 + x) % 13;
      pixels(ctx, pattern % 2 ? '#ffffff19' : '#17162970', screen + dx, y + 4 + pattern % Math.max(2, h - 6), 3, 2);
      if (h > 14 && dx % 3 === 0) pixels(ctx, turf, screen + dx, y - 2, 2, 2);
    }
  }

  for (const [x, y, w] of stage.hazards) {
    for (let dx = 0; dx < w; dx += 7) {
      pixels(ctx, '#804d6c', x - camera + dx, y + 4, 6, 4);
      pixels(ctx, '#df8b9b', x - camera + dx + 2, y, 2, 6);
    }
  }

}

export function makeTerrain(stage: Stage): HTMLCanvasElement | undefined {
  const surface = document.createElement('canvas');
  surface.width = stage.width + 2;
  surface.height = view.height;
  const ctx = surface.getContext('2d');
  if (!ctx) return;
  drawTerrain(ctx, stage, 0, stage.width);
  return surface;
}

export function drawStage(ctx: CanvasRenderingContext2D, stage: Stage, frame: Frame, terrain?: HTMLCanvasElement) {
  const { camera, time } = frame;
  const light = stage.palette[5];
  stormSky(ctx, stage, frame);
  castle(ctx, stage, frame);
  if (terrain) ctx.drawImage(terrain, -camera, 0);
  else drawTerrain(ctx, stage, camera, frame.width);

  if (frame.rune) {
    const { x, y, kind } = frame.rune;
    const runeY = y + Math.sin(time * 5) * 3;
    const hue = runes[kind].color;
    pixels(ctx, `${hue}40`, x - camera - 9, runeY - 9, 18, 18);
    pixels(ctx, hue, x - camera - 5, runeY - 4, 10, 8);
    pixels(ctx, hue, x - camera - 3, runeY - 6, 6, 12);
    pixels(ctx, '#fff2da', x - camera - 2, runeY - 2, 3, 3);
  }

  const [cx, cy] = stage.checkpoint;
  pixels(ctx, '#594967', cx - camera - 1, cy - 18, 2, 18);
  pixels(ctx, frame.checkpoint ? light : '#8b738d', cx - camera - 4, cy - 19, 8, 7);
  if (frame.checkpoint) pixels(ctx, '#fff2d6', cx - camera - 1, cy - 17, 2, 3);
  const charge = frame.charge;
  if (frame.altar) forgeStation(ctx, frame.altar[0] - camera, frame.altar[1], charge, time, frame.forged);
  if (frame.barrier !== undefined) {
    const gate = frame.barrier + 41 - camera;
    for (let y = 8; y < 181; y += 7) {
      pixels(ctx, '#b7a1c069', gate - 1 + Math.sin(y * .12 + time * 5) * 2, y, 2, 5);
    }
  }
  if (frame.stage < 4) castleDoor(ctx, stage.exit[0] - camera, stage.exit[1], frame.exitOpen, light);

  for (const part of frame.dust) pixels(ctx, part.color, part.x - camera, part.y, part.life > .25 ? 2 : 1, 2);
  if (frame.finished) {
    for (let i = 0; i < 23; i++) {
      const x = stage.exit[0] + 25 - Math.sin(i * .65 + time) * 38 - camera;
      const y = 160 - wrap(i * 13 + time * 23, 125);
      pixels(ctx, i % 2 ? light : '#fff0d2', x, y, 2, 2);
    }
  }
  for (const foe of frame.foes) {
    if (!foe.hp && foe.defeatedFor >= .6) continue;
    const x = foe.x - camera;
    const y = foe.y;
    if (!foe.hp) {
      const progress = foe.defeatedFor / .6;
      const count = foe.boss ? 22 : 9;
      ctx.globalAlpha = 1 - progress;
      for (let i = 0; i < count; i++) {
        const direction = i % 2 ? -1 : 1;
        pixels(ctx, i % 3 ? '#d893a9' : charge, x + direction * (4 + i * 2.5 * progress),
          y - 6 - i % 7 - progress * (17 + i % 6 * 3), i % 4 ? 2 : 3, 2);
      }
      ctx.globalAlpha = 1;
      continue;
    }
    const size = foe.boss ? (foe.tier === 4 ? 2.4 : 1.8) : 1 + foe.tier * .09;
    const body = foe.flash ? '#ffdad6' : foe.phase === 'windup' ? '#ed9bac' : foe.color;
    if (foe.phase === 'strike') {
      const dir = foe.left ? -1 : 1;
      if (foe.tier === 3 || foe.boss && foe.tier === 4) {
        for (let streak = -3; streak <= 3; streak++) pixels(ctx, '#f28a9060', x + streak * 9, y - 3 - Math.abs(streak), 10, 4);
      } else {
        pixels(ctx, '#f28a907a', x + (dir < 0 ? -foe.reach : 3), y - (foe.tier === 2 ? 20 : 11), foe.reach - 4, 5);
      }
    }
    pixels(ctx, '#211a2a', x - 8 * size, y - 14 * size, 16 * size, 14 * size);
    pixels(ctx, body, x - 7 * size, y - 12 * size, 14 * size, 9 * size);
    pixels(ctx, body, x - 5 * size, y - 17 * size, 10 * size, 6 * size);
    pixels(ctx, '#403747', x - 4 * size, y - 16 * size, 8 * size, 2 * size);
    const face = foe.left ? -1 : 1;
    pixels(ctx, '#97838a', x + face * 9 * size, y - 10 * size, 3 * size, 8 * size);
    pixels(ctx, body, x + 7 * size, y - 11 * size, 3 * size, 8 * size);
    if (foe.boss) {
      pixels(ctx, body, x - 8 * size, y - 20 * size, 3 * size, 6 * size);
      pixels(ctx, body, x + 5 * size, y - 20 * size, 3 * size, 6 * size);
      if (foe.tier === 1) {
        pixels(ctx, '#a49593', x - 13 * size, y - 8 * size, 5 * size, 8 * size);
        pixels(ctx, '#d0bd9e', x - 12 * size, y - 7 * size, 2 * size, 5 * size);
      } else if (foe.tier === 2) {
        pixels(ctx, '#edc5c4', x + 8 * size, y - 12 * size, 3 * size, 6 * size);
        pixels(ctx, '#f2ddd4', x + 10 * size, y - 15 * size, 2 * size, 7 * size);
      } else {
        const drift = Math.sin(time * 3 + foe.tier) * 5;
        pixels(ctx, '#a496c291', x - 11 * size, y - 19 * size + drift, 4 * size, 3 * size);
        pixels(ctx, '#a496c291', x + 7 * size, y - 24 * size - drift, 4 * size, 3 * size);
        if (foe.tier === 4) pixels(ctx, '#f5d8a659', x - 5 * size, y - 25 * size, 10 * size, size);
      }
    }
    pixels(ctx, '#ffd1a4', x + face * 3 * size, y - 11 * size, 2 * size, 2 * size);
    if (foe.boss) pixels(ctx, '#ffd1a4', x, y - 11 * size, 2 * size, 2 * size);
    const step = Math.floor(time * 11) % 2;
    pixels(ctx, body, x - 6 * size, y - 3 * size - step, 4 * size, 3 * size);
    pixels(ctx, body, x + 2 * size, y - 3 * size + step, 4 * size, 3 * size);
    if (foe.phase === 'noticed' || foe.phase === 'windup') {
      const warningY = y - (foe.boss ? 54 : 28);
      const warning = foe.phase === 'windup' ? '#ffac9f' : '#f3dca3';
      pixels(ctx, '#272135', x - 3, warningY - 1, 6, 11);
      pixels(ctx, warning, x - 1, warningY, 2, 5);
      pixels(ctx, warning, x - 1, warningY + 7, 2, 2);
    }
    if (foe.boss || foe.hp < foe.maxHp) {
      const bar = foe.boss ? 36 : 14;
      const top = y - (foe.boss ? 38 : 21);
      pixels(ctx, '#201826', x - bar / 2 - 1, top, bar + 2, 5);
      pixels(ctx, '#ed9bac', x - bar / 2, top + 1, Math.max(1, Math.round(bar * foe.hp / foe.maxHp)), 3);
    }
  }

  if (frame.stage === 4) {
    const [exitX, exitY] = stage.exit;
    const cageX = exitX + 14 - camera;
    if (frame.finished) {
      drawChairman(ctx, frame.cat.x - camera, frame.cat.y, frame.cat.left ? 'west' : 'east', frame.cat.phase, time * 1000, frame.cat.airborne);
    } else {
      drawChairman(ctx, cageX, exitY - 1, 'west', -1, time * 1000, false);
      pixels(ctx, '#b5a0b4', cageX - 12, exitY - 20, 24, 2);
      pixels(ctx, '#b5a0b4', cageX - 12, exitY - 2, 24, 2);
      for (let bar = -12; bar <= 12; bar += 6) pixels(ctx, '#b5a0b4', cageX + bar, exitY - 20, 2, 19);
    }
  }

  const x = frame.hero.x - camera;
  const y = frame.hero.y;
  const dir = (frame.swing >= 0 ? frame.swingLeft : frame.hero.left) ? -1 : 1;
  if (frame.reborn) {
    const size = 25 + Math.round(frame.fade * 18);
    pixels(ctx, '#f1caa348', x - size / 2, y - 56, size, 48);
    pixels(ctx, charge, x - 1, y - 58 + frame.fade * 24, 2, 30);
    pixels(ctx, '#fff0c75e', x - size / 2, y + 1, size, 2);
  }
  if (frame.forgeGlow > 0) {
    const progress = 1 - frame.forgeGlow;
    const ringX = 8 + progress * 42;
    for (let i = 0; i < 20; i++) {
      const theta = i * Math.PI / 10 + progress * 5;
      pixels(ctx, i % 3 ? charge : '#fff6df', x + Math.cos(theta) * ringX, y - 18 + Math.sin(theta) * ringX * .6, 2, 2);
    }
    pixels(ctx, '#fff4de4a', x - 12, y - 77 + progress * 23, 24, 68 - progress * 21);
  }
  ctx.globalAlpha = frame.fade * (frame.invulnerable && Math.floor(time * 14) % 2 === 1 ? .55 : 1);
  const forward = dir < 0 ? 'west' : 'east';
  const sneaking = frame.swing >= 0 && frame.attack === 'stealth';
  if (sneaking) {
    ctx.globalAlpha *= .68;
    for (let shade = 1; shade < 5; shade++) {
      pixels(ctx, '#9880b2', x - dir * shade * 5, y - 18 + shade, 5, 2);
    }
  }
  if (frame.fade < 1 && !frame.reborn) {
    ctx.save();
    ctx.translate(x, Math.min(y, view.height - 2));
    ctx.rotate(dir * (1 - frame.fade) * .8);
    drawAditya(ctx, 0, 0, forward, -1, false);
    ctx.restore();
  } else {
    const duck = sneaking ? 4 : 0;
    drawAditya(ctx, x, y + duck + (frame.reborn ? (1 - frame.fade) * 9 : 0), forward,
      frame.hurt ? -1 : frame.hero.phase, frame.hero.airborne || frame.hurt || sneaking);
  }
  if (frame.fade > .7) {
    const lifted = frame.forgeGlow > 0;
    const swing = Math.min(1, Math.max(0, frame.swing * 1.55));
    const motion = frame.attack === 'jumping' ? -2.5 + swing * 3.9 :
      frame.attack === 'running' ? -.9 + swing * 1.35 :
      frame.attack === 'stealth' ? -.1 + swing * .25 : -1.75 + swing * 2.6;
    const angle = lifted ? -Math.PI / 2 : frame.swing < 0 ? -.65 : motion;
    if (frame.swing > .24 && frame.swing < .72) {
      for (let i = 0; i < 9; i++) {
        const arc = frame.attack === 'jumping' ? -1.65 + i * .34 : -1.3 + i * .22;
        const reach = frame.attack === 'running' ? 25 : 21;
        pixels(ctx, frame.forged ? charge : steel, x + dir * (4 + Math.cos(arc) * reach),
          y - 12 + Math.sin(arc) * (frame.attack === 'stealth' ? 6 : 21), 2, 2);
      }
    }
    drawKatana(ctx, x + dir * (sneaking ? 7 : 5), y - (lifted ? 23 : sneaking ? 7 : 11),
      dir < 0 ? Math.PI - angle : angle, dir, frame.forged ? charge : undefined);
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 8px sans-serif';
  ctx.textAlign = 'center';
  for (const hit of frame.hits) {
    ctx.globalAlpha = Math.min(1, hit.life * 4);
    ctx.fillStyle = '#19131f';
    ctx.fillText(hit.text, Math.round(hit.x - camera), Math.round(hit.y + 1));
    ctx.fillStyle = hit.color;
    ctx.fillText(hit.text, Math.round(hit.x - camera), Math.round(hit.y));
  }
  ctx.globalAlpha = 1;
}
