// ui/base.js — DOM handles, touch controls, HUD and shared screen helpers
import { Input, clamp } from '../util.js';
import { audio } from '../audio.js';
import { getPortrait } from '../art.js';

const $ = (sel) => document.querySelector(sel);

export class UIBase {
  constructor() {
    this.titleActive = false;
    this.dialogueOpen = false;
    this.choiceOpen = false;
    this.screenOpen = false;
    this.partyKey = '';
    this.portraits = new Map();
    this.lastToast = 0;
  }

  init() {
    this.hud = $('#hud');
    this.dialogue = $('#dialogue');
    this.speaker = $('#speaker');
    this.dialogueText = $('#dialogue-text');
    this.advance = $('#dlg-advance');
    this.portraitCanvas = $('#portrait');
    this.screenLayer = $('#screen-layer');
    this.choiceLayer = $('#choice-layer');
    this.toastLayer = $('#toast-layer');
    this.fadeEl = $('#fade');
    this.touch = $('#touch-controls');
    this.hudParty = $('#hud-party');
    this.hudGold = $('#hud-gold');

    // touch controls
    document.querySelectorAll('.dpad-btn').forEach((btn) => {
      const dir = btn.dataset.dir;
      const down = (e) => { e.preventDefault(); audio.unlock(); Input.touchDown(dir); };
      const up = (e) => { e.preventDefault(); Input.touchUp(dir); };
      btn.addEventListener('pointerdown', down);
      btn.addEventListener('pointerup', up);
      btn.addEventListener('pointercancel', up);
      btn.addEventListener('pointerleave', up);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });

    // Analog stick: read the thumb angle as one of eight sectors instead of
    // independent X/Y thresholds. A dead zone, a lower release zone and a few
    // degrees of stickiness around sector borders stop the character from
    // flickering between directions when the thumb rests on a diagonal.
    const stick = $('#analog-stick');
    const zone = $('#analog-zone') || stick;
    const knob = stick.querySelector('.analog-stick-knob');
    const SECTOR = Math.PI / 4;
    const STICK_DEAD = 0.22;
    const STICK_RELEASE = 0.14;
    const STICK_STICKY = 0.12;
    const SECTOR_DIRS = [
      ['right'], ['right', 'down'], ['down'], ['left', 'down'],
      ['left'], ['left', 'up'], ['up'], ['right', 'up'],
    ];
    let stickPointer = null;
    let stickDirections = new Set();
    let stickSector = null;

    const paintStick = (x, y, active) => {
      knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
      stick.classList.toggle('active', active);
    };

    const readStick = (x, y, maxTravel) => {
      const strength = maxTravel ? Math.hypot(x, y) / maxTravel : 0;
      const next = new Set();
      if (strength >= (stickDirections.size ? STICK_RELEASE : STICK_DEAD)) {
        const angle = Math.atan2(y, x);
        let sector = Math.round(angle / SECTOR);
        sector = ((sector % 8) + 8) % 8;
        if (stickSector !== null) {
          const center = stickSector * SECTOR;
          const delta = Math.atan2(Math.sin(angle - center), Math.cos(angle - center));
          if (Math.abs(delta) < SECTOR / 2 + STICK_STICKY) sector = stickSector;
        }
        if (sector !== stickSector && typeof navigator.vibrate === 'function') {
          navigator.vibrate(6);
        }
        stickSector = sector;
        for (const dir of SECTOR_DIRS[sector]) next.add(dir);
      } else {
        stickSector = null;
      }
      for (const dir of stickDirections) if (!next.has(dir)) Input.touchUp(dir);
      for (const dir of next) if (!stickDirections.has(dir)) Input.touchDown(dir);
      stickDirections = next;
    };

    const updateStick = (e) => {
      const rect = stick.getBoundingClientRect();
      const maxTravel = Math.max(16, (rect.width - knob.offsetWidth) / 2);
      let x = e.clientX - (rect.left + rect.width / 2);
      let y = e.clientY - (rect.top + rect.height / 2);
      const distance = Math.hypot(x, y);
      if (distance > maxTravel) { x = x / distance * maxTravel; y = y / distance * maxTravel; }
      paintStick(x, y, true);
      readStick(x, y, maxTravel);
    };

    const releaseStick = (e) => {
      if (stickPointer === null || (e && e.pointerId !== stickPointer)) return;
      stickPointer = null;
      for (const dir of stickDirections) Input.touchUp(dir);
      stickDirections = new Set();
      stickSector = null;
      paintStick(0, 0, false);
    };
    // Hiding the controls (battle, title) must also drop held directions;
    // otherwise the character keeps walking after the stick disappears.
    this.releaseTouchStick = () => {
      stickPointer = null;
      for (const dir of stickDirections) Input.touchUp(dir);
      stickDirections = new Set();
      stickSector = null;
      paintStick(0, 0, false);
    };

    zone.addEventListener('pointerdown', (e) => {
      if (stickPointer !== null || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      audio.unlock();
      stickPointer = e.pointerId;
      try { zone.setPointerCapture(e.pointerId); } catch {}
      updateStick(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickPointer) return;
      e.preventDefault();
      updateStick(e);
    });
    zone.addEventListener('pointerup', releaseStick);
    zone.addEventListener('pointercancel', releaseStick);
    zone.addEventListener('lostpointercapture', releaseStick);
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
    // Fallbacks for browsers where pointer capture fails: releasing anywhere
    // must always drop the held directions, otherwise the character keeps
    // walking after the thumb is lifted.
    window.addEventListener('pointerup', releaseStick);
    window.addEventListener('pointercancel', releaseStick);
    window.addEventListener('blur', () => this.releaseTouchStick());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseTouchStick();
    });

