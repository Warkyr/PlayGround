'use strict';

/* ------------------------------------------------------------------ *
 *  Renderização principal: lista de conversas, cabeçalho e mensagens.
 * ------------------------------------------------------------------ */

function applyTheme() {
  document.documentElement.dataset.theme = state.theme;
  document.body.dataset.wallpaper = state.wallpaper;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', state.theme === 'dark' ? '#111b21' : '#00a884');
}

function renderProfile() {
  setAvatar($('#profileBtn'), state.profile.name, state.profile.color);
  setAvatar($('#settingsAvatar'), state.profile.name, state.profile.color);
  const own = state.statuses.find(s => s.own);
  if (own) { own.name = state.profile.name; own.color = state.profile.color; }
}

function updateTabBadge() {
  const n = totalUnread();
  const badge = $('#chatTabBadge');
  badge.hidden = n === 0;
  badge.textContent = n > 99 ? '99+' : String(n);
  document.title = n ? `(${n}) WhatsApp Web — Demo` : 'WhatsApp Web — Demo';
}

function switchTab(tab) {
  ui.tab = tab;
  $$('.tab').forEach(btn => {
    const on = btn.dataset.tab === tab;
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-selected', String(on));
  });
  $('#chatsPanel').hidden = tab !== 'chats';
  $('#statusPanel').hidden = tab !== 'status';
  $('#callsPanel').hidden = tab !== 'calls';
  $('#searchRow').hidden = tab !== 'chats';
  if (tab === 'status') renderStatusList();
  if (tab === 'calls') renderCalls();
  if (tab === 'chats') renderChatList();
  $('#listScroll').scrollTop = 0;
}

/* ---------------------------- chat list ---------------------------- */

function previewHTML(chat) {
  if (ui.typingChatId === chat.id) return '<span class="typing-text">digitando…</span>';
  const last = lastMessage(chat);
  if (!last) return '<span class="preview-text">Toque para conversar</span>';

  let text = messagePreview(last);
  if (!state.previews && !last.out) text = 'Mensagem nova';
  if (chat.group) {
    if (last.out) text = `Você: ${text}`;
    else if (last.sender) text = `${last.sender}: ${text}`;
  }
  const tick = last.out
    ? `<svg class="icon ${last.status === 'read' ? 'read' : ''}"><use href="#i-${last.status === 'sent' ? 'check' : 'checks'}"/></svg>`
    : '';
  return `${tick}<span class="preview-text">${esc(text)}</span>`;
}

function chatItemHTML(chat) {
  const last = lastMessage(chat);
  const active = chat.id === ui.activeChatId;
  const unread = chat.unread || 0;
  const classes = ['chat-item'];
  if (active) classes.push('active');
  if (unread) classes.push('unread');
  if (chat.muted) classes.push('muted');
  const badge = unread ? `<span class="unread-badge">${unread > 99 ? '99+' : unread}</span>` : '';
  const pin = chat.pinned ? '<svg class="icon"><use href="#i-pin"/></svg>' : '';
  const mute = chat.muted ? '<svg class="icon"><use href="#i-muted"/></svg>' : '';
  const label = `${chat.name}${unread ? `, ${unread} mensagens não lidas` : ''}`;
  return `
    <div class="${classes.join(' ')}" role="button" tabindex="0" data-chat-id="${esc(chat.id)}" aria-label="${esc(label)}">
      ${avatarHTML(chat.name, chat.color, chat.emoji, 49)}
      <div class="chat-info">
        <div class="chat-row">
          <span class="chat-name">${esc(chat.name)}</span>
          <span class="chat-time">${formatListTime(chatLastTs(chat))}</span>
        </div>
        <div class="chat-row">
          <span class="chat-preview">${previewHTML(chat)}</span>
          <span class="chat-meta">${pin}${mute}${badge}</span>
        </div>
      </div>
    </div>`;
}

function renderChatList() {
  const panel = $('#chatsPanel');
  if (!panel) return;
  let chats = state.chats.slice();
  const q = ui.search.trim().toLowerCase();
  if (q) {
    chats = chats.filter(c => {
      const last = lastMessage(c);
      return c.name.toLowerCase().includes(q) ||
        (c.members || []).some(m => m.toLowerCase().includes(q)) ||
        (last && messagePreview(last).toLowerCase().includes(q));
    });
  }
  if (ui.pinnedOnly) chats = chats.filter(c => c.pinned);
  chats.sort((a, b) => {
    if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
    return chatLastTs(b) - chatLastTs(a);
  });

  let html = '';
  if (ui.pinnedOnly) {
    html += `<div class="pinned-filter"><svg class="icon"><use href="#i-pin"/></svg><span>Conversas fixadas</span><button type="button" data-clear-pin>Mostrar todas</button></div>`;
  }
  if (!chats.length) {
    html += `<div class="chat-empty">
      <svg class="icon"><use href="#i-${q ? 'search' : 'chat'}"/></svg>
      <div>${q ? 'Nenhuma conversa encontrada.<br>Tente outro nome.' : 'Nenhuma conversa por aqui ainda.'}</div>
    </div>`;
  } else {
    html += chats.map(chatItemHTML).join('');
  }
  panel.innerHTML = html;
  updateTabBadge();
}

