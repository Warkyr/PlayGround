// ui.js — DOM interface, dialogue, HUD, title and modals
import { Input, wait, clamp } from './util.js';
import { audio } from './audio.js';
import { getPortrait, getCharSprite, hexA } from './art.js';
import { CHAPTERS, ITEMS } from './data.js';

const $ = (sel) => document.querySelector(sel);

const SPEAKER_SPRITE = {
  'Kael': 'kael', 'Lyra': 'lyra', 'Dorian': 'dorian', 'Garrick': 'garrick', 'Mira': 'mira',
  'Anciã Maeve': 'elder', 'Maeve': 'elder', 'Tolan': 'merchant', 'Pip': 'child',
  'Haldor': 'villager1', 'Ferreira Anka': 'villager3',
  'Sena': 'sena', 'Nina': 'nina', 'Bento': 'villager1',
  'Brann': 'resistance', 'Sir Varek': 'champion', 'Varek': 'champion',
  'Guarda': 'guard', 'Guarda Real': 'guard', 'Carcereiro Groth': 'jailer',
  'Narrador': null, '???': null,
};

class Typewriter {
  constructor(el, text, speed = 15) {
    this.el = el; this.text = text; this.speed = speed;
    this.i = 0; this.done = false; this.timer = null;
    this.promise = new Promise((res) => { this._res = res; });
    this.tick();
  }
  tick() {
    if (this.done) return;
    if (this.i >= this.text.length) { this.finish(); return; }
    const ch = this.text[this.i++];
    this.el.textContent += ch;
    if (this.i % 3 === 0 && ch !== ' ') audio.sfx('text');
    let d = this.speed;
    if ('.,!?;:'.includes(ch)) d += 55;
    if (ch === '\n') d += 80;
    this.timer = setTimeout(() => this.tick(), d);
  }
  finish() {
    if (this.done) return;
    this.done = true;
    clearTimeout(this.timer);
    this.el.textContent = this.text;
    this._res();
  }
}

class UI {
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
    const SECTOR = Math.PI / 4;
    const SECTOR_DIRS = [
      ['right'], ['right', 'down'], ['down'], ['left', 'down'],
      ['left'], ['left', 'up'], ['up'], ['right', 'up'],
    ];

    // The D-pad is one touch surface rather than four isolated buttons, so a
    // thumb can slide from one arm to another without lifting. It also gives
    // us real diagonals when the touch lands between two arms.
    const dpad = $('#dpad');
    let dpadPointer = null;
    let dpadDirs = new Set();
    let dpadSector = null;

    const setDpadDirs = (next) => {
      for (const dir of dpadDirs) if (!next.has(dir)) Input.touchUp(dir);
      for (const dir of next) if (!dpadDirs.has(dir)) Input.touchDown(dir);
      dpadDirs = next;
      dpad?.classList.toggle('active', next.size > 0);
      dpad?.querySelectorAll('.dpad-btn').forEach((btn) => {
        btn.classList.toggle('pressed', next.has(btn.dataset.dir));
      });
    };

    const readDpad = (e) => {
      const rect = dpad.getBoundingClientRect();
      const x = e.clientX - (rect.left + rect.width / 2);
      const y = e.clientY - (rect.top + rect.height / 2);
      const next = new Set();
      const dead = Math.min(rect.width, rect.height) * 0.19;
      if (Math.hypot(x, y) >= dead) {
        const angle = Math.atan2(y, x);
        let sector = Math.round(angle / SECTOR);
        sector = ((sector % 8) + 8) % 8;
        // A small sticky wedge keeps the thumb from flickering between a
        // cardinal direction and its neighbouring diagonal.
        if (dpadSector !== null) {
          const center = dpadSector * SECTOR;
          const delta = Math.atan2(Math.sin(angle - center), Math.cos(angle - center));
          if (Math.abs(delta) < SECTOR / 2 + 0.1) sector = dpadSector;
        }
        if (sector !== dpadSector) { try { navigator.vibrate?.(6); } catch {} }
        dpadSector = sector;
        for (const dir of SECTOR_DIRS[sector]) next.add(dir);
      } else {
        dpadSector = null;
      }
      setDpadDirs(next);
    };

    const releaseDpad = (e) => {
      if (dpadPointer === null || (e && e.pointerId !== dpadPointer)) return;
      dpadPointer = null;
      dpadSector = null;
      setDpadDirs(new Set());
    };

