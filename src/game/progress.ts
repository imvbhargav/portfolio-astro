import game from '../data/game.json';
import { gameStorageKey } from '../data/progress-keys';
import { isRune, runeBit, type Charge, type Rune } from './runes';

export { gameStorageKey };
export const lastFloor = 4;
export type Save = {
  stage: number; started: boolean; foeMask: number; checkpoint: boolean; boss: number; finished: boolean;
  points: number; runes: number; entryPoints: number; entryRunes: number; charge?: Charge;
  altarCheckpoint?: { boss: number; points: number };
};

export const newGame = (): Save => ({
  stage: 0, started: false, foeMask: 0, checkpoint: false, boss: 0, finished: false,
  points: 0, runes: 0, entryPoints: 0, entryRunes: 0
});

export function enterFloor(save: Save, stage: number): Save {
  return { ...newGame(), started: true, stage, points: save.points, runes: save.runes,
    entryPoints: save.points, entryRunes: save.runes };
}

export function restartFloor(save: Save): Save {
  return enterFloor({ ...save, points: save.entryPoints, runes: save.entryRunes }, save.stage);
}

export function reachAltar(save: Save): Save {
  if (save.stage !== lastFloor || save.boss >= game.bosses.length || save.altarCheckpoint?.boss === save.boss) return save;
  return { ...save, altarCheckpoint: { boss: save.boss, points: save.points } };
}

export function respawn(save: Save): Save {
  const altar = save.stage === lastFloor ? save.altarCheckpoint : undefined;
  if (!altar) return restartFloor(save);
  return { ...save, boss: altar.boss, points: altar.points, charge: undefined, finished: false };
}

export function allocate(save: Save, kind: Rune, power: number): Save | undefined {
  if (save.charge || !(save.runes & runeBit(kind)) ||
    !Number.isSafeInteger(power) || power < 1 || power > save.points) return;
  return { ...save, points: save.points - power, charge: { kind, power } };
}

export function readProgress(): Save {
  try {
    const saved = JSON.parse(localStorage.getItem(gameStorageKey) ?? 'null');
    if (saved && Number.isInteger(saved.stage) && saved.stage >= 0 && saved.stage <= lastFloor) {
      const roof = saved.stage === lastFloor;
      const boss = roof && Number.isInteger(saved.boss) ? Math.max(0, Math.min(game.bosses.length, saved.boss)) : 0;
      const amount = (n: unknown) => typeof n === 'number' && Number.isSafeInteger(n) ? Math.min(999, Math.max(0, n)) : 0;
      const rawCharge = saved.charge;
      const charge = roof && boss < game.bosses.length && isRune(rawCharge?.kind) && amount(rawCharge.power) ?
        { kind: rawCharge.kind, power: amount(rawCharge.power) } : undefined;
      const rawAltar = saved.altarCheckpoint;
      const altarCheckpoint = roof && Number.isInteger(rawAltar?.boss) && rawAltar.boss >= 0 &&
        rawAltar.boss <= boss && rawAltar.boss < game.bosses.length ?
        { boss: rawAltar.boss, points: amount(rawAltar.points) } :
        charge ? { boss, points: amount(amount(saved.points) + charge.power) } : undefined;
      return { ...newGame(), stage: saved.stage, started: saved.started === true,
        foeMask: amount(saved.foeMask) & 127, checkpoint: saved.checkpoint === true, boss,
        points: amount(saved.points), runes: amount(saved.runes) & 15,
        entryPoints: amount(saved.entryPoints), entryRunes: amount(saved.entryRunes) & 15,
        charge, altarCheckpoint,
        finished: roof && boss === game.bosses.length && saved.finished === true };
    }
  } catch {
    // Storage is optional.
  }
  return newGame();
}
