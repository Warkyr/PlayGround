'use strict';

/* ------------------------------------------------------------------ *
 *  Configurações, nova conversa, atalhos globais e inicialização.
 * ------------------------------------------------------------------ */

/* --------------------------- settings --------------------------- */

function openSettings() {
  $('#profileName').value = state.profile.name;
  $('#profileAbout').value = state.profile.about;
  setAvatar($('#settingsAvatar'), state.profile.name, state.profile.color);
  updateSettingsUI();
  openModal('settingsModal');
}

function updateSettingsUI() {
  setAvatar($('#settingsAvatar'), state.profile.name, state.profile.color);
  $('#themeSwitch').setAttribute('aria-checked', String(state.theme === 'dark'));
  $('#soundSwitch').setAttribute('aria-checked', String(!!state.sounds));
  $('#previewSwitch').setAttribute('aria-checked', String(!!state.previews));
  $$('#wallpaperOptions .wallpaper-swatch').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.wallpaper === state.wallpaper);
  });
}

function saveProfile() {
  const name = $('#profileName').value.trim() || 'Você';
  const about = $('#profileAbout').value.trim() || 'Disponível';
  state.profile.name = name;
  state.profile.about = about;
  const own = state.statuses.find(s => s.own);
  if (own) { own.name = name; own.color = state.profile.color; }
  save();
  renderProfile();
  renderChatList();
  renderStatusList();
  closeModal('settingsModal');
  toast('Perfil atualizado');
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  updateSettingsUI();
  save();
}

function clearAllChats() {
  confirmAction('Limpar todas as conversas?', 'Todas as mensagens serão apagadas deste dispositivo. Os contatos continuam na lista.', () => {
    state.chats.forEach(chat => { chat.messages = []; chat.unread = 0; });
    ui.replyTo = null;
    save();
    renderChatList();
    renderChatView(true);
    renderReplyPreview();
    toast('Todas as conversas foram limpas');
  });
}

function resetDemo() {
  confirmAction('Restaurar demonstração?', 'Tudo volta ao estado inicial: conversas, status, chamadas e configurações.', () => {
    ui.replyTimers.forEach(timers => timers.forEach(clearTimeout));
    ui.replyTimers.clear();
    clearTimeout(ui.voiceTimer);
    clearTimeout(ui.statusTimer);
    if (ui.recording) clearInterval(ui.recording.timer);
    ui.recording = null;
    ui.voiceTimer = null;
    ui.playingVoiceId = null;
    ui.typingChatId = null;
    ui.replyTo = null;
    ui.statusView = null;
    ui.search = '';
    ui.pinnedOnly = false;
    ui.activeChatId = null;
    if (ui.call) {
      clearTimeout(ui.call.connectTimer);
      clearInterval(ui.call.tick);
      ui.call = null;
    }
    $('#callOverlay').hidden = true;
    $('#statusViewer').hidden = true;
    $('#recordingBar').hidden = true;
    $('#composer').hidden = false;
    $('#searchInput').value = '';
    $('#searchClear').hidden = true;
    $('#app').classList.remove('chat-open');
    state = makeSeed();
    save();
    applyTheme();
    renderProfile();
    renderChatList();
    renderStatusList();
    renderCalls();
    switchTab('chats');
    renderChatView();
    closeModal('settingsModal');
    toast('Demonstração restaurada');
    if (window.innerWidth > 900) {
      const first = sortedChats()[0];
      if (first) openChat(first.id);
    }
  });
}

/* --------------------------- new chat --------------------------- */

function sortedChats() {
  return state.chats.slice().sort((a, b) => {
    if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
    return chatLastTs(b) - chatLastTs(a);
  });
}

function openNewChat() {
  $('#contactSearch').value = '';
  renderContacts();
  openModal('newChatModal');
  setTimeout(() => $('#contactSearch').focus({ preventScroll: true }), 60);
}

