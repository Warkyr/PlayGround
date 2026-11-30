'use strict';

/* ------------------------------------------------------------------ *
 *  Status, chamadas, anexos, emojis e gravação de voz.
 * ------------------------------------------------------------------ */

/* ------------------------------ status ------------------------------ */

function latestStatusTs(status) {
  return status.items.reduce((max, item) => Math.max(max, item.ts || 0), 0);
}

function renderStatusList() {
  const panel = $('#statusPanel');
  if (!panel) return;
  const own = state.statuses.find(s => s.own);
  const others = state.statuses
    .filter(s => !s.own && s.items.length)
    .sort((a, b) => latestStatusTs(b) - latestStatusTs(a));

  const ownLast = own && own.items.length ? own.items[own.items.length - 1] : null;
  let html = `
    <div class="status-own" data-own-status role="button" tabindex="0" aria-label="Meu status">
      <span class="status-ring${own && own.items.length ? '' : ' empty'}">
        ${avatarHTML(own ? own.name : state.profile.name, own ? own.color : state.profile.color, null, 49)}
        <span class="status-plus"><svg class="icon"><use href="#i-plus"/></svg></span>
      </span>
      <div class="status-own-info">
        <strong>Meu status</strong>
        <small>${ownLast ? `${own.items.length} atualiza${own.items.length > 1 ? 'ções' : 'ção'} • ${statusAgo(ownLast.ts)}` : 'Toque para adicionar'}</small>
      </div>
      <button class="icon-btn status-add-btn" data-add-status aria-label="Adicionar status">
        <svg class="icon"><use href="#i-plus"/></svg>
      </button>
    </div>`;

  if (others.length) {
    html += `<div class="list-label">Atualizações recentes</div>`;
    html += others.map(s => {
      const last = s.items[s.items.length - 1];
      return `<div class="status-row" data-status-id="${esc(s.id)}" role="button" tabindex="0" aria-label="Status de ${esc(s.name)}">
        <span class="status-ring ${s.viewed ? 'viewed' : ''}">${avatarHTML(s.name, s.color, s.emoji, 49)}</span>
        <div class="status-row-info">
          <strong>${esc(s.name)}</strong>
          <small>${s.items.length} atualiza${s.items.length > 1 ? 'ções' : 'ção'} • ${statusAgo(last.ts)}</small>
        </div>
      </div>`;
    }).join('');
  } else {
    html += `<div class="chat-empty">Nenhuma atualização recente.<br>Que tal publicar um status? ✨</div>`;
  }
  panel.innerHTML = html;
}

function openStatusComposer() {
  ui.statusGrad = 0;
  ui.statusEmoji = '✨';
  $('#statusText').value = '';
  updateStatusPreview();
  updateStatusGrads();
  openModal('statusComposerModal');
  setTimeout(() => $('#statusText').focus({ preventScroll: true }), 60);
}

function updateStatusPreview() {
  const text = $('#statusText').value.trim();
  const preview = $('#statusPreview');
  preview.className = `status-preview ${GRADS[ui.statusGrad].cls}`;
  $('.status-preview-emoji').textContent = ui.statusEmoji;
  $('#statusPreviewText').textContent = text || 'Escreva algo para seus contatos…';
}

function updateStatusGrads() {
  $$('#statusGrads .grad-swatch').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.grad) === ui.statusGrad);
  });
}

function buildStatusComposer() {
  $('#statusGrads').innerHTML = GRADS.map((g, i) =>
    `<button type="button" class="grad-swatch ${g.cls}" data-grad="${i}" title="${g.label}" aria-label="${g.label}"></button>`
  ).join('');
  const emojis = ['✨', '☀️', '🌙', '🎉', '❤️', '💪', '🙏', '🍝', '🎮', '🌻', '📸', '☕', '🔥', '🌊'];
  $('#statusEmojiRow').innerHTML = emojis.map(e =>
    `<button type="button" data-status-emoji="${e}" aria-label="Emoji ${e}">${e}</button>`
  ).join('');
}

function openStatusViewer(id, index = 0) {
  const status = state.statuses.find(s => s.id === id);
  if (!status || !status.items.length) return;
  ui.statusView = { id, index };
  if (!status.own) {
    status.viewed = true;
    save();
    renderStatusList();
  }
  renderStatusViewer();
  $('#statusViewer').hidden = false;
}