/* ---------------------------- chat view ---------------------------- */

function renderChatHeader() {
  const chat = activeChat();
  if (!chat) return;
  setAvatar($('#chatAvatar'), chat.name, chat.color, chat.emoji);
  $('#chatName').textContent = chat.name;
  const status = $('#chatStatus');
  status.classList.toggle('typing', ui.typingChatId === chat.id);
  if (ui.typingChatId === chat.id) status.textContent = 'digitando…';
  else if (chat.group) status.textContent = (chat.members || []).join(', ');
  else if (chat.online) status.textContent = 'online';
  else status.textContent = chat.about || 'visto por último recentemente';

  const muteLabel = $('#muteLabel');
  if (muteLabel) muteLabel.textContent = chat.muted ? 'Ativar notificações' : 'Silenciar notificações';
  const pinLabel = $('#pinLabel');
  if (pinLabel) pinLabel.textContent = chat.pinned ? 'Desafixar conversa' : 'Fixar conversa';
}

function tickHTML(status) {
  if (!status) return '';
  if (status === 'sent') return '<svg class="icon"><use href="#i-check"/></svg>';
  return `<svg class="icon ${status === 'read' ? 'read' : ''}"><use href="#i-checks"/></svg>`;
}

function quoteHTML(chat, m) {
  if (!m.replyTo) return '';
  const original = chat.messages.find(x => x.id === m.replyTo);
  const name = original ? (original.out ? 'Você' : (original.sender || chat.name)) : chat.name;
  const body = original ? messagePreview(original) : 'Mensagem apagada';
  return `<button type="button" class="quote" data-quote-id="${esc(m.replyTo)}"><strong>${esc(name)}</strong><span>${esc(body)}</span></button>`;
}

function msgHTML(chat, m, first) {
  const out = !!m.out;
  const cls = ['msg-row', out ? 'out' : 'in'];
  if (first) cls.push('first');
  if (ui.playingVoiceId === m.id) cls.push('playing-voice');
  const sender = (chat.group && !out && m.sender)
    ? `<span class="sender" style="color:${senderColor(m.sender)}">${esc(m.sender)}</span>`
    : '';
  const meta = `<span class="msg-meta"><span>${clock(m.ts)}</span>${out ? tickHTML(m.status) : ''}</span>`;
  const quote = quoteHTML(chat, m);
  let content = '';
  let extraClass = '';

  if (m.type === 'image') {
    extraClass = 'has-image';
    const caption = m.text ? `<div class="msg-caption">${linkify(m.text)}</div>` : '';
    content = `<div class="msg-img-wrap"><img class="msg-img" src="${esc(m.src)}" alt="Foto enviada">${meta}</div>${caption}`;
  } else if (m.type === 'doc') {
    content = `<div class="doc-card">
        <span class="doc-icon"><svg class="icon"><use href="#i-doc"/></svg></span>
        <span class="doc-meta"><span class="doc-name">${esc(m.name || 'Documento')}</span><span class="doc-size">${esc(m.size || 'Arquivo')}</span></span>
      </div>${meta}`;
  } else if (m.type === 'location') {
    content = `<div class="loc-card">
        <div class="loc-map"><span class="loc-pin"></span></div>
        <div class="loc-text"><strong>Minha localização</strong><br><span>Rua das Flores, 120 — Centro</span></div>
      </div>${meta}`;
  } else if (m.type === 'voice') {
    const bars = (m.wave || waveFor(m.id)).map(h => `<span style="height:${h}px"></span>`).join('');
    const playing = ui.playingVoiceId === m.id;
    content = `<div class="voice ${playing ? 'playing' : ''}">
        <button type="button" class="voice-play" data-voice-id="${esc(m.id)}" aria-label="${playing ? 'Pausar' : 'Reproduzir'} mensagem de voz">
          <svg class="icon"><use href="#i-${playing ? 'pause' : 'play'}"/></svg>
        </button>
        <span class="wave">${bars}</span>
        <span class="voice-dur">${formatDuration(m.duration || 12)}</span>
      </div>${meta}`;
  } else {
    content = `<span class="msg-text">${linkify(m.text)}</span>${meta}`;
  }

  return `<div class="${cls.join(' ')}" data-msg-id="${esc(m.id)}">
      <div class="bubble ${extraClass}">
        ${sender}${quote}${content}
        <button type="button" class="msg-more" aria-label="Opções da mensagem"><svg class="icon"><use href="#i-chevron-down"/></svg></button>
      </div>
    </div>`;
}