    dpad?.addEventListener('pointerdown', (e) => {
      if (dpadPointer !== null || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      audio.unlock();
      dpadPointer = e.pointerId;
      try { dpad.setPointerCapture(e.pointerId); } catch {}
      readDpad(e);
    });
    dpad?.addEventListener('pointermove', (e) => {
      if (e.pointerId !== dpadPointer) return;
      e.preventDefault();
      readDpad(e);
    });
    dpad?.addEventListener('pointerup', releaseDpad);
    dpad?.addEventListener('pointercancel', releaseDpad);
    dpad?.addEventListener('lostpointercapture', releaseDpad);
    dpad?.addEventListener('contextmenu', (e) => e.preventDefault());

    // Analog stick: read the thumb angle as one of eight sectors instead of
    // independent X/Y thresholds. A dead zone, a lower release zone and a few
    // degrees of stickiness around sector borders stop the character from
    // flickering between directions when the thumb rests on a diagonal.
    const stick = $('#analog-stick');
    const zone = $('#analog-zone') || stick;
    const knob = stick.querySelector('.analog-stick-knob');
    const STICK_DEAD = 0.22;
    const STICK_RELEASE = 0.14;
    const STICK_STICKY = 0.12;
    let stickPointer = null;
    let stickDirections = new Set();
    let stickSector = null;

    const paintStick = (x, y, active) => {
      knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) scale(${active ? 1.04 : 1})`;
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
        // A tiny tick on each sector change makes the 8-way input legible
        // without looking at the stick. Unsupported browsers simply ignore it.
        if (sector !== stickSector) { try { navigator.vibrate?.(6); } catch {} }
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
      dpadPointer = null;
      dpadSector = null;
      setDpadDirs(new Set());
    };

    zone.addEventListener('pointerdown', (e) => {
      if (stickPointer !== null || (e.button !== undefined && e.button !== 0)) return;
      e.preventDefault();
      audio.unlock();
      stickPointer = e.pointerId;
      try { stick.setPointerCapture(e.pointerId); } catch {}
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
    window.addEventListener('blur', () => this.releaseTouchStick());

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
    // Test toggle: keep the purse topped up after every purchase anywhere in
    // the UI, without every menu needing to know about the dev flag.
    if (game.dev?.infiniteGold) game.gold = Math.max(game.gold, 999999);
    this.hudGold.textContent = game.gold;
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

  // ---------------- Dialogue ----------------
  portraitFor(speaker, explicit) {
    if (explicit === null) return null;
    if (explicit) return explicit;
    return SPEAKER_SPRITE[speaker] ?? null;
  }

  drawPortrait(id) {
    const c = this.portraitCanvas;
    const g = c.getContext('2d');
    g.clearRect(0, 0, c.width, c.height);
    if (id === null) {
      const p = getPortrait('narrator', 84);
      g.drawImage(p, 0, 0);
      return;
    }
    const p = getPortrait(id, 84);
    g.drawImage(p, 0, 0);
  }

  async say(speaker, text, portraitId, opts = {}) {
    if (this.dialogueOpen) await wait(120);
    this.dialogueOpen = true;
    this.dialogue.classList.remove('hidden');
    this.hudParty.classList.add('dialogue-on');
    this.advance.classList.remove('on');
    this.speaker.textContent = speaker || '';
    this.speaker.style.display = speaker ? '' : 'none';
    const pid = this.portraitFor(speaker, portraitId);
    this.drawPortrait(pid);
    this.dialogueText.textContent = '';
    audio.unlock();

    const tw = new Typewriter(this.dialogueText, text, opts.speed || 15);
    let finishedTyping = false;
    tw.promise.then(() => {
      finishedTyping = true;
      this.advance.classList.add('on');
    });

    await new Promise((resolve) => {
      let closed = false;
      const close = () => {
        if (closed) return;
        closed = true;
        Input.pop(handler);
        this.dialogue.onclick = null;
        this.dialogue.classList.add('hidden');
        this.hudParty.classList.remove('dialogue-on');
        this.advance.classList.remove('on');
        this.dialogueOpen = false;
        audio.sfx('cursor');
        resolve();
      };
      const advance = () => {
        if (!finishedTyping) { tw.finish(); finishedTyping = true; this.advance.classList.add('on'); return; }
        close();
      };
      const handler = (action) => {
        if (action === 'confirm' || action === 'cancel' || action === 'menu') { advance(); return true; }
        return true;
      };
      Input.push(handler);
      this.dialogue.onclick = (e) => { e.preventDefault(); advance(); };
    });
  }

  async sayLines(lines, opts = {}) {
    for (const l of lines) {
      if (Array.isArray(l)) await this.say(l[0], l[1], l[2] ?? opts.portrait, opts);
      else await this.say(opts.speaker || 'Narrador', l, opts.portrait, opts);
    }
  }

  hideDialogue() {
    this.dialogue.classList.add('hidden');
    this.dialogueOpen = false;
  }

  // ---------------- Choice ----------------
  async choice(prompt, options) {
    if (this.choiceOpen) return null;
    this.choiceOpen = true;
    this.choiceLayer.innerHTML = '';
    this.choiceLayer.classList.add('on');
    const card = document.createElement('div');
    card.className = 'choice-card';
    if (prompt) {
      const p = document.createElement('p');
      p.className = 'choice-prompt';
      p.textContent = prompt;
      card.appendChild(p);
    }
    const list = document.createElement('div');
    list.className = 'choice-list';
    let sel = 0;
    const opts = options.map((o) => typeof o === 'string' ? { label: o, value: o } : o);
    return await new Promise((resolve) => {
      const buttons = [];
      const setSel = (i) => {
        sel = (i + opts.length) % opts.length;
        buttons.forEach((b, j) => b.classList.toggle('sel', j === sel));
        audio.sfx('cursor');
      };
      const finish = (i) => {
        Input.pop(handler);
        this.choiceLayer.classList.remove('on');
        this.choiceLayer.innerHTML = '';
        this.choiceOpen = false;
        audio.sfx('confirm');
        resolve(i < 0 ? null : (opts[i].value ?? i));
      };
      const choose = (i) => finish(i);
      const handler = (action) => {
        if (action === 'up') { setSel(sel - 1); return true; }
        if (action === 'down') { setSel(sel + 1); return true; }
        if (action === 'confirm') { finish(sel); return true; }
        if (action === 'cancel') { finish(-1); return true; }
        return true;
      };
      opts.forEach((o, i) => {
        const b = document.createElement('button');
        b.className = 'choice-btn' + (i === 0 ? ' sel' : '');
        b.innerHTML = `<span class="arrow">▶</span><span>${o.label}</span>`;
        b.addEventListener('mouseenter', () => setSel(i));
        b.addEventListener('click', () => choose(i));
        list.appendChild(b);
        buttons.push(b);
      });
      card.appendChild(list);
      this.choiceLayer.appendChild(card);
      Input.push(handler);
    });
  }

  // ---------------- Screens ----------------
  openScreen(content, opts = {}) {
    this.screenLayer.classList.remove('hidden');
    this.screenLayer.classList.toggle('dim', opts.dim !== false);
    this.screenLayer.className = `screen-layer${opts.dim !== false ? ' dim' : ''}${opts.className ? ' ' + opts.className : ''}`;
    this.screenLayer.innerHTML = '';
    this.screenLayer.appendChild(content);
    this.screenOpen = true;
    return content;
  }

  closeScreen() {
    this.screenLayer.classList.add('hidden');
    this.screenLayer.innerHTML = '';
    this.screenLayer.className = 'hidden';
    this.screenOpen = false;
  }

  async modal({ kicker, title, sub, body, actions, className }) {
    const card = document.createElement('div');
    card.className = `modal-card ${className || ''}`;
    card.innerHTML = `
      ${kicker ? `<div class="modal-kicker">${kicker}</div>` : ''}
      ${title ? `<h2 class="modal-title">${title}</h2>` : ''}
      ${sub ? `<p class="modal-sub">${sub}</p>` : ''}
      ${body ? `<div class="modal-body">${body}</div>` : ''}
      <div class="modal-actions"></div>`;
    const act = card.querySelector('.modal-actions');
    const list = actions || [{ label: 'Continuar', value: 'ok', primary: true }];
    return await new Promise((resolve) => {
      let sel = 0;
      const btns = [];
      const finish = (v) => {
        Input.pop(handler);
        this.closeScreen();
        audio.sfx('confirm');
        resolve(v);
      };
      const setSel = (i) => {
        sel = i;
        btns.forEach((b, j) => b.style.outline = j === sel ? '2px solid rgba(231,199,123,.7)' : '');
      };
      const handler = (action) => {
        if (action === 'left') { setSel((sel - 1 + btns.length) % btns.length); return true; }
        if (action === 'right') { setSel((sel + 1) % btns.length); return true; }
        if (action === 'confirm') { finish(list[sel].value); return true; }
        if (action === 'cancel') {
          const cancel = list.find((a) => a.cancel);
          if (cancel) finish(cancel.value);
          return true;
        }
        return true;
      };
      list.forEach((a, i) => {
        const b = document.createElement('button');
        b.className = 'btn' + (a.primary ? ' primary' : '');
        b.textContent = a.label;
        b.addEventListener('mouseenter', () => setSel(i));
        b.addEventListener('click', () => finish(a.value));
        act.appendChild(b);
        btns.push(b);
      });
      setSel(0);
      this.openScreen(card, { dim: true });
      Input.push(handler);
    });
  }

  toast(text, type = '', icon = '') {
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.innerHTML = `${icon ? `<span class="ti">${icon}</span>` : ''}${text}`;
    this.toastLayer.appendChild(t);
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 420); }, 2400);
    while (this.toastLayer.children.length > 3) this.toastLayer.firstChild.remove();
  }

  // ---------------- Fades & cards ----------------
  async fadeOut(dur = 450) {
    this.fadeEl.style.transitionDuration = `${dur}ms`;
    this.fadeEl.classList.add('on');
    await wait(dur + 30);
  }
  async fadeIn(dur = 450) {
    this.fadeEl.style.transitionDuration = `${dur}ms`;
    this.fadeEl.classList.remove('on');
    await wait(dur + 30);
  }
  setBlack(on) {
    this.fadeEl.style.transitionDuration = '0ms';
    this.fadeEl.classList.toggle('on', on);
  }

  async chapterCard(chapter, opts = {}) {
    const el = document.createElement('div');
    el.className = 'chapter-card';
    el.innerHTML = `
      <div class="cc-kicker">Capítulo ${chapter.n}</div>
      <div class="cc-rule"></div>
      <div class="cc-title">${chapter.title}</div>
      <div class="cc-sub">${chapter.sub || ''}</div>`;
    $('#ui').appendChild(el);
    audio.sfx('save');
    await new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        Input.pop(handler);
        el.remove();
        resolve();
      };
      const handler = (a) => {
        if (a === 'confirm' || a === 'cancel' || a === 'menu') { finish(); return true; }
        return false;
      };
      Input.push(handler);
      el.style.pointerEvents = 'auto';
      el.addEventListener('click', finish);
      setTimeout(finish, opts.duration || 3400);
    });
  }

  // ---------------- Title ----------------
  async title(opts = {}) {
    this.titleActive = true;
    const hasSave = !!opts.save;
    // Re-render the menu after visiting a sub-screen (Crônicas/Créditos):
    // those screens replace the layer content, so the old buttons would be
    // detached and the title would stay blank forever.
    let lastSel = -1;
    while (true) {
      const wrap = document.createElement('div');
      wrap.className = 'title-wrap';
      wrap.innerHTML = `
        <div class="title-inner">
          <div class="title-eyebrow">Uma lenda de cinzas e aurora</div>
          <div class="title-logo">
            <h1>LÂMINA<span class="small">DO AMANHECER</span></h1>
          </div>
          <div class="title-rule"><span>✦</span></div>
          <p class="title-sub">Traído pela amada e pelo melhor amigo.<br>Renascido na escuridão.</p>
          <div class="title-menu">
            <button class="title-btn" data-act="continue" ${hasSave ? '' : 'disabled'}>Continuar<span class="t-sub">${hasSave ? opts.saveLabel || '' : 'Nenhum progresso salvo'}</span></button>
            <button class="title-btn" data-act="new">Novo Jogo<span class="t-sub">Começar a jornada de Kael</span></button>
            <button class="title-btn" data-act="chronicles">Crônicas<span class="t-sub">O mundo de Valdoria</span></button>
            <button class="title-btn" data-act="credits">Créditos<span class="t-sub">Quem ergueu esta lenda</span></button>
            <button class="title-btn" data-act="controls" id="title-controls">Controles: Analógico</button>
            <button class="title-btn" data-act="sound" id="title-sound">Som: Ligado</button>
          </div>
          ${opts.completed ? '<div class="title-badge">✦ LENDA CONCLUÍDA ✦</div>' : ''}
        </div>
        <div class="title-foot">Um RPG de turnos · <span>✦</span> · Jogue com teclado, mouse ou toque</div>`;
      this.openScreen(wrap, { dim: false, className: 'title-layer' });
      this.updateMuteIcon(audio.muted);
      this.setTouchMode(this.getTouchMode());
      this.showHUD(false);
      this.setTouchVisible(false);

      const buttons = [...wrap.querySelectorAll('.title-btn')];
      let sel = (lastSel >= 0 && !buttons[lastSel].disabled)
        ? lastSel
        : buttons.findIndex((b) => !b.disabled);
      const setSel = (i) => {
        sel = i; lastSel = i;
        buttons.forEach((b, j) => b.classList.toggle('sel', j === sel));
        if (!buttons[sel].disabled) audio.sfx('cursor');
      };
      setSel(sel);

      // One set of listeners for the whole screen; `pendingFinish` always
      // points at the current keyboard promise so toggling sound does not
      // stack duplicate click handlers.
      let pendingFinish = null;
      buttons.forEach((b, i) => {
        b.addEventListener('mouseenter', () => { if (!b.disabled) setSel(i); });
        b.addEventListener('click', () => {
          if (b.disabled || !pendingFinish) return;
          setSel(i);
          pendingFinish(b.dataset.act);
        });
      });

      let action = null;
      while (!action) {
        action = await new Promise((resolve) => {
          const finish = (a) => { pendingFinish = null; Input.pop(handler); audio.sfx('confirm'); resolve(a); };
          pendingFinish = finish;
          const handler = (a) => {
            if (a === 'up') { let i = sel; do { i = (i - 1 + buttons.length) % buttons.length; } while (buttons[i].disabled); setSel(i); return true; }
            if (a === 'down') { let i = sel; do { i = (i + 1) % buttons.length; } while (buttons[i].disabled); setSel(i); return true; }
            if (a === 'confirm') { if (!buttons[sel].disabled) finish(buttons[sel].dataset.act); return true; }
            if (a === 'cancel') { return true; }
            return true;
          };
          Input.push(handler);
        });

        if (action === 'controls') {
          const next = this.getTouchMode() === 'dpad' ? 'analog' : 'dpad';
          this.setTouchMode(next);
          audio.sfx('confirm');
          action = null;
        }
        if (action === 'sound') {
          audio.unlock();
          const m = audio.toggleMuted();
          this.updateMuteIcon(m);
          action = null;
        }
      }

      if (action === 'chronicles') { await this.showChronicles(); continue; }
      if (action === 'credits') { await this.showCredits(); continue; }
      this.titleActive = false;
      this.closeScreen();
      this.maybeRotateHint();
      return action;
    }
  }

  async showStoryScreen(html) {
    const content = document.createElement('div');
    content.className = 'screen story-screen';
    content.innerHTML = html;
    this.openScreen(content, { dim: true });
    await new Promise((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        Input.pop(handler);
        this.closeScreen();
        resolve();
      };
      const handler = (a) => {
        if (a === 'cancel' || a === 'confirm') { finish(); return true; }
        return true;
      };
      Input.push(handler);
      // The on-screen "Voltar" must resolve the same promise as Esc/Enter;
      // otherwise the title loop hangs on a screen that no longer exists.
      content.querySelector('.screen-close').addEventListener('click', finish);
    });
  }

  async showChronicles() {
    await this.showStoryScreen(`
      <div class="screen-head">
        <div class="screen-title">Crônicas de Valdoria</div>
        <button class="screen-close">Voltar</button>
      </div>
      <div class="screen-body">
        <p class="quote">"Toda luz lança uma sombra. Toda sombra, um dia, aprende a amanhecer."</p>
        <h3>O Reino</h3>
        <p>Valdoria vive do calor da <b>Brasa Eterna</b>, uma chama sagrada guardada em Brumalva desde a fundação do reino. Enquanto ela arder, as colheitas crescem e os invernos são brandos.</p>
        <h3>O Herói</h3>
        <p>Kael era apenas um lenhador. Amava Lyra, a filha do moleiro, e confiava em Dorian como a um irmão. Em uma única noite, perdeu os dois — e a liberdade.</p>
        <h3>A Queda</h3>
        <p>Acusado de roubar a Brasa Eterna, Kael foi lançado no Forte Abissal. Lá, no silêncio de três anos, encontrou um velho cavaleiro e uma verdade simples: a vingança o manteria preso. O dever o libertaria.</p>
        <h3>A Aurora</h3>
        <p>Dizem que a primeira luz do amanhecer não perdoa. Mas também não esquece. E aqueles que carregam a aurora no peito podem incendiar impérios — ou salvá-los.</p>
        <h3>Controles</h3>
        <p><b>Mover:</b> WASD / setas · <b>Interagir:</b> Espaço, Enter ou Z · <b>Menu:</b> Esc ou X<br><b>Toque:</b> use o direcional e os botões A/B na tela.</p>
      </div>`);
  }

  async showCredits() {
    await this.showStoryScreen(`
      <div class="screen-head">
        <div class="screen-title">Créditos</div>
        <button class="screen-close">Voltar</button>
      </div>
      <div class="screen-body">
        <h3>Lâmina do Amanhecer</h3>
        <p>Uma história de traição, cinzas e recomeço.</p>
        <div class="credits-grid">
          <div class="cred"><b>Criação original</b><span>Wark</span></div>
          <div class="cred"><b>Direção & Roteiro</b><span>Estúdio Aurora</span></div>
          <div class="cred"><b>Design de Jogo</b><span>Estúdio Aurora</span></div>
          <div class="cred"><b>Arte & Pixel Art</b><span>Gerada proceduralmente em canvas</span></div>
          <div class="cred"><b>Trilha & Efeitos</b><span>Chiptune sintetizado via WebAudio</span></div>
          <div class="cred"><b>Programação</b><span>JavaScript puro, sem dependências</span></div>
          <div class="cred"><b>Agradecimento especial</b><span>Você, que chegou até o amanhecer</span></div>
        </div>
        <h3>Nota</h3>
        <p>Todos os personagens, lugares e acontecimentos são ficcionais. Nenhum sprite foi ferido durante a produção.</p>
      </div>`);
  }

  // ---------------- Battle helpers ----------------
  battleEl() { return $('#battle-ui'); }
  showBattleUI(show) {
    const el = $('#battle-ui');
    el.classList.toggle('hidden', !show);
    if (!show) el.innerHTML = '';
    this.showHUD(!show);
  }

  // ---------------- Ending ----------------
  async ending(game) {
    const content = document.createElement('div');
    content.className = 'screen story-screen ending-screen';
    const forgiveness = game.flags.forgaveLyra
      ? 'Lyra permaneceu ao seu lado. Não como um troféu, mas como uma escolha — refeita todos os dias.'
      : 'Lyra partiu para curar as próprias feridas. Kael aprendeu que perdoar não é o mesmo que voltar.';
    content.innerHTML = `
      <div class="screen-head">
        <div class="screen-title">Fim</div>
      </div>
      <div class="screen-body">
        <p class="quote">"A aurora não apaga as cinzas. Ela só mostra que ainda há chão para recomeçar."</p>
        <h3>O Herói de Brumalva</h3>
        <p>Com a Brasa Eterna destruída, o inverno chegou a Valdoria. Mas, pela primeira vez em séculos, o sol nasceu sem pedir permissão a ninguém. Kael foi aclamado como a <b>Lâmina da Aurora</b> — não porque empunhava uma espada, mas porque escolheu proteger.</p>
        <p>${forgiveness}</p>
        <p>Mira fundou uma escola de magia onde antes havia medo. Maeve viu Brumalva florescer sem relíquia alguma. E no alto do Forte Abissal, alguém gravou um nome na pedra: <b>Garrick, o Guardião</b>.</p>
        <p>Dizem que, em noites claras, é possível ver uma luz dourada sobre o Pico do Amanhecer. Não é um tesouro. Não é uma arma. É apenas um homem que decidiu não se tornar aquilo que odiava.</p>
        <div class="reward-grid">
          <div class="reward-box"><div class="rb-label">Capítulos concluídos</div><div class="rb-val">VI / VI</div></div>
          <div class="reward-box"><div class="rb-label">Tempo de jornada</div><div class="rb-val">${game.playTimeLabel || '—'}</div></div>
          <div class="reward-box"><div class="rb-label">Nível de Kael</div><div class="rb-val">${game.party.find((m) => m.id === 'kael')?.level || '—'}</div></div>
          <div class="reward-box"><div class="rb-label">Batalhas vencidas</div><div class="rb-val">${game.battlesWon || 0}</div></div>
        </div>
        <div class="modal-actions"><button class="btn primary" id="ending-back">Voltar ao título</button></div>
      </div>`;
    this.openScreen(content, { dim: true });
    return await new Promise((resolve) => {
      const finish = () => {
        Input.pop(handler);
        this.closeScreen();
        resolve('title');
      };
      const handler = (a) => { if (a === 'confirm' || a === 'cancel') { finish(); return true; } return true; };
      Input.push(handler);
      content.querySelector('#ending-back').addEventListener('click', finish);
    });
  }
}

export const ui = new UI();