    $('#touch-a').addEventListener('pointerdown', (e) => { e.preventDefault(); audio.unlock(); Input.dispatch('confirm'); });
    $('#touch-b').addEventListener('pointerdown', (e) => { e.preventDefault(); audio.unlock(); Input.dispatch('cancel'); });
    $('#hud-mute').addEventListener('click', () => { audio.unlock(); const m = audio.toggleMuted(); this.updateMuteIcon(m); });
    this.updateMuteIcon(audio.muted);

    const hint = $('#rotate-hint');
    const dismiss = () => { hint.classList.remove('on'); try { sessionStorage.setItem('rotateDismissed', '1'); } catch {} };
    $('#rotate-dismiss').addEventListener('click', dismiss);
    this.maybeRotateHint();

    window.addEventListener('resize', () => this.maybeRotateHint());
  }

  maybeRotateHint() {
    const hint = $('#rotate-hint');
    if (!hint) return;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem('rotateDismissed') === '1'; } catch {}
    const portrait = window.innerHeight > window.innerWidth * 1.25;
    const small = window.innerWidth < 620;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (portrait && small && coarse && !dismissed && !this.titleActive) hint.classList.add('on');
    else hint.classList.remove('on');
  }

  updateMuteIcon(muted) {
    const b = $('#hud-mute');
    if (b) { b.textContent = muted ? '♪̸' : '♪'; b.style.opacity = muted ? '.55' : '1'; }
    const t = $('#title-sound');
    if (t) t.textContent = muted ? 'Som: Desligado' : 'Som: Ligado';
  }

  getTouchMode() {
    try {
      const mode = localStorage.getItem('lamina-touch-mode');
      return mode === 'dpad' ? 'dpad' : 'analog';
    } catch { return 'analog'; }
  }

  setTouchMode(mode) {
    const safeMode = mode === 'dpad' ? 'dpad' : 'analog';
    this.releaseTouchStick?.();
    try { localStorage.setItem('lamina-touch-mode', safeMode); } catch {}
    this.touch?.classList.toggle('dpad-mode', safeMode === 'dpad');
    this.touch?.classList.toggle('analog-mode', safeMode === 'analog');
    const label = $('#title-controls');
    if (label) label.textContent = safeMode === 'dpad' ? 'Controles: D-pad' : 'Controles: Analógico';
  }

  // ---------------- HUD ----------------
  showHUD(show) { this.hud.classList.toggle('hidden', !show); }

  setTouchVisible(show) {
    if (!show) this.releaseTouchStick?.();
    this.touch.classList.toggle('hidden', !show);
  }

  updateHUD(game) {
    // Test mode shows an infinity mark so the QA state is never mistaken for
    // a real (and saveable) pile of gold.
    this.hudGold.textContent = game.devGold ? '∞' : game.gold;
    const key = game.party.map((m) => m.id + m.level).join(',');
    if (key !== this.partyKey) {
      this.partyKey = key;
      this.hudParty.innerHTML = '';
      game.party.forEach((m) => {
        const card = document.createElement('div');
        card.className = 'party-card';
        card.dataset.id = m.id;
        const face = document.createElement('div');
        face.className = 'pc-face';
        const cv = document.createElement('canvas');
        cv.width = 60; cv.height = 60;
        const cg = cv.getContext('2d');
        cg.imageSmoothingEnabled = false;
        cg.drawImage(getPortrait(m.sprite, 60), 0, 0);
        face.appendChild(cv);
        const mid = document.createElement('div');
        mid.className = 'pc-mid';
        mid.innerHTML = `<div class="pc-name"><span>${m.name}</span><span class="pc-lvl">Nv ${m.level}</span></div>
          <div class="bar hp" data-hpbar><i></i></div>
          <div class="bar mp" data-mpbar><i></i></div>`;
        const num = document.createElement('div');
        num.className = 'pc-hpnum';
        num.innerHTML = `<span data-hp>${m.hp}</span>`;
        card.append(face, mid, num);
        this.hudParty.appendChild(card);
      });
    }
    game.party.forEach((m) => {
      const card = this.hudParty.querySelector(`[data-id="${m.id}"]`);
      if (!card) return;
      const hpBar = card.querySelector('[data-hpbar]');
      const mpBar = card.querySelector('[data-mpbar]');
      const pct = clamp(m.hp / m.maxHp, 0, 1);
      hpBar.querySelector('i').style.width = `${pct * 100}%`;
      hpBar.classList.toggle('warn', pct <= 0.5 && pct > 0.22);
      hpBar.classList.toggle('low', pct <= 0.22);
      mpBar.querySelector('i').style.width = `${clamp(m.mp / m.maxMp, 0, 1) * 100}%`;
      card.querySelector('[data-hp]').textContent = `${m.hp}`;
    });
  }

  // ---------------- Battle helpers ----------------
  battleEl() { return $('#battle-ui'); }
  showBattleUI(show) {
    const el = $('#battle-ui');
    el.classList.toggle('hidden', !show);
    if (!show) el.innerHTML = '';
    this.showHUD(!show);
  }
}
