import game from '../data/game.json';
import { allocate, enterFloor, gameStorageKey, lastFloor, newGame, reachAltar, readProgress, respawn } from './progress';
import { advanceFoe, attacks, chooseAttack, foeHits, spawnFoes, spawnGuardian, strike, type Attack } from './combat';
import { isRune, runeBit, runes, type Rune } from './runes';
import { drawIntro } from './intro';
import { drawStage, makeTerrain } from './scene';
import { roofTrials, stages, stepBody, view } from './world';

const bindings: Record<string, string> = {
  ArrowLeft: 'left', a: 'left', ArrowRight: 'right', d: 'right',
  ArrowUp: 'jump', w: 'jump', ' ': 'jump', j: 'attack', x: 'attack'
};

const maxHealth = 100;
const jumpBufferTime = .18;
const forgeDuration = 1.2;
type Transition = 'fallen' | 'reborn';

class LanternlineGame extends HTMLElement {
  private stop?: () => void;

  connectedCallback() { this.stop = this.play(); }
  disconnectedCallback() { this.stop?.(); }

  private play() {
    const canvas = this.querySelector('canvas');
    const ctx = canvas?.getContext('2d');
    const card = this.querySelector<HTMLElement>('[data-stage-card]');
    const proceed = this.querySelector<HTMLButtonElement>('[data-proceed]');
    const help = this.querySelector<HTMLDialogElement>('[data-help-panel]');
    const forge = this.querySelector<HTMLDialogElement>('[data-forge-panel]');
    const intro = this.querySelector<HTMLElement>('[data-intro]');
    const lessPower = this.querySelector<HTMLButtonElement>('[data-power-less]');
    const morePower = this.querySelector<HTMLButtonElement>('[data-power-more]');
    const meter = this.querySelector<HTMLProgressElement>('[data-health-meter]');
    const chargeButton = this.querySelector<HTMLButtonElement>('[data-charge-button]');
    if (!ctx || !canvas || !card || !proceed || !help || !forge || !intro || !lessPower || !morePower || !meter || !chargeButton) return;

    const abort = new AbortController();
    const options = { signal: abort.signal };
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const portrait = matchMedia('(pointer: coarse) and (orientation: portrait)');
    const pressed = new Set<string>();
    const touches = new Map<number, string>();
    let save = readProgress();
    let clearing = save.finished ? 1 : 0;
    let stage = stages[save.stage];
    let terrain = makeTerrain(stage);
    let platforms = [...stage.ground, ...stage.shelves].sort((first, second) => first[1] - second[1]);
    const player = { x: 32, y: stage.ground[0][1], vx: 0, vy: 0, grounded: true };
    let left = false;
    let stride = 0;
    let cat = { x: 15, y: player.y, left: false, phase: -1, airborne: false };
    let camera = 0;
    let visibleWidth = view.width;
    let jumpBuffer = 0;
    let coyote = 0;
    let last = 0;
    let time = 0;
    let handle: number | undefined;
    let lastPaint = -Infinity;
    let health = maxHealth;
    let immunity = 0;
    let slash = 0;
    let attackQueued = false;
    let swingLanded = false;
    let swingLeft = false;
    let move: Attack = 'standing';
    let slide = 0;
    let selection: Rune | undefined;
    let powerToSpend = 0;
    let hurt = 0;
    let transition: Transition | undefined;
    let transitionLeft = 0;
    let forgeGlow = 0;
    let forgeEntered = false;
    let shake = 0;
    let footstep = 0;
    let foes = spawnFoes(stage, save.stage, save.foeMask);
    let lockedNotice = false;
    let noticeUntil = 0;
    let audio: AudioContext | undefined;
    const dust: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = [];
    const hits: { x: number; y: number; text: string; life: number; color: string }[] = [];

    const say = (selector: string, value: string) => {
      const element = this.querySelector(selector);
      if (element) element.textContent = value;
    };
    const notice = (text: string) => {
      say('[data-notice]', text);
      noticeUntil = time + 4.2;
    };
    const sync = () => {
      meter.value = health;
      say('[data-health]', `${health} HP`);
      say('[data-points]', `${save.points} power`);
      for (const icon of this.querySelectorAll<HTMLElement>('[data-collected-rune]')) {
        const kind = icon.dataset.collectedRune;
        icon.hidden = !isRune(kind) || !(save.runes & runeBit(kind));
      }
    };
    const guardian = () => save.stage === lastFloor ? game.bosses[save.boss] : undefined;
    const trial = () => save.stage === lastFloor ? roofTrials[save.boss] : undefined;
    const addGuardian = () => {
      const spec = guardian();
      const site = trial();
      if (spec && site) foes.push(spawnGuardian(...site.guardian, save.boss, spec.hp, spec.color));
    };
    const meow = () => {
      if (!audio || audio.state !== 'running') return;
      const voice = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;
      voice.type = 'triangle';
      voice.frequency.setValueAtTime(485, now);
      voice.frequency.linearRampToValueAtTime(730, now + .1);
      voice.frequency.exponentialRampToValueAtTime(380, now + .36);
      gain.gain.setValueAtTime(.001, now);
      gain.gain.linearRampToValueAtTime(.055, now + .08);
      gain.gain.exponentialRampToValueAtTime(.001, now + .39);
      voice.connect(gain);
      gain.connect(audio.destination);
      voice.start(now);
      voice.stop(now + .4);
    };
    const store = () => {
      try { localStorage.setItem(gameStorageKey, JSON.stringify(save)); }
      catch { /* Progress continues in memory. */ }
    };
    const clearInput = () => { pressed.clear(); touches.clear(); jumpBuffer = 0; attackQueued = false; };
    const spawn = () => {
      const landing = trial()?.forge;
      const [x, y] = save.finished ? [stage.exit[0] - 38, stage.exit[1]] :
        save.boss === game.bosses.length ? [stage.exit[0] - 55, stage.exit[1]] :
        landing && save.altarCheckpoint?.boss === save.boss ? landing :
        save.boss && landing ? [landing[0] - 34, landing[1]] :
        save.checkpoint ? stage.checkpoint : [32, stage.ground[0][1]];
      Object.assign(player, { x, y, vx: 0, vy: 0, grounded: true });
      cat = { x: x - 16, y, left: false, phase: -1, airborne: false };
      stride = 0;
      left = false;
      coyote = 0;
      jumpBuffer = 0;
      camera = Math.max(0, Math.min(stage.width - visibleWidth, x - visibleWidth * .42));
      lockedNotice = false;
      health = maxHealth;
      immunity = 0;
      slash = 0;
      hurt = 0;
      forgeGlow = 0;
      forgeEntered = false;
      footstep = 0;
      foes = spawnFoes(stage, save.stage, save.foeMask);
      addGuardian();
      sync();
    };
    const burst = (x: number, y: number, color: string, count: number) => {
      if (motion.matches) return;
      for (let i = 0; i < count; i++) {
        const angle = i * 2.4;
        const speed = 13 + i % 5 * 8;
        dust.push({ x, y, vx: Math.cos(angle) * speed, vy: -9 - Math.abs(Math.sin(angle) * speed),
          life: .22 + i % 4 * .075, color });
      }
    };

    const openEnding = (focus: boolean) => {
      say('[data-result-title]', game.endingTitle);
      say('[data-result-text]', game.ending);
      proceed.textContent = 'Play again';
      card.hidden = false;
      clearInput();
      if (focus) proceed.focus();
    };
    const loadFloor = () => {
      stage = stages[save.stage];
      terrain = makeTerrain(stage);
      platforms = [...stage.ground, ...stage.shelves].sort((first, second) => first[1] - second[1]);
      dust.length = 0;
      hits.length = 0;
      spawn();
      store();
    };

    const showSlide = () => {
      intro.hidden = false;
      canvas.setAttribute('role', 'button');
      canvas.setAttribute('aria-label', slide === game.intro.length - 1 ? 'Enter the castle' : 'Next story panel');
      canvas.setAttribute('aria-describedby', 'story-caption');
      say('[data-slide-description]', game.intro[slide]);
    };
    const begin = () => {
      if (intro.hidden) return;
      save.started = true;
      store();
      intro.hidden = true;
      canvas.removeAttribute('role');
      canvas.setAttribute('aria-label', `${game.label} game world`);
      canvas.setAttribute('aria-describedby', 'game-goal');
      canvas.focus();
      if (!audio && 'AudioContext' in window) {
        try {
          audio = new AudioContext();
          void audio.resume().then(meow).catch(() => {});
        } catch { /* The story is also illustrated on screen. */ }
      } else {
        meow();
      }
      notice('Chairman’s cry echoes from above. Look for the rune before taking the stairs.');
    };
    const advanceStory = () => {
      if (intro.hidden || help.open) return;
      if (slide < game.intro.length - 1) {
        slide++;
        showSlide();
      } else begin();
    };
    canvas.addEventListener('click', advanceStory, options);
    canvas.addEventListener('keydown', event => {
      if (intro.hidden || event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      advanceStory();
    }, options);
    const restart = () => {
      clearInput();
      if (help.open) help.close();
      if (forge.open) forge.close();
      card.hidden = true;
      delete this.dataset.dawn;
      save = newGame();
      clearing = 0;
      slide = 0;
      transition = undefined;
      loadFloor();
      showSlide();
      canvas.focus();
    };
    proceed.addEventListener('click', restart, options);
    this.querySelector('[data-restart-game]')?.addEventListener('click', restart, options);

    const paused = () => portrait.matches || save.finished || !intro.hidden || !card.hidden || help.open || forge.open;
    const forgeReady = () => foes.every(foe => foe.boss || foe.hp === 0);
    const runeButtons = [...this.querySelectorAll<HTMLButtonElement>('[data-select-rune]')];
    const chooseRune = (kind: Rune | undefined) => {
      selection = kind && (save.runes & runeBit(kind)) ? kind : undefined;
      for (const button of runeButtons) button.setAttribute('aria-pressed', String(button.dataset.selectRune === selection));
    };
    const setPower = (value: number) => {
      powerToSpend = Math.max(save.points ? 1 : 0, Math.min(save.points, value));
      say('[data-power-value]', String(powerToSpend));
      lessPower.disabled = powerToSpend <= 1;
      morePower.disabled = powerToSpend >= save.points;
    };
    lessPower.addEventListener('click', () => setPower(powerToSpend - 1), options);
    morePower.addEventListener('click', () => setPower(powerToSpend + 1), options);

    const openForge = () => {
      const spec = guardian();
      if (paused() || save.charge || !forgeReady() || !spec) return;
      save = reachAltar(save);
      store();
      say('[data-weapon-clue]', `${spec.name} · Ward strength ${spec.cost}`);
      this.querySelector<HTMLElement>('[data-boss-swatch]')?.style.setProperty('--boss-color', spec.color);
      say('[data-available-power]', `${save.points} power available`);
      say('[data-forge-error]', save.runes === 0 ? 'You reached the roof without collecting any runes.' :
        save.points < spec.cost ? 'You are low on power. Unspent power carries into the next fight.' : '');
      for (const button of runeButtons) {
        const kind = button.dataset.selectRune;
        button.disabled = !isRune(kind) || !(save.runes & runeBit(kind));
      }
      chooseRune(undefined);
      setPower(Math.min(save.points, spec.cost));
      chargeButton.disabled = save.points < 1 || !save.runes;
      clearInput();
      forge.showModal();
    };

    for (const button of runeButtons) {
      const kind = button.dataset.selectRune;
      if (!isRune(kind)) continue;
      button.addEventListener('click', () => chooseRune(kind), options);
    }
    this.querySelector('[data-open-help]')?.addEventListener('click', () => {
      if (help.open || forge.open) return;
      clearInput();
      help.showModal();
    }, options);
    chargeButton.addEventListener('click', () => {
      if (!selection) {
        say('[data-forge-error]', 'Select an unlocked rune first.');
        return;
      }
      const paid = allocate(save, selection, powerToSpend);
      if (!paid) {
        say('[data-forge-error]', 'Use a whole number within your remaining power.');
        return;
      }
      save = paid;
      store();
      sync();
      forge.close();
      canvas.focus();
      forgeGlow = forgeDuration;
      player.vx = 0;
      shake = .22;
      burst(player.x, player.y - 18, runes[selection].color, 24);
      notice(`The katana takes on ${runes[selection].label.toLowerCase()}.`);
    }, options);
    const attack = () => {
      if (paused() || slash > 0 || transition || forgeGlow > 0 || hurt > 0) return;
      swingLeft = left;
      move = chooseAttack(foes, player.x, player.y, left, !player.grounded, Math.abs(player.vx));
      slash = attacks[move].duration;
      swingLanded = false;
      if (move === 'stealth') {
        player.vx = (left ? -1 : 1) * 115;
        burst(player.x, player.y - 5, '#b092be', 7);
      }
    };
    const hitWithSword = () => {
      const ready = forgeReady();
      const spec = guardian();
      const boost = save.charge && spec && save.charge.kind === spec.weapon && save.charge.power >= spec.cost ?
        Math.ceil(save.charge.power / 2) : 0;
      const before = foes.map(foe => foe.hp);
      const results = strike(foes, player.x, player.y, swingLeft, move, boost);
      let earned = 0;
      results.forEach((result, index) => {
        if (!result) return;
        const foe = foes[index];
        hits.push({ x: foe.x, y: foe.y - (foe.boss ? 42 : 24), life: .58,
          text: result === 'blocked' ? 'Ward' : `−${before[index] - foe.hp}`,
          color: move === 'stealth' ? '#e0b3f4' : move === 'jumping' ? '#f5d692' : '#f7e4d7' });
        if (result === 'blocked') return;
        burst(foe.x, foe.y - 9, result === 'hit' ? '#ffcab1' : stage.palette[5], result === 'boss-down' ? 26 : 10);
        if (result.endsWith('-down')) {
          save.points += foe.reward;
          earned += foe.reward;
          if (!foe.boss) save.foeMask |= 1 << index;
          store();
        }
      });
      if (results.includes('boss-down')) {
        const defeated = guardian();
        save.boss++;
        save.charge = undefined;
        health = Math.min(maxHealth, health + 30);
        store();
        shake = .36;
        addGuardian();
        notice(guardian() ? `${defeated?.name} falls. The next altar is ahead.` : 'The storm breaks. Reach Chairman’s cage.');
      } else if (!ready && forgeReady()) {
        const site = trial();
        if (site) burst(site.forge[0], site.forge[1] - 10, stage.palette[5], 22);
        notice(site ? `+${earned} power. A rune altar lights up ahead.` : `+${earned} power.`);
      } else if (results.includes('blocked')) {
        notice('The ward holds. Match its counter-rune and meet its strength at the altar.');
      } else if (results.some(Boolean)) {
        shake = .13;
        if (earned) notice(`+${earned} power`);
      }
      sync();
    };
    const fall = () => {
      if (transition) return;
      health = 0;
      save = respawn(save);
      store();
      transition = 'fallen';
      transitionLeft = .64;
      slash = 0;
      shake = .28;
      clearInput();
      burst(player.x, Math.min(player.y - 12, view.height - 10), '#e4acbe', 22);
      notice('Aditya fell.');
      sync();
    };

    window.addEventListener('blur', clearInput, options);
    document.addEventListener('keydown', (event) => {
      if (paused() || transition || forgeGlow > 0 || event.altKey || event.ctrlKey || event.metaKey) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const action = bindings[key];
      if (!action || (key === ' ' && event.target instanceof HTMLElement && event.target !== canvas && event.target.matches('button, a'))) return;
      event.preventDefault();
      if (action === 'attack') {
        if (!event.repeat) attackQueued = true;
        return;
      }
      pressed.add(key);
      if (action === 'jump' && !event.repeat) jumpBuffer = jumpBufferTime;
    }, options);
    document.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      pressed.delete(key);
      if (bindings[key] === 'jump' && player.vy < -145) player.vy = -145;
    }, options);