function renderContacts() {
  const q = $('#contactSearch').value.trim().toLowerCase();
  const existing = new Set(state.chats.map(c => c.id));
  const contacts = [
    ...state.chats.filter(c => !c.group).map(c => ({
      id: c.id, name: c.name, color: c.color, about: c.about || 'Disponível', existing: true
    })),
    ...state.contacts.filter(c => !existing.has(c.id)).map(c => ({
      id: c.id, name: c.name, color: c.color, about: c.about || 'Disponível', existing: false
    }))
  ].filter(c => !q || c.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const list = $('#contactList');
  if (!contacts.length) {
    list.innerHTML = `<div class="chat-empty">Nenhum contato encontrado.<br>Tente outro nome.</div>`;
    return;
  }
  list.innerHTML = contacts.map(c => `
    <button type="button" class="contact-row" data-contact-id="${esc(c.id)}">
      ${avatarHTML(c.name, c.color, null, 44)}
      <span class="contact-info">
        <strong>${esc(c.name)}</strong>
        <small>${esc(c.about)}</small>
      </span>
      ${c.existing ? '<span class="badge">Conversa</span>' : ''}
    </button>`).join('');
}

function startChatWith(contactId) {
  let chat = state.chats.find(c => c.id === contactId);
  if (!chat) {
    const contact = state.contacts.find(c => c.id === contactId);
    if (!contact) return;
    chat = {
      id: contact.id, name: contact.name, color: contact.color, emoji: null,
      about: contact.about || 'Disponível', online: !!contact.online,
      pinned: false, muted: false, unread: 0, messages: [], createdAt: Date.now()
    };
    state.chats.push(chat);
    save();
  }
  closeModal('newChatModal');
  switchTab('chats');
  openChat(chat.id, { focus: true });
  toast(chat.messages.length ? `Conversa com ${chat.name}` : `Conversa iniciada com ${chat.name}`);
}

/* --------------------------- confirm / info --------------------------- */

function confirmAction(title, text, fn) {
  ui.confirmAction = fn;
  $('#confirmTitle').textContent = title;
  $('#confirmText').textContent = text;
  $('#confirmOk').hidden = false;
  $('#confirmCancel').textContent = 'Cancelar';
  openModal('confirmModal');
}

function showInfo(title, text) {
  ui.confirmAction = null;
  $('#confirmTitle').textContent = title;
  $('#confirmText').textContent = text;
  $('#confirmOk').hidden = true;
  $('#confirmCancel').textContent = 'Fechar';
  openModal('confirmModal');
}

/* --------------------------- global events --------------------------- */

function bindGlobalEvents() {
  $('#profileBtn').addEventListener('click', openSettings);
  $('#newChatBtn').addEventListener('click', openNewChat);

  const mainMenu = $('#mainMenu');
  $('#mainMenuBtn').addEventListener('click', e => {
    e.stopPropagation();
    mainMenu.hidden = !mainMenu.hidden;
    $('#mainMenuBtn').setAttribute('aria-expanded', String(!mainMenu.hidden));
  });
  mainMenu.addEventListener('click', e => {
    const item = e.target.closest('[data-menu]');
    if (!item) return;
    mainMenu.hidden = true;
    $('#mainMenuBtn').setAttribute('aria-expanded', 'false');
    const action = item.dataset.menu;
    if (action === 'settings') openSettings();
    else if (action === 'theme') { toggleTheme(); toast(state.theme === 'dark' ? 'Modo escuro ativado' : 'Modo claro ativado'); }
    else if (action === 'pinned') {
      ui.pinnedOnly = !ui.pinnedOnly;
      switchTab('chats');
      renderChatList();
      toast(ui.pinnedOnly ? 'Mostrando conversas fixadas' : 'Mostrando todas as conversas');
    } else if (action === 'clear') {
      clearAllChats();
    } else if (action === 'about') {
      showInfo('WhatsApp Web — demo', 'Um clone leve feito com HTML, CSS e JavaScript puro.\n\nMensagens, fotos e preferências ficam salvas apenas neste navegador. Não afiliado ao WhatsApp ou à Meta. v1.0');
    }
  });

  $$('.tab').forEach(btn => btn.addEventListener('click', () => switchTab(btn.dataset.tab)));

  const search = $('#searchInput');
  search.addEventListener('input', () => {
    ui.search = search.value;
    $('#searchClear').hidden = !search.value;
    renderChatList();
  });
  $('#searchClear').addEventListener('click', () => {
    search.value = '';
    ui.search = '';
    $('#searchClear').hidden = true;
    renderChatList();
    search.focus();
  });

  $('#chatsPanel').addEventListener('click', e => {
    if (e.target.closest('[data-clear-pin]')) {
      ui.pinnedOnly = false;
      renderChatList();
      return;
    }
    const item = e.target.closest('.chat-item');
    if (item) openChat(item.dataset.chatId);
  });
  $('#chatsPanel').addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const item = e.target.closest('.chat-item');
    if (item) { e.preventDefault(); openChat(item.dataset.chatId); }
  });

  $('#statusPanel').addEventListener('click', e => {
    if (e.target.closest('[data-add-status]')) {
      e.stopPropagation();
      openStatusComposer();
      return;
    }
    const own = e.target.closest('[data-own-status]');
    if (own) {
      const status = state.statuses.find(s => s.own);
      if (status && status.items.length) openStatusViewer(status.id, 0);
      else openStatusComposer();
      return;
    }
    const row = e.target.closest('[data-status-id]');
    if (row) openStatusViewer(row.dataset.statusId, 0);
  });
  $('#statusPanel').addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const target = e.target.closest('[data-own-status], [data-status-id]');
    if (!target) return;
    e.preventDefault();
    if (target.dataset.statusId) openStatusViewer(target.dataset.statusId, 0);
    else {
      const status = state.statuses.find(s => s.own);
      if (status && status.items.length) openStatusViewer(status.id, 0);
      else openStatusComposer();
    }
  });

  $('#callsPanel').addEventListener('click', e => {
    const btn = e.target.closest('[data-call-id]');
    if (!btn) return;
    const call = state.calls.find(c => c.id === btn.dataset.callId);
    if (!call) return;
    startCall({ name: call.name, color: call.color, emoji: call.emoji, video: call.video, chatId: call.chatId });
  });

  $$('.overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) overlay.hidden = true;
    });
  });
  $$('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  /* settings */
  $('#themeSwitch').addEventListener('click', toggleTheme);
  $('#soundSwitch').addEventListener('click', () => {
    state.sounds = !state.sounds;
    $('#soundSwitch').setAttribute('aria-checked', String(state.sounds));
    save();
    if (state.sounds) playSound('receive');
  });
  $('#previewSwitch').addEventListener('click', () => {
    state.previews = !state.previews;
    $('#previewSwitch').setAttribute('aria-checked', String(state.previews));
    save();
    renderChatList();
  });
  $('#wallpaperOptions').addEventListener('click', e => {
    const btn = e.target.closest('[data-wallpaper]');
    if (!btn) return;
    state.wallpaper = btn.dataset.wallpaper;
    applyTheme();
    updateSettingsUI();
    save();
  });
  $('#settingsAvatar').addEventListener('click', () => {
    state.profile.color = (state.profile.color + 1) % PALETTES.length;
    setAvatar($('#settingsAvatar'), state.profile.name, state.profile.color);
    save();
  });
  $('#saveProfileBtn').addEventListener('click', saveProfile);
  $('#profileName').addEventListener('keydown', e => { if (e.key === 'Enter') saveProfile(); });
  $('#profileAbout').addEventListener('keydown', e => { if (e.key === 'Enter') saveProfile(); });
  $('#clearAllBtn').addEventListener('click', clearAllChats);
  $('#resetBtn').addEventListener('click', resetDemo);

  /* new chat */
  $('#contactSearch').addEventListener('input', renderContacts);
  $('#contactList').addEventListener('click', e => {
    const row = e.target.closest('[data-contact-id]');
    if (row) startChatWith(row.dataset.contactId);
  });

  /* status composer */
  $('#statusText').addEventListener('input', updateStatusPreview);
  $('#statusGrads').addEventListener('click', e => {
    const btn = e.target.closest('[data-grad]');
    if (!btn) return;
    ui.statusGrad = Number(btn.dataset.grad);
    updateStatusGrads();
    updateStatusPreview();
  });
  $('#statusEmojiRow').addEventListener('click', e => {
    const btn = e.target.closest('[data-status-emoji]');
    if (!btn) return;
    ui.statusEmoji = btn.dataset.statusEmoji;
    updateStatusPreview();
  });
  $('#publishStatusBtn').addEventListener('click', () => {
    const text = $('#statusText').value.trim();
    if (!text) { toast('Escreva algo para publicar ✍️'); return; }
    let own = state.statuses.find(s => s.own);
    if (!own) {
      own = { id: 'me', own: true, name: state.profile.name, color: state.profile.color, items: [], viewed: true };
      state.statuses.unshift(own);
    }
    own.items.push({ text, emoji: ui.statusEmoji, grad: ui.statusGrad, ts: Date.now() });
    own.viewed = true;
    save();
    closeModal('statusComposerModal');
    renderStatusList();
    switchTab('status');
    toast('Status publicado');
  });

  /* status viewer */
  $('#storyClose').addEventListener('click', closeStatusViewer);
  $('#storyPrev').addEventListener('click', () => advanceStatus(-1));
  $('#storyNext').addEventListener('click', () => advanceStatus(1));
  $('#storyHeart').addEventListener('click', () => toast('Você reagiu ❤️'));
  $('#storyReply').addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); sendStatusReply(); }
  });

  /* calls */
  $('#callEnd').addEventListener('click', endCall);
  $('#callMute').addEventListener('click', () => {
    if (!ui.call) return;
    ui.call.muted = !ui.call.muted;
    $('#callMute').classList.toggle('active', ui.call.muted);
    $('#callMute').setAttribute('aria-pressed', String(ui.call.muted));
  });
  $('#callVideo').addEventListener('click', () => {
    if (!ui.call) return;
    ui.call.videoOn = !ui.call.videoOn;
    $('#callVideo').classList.toggle('active', ui.call.videoOn);
    $('#callVideo').setAttribute('aria-pressed', String(ui.call.videoOn));
  });
  $('#callSpeaker').addEventListener('click', () => {
    if (!ui.call) return;
    ui.call.speaker = !ui.call.speaker;
    $('#callSpeaker').classList.toggle('active', ui.call.speaker);
    $('#callSpeaker').setAttribute('aria-pressed', String(ui.call.speaker));
  });

  /* composer extras */
  $('#emojiBtn').addEventListener('click', e => { e.stopPropagation(); toggleEmojiPanel(); });
  $('#attachBtn').addEventListener('click', e => { e.stopPropagation(); toggleAttachMenu(); });
  $('#emojiGrid').addEventListener('click', e => {
    const btn = e.target.closest('[data-emoji]');
    if (btn) insertEmoji(btn.dataset.emoji);
  });
  $('#attachMenu').addEventListener('click', e => {
    const btn = e.target.closest('[data-attach]');
    if (!btn) return;
    closeAttachMenu();
    if (btn.dataset.attach === 'photo') $('#photoInput').click();
    else if (btn.dataset.attach === 'doc') $('#docInput').click();
    else if (btn.dataset.attach === 'location') {
      pushOutgoing({ type: 'location', text: '' });
      toast('Localização enviada');
    }
  });
  $('#photoInput').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    handlePhotoFile(file);
    e.target.value = '';
  });
  $('#docInput').addEventListener('change', e => {
    const file = e.target.files && e.target.files[0];
    handleDocFile(file);
    e.target.value = '';
  });

  /* recording */
  $('#cancelRecording').addEventListener('click', cancelRecording);
  $('#finishRecording').addEventListener('click', finishRecording);

  /* confirm */
  $('#confirmCancel').addEventListener('click', () => {
    ui.confirmAction = null;
    closeModal('confirmModal');
  });
  $('#confirmOk').addEventListener('click', () => {
    const fn = ui.confirmAction;
    ui.confirmAction = null;
    closeModal('confirmModal');
    if (fn) fn();
  });

  /* close popovers on outside click */
  document.addEventListener('click', e => {
    if (!mainMenu.hidden && !e.target.closest('#mainMenu') && !e.target.closest('#mainMenuBtn')) {
      mainMenu.hidden = true;
      $('#mainMenuBtn').setAttribute('aria-expanded', 'false');
    }
    const chatMenu = $('#chatMenu');
    if (chatMenu && !chatMenu.hidden && !e.target.closest('#chatMenu') && !e.target.closest('#chatMenuBtn')) {
      chatMenu.hidden = true;
      $('#chatMenuBtn').setAttribute('aria-expanded', 'false');
    }
    if (!$('#emojiPanel').hidden && !e.target.closest('#emojiPanel') && !e.target.closest('#emojiBtn')) closeEmojiPanel();
    if (!$('#attachMenu').hidden && !e.target.closest('#attachMenu') && !e.target.closest('#attachBtn')) closeAttachMenu();
  });

  /* keyboard */
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!$('#statusViewer').hidden) { closeStatusViewer(); return; }
      if (!$('#callOverlay').hidden) { endCall(); return; }
      if (!$('#msgMenu').hidden) { closeMessageMenu(); return; }
      const overlay = $$('.overlay').find(o => !o.hidden);
      if (overlay) { overlay.hidden = true; return; }
      if (!mainMenu.hidden) { mainMenu.hidden = true; return; }
      const chatMenu = $('#chatMenu');
      if (chatMenu && !chatMenu.hidden) { chatMenu.hidden = true; return; }
      closeEmojiPanel();
      closeAttachMenu();
      return;
    }
    if (!$('#statusViewer').hidden) {
      if (e.key === 'ArrowRight') { e.preventDefault(); advanceStatus(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); advanceStatus(-1); }
    }
  });
}

/* --------------------------- boot --------------------------- */

function init() {
  buildEmojiGrid();
  buildStatusComposer();
  bindChatEvents();
  bindGlobalEvents();
  applyTheme();
  renderProfile();
  renderChatList();
  renderStatusList();
  renderCalls();
  renderChatView();
  updateSendButton();
  $('#app').classList.remove('chat-open');

  if (window.innerWidth > 900) {
    const first = sortedChats()[0];
    if (first) openChat(first.id);
  }

  setInterval(() => {
    if (document.hidden) return;
    if (ui.tab === 'chats') renderChatList();
    else if (ui.tab === 'status') renderStatusList();
    else renderCalls();
  }, 60000);
}

document.addEventListener('DOMContentLoaded', init);
