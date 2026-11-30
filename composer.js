'use strict';

/* ------------------------------------------------------------------ *
 *  Composer, envio, respostas automáticas e ações de mensagem.
 * ------------------------------------------------------------------ */

function updateSendButton() {
  const input = $('#messageInput');
  const btn = $('#sendBtn');
  if (!input || !btn) return;
  const mode = input.value.trim() ? 'send' : 'mic';
  if (mode === ui.sendMode && btn.dataset.ready === '1') return;
  ui.sendMode = mode;
  btn.dataset.ready = '1';
  btn.classList.toggle('mic', mode === 'mic');
  btn.innerHTML = `<svg class="icon"><use href="#i-${mode}"/></svg>`;
  btn.title = mode === 'send' ? 'Enviar' : 'Mensagem de voz';
  btn.setAttribute('aria-label', mode === 'send' ? 'Enviar mensagem' : 'Gravar mensagem de voz');
}

function autoGrow() {
  const el = $('#messageInput');
  el.style.height = 'auto';
  el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
}

function renderReplyPreview() {
  const box = $('#replyPreview');
  if (!box) return;
  const chat = activeChat();
  const msg = chat && ui.replyTo ? chat.messages.find(m => m.id === ui.replyTo) : null;
  if (!msg) {
    ui.replyTo = null;
    box.hidden = true;
    return;
  }
  $('#replyName').textContent = msg.out ? 'Você' : (msg.sender || chat.name);
  $('#replyBody').textContent = messagePreview(msg);
  box.hidden = false;
}

function pushOutgoing(payload) {
  const chat = activeChat();
  if (!chat) return null;
  const msg = {
    id: uid(),
    type: 'text',
    text: '',
    ts: Date.now(),
    out: true,
    status: 'sent',
    ...payload
  };
  if (ui.replyTo) msg.replyTo = ui.replyTo;
  chat.messages.push(msg);
  chat.unread = 0;
  ui.replyTo = null;
  renderReplyPreview();
  save();
  renderMessages(true);
  renderChatList();
  playSound('send');
  scheduleTicks(chat, msg);
  scheduleReply(chat, msg);
  return msg;
}

function sendText() {
  const input = $('#messageInput');
  const text = input.value.trim();
  if (!text) return;
  pushOutgoing({ text });
  input.value = '';
  input.style.height = 'auto';
  updateSendButton();
  if (typeof closeEmojiPanel === 'function') closeEmojiPanel();
  if (typeof closeAttachMenu === 'function') closeAttachMenu();
  input.focus({ preventScroll: true });
}

function scheduleTicks(chat, msg) {
  setTimeout(() => {
    if (!chat.messages.includes(msg)) return;
    msg.status = 'delivered';
    save();
    if (ui.activeChatId === chat.id) renderMessages(false);
  }, 650);
  setTimeout(() => {
    if (!chat.messages.includes(msg)) return;
    msg.status = 'read';
    save();
    if (ui.activeChatId === chat.id) renderMessages(false);
    renderChatList();
  }, 1700);
}