    for (const button of this.querySelectorAll<HTMLButtonElement>('[data-control]')) {
      const action = button.dataset.control ?? '';
      button.addEventListener('pointerdown', (event) => {
        if (paused() || transition || forgeGlow > 0) return;
        if (action === 'attack') {
          event.preventDefault();
          attackQueued = true;
          return;
        }
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        touches.set(event.pointerId, action);
        if (action === 'jump') jumpBuffer = jumpBufferTime;
      }, options);
      button.addEventListener('lostpointercapture', (event) => {
        touches.delete(event.pointerId);
        if (action === 'jump' && player.vy < -145) player.vy = -145;
      }, options);
      button.addEventListener('click', (event) => {
        if (event.detail !== 0 || paused() || transition || forgeGlow > 0) return;
        if (action === 'jump') jumpBuffer = jumpBufferTime;
        else if (action === 'attack') attackQueued = true;
        else stepBody(player, platforms, action === 'left' ? -1 : 1, .04, stage.width);
      }, options);
    }

    const update = (dt: number) => {
      shake = Math.max(0, shake - dt);
      if (transition) {
        transitionLeft -= dt;
        if (transitionLeft > 0) return;
        if (transition === 'fallen') {
          hits.length = 0;
          spawn();
          transition = 'reborn';
          transitionLeft = .74;
          burst(player.x, player.y - 16, stage.palette[5], 23);
          notice(save.altarCheckpoint ? 'Back at the altar. Choose your charge again.' :
            'Floor restarted. You kept what you brought in.');
          return;
        }
        transition = undefined;
        immunity = 1.1;
        if (save.altarCheckpoint?.boss === save.boss && !save.charge) {
          forgeEntered = true;
          openForge();
          return;
        }
      }
      const priorGlow = forgeGlow;
      forgeGlow = Math.max(0, forgeGlow - dt);
      if (forgeGlow > 0) return;
      if (priorGlow > 0) notice('The katana is charged.');
      slash = Math.max(0, slash - dt);
      if (!swingLanded && slash > 0 && slash <= attacks[move].duration - attacks[move].impact) {
        swingLanded = true;
        hitWithSword();
      }
      immunity = Math.max(0, immunity - dt);
      hurt = Math.max(0, hurt - dt);
      for (const foe of foes) {
        advanceFoe(foe, time, dt, player.x, player.y);
        if (immunity || !foeHits(foe, player.x, player.y)) continue;
        foe.attackSpent = true;
        health = Math.max(0, health - foe.hit);
        if (!health) {
          fall();
          return;
        }
        immunity = .85;
        hurt = .22;
        shake = .18;
        slash = 0;
        player.vx = Math.sign(player.x - foe.x || 1) * 145;
        player.vy = -115;
        player.grounded = false;
        burst(player.x, player.y - 8, '#f4a0a7', 7);
        sync();
      }
      const actions = new Set([...Array.from(pressed, key => bindings[key]), ...touches.values()]);
      const direction = hurt > 0 ? 0 : Number(actions.has('right')) - Number(actions.has('left'));
      if (direction && !slash) left = direction < 0;
      coyote = player.grounded ? .15 : Math.max(0, coyote - dt);
      jumpBuffer = Math.max(0, jumpBuffer - dt);
      if (jumpBuffer && coyote && !hurt) {
        player.vy = -281;
        player.grounded = false;
        coyote = 0;
        jumpBuffer = 0;
        burst(player.x, player.y, stage.palette[4], 6);
      }
      if (attackQueued) {
        attackQueued = false;
        attack();
      }
      const wasGrounded = player.grounded;
      stepBody(player, platforms, direction, dt, stage.width);
      const barrier = trial()?.guardian[0];
      if (barrier !== undefined && player.x > barrier + 41) {
        player.x = barrier + 41;
        player.vx = Math.min(0, player.vx);
      }
      if (!wasGrounded && player.grounded) burst(player.x, player.y, stage.palette[4], 6);
      stride += Math.abs(player.vx) * dt / 2.8;
      footstep = Math.max(0, footstep - dt);
      if (!footstep && player.grounded && Math.abs(player.vx) > 80) {
        burst(player.x + (left ? 5 : -5), player.y - 1, stage.palette[4], 3);
        footstep = .14;
      }

      if (player.y > view.height + 15 || stage.hazards.some(([x, y, w]) =>
        player.x + 4 > x && player.x - 4 < x + w && player.y > y + 2 && player.y < y + 14
      )) {
        fall();
        return;
      }

      if (!save.checkpoint && Math.abs(player.x - stage.checkpoint[0]) < 12 && player.grounded) {
        save.checkpoint = true;
        health = maxHealth;
        sync();
        burst(player.x, player.y - 14, stage.palette[5], 9);
        notice(game.checkpointText);
        store();
      }

      const rune = stage.rune;
      if (rune && !(save.runes & runeBit(rune.kind)) && Math.hypot(player.x - rune.x, player.y - 10 - rune.y) < 14) {
        save.runes |= runeBit(rune.kind);
        store();
        sync();
        burst(rune.x, rune.y, runes[rune.kind].color, 17);
        notice(`${runes[rune.kind].label} rune acquired.`);
      }

      const altar = trial()?.forge;
      const atForge = altar && Math.abs(player.x - altar[0]) < 13 && Math.abs(player.y - altar[1]) < 4 && player.grounded;
      if (atForge && !forgeEntered && !save.charge && forgeReady()) {
        forgeEntered = true;
        openForge();
      } else if (!atForge) {
        forgeEntered = false;
      }

      if (Math.abs(player.x - stage.exit[0]) < 15 && player.grounded) {
        if (save.stage < lastFloor || forgeReady() && !guardian()) {
          if (save.stage === lastFloor) {
            save.finished = true;
            cat = { x: stage.exit[0] + 14, y: stage.exit[1] - 1, left: true, phase: -1, airborne: false };
            store();
            burst(cat.x, cat.y - 7, '#f5ddb0', 20);
            meow();
            this.dataset.dawn = '';
            clearInput();
          } else {
            const line = game.floorLines[save.stage];
            save = enterFloor(save, save.stage + 1);
            clearInput();
            loadFloor();
            notice(stage.rune && !(save.runes & runeBit(stage.rune.kind)) ?
              `${line} Look for the rune before taking the next stairs.` : line);
            meow();
          }
          return;
        }
        if (!lockedNotice) {
          notice('The roof ward is still sealed.');
          lockedNotice = true;
        }
      } else {
        lockedNotice = false;
      }

      const target = Math.max(0, Math.min(stage.width - visibleWidth, player.x - visibleWidth * .42));
      camera += (target - camera) * Math.min(1, dt * 10);
    };