function renderStatusViewer() {
  if (!ui.statusView) return;
  const status = state.statuses.find(s => s.id === ui.statusView.id);
  if (!status) { closeStatusViewer(); return; }
  const index = ui.statusView.index;
  const item = status.items[index];
  if (!item) { closeStatusViewer(); return; }

  $('#storyProgress').innerHTML = status.items.map((_, i) =>
    `<span class="story-bar ${i < index ? 'done' : ''} ${i === index ? 'active' : ''}"><i></i></span>`
  ).join('');
  setAvatar($('#storyAvatar'), status.name, status.color, status.emoji);
  $('#storyName').textContent = status.own ? 'Meu status' : status.name;
  $('#storyTime').textContent = statusAgo(item.ts);
  const content = $('#storyContent');
  content.className = `story-content ${GRADS[item.grad || 0].cls}`;
  content.innerHTML = `<span class="story-emoji">${esc(item.emoji || '✨')}</span><p class="story-text">${esc(item.text)}</p>`;
  $('.story-foot').style.display = status.own ? 'none' : 'flex';
  $('#storyReply').value = '';

  clearTimeout(ui.statusTimer);
  ui.statusTimer = setTimeout(() => advanceStatus(1), 5000);
}

function advanceStatus(dir) {
  if (!ui.statusView) return;
  const status = state.statuses.find(s => s.id === ui.statusView.id);
  if (!status) { closeStatusViewer(); return; }
  const next = ui.statusView.index + dir;
  if (next >= status.items.length) { closeStatusViewer(); return; }
  ui.statusView.index = Math.max(0, next);
  renderStatusViewer();
}

function closeStatusViewer() {
  clearTimeout(ui.statusTimer);
  ui.statusTimer = null;
  ui.statusView = null;
  $('#statusViewer').hidden = true;
}

function sendStatusReply() {
  if (!ui.statusView) return;
  const status = state.statuses.find(s => s.id === ui.statusView.id);
  if (!status || status.own) return;
  const input = $('#storyReply');
  const text = input.value.trim();
  if (!text) return;

  let chat = state.chats.find(c => c.id === status.id);
  if (!chat) {
    chat = {
      id: status.id, name: status.name, color: status.color, emoji: status.emoji,
      about: 'Disponível', online: false, pinned: false, muted: false, unread: 0,
      messages: [], createdAt: Date.now()
    };
    state.chats.push(chat);
  }
  const msg = { id: uid(), type: 'text', text, ts: Date.now(), out: true, status: 'sent' };
  chat.messages.push(msg);
  chat.unread = 0;
  save();
  closeStatusViewer();
  if (ui.activeChatId === chat.id) { renderMessages(true); renderChatHeader(); }
  renderChatList();
  playSound('send');
  scheduleTicks(chat, msg);
  scheduleReply(chat, msg);
  toast(`Resposta enviada para ${status.name}`);
}

/* ------------------------------ calls ------------------------------ */

function callDirection(type) {
  if (type === 'missed') return { arrow: '↙', label: 'Perdida', cls: 'missed' };
  if (type === 'in') return { arrow: '↙', label: 'Recebida', cls: '' };
  return { arrow: '↗', label: 'Efetuada', cls: '' };
}

function renderCalls() {
  const panel = $('#callsPanel');
  if (!panel) return;
  const calls = state.calls.slice().sort((a, b) => b.ts - a.ts);
  if (!calls.length) {
    panel.innerHTML = `<div class="call-empty"><svg class="icon"><use href="#i-phone"/></svg><div>Nenhuma chamada recente.<br>Comece uma conversa por voz ou vídeo.</div></div>`;
    return;
  }
  panel.innerHTML = `<div class="list-label">Recentes</div>` + calls.map(c => {
    const dir = callDirection(c.type);
    const kind = c.type === 'missed' ? 'Chamada perdida' : (c.video ? 'Chamada de vídeo' : 'Chamada de voz');
    return `<div class="call-row">
      ${avatarHTML(c.name, c.color, c.emoji, 49)}
      <div class="call-info">
        <strong>${esc(c.name)}</strong>
        <small class="${dir.cls}"><span aria-hidden="true">${dir.arrow}</span> ${kind} • ${formatCallWhen(c.ts)}</small>
      </div>
      <div class="call-actions">
        <button class="icon-btn" data-call-id="${esc(c.id)}" aria-label="Ligar para ${esc(c.name)}" title="Ligar">
          <svg class="icon"><use href="#i-${c.video ? 'video' : 'phone'}"/></svg>
        </button>
      </div>
    </div>`;
  }).join('');
}