function replyFor(msg) {
  const t = (msg.text || '').toLowerCase();
  if (msg.type === 'image') return pick(['Que foto linda! 😍', 'Adorei! Onde foi isso?', 'Que lugar é esse? 😍']);
  if (msg.type === 'doc') return pick(['Recebi, vou dar uma olhada 👀', 'Valeu! Já abro aqui.', 'Baixei aqui, obrigado!']);
  if (msg.type === 'location') return pick(['Já estou a caminho! 📍', 'Anotado, chego em 15 min 🚗', 'Perfeito, obrigado!']);
  if (msg.type === 'voice') return pick(['Ouvi agora 😄', 'Já te respondo, tô no ônibus 🚌', 'Adorei o áudio!']);

  const rules = [
    [/\b(oi|ol[áa]|opa|e a[íi]|bom dia|boa tarde|boa noite)\b/, ['Oi! Tudo bem? 😄', 'Opa! Tudo certo por aí?', 'Oi oi! 👋']],
    [/festa|j[úu]lia|s[áa]bado/, ['Vai ser demais! Já separei a roupa 😂', 'Combinado! Te busco às 19h?', 'Sábado não chega logo! 🎉']],
    [/jogo|jogar|cartas|baralho/, ['Bora! Levo o baralho e os petiscos 🃏', 'Tô dentro! Que horas?', 'Já chamei o pessoal 🎮']],
    [/foto|fotos|foto|imagem/, ['Te mando assim que chegar em casa 📸', 'Ficaram ótimas! Depois te mostro', 'Manda sim, quero ver 😍']],
    [/obrigad|valeu|agrade/, ['Imagina! 💚', 'De nada, tamo junto!', 'Por nada 😊']],
    [/trabalho|reuni[ãa]o|projeto|equipe|layout/, ['Fechado, já atualizei a equipe ✅', 'Boa! Vou revisar aqui', 'Perfeito, obrigado pelo aviso']],
    [/amor|saudade|carinho/, ['Também tô com saudade 🥺', 'Own, que fofo 💚', 'Saudade de você também!']],
    [/jantar|comida|almo[çc]o|pizza|sobremesa/, ['Tô com fome só de pensar 😋', 'Combinado! Levo a bebida', 'Amo esse lugar! 🍕']],
    [/domingo|fam[íi]lia|m[ãa]e|pai/, ['Domingo tá confirmado! ❤️', 'Aviso a todos por aqui', 'Vou levar a sobremesa 😄']],
    [/onde|quando|como|qual|horas/, ['Te mando os detalhes já já', 'Boa pergunta! Deixa eu confirmar', 'Acho que às 20h, te aviso certinho']]
  ];
  for (const [re, answers] of rules) if (re.test(t)) return pick(answers);
  return pick([
    'Boa! 👍', 'Haha, adorei 😂', 'Combinado!', 'Já te respondo, tô no ônibus 🚌',
    'Sério? Me conta mais!', 'Perfeito!', 'Tô aqui pensando nisso 🤔', 'Muito bom!'
  ]);
}

function scheduleReply(chat, sentMsg) {
  if (!state.chats.includes(chat)) return;
  const existing = ui.replyTimers.get(chat.id) || [];
  existing.forEach(clearTimeout);
  if (ui.typingChatId === chat.id) ui.typingChatId = null;

  const t1 = setTimeout(() => {
    if (!state.chats.includes(chat)) return;
    ui.typingChatId = chat.id;
    if (ui.activeChatId === chat.id) {
      renderChatHeader();
      renderMessages(false);
    }
    renderChatList();

    const t2 = setTimeout(() => {
      if (!state.chats.includes(chat)) return;
      ui.typingChatId = null;
      const sender = chat.group ? pick(chat.members || ['Alguém']) : undefined;
      const reply = {
        id: uid(),
        type: 'text',
        text: replyFor(sentMsg),
        ts: Date.now(),
        out: false,
        ...(sender ? { sender } : {})
      };
      chat.messages.push(reply);
      if (ui.activeChatId === chat.id) chat.unread = 0;
      else chat.unread = (chat.unread || 0) + 1;
      save();
      if (ui.activeChatId === chat.id) {
        renderMessages(true);
        renderChatHeader();
      }
      renderChatList();
      playSound('receive');
    }, 1300 + Math.random() * 900);
    ui.replyTimers.set(chat.id, [t2]);
  }, 850 + Math.random() * 700);
  ui.replyTimers.set(chat.id, [t1]);
}

/* --------------------------- message menu --------------------------- */