function renderMessages(forceBottom = false) {
  const el = $('#messages');
  const chat = activeChat();
  if (!el || !chat) return;
  const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160;
  const previousScroll = el.scrollTop;

  let html = `<div class="sys-chip"><svg class="icon"><use href="#i-lock"/></svg><span>As mensagens são protegidas com criptografia de ponta a ponta.</span></div>`;
  if (!chat.messages.length) {
    html += `<div class="chat-empty-hint">Nenhuma mensagem ainda.<br>Diga oi para começar a conversa 👋</div>`;
  }

  let lastDay = null;
  for (let i = 0; i < chat.messages.length; i++) {
    const m = chat.messages[i];
    const key = dayKey(m.ts);
    if (key !== lastDay) {
      html += `<div class="date-chip">${dayLabel(m.ts)}</div>`;
      lastDay = key;
    }
    const prev = chat.messages[i - 1];
    const first = !prev ||
      prev.out !== m.out ||
      (m.sender || '') !== (prev.sender || '') ||
      m.ts - prev.ts > 5 * 60000 ||
      dayKey(prev.ts) !== key;
    html += msgHTML(chat, m, first);
  }

  if (ui.typingChatId === chat.id) {
    html += `<div class="msg-row in first"><div class="bubble typing-bubble"><i></i><i></i><i></i></div></div>`;
  }

  el.innerHTML = `<div class="messages-inner${chat.messages.length ? '' : ' empty'}">${html}</div>`;
  const stick = forceBottom || nearBottom;
  requestAnimationFrame(() => {
    el.scrollTop = stick ? el.scrollHeight : previousScroll;
    el.querySelectorAll('.msg-img').forEach(img => {
      if (img.complete) return;
      img.addEventListener('load', () => {
        if (stick) el.scrollTop = el.scrollHeight;
      }, { once: true });
    });
  });
}

function renderChatView(forceBottom = false) {
  const chat = activeChat();
  if (!chat) {
    $('#chatView').hidden = true;
    $('#emptyState').hidden = false;
    return;
  }
  $('#emptyState').hidden = true;
  $('#chatView').hidden = false;
  renderChatHeader();
  renderMessages(forceBottom);
}

function openChat(id, opts = {}) {
  const chat = state.chats.find(c => c.id === id);
  if (!chat) return;
  ui.activeChatId = id;
  ui.replyTo = null;
  ui.typingChatId = null;
  chat.unread = 0;
  save();
  closeMessageMenu();
  renderReplyPreview();
  renderChatList();
  renderChatView(true);
  renderChatHeader();
  $('#app').classList.add('chat-open');
  if (opts.focus) $('#messageInput').focus({ preventScroll: true });
  requestAnimationFrame(() => { $('#messages').scrollTop = $('#messages').scrollHeight; });
}

function renderAll() {
  applyTheme();
  renderProfile();
  renderChatList();
  renderStatusList();
  renderCalls();
  renderChatView(true);
}

/* ---------------------------- helpers ---------------------------- */

function toast(message) {
  const el = $('#toast');
  if (!el) return;
  $('#toastText').textContent = message;
  el.hidden = false;
  el.style.animation = 'none';
  void el.offsetHeight;
  el.style.animation = '';
  clearTimeout(ui.toastTimer);
  ui.toastTimer = setTimeout(() => { el.hidden = true; }, 2800);
}

function openModal(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.hidden = false;
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.hidden = true;
}

function playSound(kind) {
  if (!state.sounds) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!ui.audioCtx) ui.audioCtx = new Ctx();
    const ctx = ui.audioCtx;
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    const notes = kind === 'send' ? [[660, 0], [880, 0.075]]
      : kind === 'receive' ? [[784, 0], [523, 0.11]]
        : [[523, 0], [659, 0.12], [784, 0.24]];
    notes.forEach(([freq, delay]) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const vol = kind === 'send' ? 0.035 : 0.05;
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(vol, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 0.22);
    });
  } catch (err) { /* som é opcional */ }
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch (err) { /* ignore */ }
  ta.remove();
}