function startCall({ name, color, emoji, video, chatId }) {
  if (ui.call) endCall();
  ui.call = {
    name, color, emoji, chatId, videoOn: !!video,
    startedAt: Date.now(), connected: false, seconds: 0,
    muted: false, speaker: false, connectTimer: null, tick: null
  };
  setAvatar($('#callAvatar'), name, color, emoji);
  $('#callName').textContent = name;
  $('#callKind').textContent = video ? 'Chamada de vídeo' : 'Chamada de voz';
  $('#callStatus').textContent = 'Chamando…';
  $('#callMute').classList.remove('active');
  $('#callVideo').classList.toggle('active', !!video);
  $('#callSpeaker').classList.remove('active');
  $('#callMute').setAttribute('aria-pressed', 'false');
  $('#callVideo').setAttribute('aria-pressed', String(!!video));
  $('#callSpeaker').setAttribute('aria-pressed', 'false');
  $('#callOverlay').hidden = false;

  ui.call.connectTimer = setTimeout(() => {
    if (!ui.call) return;
    ui.call.connected = true;
    $('#callStatus').textContent = '00:00';
    playSound('call');
    ui.call.tick = setInterval(() => {
      if (!ui.call) return;
      ui.call.seconds += 1;
      $('#callStatus').textContent = formatDuration(ui.call.seconds);
    }, 1000);
  }, 2400);
}

function endCall() {
  const call = ui.call;
  if (!call) return;
  clearTimeout(call.connectTimer);
  clearInterval(call.tick);
  ui.call = null;
  $('#callOverlay').hidden = true;
  if (call.connected) {
    const duration = Math.max(1, call.seconds);
    state.calls.unshift({
      id: uid(), chatId: call.chatId, name: call.name, color: call.color, emoji: call.emoji,
      type: 'out', video: call.videoOn, ts: Date.now(), duration
    });
    save();
    renderCalls();
    toast(`Chamada encerrada • ${formatDuration(duration)}`);
  } else {
    toast('Chamada cancelada');
  }
}

/* --------------------------- attachments --------------------------- */

function closeEmojiPanel() {
  const panel = $('#emojiPanel');
  if (panel) panel.hidden = true;
}
function closeAttachMenu() {
  const menu = $('#attachMenu');
  if (menu) menu.hidden = true;
}

function toggleEmojiPanel() {
  const panel = $('#emojiPanel');
  closeAttachMenu();
  panel.hidden = !panel.hidden;
}

function toggleAttachMenu() {
  const menu = $('#attachMenu');
  closeEmojiPanel();
  menu.hidden = !menu.hidden;
}

function buildEmojiGrid() {
  $('#emojiGrid').innerHTML = EMOJIS.map(e =>
    `<button type="button" data-emoji="${e}" aria-label="Inserir ${e}">${e}</button>`
  ).join('');
}

function insertEmoji(emoji) {
  const input = $('#messageInput');
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? start;
  input.setRangeText(emoji, start, end, 'end');
  input.focus({ preventScroll: true });
  updateSendButton();
  autoGrow();
}

function compressImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) { reject(new Error('type')); return; }
    if (file.size > 12 * 1024 * 1024) { reject(new Error('size')); return; }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image'));
      img.onload = () => {
        const max = 900;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handlePhotoFile(file) {
  if (!file) return;
  try {
    const src = await compressImage(file);
    pushOutgoing({ type: 'image', src, text: '' });
  } catch (err) {
    toast(err.message === 'size' ? 'Imagem muito grande (máx. 12 MB).' : 'Não foi possível abrir essa imagem.');
  }
}

function handleDocFile(file) {
  if (!file) return;
  pushOutgoing({ type: 'doc', name: file.name || 'Documento', size: formatBytes(file.size) });
}

/* --------------------------- recording --------------------------- */

function startRecording() {
  if (!activeChat() || ui.recording) return;
  closeEmojiPanel();
  closeAttachMenu();
  ui.recording = {
    startedAt: Date.now(),
    timer: setInterval(() => {
      const secs = Math.floor((Date.now() - ui.recording.startedAt) / 1000);
      $('#recTime').textContent = formatDuration(secs);
    }, 250)
  };
  $('#recTime').textContent = '0:00';
  $('#recordingBar').hidden = false;
  $('#composer').hidden = true;
  $('#messageInput').blur();
}

function cancelRecording() {
  if (!ui.recording) return;
  clearInterval(ui.recording.timer);
  ui.recording = null;
  $('#recordingBar').hidden = true;
  $('#composer').hidden = false;
}

function finishRecording() {
  if (!ui.recording) return;
  const duration = Math.max(1, Math.round((Date.now() - ui.recording.startedAt) / 1000));
  clearInterval(ui.recording.timer);
  ui.recording = null;
  $('#recordingBar').hidden = true;
  $('#composer').hidden = false;
  pushOutgoing({ type: 'voice', duration, text: '' });
}
