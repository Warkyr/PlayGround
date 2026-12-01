'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const state = {
    me: null,
    friends: [],
    requests: { incoming: [], outgoing: [] },
    activeId: null,
    messages: new Map(),
    loadingChat: null,
    connected: false,
    connectionState: 'connecting',
    tab: 'chats',
    search: '',
    typing: false,
    typingTimer: null,
    events: null,
    eventRetry: null,
    friendSearchTimer: null,
    friendSearchSeq: 0,
    chatSeq: 0,
    userResults: [],
    activeMenu: null,
    confirmAction: null,
    audio: null,
    unseenCount: 0,
    initialised: false,
  };

  const els = {
    authView: $('#authView'),
    app: $('#app'),
    loginForm: $('#loginForm'),
    registerForm: $('#registerForm'),
    loginError: $('#loginError'),
    registerError: $('#registerError'),
    profileBtn: $('#profileBtn'),
    addFriendBtn: $('#addFriendBtn'),
    mainMenuBtn: $('#mainMenuBtn'),
    mainMenu: $('#mainMenu'),
    themeLabel: $('#themeLabel'),
    chatTabBadge: $('#chatTabBadge'),
    friendTabBadge: $('#friendTabBadge'),
    searchInput: $('#searchInput'),
    searchClear: $('#searchClear'),
    chatsPanel: $('#chatsPanel'),
    friendsPanel: $('#friendsPanel'),
    listScroll: $('#listScroll'),
    emptyState: $('#emptyState'),
    emptyAddFriend: $('#emptyAddFriend'),
    chatView: $('#chatView'),
    chatBackBtn: $('#chatBackBtn'),
    chatPerson: $('#chatPerson'),
    chatAvatar: $('#chatAvatar'),
    chatName: $('#chatName'),
    chatStatus: $('#chatStatus'),
    chatInfoBtn: $('#chatInfoBtn'),
    messages: $('#messages'),
    messagesInner: $('#messagesInner'),
    jumpBtn: $('#jumpBtn'),
    jumpBadge: $('#jumpBadge'),
    typingLine: $('#typingLine'),
    typingText: $('#typingText'),
    emojiBtn: $('#emojiBtn'),
    emojiPanel: $('#emojiPanel'),
    messageInput: $('#messageInput'),
    sendBtn: $('#sendBtn'),
    connDot: $('#connDot'),
    connText: $('#connText'),
    friendModal: $('#friendModal'),
    friendSearch: $('#friendSearch'),
    friendSearchSpinner: $('#friendSearchSpinner'),
    friendResults: $('#friendResults'),
    requestSection: $('#requestSection'),
    requestList: $('#requestList'),
    requestCount: $('#requestCount'),
    friendListSection: $('#friendListSection'),
    friendList: $('#friendList'),
    friendCount: $('#friendCount'),
    profileModal: $('#profileModal'),
    profileForm: $('#profileForm'),
    profileAvatar: $('#profileAvatar'),
    profileNamePreview: $('#profileNamePreview'),
    profileUsername: $('#profileUsername'),
    profileUsernameInput: $('#profileUsernameInput'),
    profileError: $('#profileError'),
    profileSave: $('#profileSave'),
    contactModal: $('#contactModal'),
    contactTitle: $('#contactTitle'),
    contactBody: $('#contactBody'),
    confirmModal: $('#confirmModal'),
    confirmTitle: $('#confirmTitle'),
    confirmText: $('#confirmText'),
    confirmOk: $('#confirmOk'),
    confirmCancel: $('#confirmCancel'),
    msgMenu: $('#msgMenu'),
    toast: $('#toast'),
    toastText: $('#toastText'),
  };

  const EMOJIS = [
    '😀', '😄', '😁', '😊', '🙂', '😉', '😍', '🥰',
    '😘', '😜', '🤪', '🤗', '🤔', '🤭', '😅', '😂',
    '🥲', '😭', '😱', '😴', '🤤', '😎', '🥳', '🤩',
    '👍', '👎', '👏', '🙌', '🙏', '💪', '🤝', '👋',
    '❤️', '💚', '💙', '💛', '💜', '🧡', '💔', '💯',
    '🔥', '✨', '🎉', '🎂', '🎁', '☕', '🍕', '🍫',
    '⚽', '🎮', '🎵', '🎧', '📷', '🌻', '🌙', '☀️',
    '🐶', '🐱', '🦄', '🌈', '🚀', '💡', '✅', '👀',
  ];

  // -----------------------------------------------------------------------
  // Utilities
  // -----------------------------------------------------------------------

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initials(name) {
    const parts = String(name || '?').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }

  function avatarHTML(user, size = 49, online = false, extra = '') {
    const color = user?.color || '#00a884';
    return `<span class="avatar-slot ${online ? 'online' : ''}">
      <span class="avatar avatar-${size} ${extra}" style="--av-color:${escapeHtml(color)}">${escapeHtml(initials(user?.name))}</span>
      <span class="presence"></span>
    </span>`;
  }

  function sameDay(a, b) {
    const first = new Date(a);
    const second = new Date(b);
    return first.getFullYear() === second.getFullYear() && first.getMonth() === second.getMonth() && first.getDate() === second.getDate();
  }

  function dayKey(ts) {
    const date = new Date(ts);
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
  }

  function startOfToday() {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    return date.getTime();
  }

  function fmtTime(ts) {
    if (!ts) return '';
    return new Date(ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }

  function fmtListTime(ts) {
    if (!ts) return '';
    const today = startOfToday();
    if (ts >= today) return fmtTime(ts);
    if (ts >= today - 86400000) return 'Ontem';
    if (ts >= today - 6 * 86400000) {
      return new Date(ts).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    }
    return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' });
  }

  function dateLabel(ts) {
    const today = startOfToday();
    if (ts >= today) return 'Hoje';
    if (ts >= today - 86400000) return 'Ontem';
    if (ts >= today - 6 * 86400000) {
      return new Date(ts).toLocaleDateString('pt-BR', { weekday: 'long' });
    }
    return new Date(ts).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function lastSeenLabel(friend) {
    if (!friend) return '';
    if (friend.online) return 'online';
    if (!friend.lastSeen) return 'offline';
    const date = new Date(friend.lastSeen);
    const time = fmtTime(friend.lastSeen);
    const today = startOfToday();
    if (friend.lastSeen >= today) return `visto por último hoje às ${time}`;
    if (friend.lastSeen >= today - 86400000) return `visto por último ontem às ${time}`;
    return `visto por último em ${date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`;
  }

  function previewText(message) {
    if (!message) return '';
    if (message.deleted) return 'Mensagem apagada';
    return String(message.text || '').replace(/\s+/g, ' ').trim();
  }

  function totalUnread() {
    return state.friends.reduce((sum, friend) => sum + (friend.unread || 0), 0);
  }

  function activeFriend() {
    return state.friends.find(friend => friend.id === state.activeId) || null;
  }

  function findFriend(id) {
    return state.friends.find(friend => friend.id === id) || null;
  }

  function sortFriends(list = state.friends) {
    return [...list].sort((a, b) => {
      const aTs = a.lastMessage?.ts || 0;
      const bTs = b.lastMessage?.ts || 0;
      if (aTs !== bTs) return bTs - aTs;
      return a.name.localeCompare(b.name, 'pt-BR');
    });
  }

  function filteredFriends() {
    const q = state.search.trim().toLocaleLowerCase('pt-BR');
    if (!q) return sortFriends();
    return sortFriends().filter(friend =>
      friend.name.toLocaleLowerCase('pt-BR').includes(q) ||
      friend.username.includes(q) ||
      previewText(friend.lastMessage).toLocaleLowerCase('pt-BR').includes(q)
    );
  }

  function tickIcon(read) {
    return `<svg class="icon ${read ? 'read' : ''}"><use href="#i-${read ? 'checks' : 'check'}"/></svg>`;
  }

  function applyBootstrap(data) {
    state.me = data.me;
    state.friends = data.friends.map(friend => ({ ...friend }));
    state.requests = data.requests;
  }

  function renderSidebarIdentity() {
    if (!state.me) return;
    els.profileBtn.innerHTML = escapeHtml(initials(state.me.name));
    els.profileBtn.style.setProperty('--av-color', state.me.color || '#00a884');
    els.profileBtn.title = `${state.me.name} (@${state.me.username})`;
  }

  function updateBadges() {
    const unread = totalUnread();
    const incoming = state.requests.incoming.length;
    if (els.chatTabBadge) {
      els.chatTabBadge.hidden = unread === 0;
      els.chatTabBadge.textContent = unread > 99 ? '99+' : String(unread);
    }
    if (els.friendTabBadge) {
      els.friendTabBadge.hidden = incoming === 0;
      els.friendTabBadge.textContent = incoming > 9 ? '9+' : String(incoming);
    }
    const title = unread ? `(${unread > 99 ? '99+' : unread}) Zap` : 'Zap';
    if (document.title !== title) document.title = title;
  }

  function updateConnection(stateName) {
    state.connectionState = stateName;
    state.connected = stateName === 'online';
    els.connDot.classList.toggle('online', stateName === 'online');
    els.connDot.classList.toggle('offline', stateName === 'offline');
    els.connText.textContent = stateName === 'online'
      ? 'Conectado em tempo real'
      : stateName === 'offline'
        ? 'Sem conexão — tentando de novo'
        : 'Conectando…';
    const brand = $('#brandStatusText');
    if (brand) brand.textContent = stateName === 'online' ? 'online' : stateName === 'offline' ? 'reconectando' : 'conectando';
  }

  // -----------------------------------------------------------------------
  // Toasts, confirm and modals
  // -----------------------------------------------------------------------

  let toastTimer = null;

  function showToast(message, type = 'ok', duration = 3200) {
    if (!els.toast) return;
    els.toast.hidden = false;
    els.toast.classList.toggle('error', type === 'error');
    els.toastText.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, duration);
  }

  function openModal(element) {
    closeDropdowns();
    element.hidden = false;
    const focusable = element.querySelector('input:not([readonly]), button');
    setTimeout(() => focusable?.focus({ preventScroll: true }), 60);
  }

  function closeModal(element) {
    element.hidden = true;
  }

  $$('.overlay').forEach(overlay => {
    overlay.addEventListener('click', event => {
      if (event.target === overlay && overlay.id !== 'confirmModal') closeModal(overlay);
    });
  });

  function openConfirm(title, text, onConfirm) {
    els.confirmTitle.textContent = title;
    els.confirmText.textContent = text;
    state.confirmAction = onConfirm;
    openModal(els.confirmModal);
  }

  els.confirmCancel.addEventListener('click', () => {
    state.confirmAction = null;
    closeModal(els.confirmModal);
  });
  els.confirmOk.addEventListener('click', () => {
    const action = state.confirmAction;
    state.confirmAction = null;
    closeModal(els.confirmModal);
    action?.();
  });

  function closeDropdowns() {
    els.mainMenu.hidden = true;
    els.mainMenuBtn.setAttribute('aria-expanded', 'false');
    els.msgMenu.hidden = true;
    els.emojiPanel.hidden = true;
    els.emojiBtn.setAttribute('aria-expanded', 'false');
  }

  // -----------------------------------------------------------------------
  // Authentication
  // -----------------------------------------------------------------------

  function showAuth(message) {
    els.authView.hidden = false;
    els.app.hidden = true;
    document.title = 'Zap — entre na sua conta';
    if (message) {
      els.loginError.hidden = false;
      els.loginError.textContent = message;
    }
  }

  function setAuthTab(tab) {
    $$('.auth-tab').forEach(button => {
      const active = button.dataset.authTab === tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    els.loginForm.hidden = tab !== 'login';
    els.registerForm.hidden = tab !== 'register';
    const form = tab === 'login' ? els.loginForm : els.registerForm;
    setTimeout(() => form.querySelector('input')?.focus(), 40);
  }

  $$('.auth-tab').forEach(button => button.addEventListener('click', () => setAuthTab(button.dataset.authTab)));
  $$('[data-auth-goto]').forEach(button => button.addEventListener('click', () => setAuthTab(button.dataset.authGoto)));

  $$('[data-toggle-pass]').forEach(button => {
    button.addEventListener('click', () => {
      const input = button.closest('.field-box').querySelector('input');
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.innerHTML = `<svg class="icon"><use href="#i-${show ? 'eye-off' : 'eye'}"/></svg>`;
      button.setAttribute('aria-label', show ? 'Ocultar senha' : 'Mostrar senha');
    });
  });

  async function submitAuth(form, endpoint, errorEl) {
    errorEl.hidden = true;
    const button = form.querySelector('button[type="submit"]');
    const spinner = button.querySelector('.btn-spinner');
    const text = button.querySelector('span');
    button.disabled = true;
    if (spinner) spinner.hidden = false;
    if (text) text.style.opacity = '.6';
    const payload = Object.fromEntries(new FormData(form).entries());
    if (payload.username) payload.username = payload.username.replace(/^@+/, '').trim();
    try {
      const response = await api(endpoint, { method: 'POST', body: payload });
      await startApp(response);
      form.reset();
    } catch (error) {
      errorEl.hidden = false;
      errorEl.textContent = error.message || 'Não foi possível continuar.';
    } finally {
      button.disabled = false;
      if (spinner) spinner.hidden = true;
      if (text) text.style.opacity = '';
    }
  }

  els.loginForm.addEventListener('submit', event => {
    event.preventDefault();
    submitAuth(els.loginForm, '/api/login', els.loginError);
  });
  els.registerForm.addEventListener('submit', event => {
    event.preventDefault();
    submitAuth(els.registerForm, '/api/register', els.registerError);
  });

  // -----------------------------------------------------------------------
  // API helper
  // -----------------------------------------------------------------------

  async function api(path, options = {}) {
    const response = await fetch(path, {
      credentials: 'same-origin',
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      method: options.method || 'GET',
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
    let data = null;
    try {
      data = await response.json();
    } catch {
      data = null;
    }
    if (!response.ok) {
      const error = new Error(data?.error || `Falha na conexão (${response.status}).`);
      error.status = response.status;
      if (response.status === 401 && state.initialised && state.me) expireSession();
      throw error;
    }
    return data;
  }

  let expiring = false;

  function expireSession() {
    if (expiring) return;
    expiring = true;
    setTimeout(() => {
      expiring = false;
    }, 2500);
    state.events?.close();
    state.events = null;
    state.me = null;
    state.friends = [];
    state.activeId = null;
    state.messages.clear();
    localStorage.removeItem('zap_active_chat');
    els.app.classList.remove('chat-open');
    closeDropdowns();
    els.mainMenu.hidden = true;
    showAuth('Sua sessão expirou. Entre novamente.');
  }

  // -----------------------------------------------------------------------
  // Boot
  // -----------------------------------------------------------------------

  async function boot() {
    applyTheme(getSavedTheme(), false);
    try {
      const data = await api('/api/bootstrap');
      await startApp(data);
    } catch (error) {
      showAuth(error.status === 401 ? '' : 'Não foi possível falar com o servidor. Recarregue a página para tentar novamente.');
    }
  }

  async function startApp(data) {
    applyBootstrap(data);
    state.initialised = true;
    state.activeId = null;
    state.typing = false;
    state.messages.clear();
    state.search = '';
    els.searchInput.value = '';
    els.searchClear.hidden = true;
    els.messageInput.value = '';
    setTab('chats');
    renderSidebarIdentity();
    els.authView.hidden = true;
    els.app.hidden = false;
    renderAll();
    connectEvents();

    const saved = localStorage.getItem('zap_active_chat');
    if (saved && window.innerWidth > 820 && findFriend(saved)) {
      openChat(saved, { focus: false });
    }
    document.title = totalUnread() ? `(${totalUnread()}) Zap` : 'Zap';
  }

  function renderAll() {
    renderSidebarIdentity();
    renderChats();
    renderFriendsPanel();
    updateBadges();
    renderProfile();
    if (state.activeId) renderChatHeader();
  }

  // -----------------------------------------------------------------------
  // Chat list
  // -----------------------------------------------------------------------

  function messagePreviewHTML(friend) {
    const message = friend.lastMessage;
    if (!message) return `<span class="preview-text">@${escapeHtml(friend.username)} · toque para conversar</span>`;
    const own = message.from === state.me.id;
    const prefix = own ? `<svg class="icon ${message.readAt ? 'read-tick' : ''}" style="${message.readAt ? 'color:var(--tick)' : ''}"><use href="#i-${message.readAt ? 'checks' : 'check'}"/></svg>` : '';
    return `${prefix}<span class="preview-text">${escapeHtml(previewText(message))}</span>`;
  }

  function renderChats() {
    const friends = filteredFriends();
    if (!state.friends.length) {
      els.chatsPanel.innerHTML = `
        <div class="empty-list">
          <div class="empty-icon"><svg class="icon"><use href="#i-chat-plus"/></svg></div>
          <h3>Nenhuma conversa ainda</h3>
          <p>Adicione um amigo pelo @nome de usuário para começar a conversar em tempo real.</p>
          <button class="primary-btn" data-action="add-friend"><svg class="icon"><use href="#i-user-plus"/></svg> Adicionar amigo</button>
        </div>`;
      return;
    }
    if (!friends.length) {
      els.chatsPanel.innerHTML = `
        <div class="empty-list">
          <div class="empty-icon"><svg class="icon"><use href="#i-search"/></svg></div>
          <h3>Nada por aqui</h3>
          <p>Nenhuma conversa corresponde a “${escapeHtml(state.search)}”.</p>
        </div>`;
      return;
    }
    els.chatsPanel.innerHTML = friends.map(friend => `
      <div class="chat-item ${friend.id === state.activeId ? 'active' : ''} ${friend.unread ? 'unread' : ''}"
           role="button" tabindex="0" data-open-chat="${escapeHtml(friend.id)}" aria-label="${escapeHtml(friend.name)}${friend.unread ? `, ${friend.unread} mensagens não lidas` : ''}">
        ${avatarHTML(friend, 49, friend.online)}
        <div class="chat-info">
          <div class="chat-row">
            <span class="chat-name">${escapeHtml(friend.name)}</span>
            <span class="chat-time">${escapeHtml(fmtListTime(friend.lastMessage?.ts))}</span>
          </div>
          <div class="chat-row">
            <span class="chat-preview">${messagePreviewHTML(friend)}</span>
            <span class="chat-meta">${friend.unread ? `<span class="unread-badge">${friend.unread > 99 ? '99+' : friend.unread}</span>` : ''}</span>
          </div>
        </div>
      </div>`).join('');
  }

  function renderFriendsPanel() {
    const q = state.search.trim().toLocaleLowerCase('pt-BR');
    const requests = state.requests.incoming.filter(request =>
      !q || request.user.name.toLocaleLowerCase('pt-BR').includes(q) || request.user.username.includes(q));
    const friends = filteredFriends();
    const total = requests.length + friends.length;

    if (!state.friends.length && !state.requests.incoming.length) {
      els.friendsPanel.innerHTML = `
        <div class="empty-list">
          <div class="empty-icon"><svg class="icon"><use href="#i-users"/></svg></div>
          <h3>Encontre seus amigos</h3>
          <p>Busque pelo @nome de usuário e envie um pedido de amizade.</p>
          <button class="primary-btn" data-action="add-friend"><svg class="icon"><use href="#i-user-plus"/></svg> Adicionar amigo</button>
        </div>`;
      return;
    }

    const requestHTML = requests.map(request => `
      <div class="request-card">
        <div class="friend-row">
          ${avatarHTML(request.user, 49, request.user.online)}
          <div class="chat-info">
            <span class="chat-name">${escapeHtml(request.user.name)}</span>
            <span class="friend-sub">@${escapeHtml(request.user.username)}</span>
          </div>
        </div>
        <p class="request-note">quer adicionar você como amigo.</p>
        <div class="friend-actions">
          <button class="btn-mini ghost" data-decline-request="${escapeHtml(request.id)}">Recusar</button>
          <button class="btn-mini primary" data-accept-request="${escapeHtml(request.id)}">Aceitar</button>
        </div>
      </div>`).join('');

    const friendHTML = friends.map(friend => `
      <div class="friend-row" data-friend-id="${escapeHtml(friend.id)}">
        ${avatarHTML(friend, 49, friend.online)}
        <div class="chat-info">
          <span class="chat-name">${escapeHtml(friend.name)}</span>
          <span class="friend-sub">${friend.online ? '<span class="online-text">online</span>' : `@${escapeHtml(friend.username)}`}</span>
        </div>
        <div class="friend-actions">
          <button class="round-btn" data-open-chat="${escapeHtml(friend.id)}" title="Conversar" aria-label="Conversar com ${escapeHtml(friend.name)}"><svg class="icon"><use href="#i-chat"/></svg></button>
          <button class="round-btn" data-contact-id="${escapeHtml(friend.id)}" title="Informações" aria-label="Informações de ${escapeHtml(friend.name)}"><svg class="icon"><use href="#i-info"/></svg></button>
        </div>
      </div>`).join('');

    if (!total) {
      els.friendsPanel.innerHTML = `
        <div class="empty-list">
          <div class="empty-icon"><svg class="icon"><use href="#i-search"/></svg></div>
          <h3>Nada por aqui</h3>
          <p>Nenhum amigo corresponde a “${escapeHtml(state.search)}”.</p>
        </div>`;
      return;
    }

    els.friendsPanel.innerHTML = `
      ${requests.length ? `<div class="section-label">Pedidos recebidos</div>${requestHTML}` : ''}
      ${friends.length ? `<div class="section-label">Seus amigos · ${friends.length}</div>${friendHTML}` : ''}
      ${requests.length && !friends.length && state.search ? '' : ''}
    `;
  }

  function setTab(tab) {
    state.tab = tab;
    $$('.tab').forEach(button => {
      const active = button.dataset.tab === tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
    });
    els.chatsPanel.hidden = tab !== 'chats';
    els.friendsPanel.hidden = tab !== 'friends';
    els.searchInput.placeholder = tab === 'chats' ? 'Pesquisar conversas' : 'Pesquisar amigos';
    els.listScroll.scrollTop = 0;
  }

  $$('.tab').forEach(button => button.addEventListener('click', () => setTab(button.dataset.tab)));

  els.searchInput.addEventListener('input', () => {
    state.search = els.searchInput.value;
    els.searchClear.hidden = !state.search;
    renderChats();
    renderFriendsPanel();
  });
  els.searchClear.addEventListener('click', () => {
    els.searchInput.value = '';
    state.search = '';
    els.searchClear.hidden = true;
    els.searchInput.focus();
    renderChats();
    renderFriendsPanel();
  });

  // -----------------------------------------------------------------------
  // Chat rendering
  // -----------------------------------------------------------------------

  function renderChatHeader() {
    const friend = activeFriend();
    if (!friend) return;
    els.chatAvatar.innerHTML = avatarHTML(friend, 40, friend.online);
    els.chatName.textContent = friend.name;
    const status = els.chatStatus;
    status.classList.toggle('online', Boolean(friend.online));
    status.classList.toggle('typing', state.typing);
    status.textContent = state.typing ? 'digitando…' : lastSeenLabel(friend);
  }

  function messagesFor(chatId) {
    return state.messages.get(chatId) || [];
  }

  function upsertMessage(chatId, message) {
    const list = state.messages.get(chatId);
    if (!list) {
      state.messages.set(chatId, [message]);
      return { added: true, list: state.messages.get(chatId) };
    }
    const index = list.findIndex(item => item.id === message.id);
    if (index >= 0) {
      const previous = list[index];
      const merged = {
        ...previous,
        ...message,
        readAt: message.readAt || previous.readAt || null,
      };
      if (previous.deleted) {
        merged.deleted = true;
        merged.text = null;
      }
      list[index] = merged;
    } else {
      list.push(message);
      list.sort((a, b) => a.ts - b.ts);
    }
    return { added: index < 0, list, message: list.find(item => item.id === message.id) || message };
  }

  function buildMessagesHTML(messages, partner) {
    let html = `<div class="system-banner"><svg class="icon"><use href="#i-info"/></svg><span>As mensagens são salvas neste servidor e chegam em tempo real para vocês dois.</span></div>`;
    if (!messages.length) {
      return html + `
        <div class="chat-start">
          ${avatarHTML(partner, 96, partner.online)}
          <h3>${escapeHtml(partner.name)}</h3>
          <span>@${escapeHtml(partner.username)}</span>
          <p>${partner.online ? 'Está online agora.' : escapeHtml(lastSeenLabel(partner))} Envie a primeira mensagem para começar a conversa.</p>
        </div>`;
    }

    let lastDay = '';
    messages.forEach((message, index) => {
      const key = dayKey(message.ts);
      if (key !== lastDay) {
        html += `<div class="date-divider"><span>${escapeHtml(dateLabel(message.ts))}</span></div>`;
        lastDay = key;
      }
      const prev = messages[index - 1];
      const next = messages[index + 1];
      const sameAsPrev = prev && prev.from === message.from && message.ts - prev.ts < 5 * 60 * 1000 && dayKey(prev.ts) === key;
      const sameAsNext = next && next.from === message.from && next.ts - message.ts < 5 * 60 * 1000 && dayKey(next.ts) === key;
      const own = message.from === state.me.id;
      const meta = `<span class="msg-meta">${message.deleted ? '' : escapeHtml(fmtTime(message.ts))}${own && !message.deleted ? tickIcon(Boolean(message.readAt)) : ''}</span>`;
      const body = message.deleted
        ? `<span class="msg-text"><svg class="icon"><use href="#i-trash"/></svg>Mensagem apagada</span>`
        : `<span class="msg-text">${escapeHtml(message.text)}</span>`;
      html += `
        <div class="msg-row ${own ? 'out' : 'in'} ${sameAsPrev ? '' : 'first'} ${sameAsNext ? '' : 'last'}" data-message-id="${escapeHtml(message.id)}">
          <div class="msg-bubble ${message.deleted ? 'deleted' : ''}" data-bubble-id="${escapeHtml(message.id)}">${body}${meta}</div>
          <button class="msg-menu-btn" data-message-menu="${escapeHtml(message.id)}" aria-label="Ações da mensagem" title="Ações da mensagem">
            <svg class="icon"><use href="#i-more"/></svg>
          </button>
        </div>`;
    });
    return html;
  }

  function renderMessages({ keepScroll = false, forceBottom = false } = {}) {
    const friend = activeFriend();
    if (!friend) return;
    const container = els.messages;
    const previousTop = container.scrollTop;
    const nearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 120;
    const messages = messagesFor(friend.chatId);
    els.messagesInner.innerHTML = buildMessagesHTML(messages, friend);
    if (forceBottom) {
      scrollToBottom(true);
    } else if (keepScroll && !nearBottom) {
      container.scrollTop = previousTop;
      updateJumpButton();
    } else {
      scrollToBottom(!keepScroll);
    }
  }

  function scrollToBottom(instant = false) {
    const container = els.messages;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: instant ? 'auto' : 'smooth' });
    state.unseenCount = 0;
    els.jumpBadge.hidden = true;
    els.jumpBtn.hidden = true;
  }

  function updateJumpButton() {
    const container = els.messages;
    if (!container) return;
    const away = container.scrollHeight - container.scrollTop - container.clientHeight > 200;
    els.jumpBtn.hidden = !away;
    if (!away) {
      state.unseenCount = 0;
      els.jumpBadge.hidden = true;
    }
  }

  els.messages.addEventListener('scroll', updateJumpButton, { passive: true });
  els.jumpBtn.addEventListener('click', () => scrollToBottom(false));

  async function openChat(friendId, options = {}) {
    const friend = findFriend(friendId);
    if (!friend) return;
    if (state.activeId !== friendId) {
      state.typing = false;
      clearTimeout(state.typingTimer);
      els.typingLine.hidden = true;
      els.messageInput.value = '';
      autosize();
    }
    state.activeId = friendId;
    localStorage.setItem('zap_active_chat', friendId);
    els.app.classList.add('chat-open');
    els.emptyState.hidden = true;
    els.chatView.hidden = false;
    renderChatHeader();
    renderChats();
    renderFriendsPanel();

    const sequence = ++state.chatSeq;
    state.loadingChat = friend.chatId;
    if (!state.messages.has(friend.chatId)) {
      els.messagesInner.innerHTML = `
        <div class="chat-start">
          <span class="skeleton" style="width:96px;height:96px;border-radius:50%"></span>
          <span class="skeleton" style="width:150px;height:14px;margin-top:12px"></span>
          <span class="skeleton" style="width:210px;height:10px;margin-top:8px"></span>
        </div>`;
    } else {
      renderMessages({ forceBottom: true });
    }

    try {
      const data = await api(`/api/chats/${encodeURIComponent(friend.chatId)}/messages`);
      if (state.activeId !== friendId) return;
      const existing = messagesFor(friend.chatId);
      const merged = new Map();
      for (const message of existing) merged.set(message.id, message);
      for (const message of data.messages) merged.set(message.id, { ...(merged.get(message.id) || {}), ...message });
      state.messages.set(friend.chatId, [...merged.values()].sort((a, b) => a.ts - b.ts));
      renderMessages({ forceBottom: true });
      markRead();
    } catch (error) {
      if (state.activeId === friendId) {
        showToast(error.message || 'Não foi possível carregar as mensagens.', 'error');
      }
    } finally {
      if (state.loadingChat === friend.chatId) state.loadingChat = null;
      if (sequence === state.chatSeq && options.focus !== false && window.innerWidth > 820) {
        setTimeout(() => els.messageInput.focus({ preventScroll: true }), 120);
      }
    }
  }

  function closeChat() {
    state.activeId = null;
    localStorage.removeItem('zap_active_chat');
    els.app.classList.remove('chat-open');
    els.chatView.hidden = true;
    els.emptyState.hidden = false;
    state.typing = false;
    clearTimeout(state.typingTimer);
    els.typingLine.hidden = true;
    renderChats();
    renderFriendsPanel();
    if (state.events) els.messageInput.blur();
  }

  els.chatBackBtn.addEventListener('click', closeChat);

  async function markRead() {
    const friend = activeFriend();
    if (!friend) return;
    if (!friend.unread && !messagesFor(friend.chatId).some(message => message.to === state.me.id && !message.readAt)) return;
    friend.unread = 0;
    updateBadges();
    renderChats();
    try {
      await api(`/api/chats/${encodeURIComponent(friend.chatId)}/read`, { method: 'POST', body: {} });
    } catch {
      /* reading is best-effort */
    }
  }

  // -----------------------------------------------------------------------
  // Sending messages
  // -----------------------------------------------------------------------

  function autosize() {
    const input = els.messageInput;
    input.style.height = 'auto';
    input.style.height = `${Math.min(input.scrollHeight, 120)}px`;
    els.sendBtn.disabled = !input.value.trim();
  }

  let lastTypingSent = 0;
  let typingStopTimer = null;

  function sendTyping(typing) {
    const friend = activeFriend();
    if (!friend) return;
    api(`/api/chats/${encodeURIComponent(friend.chatId)}/typing`, {
      method: 'POST',
      body: { typing },
    }).catch(() => {});
  }

  els.messageInput.addEventListener('input', () => {
    autosize();
    const friend = activeFriend();
    if (!friend) return;
    clearTimeout(typingStopTimer);
    if (els.messageInput.value.trim()) {
      const now = Date.now();
      if (now - lastTypingSent > 2200) {
        lastTypingSent = now;
        sendTyping(true);
      }
      typingStopTimer = setTimeout(() => sendTyping(false), 1800);
    } else {
      sendTyping(false);
    }
  });

  els.messageInput.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      sendMessage();
    }
  });

  els.sendBtn.addEventListener('click', sendMessage);

  async function sendMessage() {
    const friend = activeFriend();
    const text = els.messageInput.value.trim();
    if (!friend || !text) return;
    els.messageInput.value = '';
    autosize();
    clearTimeout(typingStopTimer);
    sendTyping(false);
    try {
      const data = await api(`/api/chats/${encodeURIComponent(friend.chatId)}/messages`, {
        method: 'POST',
        body: { text },
      });
      const result = upsertMessage(friend.chatId, data.message);
      friend.lastMessage = result.message;
      friend.unread = 0;
      if (state.activeId === friend.id) renderMessages();
      renderChats();
      updateBadges();
      scrollToBottom(false);
    } catch (error) {
      els.messageInput.value = text;
      autosize();
      showToast(error.message || 'Não foi possível enviar a mensagem.', 'error');
    }
  }

  // -----------------------------------------------------------------------
  // Message menu
  // -----------------------------------------------------------------------

  els.messagesInner.addEventListener('click', event => {
    const menuButton = event.target.closest('[data-message-menu]');
    if (menuButton) {
      openMessageMenu(menuButton.dataset.messageMenu, menuButton.getBoundingClientRect());
      return;
    }
    const bubble = event.target.closest('[data-bubble-id]');
    if (bubble && window.innerWidth <= 820) {
      const button = bubble.parentElement.querySelector('[data-message-menu]');
      if (button) openMessageMenu(button.dataset.messageMenu, bubble.getBoundingClientRect());
    }
  });

  function openMessageMenu(messageId, rect) {
    const friend = activeFriend();
    if (!friend) return;
    const message = messagesFor(friend.chatId).find(item => item.id === messageId);
    if (!message) return;
    state.activeMenu = { message, friend };
    els.msgMenu.hidden = false;
    const menuRect = els.msgMenu.getBoundingClientRect();
    let left = Math.min(rect.right - menuRect.width, window.innerWidth - menuRect.width - 12);
    let top = rect.bottom + 5;
    if (top + menuRect.height > window.innerHeight - 96) top = rect.top - menuRect.height - 5;
    els.msgMenu.style.left = `${Math.max(12, left)}px`;
    els.msgMenu.style.top = `${Math.max(12, top)}px`;
    const copy = els.msgMenu.querySelector('[data-msg-action="copy"]');
    const del = els.msgMenu.querySelector('[data-msg-action="delete"]');
    copy.hidden = Boolean(message.deleted);
    del.hidden = message.from !== state.me.id || message.deleted;
    $('.menu-sep', els.msgMenu);
  }

  els.msgMenu.addEventListener('click', async event => {
    const button = event.target.closest('[data-msg-action]');
    if (!button || !state.activeMenu) return;
    const action = button.dataset.msgAction;
    const { message, friend } = state.activeMenu;
    closeDropdowns();
    if (action === 'copy') {
      try {
        await navigator.clipboard.writeText(message.text || '');
        showToast('Texto copiado.');
      } catch {
        showToast('Não foi possível copiar.', 'error');
      }
    }
    if (action === 'delete') {
      openConfirm('Apagar mensagem?', 'Ela será apagada para você e para a outra pessoa.', async () => {
        try {
          await api(`/api/messages/${encodeURIComponent(message.id)}`, { method: 'DELETE' });
          message.deleted = true;
          message.text = null;
          if (state.activeId === friend.id) renderMessages({ keepScroll: true });
          if (friend.lastMessage?.id === message.id) {
            friend.lastMessage = { ...friend.lastMessage, deleted: true, text: null };
            renderChats();
          }
          showToast('Mensagem apagada.');
        } catch (error) {
          showToast(error.message || 'Não foi possível apagar.', 'error');
        }
      });
    }
  });

  // -----------------------------------------------------------------------
  // Events (SSE)
  // -----------------------------------------------------------------------

  function connectEvents() {
    if (state.events) state.events.close();
    updateConnection('connecting');
    const events = new EventSource('/api/events');
    state.events = events;

    events.addEventListener('ready', event => {
      updateConnection('online');
      try {
        const data = JSON.parse(event.data);
        for (const friend of state.friends) {
          friend.online = data.online.includes(friend.id);
        }
        renderAll();
      } catch {}
    });

    events.onopen = () => updateConnection('online');
    events.onerror = () => {
      if (events.readyState === EventSource.CLOSED) updateConnection('offline');
      else updateConnection('offline');
      // If the session expired, stop retrying and show the login screen.
      api('/api/bootstrap').catch(error => {
        if (error.status === 401) {
          events.close();
          state.events = null;
          showAuth('Sua sessão expirou. Entre novamente.');
        }
      });
    };

    events.addEventListener('message', event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      const message = payload.message;
      const incoming = message.from !== state.me.id;
      const friend = findFriend(incoming ? message.from : message.to);
      if (!friend) return;
      const isActive = state.activeId === friend.id;
      const visible = isActive && !document.hidden && !els.chatView.hidden;
      const wasNearBottom = els.messages.scrollHeight - els.messages.scrollTop - els.messages.clientHeight < 140;
      const merged = upsertMessage(friend.chatId, message).message;
      friend.lastMessage = merged;

      if (incoming) {
        if (visible) {
          friend.unread = 0;
          markRead();
          renderMessages({ keepScroll: true, forceBottom: wasNearBottom });
          if (!wasNearBottom) {
            state.unseenCount += 1;
            els.jumpBadge.hidden = false;
            els.jumpBadge.textContent = state.unseenCount > 9 ? '9+' : String(state.unseenCount);
            els.jumpBtn.hidden = false;
          }
        } else {
          friend.unread = (friend.unread || 0) + 1;
          if (document.hidden || !document.hasFocus()) playPing();
          if (isActive) {
            renderMessages({ keepScroll: true });
            state.unseenCount += 1;
            els.jumpBadge.hidden = false;
            els.jumpBadge.textContent = state.unseenCount > 9 ? '9+' : String(state.unseenCount);
            els.jumpBtn.hidden = false;
          }
          showToast(`${friend.name}: ${previewText(message)}`);
        }
      } else if (isActive) {
        renderMessages({ keepScroll: true });
      }

      if (isActive) renderChatHeader();
      renderChats();
      updateBadges();
    });

    events.addEventListener('message-updated', event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      const message = payload.message;
      const friend = findFriend(message.from === state.me.id ? message.to : message.from);
      if (!friend) return;
      upsertMessage(payload.chatId, message);
      if (friend.lastMessage?.id === message.id) {
        friend.lastMessage = { ...friend.lastMessage, deleted: message.deleted, text: null };
      }
      if (state.activeId === friend.id) renderMessages({ keepScroll: true });
      renderChats();
    });

    events.addEventListener('read', event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      const messages = messagesFor(payload.chatId);
      for (const message of messages) {
        if (message.from === state.me.id && !message.readAt) message.readAt = payload.readAt;
      }
      const friend = state.friends.find(item => item.chatId === payload.chatId);
      if (friend?.lastMessage && friend.lastMessage.from === state.me.id) {
        friend.lastMessage = { ...friend.lastMessage, readAt: payload.readAt };
      }
      if (state.activeId === friend?.id) renderMessages({ keepScroll: true });
      renderChats();
    });

    events.addEventListener('typing', event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      if (payload.from !== state.activeId) return;
      state.typing = Boolean(payload.typing);
      els.typingLine.hidden = !state.typing;
      els.typingText.textContent = `${activeFriend()?.name || 'Contato'} está digitando…`;
      renderChatHeader();
      clearTimeout(state.typingTimer);
      if (state.typing) {
        state.typingTimer = setTimeout(() => {
          state.typing = false;
          els.typingLine.hidden = true;
          renderChatHeader();
        }, 4000);
      }
    });

    events.addEventListener('presence', event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      const friend = findFriend(payload.userId);
      if (!friend) return;
      friend.online = Boolean(payload.online);
      friend.lastSeen = payload.lastSeen || friend.lastSeen;
      renderChats();
      renderFriendsPanel();
      renderChatHeader();
      if (friend.id === state.activeId) {
        els.typingLine.hidden = true;
        state.typing = false;
      }
    });

    events.addEventListener('friends', event => {
      let payload = null;
      try {
        payload = JSON.parse(event.data);
      } catch {}
      refreshBootstrap().then(() => {
        if (payload?.reason === 'request') {
          showToast(`${payload.from?.name || 'Alguém'} quer adicionar você.`);
        } else if (payload?.reason === 'accepted') {
          showToast(`${payload.by?.name || 'Alguém'} aceitou seu pedido!`);
        } else if (payload?.reason === 'accepted-you') {
          showToast(`Você e ${payload.by?.name || 'seu novo amigo'} agora são amigos!`);
        } else if (payload?.reason === 'declined') {
          showToast(`${payload.by?.name || 'A pessoa'} recusou o pedido.`, 'error');
        }
      });
    });

    events.addEventListener('profile', event => {
      let payload;
      try {
        payload = JSON.parse(event.data);
      } catch {
        return;
      }
      const friend = findFriend(payload.user?.id);
      if (!friend) return;
      Object.assign(friend, payload.user, { online: friend.online });
      renderChats();
      renderFriendsPanel();
      renderChatHeader();
    });
  }

  async function refreshBootstrap() {
    try {
      const data = await api('/api/bootstrap');
      applyBootstrap(data);
      if (state.activeId && !findFriend(state.activeId)) {
        closeChat();
      }
      renderAll();
      renderFriendModal();
    } catch (error) {
      if (error.status === 401) {
        state.events?.close();
        state.events = null;
        showAuth('Sua sessão expirou. Entre novamente.');
      }
    }
  }

  // -----------------------------------------------------------------------
  // Friend modal
  // -----------------------------------------------------------------------

  function openFriendModal() {
    openModal(els.friendModal);
    els.friendSearch.value = '';
    state.userResults = [];
    els.friendResults.innerHTML = `<p class="friend-list-hint">Digite um nome ou @usuário para encontrar pessoas.</p>`;
    els.friendSearchSpinner.hidden = true;
    renderFriendModal();
  }

  function renderFriendModal() {
    if (els.friendModal.hidden) return;
    const incoming = state.requests.incoming;
    els.requestSection.hidden = incoming.length === 0;
    els.requestCount.textContent = String(incoming.length);
    els.requestList.innerHTML = incoming.map(request => `
      <div class="request-card">
        <div class="friend-row">
          ${avatarHTML(request.user, 44, request.user.online)}
          <div class="chat-info">
            <span class="chat-name">${escapeHtml(request.user.name)}</span>
            <span class="friend-sub">@${escapeHtml(request.user.username)} · quer adicionar você</span>
          </div>
        </div>
        <div class="friend-actions">
          <button class="btn-mini ghost" data-decline-request="${escapeHtml(request.id)}">Recusar</button>
          <button class="btn-mini primary" data-accept-request="${escapeHtml(request.id)}"><svg class="icon"><use href="#i-check"/></svg> Aceitar</button>
        </div>
      </div>`).join('');

    els.friendCount.textContent = String(state.friends.length);
    els.friendList.innerHTML = state.friends.length
      ? sortFriends().map(friend => `
        <div class="result-row">
          ${avatarHTML(friend, 44, friend.online)}
          <div class="chat-info">
            <span class="chat-name">${escapeHtml(friend.name)}</span>
            <span class="result-username">@${escapeHtml(friend.username)}</span>
          </div>
          <span class="result-state">
            <button class="btn-mini ghost" data-open-chat="${escapeHtml(friend.id)}"><svg class="icon"><use href="#i-chat"/></svg> Conversar</button>
          </span>
        </div>`).join('')
      : `<p class="friend-list-hint">Você ainda não tem amigos. Use a busca acima para encontrar alguém.</p>`;
  }

  els.friendSearch.addEventListener('input', () => {
    clearTimeout(state.friendSearchTimer);
    const query = els.friendSearch.value.trim().replace(/^@+/, '');
    if (!query) {
      state.userResults = [];
      els.friendResults.innerHTML = `<p class="friend-list-hint">Digite um nome ou @usuário para encontrar pessoas.</p>`;
      return;
    }
    els.friendSearchSpinner.hidden = false;
    state.friendSearchTimer = setTimeout(async () => {
      const seq = ++state.friendSearchSeq;
      try {
        const data = await api(`/api/users/search?q=${encodeURIComponent(query)}`);
        if (seq !== state.friendSearchSeq) return;
        state.userResults = data.users;
        renderSearchResults();
      } catch (error) {
        if (seq === state.friendSearchSeq) showToast(error.message || 'Falha na busca.', 'error');
      } finally {
        if (seq === state.friendSearchSeq) els.friendSearchSpinner.hidden = true;
      }
    }, 220);
  });

  function renderSearchResults() {
    const query = els.friendSearch.value.trim();
    if (!query) return;
    if (!state.userResults.length) {
      els.friendResults.innerHTML = `
        <div class="empty-list" style="padding:26px 16px">
          <h3>Ninguém encontrado</h3>
          <p>Confira o @nome de usuário e tente de novo. A pessoa precisa ter uma conta no Zap.</p>
        </div>`;
      return;
    }
    els.friendResults.innerHTML = state.userResults.map(user => {
      let action;
      if (user.friend) {
        action = `<button class="btn-mini ghost" data-open-chat="${escapeHtml(user.id)}">Conversar</button>`;
      } else if (user.pending === 'outgoing') {
        action = `<span class="count-pill" style="height:31px;padding:0 10px">Pedido enviado</span>`;
      } else if (user.pending === 'incoming') {
        action = `<button class="btn-mini primary" data-friend-user="${escapeHtml(user.id)}">Aceitar</button>`;
      } else {
        action = `<button class="btn-mini primary" data-add-user="${escapeHtml(user.id)}"><svg class="icon"><use href="#i-user-plus"/></svg> Adicionar</button>`;
      }
      return `
        <div class="result-row">
          ${avatarHTML(user, 44, user.online)}
          <div class="chat-info">
            <span class="chat-name">${escapeHtml(user.name)}</span>
            <span class="result-username">@${escapeHtml(user.username)}${user.online ? ' · online' : ''}</span>
          </div>
          <span class="result-state">${action}</span>
        </div>`;
    }).join('');
  }

  async function addFriend(userId) {
    try {
      const result = await api('/api/friends/request', { method: 'POST', body: { userId } });
      if (result.accepted) {
        showToast('Vocês agora são amigos!');
        await refreshBootstrap();
        openChat(userId);
        closeModal(els.friendModal);
      } else {
        showToast('Pedido de amizade enviado.');
        state.userResults = state.userResults.map(user => user.id === userId ? { ...user, pending: 'outgoing' } : user);
        renderSearchResults();
        await refreshBootstrap();
      }
    } catch (error) {
      showToast(error.message || 'Não foi possível enviar o pedido.', 'error');
    }
  }

  async function respondRequest(requestId, accept) {
    try {
      await api('/api/friends/respond', { method: 'POST', body: { requestId, accept } });
      const request = state.requests.incoming.find(item => item.id === requestId);
      if (accept) showToast('Pedido aceito. Agora vocês são amigos!');
      else showToast('Pedido recusado.');
      await refreshBootstrap();
      if (accept && request) {
        closeModal(els.friendModal);
        openChat(request.user.id);
      }
    } catch (error) {
      showToast(error.message || 'Não foi possível responder ao pedido.', 'error');
    }
  }

  document.addEventListener('click', event => {
    const close = event.target.closest('[data-close]');
    if (close) {
      const modal = document.getElementById(close.dataset.close);
      if (modal) closeModal(modal);
      return;
    }
    const add = event.target.closest('[data-add-user]');
    if (add) {
      addFriend(add.dataset.addUser);
      return;
    }
    const friendUser = event.target.closest('[data-friend-user]');
    if (friendUser) {
      addFriend(friendUser.dataset.friendUser);
      return;
    }
    const accept = event.target.closest('[data-accept-request]');
    if (accept) {
      respondRequest(accept.dataset.acceptRequest, true);
      return;
    }
    const decline = event.target.closest('[data-decline-request]');
    if (decline) {
      respondRequest(decline.dataset.declineRequest, false);
      return;
    }
    const chat = event.target.closest('[data-open-chat]');
    if (chat) {
      const friend = findFriend(chat.dataset.openChat);
      if (friend) {
        closeModal(els.friendModal);
        closeModal(els.contactModal);
        openChat(friend.id);
      }
      return;
    }
    const contact = event.target.closest('[data-contact-id]');
    if (contact) {
      openContact(contact.dataset.contactId);
      return;
    }
    const action = event.target.closest('[data-action]');
    if (action?.dataset.action === 'add-friend') {
      openFriendModal();
      return;
    }
    if (!event.target.closest('#mainMenu') && !event.target.closest('#mainMenuBtn')) {
      els.mainMenu.hidden = true;
      els.mainMenuBtn.setAttribute('aria-expanded', 'false');
    }
    if (!event.target.closest('#msgMenu') && !event.target.closest('[data-message-menu]')) {
      els.msgMenu.hidden = true;
    }
    if (!event.target.closest('#emojiPanel') && !event.target.closest('#emojiBtn')) {
      els.emojiPanel.hidden = true;
      els.emojiBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // -----------------------------------------------------------------------
  // Keyboard shortcuts for list
  // -----------------------------------------------------------------------

  els.chatsPanel.addEventListener('keydown', event => {
    const row = event.target.closest('[data-open-chat]');
    if (row && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openChat(row.dataset.openChat);
    }
  });
  els.friendsPanel.addEventListener('keydown', event => {
    const row = event.target.closest('[data-open-chat]');
    if (row && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openChat(row.dataset.openChat);
    }
  });

  // -----------------------------------------------------------------------
  // Profile / contact
  // -----------------------------------------------------------------------

  function renderProfile() {
    if (!state.me) return;
    els.profileAvatar.innerHTML = escapeHtml(initials(state.me.name));
    els.profileAvatar.style.setProperty('--av-color', state.me.color || '#00a884');
    els.profileNamePreview.textContent = state.me.name;
    els.profileUsername.textContent = `@${state.me.username}`;
    els.profileUsernameInput.value = state.me.username;
  }

  function openProfile() {
    if (!state.me) return;
    const form = els.profileForm;
    form.elements.name.value = state.me.name;
    form.elements.about.value = state.me.about || '';
    els.profileError.hidden = true;
    renderProfile();
    openModal(els.profileModal);
  }

  els.profileForm.elements.name.addEventListener('input', event => {
    els.profileNamePreview.textContent = event.target.value.trim() || 'Seu nome';
  });

  els.profileForm.addEventListener('submit', async event => {
    event.preventDefault();
    const form = els.profileForm;
    const name = form.elements.name.value.trim();
    const about = form.elements.about.value.trim();
    if (name.length < 2) {
      els.profileError.hidden = false;
      els.profileError.textContent = 'Digite um nome com pelo menos 2 letras.';
      return;
    }
    els.profileSave.disabled = true;
    try {
      const data = await api('/api/me', { method: 'PATCH', body: { name, about } });
      state.me = { ...state.me, ...data.me };
      renderAll();
      renderProfile();
      closeModal(els.profileModal);
      showToast('Perfil atualizado.');
    } catch (error) {
      els.profileError.hidden = false;
      els.profileError.textContent = error.message || 'Não foi possível salvar.';
    } finally {
      els.profileSave.disabled = false;
    }
  });

  function openContact(friendId) {
    const friend = findFriend(friendId);
    if (!friend) return;
    els.contactTitle.textContent = 'Informações do contato';
    els.contactBody.innerHTML = `
      <div class="contact-hero">
        ${avatarHTML(friend, 96, friend.online)}
        <h3>${escapeHtml(friend.name)}</h3>
        <span class="contact-user">@${escapeHtml(friend.username)}</span>
        <span class="contact-status">${friend.online ? '<span class="live-dot"></span> online agora' : escapeHtml(lastSeenLabel(friend))}</span>
      </div>
      <div class="contact-about">
        <span>Recado</span>
        <p>${escapeHtml(friend.about || 'Nenhum recado.')}</p>
      </div>
      <div class="contact-actions">
        <button class="primary-btn" data-open-chat="${escapeHtml(friend.id)}"><svg class="icon"><use href="#i-chat"/></svg> Enviar mensagem</button>
      </div>`;
    openModal(els.contactModal);
  }

  els.profileBtn.addEventListener('click', openProfile);
  els.addFriendBtn.addEventListener('click', openFriendModal);
  els.emptyAddFriend.addEventListener('click', openFriendModal);
  els.chatInfoBtn.addEventListener('click', () => state.activeId && openContact(state.activeId));
  els.chatPerson.addEventListener('click', () => state.activeId && openContact(state.activeId));

  els.mainMenuBtn.addEventListener('click', event => {
    event.stopPropagation();
    const willOpen = els.mainMenu.hidden;
    closeDropdowns();
    els.mainMenu.hidden = !willOpen;
    els.mainMenuBtn.setAttribute('aria-expanded', String(willOpen));
    updateThemeLabel();
  });

  els.mainMenu.addEventListener('click', async event => {
    const item = event.target.closest('[data-menu]');
    if (!item) return;
    const action = item.dataset.menu;
    closeDropdowns();
    if (action === 'profile') openProfile();
    if (action === 'theme') toggleTheme();
    if (action === 'logout') {
      openConfirm('Sair da conta?', 'Você precisará entrar novamente para acessar suas conversas.', async () => {
        try {
          await api('/api/logout', { method: 'POST', body: {} });
        } catch {}
        state.events?.close();
        state.events = null;
        state.me = null;
        state.friends = [];
        state.activeId = null;
        state.messages.clear();
        localStorage.removeItem('zap_active_chat');
        closeModal(els.friendModal);
        closeModal(els.profileModal);
        closeModal(els.contactModal);
        els.app.classList.remove('chat-open');
        showAuth();
      });
    }
  });

  // -----------------------------------------------------------------------
  // Theme
  // -----------------------------------------------------------------------

  function getSavedTheme() {
    try {
      return localStorage.getItem('zap_theme');
    } catch {
      return null;
    }
  }

  function applyTheme(theme, persist = true) {
    const dark = theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#111b21' : '#00a884');
    if (persist) {
      try {
        localStorage.setItem('zap_theme', dark ? 'dark' : 'light');
      } catch {}
    }
    updateThemeLabel();
  }

  function updateThemeLabel() {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (els.themeLabel) els.themeLabel.textContent = dark ? 'Modo claro' : 'Modo escuro';
    const icon = els.mainMenu?.querySelector('.menu-theme-icon use');
    if (icon) icon.setAttribute('href', dark ? '#i-sun' : '#i-moon');
  }

  function toggleTheme() {
    applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  }

  // -----------------------------------------------------------------------
  // Emoji picker
  // -----------------------------------------------------------------------

  els.emojiPanel.innerHTML = EMOJIS.map(emoji => `<button type="button" data-emoji="${emoji}" aria-label="${emoji}">${emoji}</button>`).join('');
  els.emojiBtn.addEventListener('click', event => {
    event.stopPropagation();
    const willOpen = els.emojiPanel.hidden;
    closeDropdowns();
    els.emojiPanel.hidden = !willOpen;
    els.emojiBtn.setAttribute('aria-expanded', String(willOpen));
  });
  els.emojiPanel.addEventListener('click', event => {
    const button = event.target.closest('[data-emoji]');
    if (!button) return;
    const emoji = button.dataset.emoji;
    const input = els.messageInput;
    const start = input.selectionStart || input.value.length;
    const end = input.selectionEnd || input.value.length;
    input.value = input.value.slice(0, start) + emoji + input.value.slice(end);
    input.selectionStart = input.selectionEnd = start + emoji.length;
    input.focus();
    autosize();
    els.emojiPanel.hidden = true;
    els.emojiBtn.setAttribute('aria-expanded', 'false');
  });

  // -----------------------------------------------------------------------
  // Audio notification
  // -----------------------------------------------------------------------

  function playPing() {
    try {
      if (!state.audio) {
        const Context = window.AudioContext || window.webkitAudioContext;
        if (!Context) return;
        state.audio = new Context();
      }
      const audio = state.audio;
      if (audio.state === 'suspended') audio.resume();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(660, audio.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(880, audio.currentTime + 0.08);
      gain.gain.setValueAtTime(0.0001, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.06, audio.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.22);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.24);
    } catch {}
  }

  // -----------------------------------------------------------------------
  // Global keyboard and visibility
  // -----------------------------------------------------------------------

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      if (!els.msgMenu.hidden) {
        els.msgMenu.hidden = true;
        event.preventDefault();
        return;
      }
      const openOverlay = $$('.overlay').find(overlay => !overlay.hidden);
      if (openOverlay) {
        closeModal(openOverlay);
        event.preventDefault();
        return;
      }
      closeDropdowns();
      if (state.activeId && window.innerWidth <= 820) closeChat();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && state.initialised && state.connected) {
      refreshBootstrap();
      if (state.activeId) markRead();
    }
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 820) els.app.classList.toggle('chat-open', Boolean(state.activeId));
  });

  // -----------------------------------------------------------------------
  // Start
  // -----------------------------------------------------------------------

  renderProfile();
  boot();
})();