function openMessageMenu(msgId, anchor) {
  const chat = activeChat();
  if (!chat) return;
  ui.msgMenu = { chatId: chat.id, msgId };
  const menu = $('#msgMenu');
  menu.hidden = false;
  if (window.innerWidth <= 900) {
    menu.style.left = '50%';
    menu.style.top = 'auto';
    menu.style.bottom = 'calc(22px + env(safe-area-inset-bottom))';
    menu.style.transform = 'translateX(-50%)';
    menu.style.width = '200px';
  } else {
    const rect = anchor.getBoundingClientRect();
    const mw = 172, mh = 136;
    menu.style.width = '';
    menu.style.transform = '';
    menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - mw - 10))}px`;
    let top = rect.bottom + 6;
    if (top + mh > window.innerHeight - 10) top = rect.top - mh - 6;
    menu.style.top = `${Math.max(8, top)}px`;
    menu.style.bottom = 'auto';
  }
}

function closeMessageMenu() {
  const menu = $('#msgMenu');
  if (menu) menu.hidden = true;
  ui.msgMenu = null;
}

function handleMessageAction(action) {
  const ctx = ui.msgMenu;
  if (!ctx) return;
  const chat = state.chats.find(c => c.id === ctx.chatId);
  const msg = chat && chat.messages.find(m => m.id === ctx.msgId);
  closeMessageMenu();
  if (!chat || !msg) return;

  if (action === 'reply') {
    ui.replyTo = msg.id;
    renderReplyPreview();
    $('#messageInput').focus({ preventScroll: true });
    return;
  }
  if (action === 'copy') {
    const text = msg.text || messagePreview(msg);
    copyText(text);
    toast('Mensagem copiada');
    return;
  }
  if (action === 'delete') {
    chat.messages = chat.messages.filter(m => m.id !== msg.id);
    if (ui.replyTo === msg.id) { ui.replyTo = null; renderReplyPreview(); }
    save();
    renderMessages(false);
    renderChatList();
    toast('Mensagem apagada');
  }
}

/* ---------------------------- voice ---------------------------- */

function stopVoice() {
  clearTimeout(ui.voiceTimer);
  ui.voiceTimer = null;
  if (!ui.playingVoiceId) return;
  ui.playingVoiceId = null;
  renderMessages(false);
}

function toggleVoice(id) {
  if (ui.playingVoiceId === id) { stopVoice(); return; }
  clearTimeout(ui.voiceTimer);
  ui.playingVoiceId = id;
  renderMessages(false);
  const chat = activeChat();
  const msg = chat && chat.messages.find(m => m.id === id);
  const duration = Math.min(180, (msg && msg.duration) || 15);
  ui.voiceTimer = setTimeout(stopVoice, duration * 1000);
}

/* --------------------------- lightbox --------------------------- */

function showLightbox(src) {
  let lb = $('#lightbox');
  if (!lb) {
    lb = document.createElement('div');
    lb.id = 'lightbox';
    lb.className = 'lightbox';
    lb.hidden = true;
    lb.innerHTML = '<img alt="Imagem ampliada">';
    lb.addEventListener('click', () => { lb.hidden = true; });
    document.body.appendChild(lb);
  }
  lb.querySelector('img').src = src;
  lb.hidden = false;
}

/* --------------------------- chat events --------------------------- */

function bindChatEvents() {
  const input = $('#messageInput');
  input.addEventListener('input', () => {
    updateSendButton();
    autoGrow();
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (input.value.trim()) sendText();
    }
  });

  $('#sendBtn').addEventListener('click', () => {
    if (ui.recording) { finishRecording(); return; }
    if (input.value.trim()) sendText();
    else startRecording();
  });

  $('#cancelReply').addEventListener('click', () => {
    ui.replyTo = null;
    renderReplyPreview();
    input.focus({ preventScroll: true });
  });

  $('#backBtn').addEventListener('click', () => {
    $('#app').classList.remove('chat-open');
    closeMessageMenu();
  });

  $('#chatPerson').addEventListener('click', () => {
    const chat = activeChat();
    if (chat) showInfo(chat.name, `${chat.group ? 'Grupo' : 'Contato'} • ${chat.about || 'online'}\n${chat.messages.length} mensagens • criptografia de ponta a ponta.`);
  });

  $('#voiceCallBtn').addEventListener('click', () => {
    const chat = activeChat();
    if (chat) startCall({ name: chat.name, color: chat.color, emoji: chat.emoji, video: false, chatId: chat.id });
  });
  $('#videoCallBtn').addEventListener('click', () => {
    const chat = activeChat();
    if (chat) startCall({ name: chat.name, color: chat.color, emoji: chat.emoji, video: true, chatId: chat.id });
  });

  const chatMenu = $('#chatMenu');
  $('#chatMenuBtn').addEventListener('click', e => {
    e.stopPropagation();
    chatMenu.hidden = !chatMenu.hidden;
    $('#chatMenuBtn').setAttribute('aria-expanded', String(!chatMenu.hidden));
  });
  chatMenu.addEventListener('click', e => {
    const btn = e.target.closest('[data-chat-menu]');
    if (!btn) return;
    const action = btn.dataset.chatMenu;
    chatMenu.hidden = true;
    $('#chatMenuBtn').setAttribute('aria-expanded', 'false');
    const chat = activeChat();
    if (!chat) return;

    if (action === 'info') {
      showInfo(chat.name, `${chat.group ? 'Grupo' : 'Contato'} • ${chat.about || 'online'}\n${chat.messages.length} mensagens • criptografia de ponta a ponta.`);
    } else if (action === 'mute') {
      chat.muted = !chat.muted;
      save();
      renderChatList();
      renderChatHeader();
      toast(chat.muted ? 'Conversa silenciada' : 'Notificações ativadas');
    } else if (action === 'pin') {
      chat.pinned = !chat.pinned;
      save();
      renderChatList();
      renderChatHeader();
      toast(chat.pinned ? 'Conversa fixada' : 'Conversa desafixada');
    } else if (action === 'clear') {
      confirmAction('Limpar mensagens?', `Todas as mensagens de ${chat.name} serão apagadas deste dispositivo.`, () => {
        chat.messages = [];
        chat.unread = 0;
        save();
        renderMessages(true);
        renderChatList();
        toast('Mensagens apagadas');
      });
    } else if (action === 'delete') {
      confirmAction('Apagar conversa?', `A conversa com ${chat.name} será removida deste dispositivo.`, () => {
        state.chats = state.chats.filter(c => c.id !== chat.id);
        ui.activeChatId = null;
        ui.replyTo = null;
        save();
        $('#app').classList.remove('chat-open');
        renderChatList();
        renderChatView();
        toast('Conversa apagada');
      });
    }
  });

  const messages = $('#messages');
  messages.addEventListener('click', e => {
    const more = e.target.closest('.msg-more');
    if (more) {
      e.stopPropagation();
      const row = more.closest('.msg-row');
      if (row) openMessageMenu(row.dataset.msgId, more);
      return;
    }
    const img = e.target.closest('.msg-img');
    if (img) { showLightbox(img.src); return; }
    const play = e.target.closest('.voice-play');
    if (play) { e.stopPropagation(); toggleVoice(play.dataset.voiceId); return; }
    const quote = e.target.closest('.quote');
    if (quote) {
      const target = messages.querySelector(`[data-msg-id="${quote.dataset.quoteId}"]`);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        target.classList.remove('flash');
        void target.offsetHeight;
        target.classList.add('flash');
        setTimeout(() => target.classList.remove('flash'), 1200);
      }
    }
  });

  messages.addEventListener('contextmenu', e => {
    const row = e.target.closest('.msg-row');
    if (!row) return;
    e.preventDefault();
    openMessageMenu(row.dataset.msgId, row.querySelector('.msg-more') || row);
  });

  messages.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    const row = e.target.closest('.msg-row');
    if (!row || e.target.closest('button, a')) return;
    const start = { x: e.clientX, y: e.clientY };
    clearTimeout(ui.pressTimer);
    ui.pressTimer = setTimeout(() => {
      openMessageMenu(row.dataset.msgId, row.querySelector('.msg-more') || row);
      if (navigator.vibrate) navigator.vibrate(12);
    }, 520);
    const cancel = ev => {
      if (ev && (Math.abs(ev.clientX - start.x) > 8 || Math.abs(ev.clientY - start.y) > 8)) clearTimeout(ui.pressTimer);
      else if (!ev) clearTimeout(ui.pressTimer);
    };
    messages.addEventListener('pointermove', cancel, { passive: true });
    messages.addEventListener('pointerup', () => clearTimeout(ui.pressTimer), { once: true });
    messages.addEventListener('pointercancel', () => clearTimeout(ui.pressTimer), { once: true });
  });

  $('#msgMenu').addEventListener('click', e => {
    const btn = e.target.closest('[data-msg-action]');
    if (btn) handleMessageAction(btn.dataset.msgAction);
  });

  document.addEventListener('click', e => {
    if (!$('#msgMenu').hidden && !e.target.closest('#msgMenu') && !e.target.closest('.msg-more')) {
      closeMessageMenu();
    }
  });
  $('#messages').addEventListener('scroll', closeMessageMenu, { passive: true });
}
