// ui/dialogue.js — typewriter dialogue, portraits and choice prompts
import { Input, wait } from '../util.js';
import { audio } from '../audio.js';
import { getPortrait } from '../art.js';
import { UIBase } from './base.js';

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

export class UIDialogue extends UIBase {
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

}
