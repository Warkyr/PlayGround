// ui/title.js — title menu, sound/control toggles and save selection
import { Input } from '../util.js';
import { audio } from '../audio.js';
import { UIScreens } from './screens.js';

export class UITitle extends UIScreens {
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
            <h1>L<span class="circ">A</span>MINA<span class="small">DO AMANHECER</span></h1>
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
}