    const resize = new ResizeObserver(() => {
      if (!canvas.clientHeight) return;
      const width = Math.min(stages[0].width, Math.max(72, Math.round(view.height * canvas.clientWidth / canvas.clientHeight)));
      if (width === visibleWidth) return;
      visibleWidth = width;
      canvas.width = width;
      camera = Math.max(0, Math.min(stage.width - width, player.x - width * .42));
    });
    resize.observe(canvas);

    const tick = (now: number) => {
      handle = undefined;
      if (document.hidden || portrait.matches) return;
      const dt = Math.min(.032, (now - (last || now)) / 1000);
      last = now;
      time += dt;
      if (!paused()) update(dt);
      if (save.finished && clearing < 1) {
        clearing = motion.matches ? 1 : Math.min(1, clearing + dt * .49);
        const walk = Math.min(1, Math.max(0, (clearing - .27) / .6));
        const cageX = stage.exit[0] + 14;
        cat.x = cageX + (player.x + 9 - cageX) * walk;
        cat.phase = walk > 0 && walk < 1 ? walk * 18 : -1;
        if (clearing === 1) openEnding(true);
      }
      for (let i = hits.length - 1; i >= 0; i--) {
        hits[i].life -= dt;
        if (hits[i].life <= 0) hits.splice(i, 1);
        else if (!motion.matches) hits[i].y -= dt * 19;
      }
      if (noticeUntil && time > noticeUntil) {
        say('[data-notice]', '');
        noticeUntil = 0;
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const part = dust[i];
        part.life -= dt;
        if (part.life <= 0) dust.splice(i, 1);
        else {
          part.x += part.vx * dt;
          part.y += part.vy * dt;
          part.vy += dt * 90;
        }
      }
      const paintInterval = paused() && (!save.finished || clearing === 1) ? 1000 / 30 : 0;
      if (now - lastPaint < paintInterval) {
        handle = requestAnimationFrame(tick);
        return;
      }
      lastPaint = now;
      if (!intro.hidden) drawIntro(ctx, visibleWidth, slide, motion.matches ? 0 : time);
      else drawStage(ctx, stage, {
        camera: Math.round(camera + (motion.matches ? 0 : Math.sin(time * 84) * shake * 13)),
        width: visibleWidth, time: motion.matches ? 0 : time, stage: save.stage,
        checkpoint: save.checkpoint, finished: save.finished, cat, dust, foes, clearing, hits,
        exitOpen: save.stage < lastFloor || forgeReady() && !guardian(), forged: Boolean(save.charge),
        rune: stage.rune && !(save.runes & runeBit(stage.rune.kind)) ? stage.rune : undefined,
        attack: move,
        altar: forgeReady() && !save.charge ? trial()?.forge : undefined, barrier: trial()?.guardian[0],
        charge: save.charge ? runes[save.charge.kind].color : guardian()?.color ?? stage.palette[5],
        forgeGlow: forgeGlow / forgeDuration, swing: slash ? 1 - slash / attacks[move].duration : -1, swingLeft,
        invulnerable: immunity > 0, hurt: hurt > 0,
        fade: transition === 'fallen' ? Math.max(0, transitionLeft / .64) : transition === 'reborn' ? 1 - transitionLeft / .74 : 1,
        reborn: transition === 'reborn',
        hero: { x: player.x, y: player.y, left, airborne: !player.grounded, phase: player.grounded && Math.abs(player.vx) > 9 ? stride : -1 }
      }, terrain);
      handle = requestAnimationFrame(tick);
    };

    spawn();
    if (save.finished) openEnding(false);
    else if (!save.started) showSlide();
    function syncVisibility() {
      if (document.hidden || portrait.matches) {
        if (handle !== undefined) cancelAnimationFrame(handle);
        handle = undefined;
        last = 0;
        clearInput();
      } else if (handle === undefined) {
        lastPaint = -Infinity;
        handle = requestAnimationFrame(tick);
      }
    }

    document.addEventListener('visibilitychange', syncVisibility, options);
    portrait.addEventListener('change', syncVisibility, options);
    syncVisibility();
    return () => {
      abort.abort();
      resize.disconnect();
      if (handle !== undefined) cancelAnimationFrame(handle);
      void audio?.close().catch(() => {});
    };
  }
}

if (!customElements.get('lanternline-game')) customElements.define('lanternline-game', LanternlineGame);
