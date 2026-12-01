import type { Stage } from './world';

export type Attack = 'running' | 'standing' | 'jumping' | 'stealth';
export const attacks = {
  running: { damage: 2, reach: 34, height: 20, duration: .29, impact: .095 },
  standing: { damage: 3, reach: 27, height: 23, duration: .37, impact: .13 },
  jumping: { damage: 4, reach: 29, height: 42, duration: .41, impact: .16 },
  stealth: { damage: 6, reach: 31, height: 31, duration: .47, impact: .15 }
} satisfies Record<Attack, { damage: number; reach: number; height: number; duration: number; impact: number }>;

const roles = [
  { color: '#a47883', hp: 4, hit: 14, reach: 24, windupTime: .44, recoverTime: .58, stride: 19, armor: 0 },
  { color: '#ad8d7b', hp: 5, hit: 18, reach: 26, windupTime: .51, recoverTime: .67, stride: 7, armor: 1 },
  { color: '#a489a6', hp: 6, hit: 21, reach: 35, windupTime: .4, recoverTime: .54, stride: 21, armor: 0 },
  { color: '#c17d73', hp: 8, hit: 28, reach: 31, windupTime: .61, recoverTime: .77, stride: 8, armor: 1 }
] as const;

type Phase = 'patrol' | 'noticed' | 'windup' | 'strike' | 'recover';
const warningFromBehind = .46;
const swingTime = .23;

export type Fighter = {
  x: number; y: number; hp: number; maxHp: number; boss: boolean; home: number; flash: number;
  phase: Phase; timer: number; attackFrom: number; attackSpent: boolean;
  defeatedFor: number; tier: number; color: string; left: boolean; armor: number; reach: number;
  hit: number; windupTime: number; recoverTime: number; stride: number; reward: number;
};

export function spawnFoes(stage: Stage, floor: number, foeMask: number): Fighter[] {
  return stage.foes.map(([x, y], index) => {
    const tier = Math.min(floor, 3, Math.floor((index + floor) / 2));
    const role = roles[tier];
    const maxHp = role.hp + Math.max(0, floor - 1);
    const defeated = Boolean(foeMask & (1 << index));
    return { ...role, x, y, home: x, maxHp, hp: defeated ? 0 : maxHp, boss: false, left: index % 2 === 0,
      flash: 0, phase: 'patrol', timer: 0, attackFrom: x, attackSpent: false,
      defeatedFor: defeated ? 1 : 0, tier, reward: floor + 2 };
  });
}

export function spawnGuardian(x: number, y: number, index: number, hp: number, color: string): Fighter {
  const role = roles[index];
  return { ...role, x, y, home: x, hp, maxHp: hp, boss: true, tier: index + 1, color, left: true, flash: 0,
    phase: 'patrol', timer: 0, attackFrom: x, attackSpent: false, defeatedFor: 0, armor: 0,
    hit: 23 + index * 4, reach: 31 + index * 4, reward: index + 2 };
}

export function advanceFoe(foe: Fighter, time: number, dt: number, playerX: number, playerY: number) {
  if (!foe.hp) {
    foe.defeatedFor = Math.min(1, foe.defeatedFor + dt);
    return;
  }

  foe.flash = Math.max(0, foe.flash - dt);
  foe.timer = Math.max(0, foe.timer - dt);
  const offset = playerX - foe.x;
  const behind = Math.abs(offset) > 3 && (offset < 0) !== foe.left;
  const near = Math.abs(playerY - foe.y) < 33;
  switch (foe.phase) {
    case 'patrol': {
      if (near && Math.abs(offset) <= (behind ? 25 : foe.reach + 10)) {
        foe.phase = 'noticed';
        foe.timer = behind ? warningFromBehind : .2;
        break;
      }
      const target = foe.home + Math.sin(time * (1.3 + foe.tier * .17) + foe.home) * (foe.boss ? 7 : 11);
      const distance = target - foe.x;
      if (Math.abs(distance) > .06) foe.left = distance < 0;
      foe.x += Math.sign(distance) * Math.min(Math.abs(distance), 28 * dt);
      break;
    }
    case 'noticed':
      if (foe.timer > 0) break;
      if (!near || Math.abs(offset) > foe.reach + 16) {
        foe.phase = 'patrol';
        break;
      }
      foe.left = offset < 0;
      foe.phase = 'windup';
      foe.timer = foe.windupTime;
      break;
    case 'windup':
      if (behind && near) {
        foe.phase = 'noticed';
        foe.timer = warningFromBehind;
      } else if (!foe.timer) {
        foe.phase = 'strike';
        foe.timer = swingTime;
        foe.attackFrom = foe.x;
        foe.attackSpent = false;
      }
      break;
    case 'strike':
      if (!foe.timer) {
        foe.phase = 'recover';
        foe.timer = foe.recoverTime;
        break;
      }
      foe.x = foe.attackFrom + (foe.left ? -1 : 1) * Math.sin((1 - foe.timer / swingTime) * Math.PI) * foe.stride;
      break;
    case 'recover':
      if (!foe.timer) foe.phase = 'patrol';
      break;
  }
}

export function foeHits(foe: Fighter, playerX: number, playerY: number) {
  if (!foe.hp || foe.phase !== 'strike' || foe.attackSpent) return false;
  const dx = playerX - foe.x;
  const dy = foe.y - playerY;
  const sweeping = foe.tier === 3 || foe.boss && foe.tier === 4;
  const frontal = (dx < 0) === foe.left;
  return (frontal || sweeping || Math.abs(dx) < 3) && Math.abs(dx) < foe.reach &&
    dy > -10 && dy < (sweeping ? 15 : foe.tier === 2 ? 39 : 24);
}

export function chooseAttack(foes: Fighter[], x: number, y: number, left: boolean, airborne: boolean, speed: number): Attack {
  const dir = left ? -1 : 1;
  const unseen = foes.some(foe => foe.hp > 0 &&
    (foe.x - x) * dir >= 2 && (foe.x - x) * dir <= attacks.stealth.reach &&
    Math.abs(foe.y - y) < attacks.stealth.height && (x < foe.x) !== foe.left);
  return unseen ? 'stealth' : airborne ? 'jumping' : speed > 68 ? 'running' : 'standing';
}

export function strike(foes: Fighter[], x: number, y: number, left: boolean, attack: Attack, power: number) {
  const dir = left ? -1 : 1;
  const move = attacks[attack];
  return foes.map(foe => {
    const ahead = (foe.x - x) * dir;
    if (foe.hp <= 0 || ahead < -7 || ahead > move.reach + (power ? 7 : 0) || Math.abs(foe.y - y) > move.height) return;
    if (foe.boss && !power) return 'blocked';
    const back = (x < foe.x) !== foe.left;
    const strength = attack === 'stealth' && !back ? attacks.standing.damage : move.damage;
    const armor = back || attack === 'jumping' ? 0 : foe.armor;
    foe.hp = Math.max(0, foe.hp - Math.max(1, strength - armor + power));
    foe.flash = .22;
    return foe.hp === 0 ? (foe.boss ? 'boss-down' : 'foe-down') : 'hit';
  });
}
