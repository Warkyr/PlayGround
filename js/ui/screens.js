// ui/screens.js — generic screen layer, modals, fades, cards and lore pages
import { Input, wait } from '../util.js';
import { audio } from '../audio.js';
import { UIDialogue } from './dialogue.js';

const $ = (sel) => document.querySelector(sel);

export class UIScreens extends UIDialogue {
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
}
