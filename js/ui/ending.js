// ui/ending.js — final epilogue screen
import { Input } from '../util.js';
import { UITitle } from './title.js';

export class UI extends UITitle {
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
