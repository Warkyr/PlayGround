'use strict';

/* ------------------------------------------------------------------ *
 *  WhatsApp Web — demo. Dados, utilidades e estado local.
 * ------------------------------------------------------------------ */

const STORE_KEY = 'wa-demo-v1';

const PALETTES = [
  ['#ff8a65', '#e64a19'], // 0 laranja
  ['#4dd0e1', '#00796b'], // 1 turquesa
  ['#ba68c8', '#7b1fa2'], // 2 roxo
  ['#64b5f6', '#1565c0'], // 3 azul
  ['#f06292', '#c2185b'], // 4 rosa
  ['#aed581', '#558b2f'], // 5 verde
  ['#ffd54f', '#f57f17'], // 6 amarelo
  ['#9575cd', '#4527a0'], // 7 lilás
  ['#4db6ac', '#00695c'], // 8 esmeralda
  ['#e57373', '#b71c1c']  // 9 vermelho
];

const GRADS = [
  { cls: 'grad-0', label: 'Verde' },
  { cls: 'grad-1', label: 'Pôr do sol' },
  { cls: 'grad-2', label: 'Noite' },
  { cls: 'grad-3', label: 'Uva' },
  { cls: 'grad-4', label: 'Dourado' },
  { cls: 'grad-5', label: 'Oceano' }
];

const EMOJIS = [
  '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣',
  '😊', '😇', '🙂', '😉', '😍', '🥰', '😘', '😋',
  '😜', '🤪', '🤗', '🤔', '🤭', '😏', '😴', '😌',
  '😢', '😭', '😤', '😡', '🥺', '😱', '😳', '🤯',
  '👍', '👎', '👏', '🙌', '🙏', '🤝', '💪', '✌️',
  '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '💔',
  '🎉', '🎊', '🔥', '✨', '⭐', '🌈', '☀️', '🌙',
  '☕', '🍕', '🍫', '🍿', '🎂', '🍻', '🥂', '🍉',
  '🎮', '🎧', '📸', '🎬', '⚽', '🏖️', '✈️', '🚗',
  '🐶', '🐱', '🦋', '🌻', '🌹', '🍀', '🌵', '🐢',
  '💬', '💡', '📌', '✅', '❌', '⚡', '💯', '🫶'
];

const SENDER_COLORS = ['#e57373', '#ba68c8', '#64b5f6', '#4db6ac', '#ffb74d', '#a1887f', '#f06292', '#7986cb'];

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const pad2 = n => String(n).padStart(2, '0');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];

function startOfDay(ts) {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function dayKey(ts) { return String(startOfDay(ts)); }
function clock(ts) {
  const d = new Date(ts);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function formatListTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const diff = startOfDay(Date.now()) - startOfDay(ts);
  if (diff === 0) return clock(ts);
  if (diff === 86400000) return 'Ontem';
  if (diff < 7 * 86400000) return d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function dayLabel(ts) {
  const diff = startOfDay(Date.now()) - startOfDay(ts);
  if (diff === 0) return 'HOJE';
  if (diff === 86400000) return 'ONTEM';
  const d = new Date(ts);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function statusAgo(ts) {
  const diff = Math.max(0, Date.now() - ts);
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'agora';
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours} h`;
  if (hours < 48) return 'ontem';
  const d = new Date(ts);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}`;
}
function formatCallWhen(ts) {
  const diff = startOfDay(Date.now()) - startOfDay(ts);
  const time = clock(ts);
  if (diff === 0) return `Hoje, ${time}`;
  if (diff === 86400000) return `Ontem, ${time}`;
  const d = new Date(ts);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function formatDuration(sec) {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h) return `${h}:${pad2(m)}:${pad2(s)}`;
  return `${m}:${pad2(s)}`;
}
function formatBytes(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
function linkify(text) {
  return esc(text).replace(/(https?:\/\/[^\s<]+)/g, url => {
    const clean = url.replace(/[.,;:!?)]+$/, '');
    return `<a href="${clean}" target="_blank" rel="noopener noreferrer">${clean}</a>`;
  });
}

/* ---------------------------- seed ---------------------------- */

function makeSeed() {
  const now = Date.now();
  const min = n => now - n * 60000;
  const hr = n => now - n * 3600000;
  const day = n => now - n * 86400000;

  const msg = (text, ts, opts = {}) => ({
    id: uid(),
    type: opts.type || 'text',
    text,
    ts,
    out: !!opts.out,
    status: opts.out ? (opts.status || 'read') : undefined,
    ...(opts.sender ? { sender: opts.sender } : {}),
    ...(opts.src ? { src: opts.src } : {}),
    ...(opts.name ? { name: opts.name } : {}),
    ...(opts.size ? { size: opts.size } : {}),
    ...(opts.duration ? { duration: opts.duration } : {})
  });

  const profile = { name: 'Alex Martins', about: 'Disponível', color: 5 };

  return {
    version: 1,
    profile,
    theme: 'light',
    wallpaper: 'doodle',
    sounds: true,
    previews: true,
    contacts: [
      { id: 'marina', name: 'Marina', color: 4, about: 'Na academia 🏋️', online: false },
      { id: 'lucas', name: 'Lucas', color: 3, about: 'Trabalhando…', online: true },
      { id: 'duda', name: 'Duda', color: 7, about: '🌻', online: false },
      { id: 'vo-maria', name: 'Vó Maria', color: 8, about: 'Deus abençoe 💛', online: false }
    ],
    chats: [
      {
        id: 'ana', name: 'Ana Clara', color: 1, about: 'online', online: true,
        pinned: true, muted: false, unread: 2,
        messages: [
          msg('Oi! Você vai na festa da Júlia amanhã? 🎉', min(42)),
          msg('Vou sim! Que horas começa?', min(40), { out: true }),
          msg('Umas 20h, lá no terraço 😄', min(39)),
          msg('Olha o lugar que ela escolheu 😍', min(38.6), { type: 'image', src: 'photo-terrace.svg' }),
          msg('Leva aquele jogo de cartas!', min(38))
        ]
      },
      {
        id: 'equipe', name: 'Equipe ✨', color: 2, emoji: '✨', group: true,
        members: ['Ana', 'Bruno', 'Camila'], about: 'Ana, Bruno, Camila',
        pinned: false, muted: false, unread: 2,
        messages: [
          msg('Gente, a reunião mudou para 15h', hr(2.1), { sender: 'Bruno' }),
          msg('Anotado! ✅', hr(1.9), { sender: 'Camila' }),
          msg('Beleza, vou ajustar a agenda', hr(1.8), { out: true }),
          msg('Mandei o novo layout no drive', min(25), { sender: 'Ana' }),
          msg('Ficou incrível! 🔥', min(22), { sender: 'Bruno' })
        ]
      },
      {
        id: 'bruno', name: 'Bruno', color: 3, about: 'visto por último hoje às 11:42', online: false,
        pinned: false, muted: false, unread: 0,
        messages: [
          msg('E aí, tudo certo?', hr(3.2), { out: true }),
          msg('Tudo! Você viu aquele vídeo de ontem?', hr(2.4)),
          msg('Ainda não, manda o link?', hr(1.6), { out: true }),
          msg('Vou te mandar o link do vídeo que te falei', hr(1.1))
        ]
      },
      {
        id: 'familia', name: 'Família ❤️', color: 9, emoji: '👨‍👩‍👧', group: true,
        members: ['Mãe', 'Pai', 'Júlia'], about: 'Mãe, Pai, Júlia',
        pinned: false, muted: false, unread: 1,
        messages: [
          msg('Bom dia, meus amores! ☀️', hr(6.4), { sender: 'Mãe' }),
          msg('Bom dia! 😘', hr(6.1), { sender: 'Pai' }),
          msg('Jantar no domingo? 🍝', hr(3.1), { sender: 'Mãe' }),
          msg('Eu levo a sobremesa!', hr(3), { sender: 'Júlia' })
        ]
      },
      {
        id: 'camila', name: 'Camila', color: 4, about: 'visto por último ontem às 22:10', online: false,
        pinned: false, muted: false, unread: 0,
        messages: [
          msg('Obrigada pelo carinho de ontem 🥹', hr(5.6)),
          msg('Imagina! Qualquer coisa tô aqui 💚', hr(5.3), { out: true }),
          msg('Você é demais!', hr(5.1)),
          msg('', hr(5), { type: 'voice', duration: 34 })
        ]
      },
      {
        id: 'pedro', name: 'Pedro', color: 6, about: 'online', online: true,
        pinned: false, muted: false, unread: 1,
        messages: [
          msg('Bora jogar hoje à noite?', hr(8.2)),
          msg('Chama o pessoal!', hr(8.1), { out: true }),
          msg('Já chamei todo mundo 🎮', hr(8))
        ]
      },
      {
        id: 'julia', name: 'Júlia', color: 2, about: 'visto por último ontem às 19:04', online: false,
        pinned: false, muted: false, unread: 0,
        messages: [
          msg('Confirmado para sábado! 🎉', day(1.2), { out: true }),
          msg('Perfeito, já tô animada!', day(1.1))
        ]
      },
      {
        id: 'larissa', name: 'Larissa', color: 7, about: 'visto por último ontem às 16:30', online: false,
        pinned: false, muted: true, unread: 0,
        messages: [
          msg('Depois te mando as fotos 📸', day(1.3)),
          msg('Fechado, valeu!', day(1.2), { out: true })
        ]
      },
      {
        id: 'vo-chico', name: 'Vô Chico', color: 8, about: 'visto por último ontem às 08:12', online: false,
        pinned: false, muted: false, unread: 0,
        messages: [
          msg('Deus te abençoe, meu filho 🙏', day(2.2)),
          msg('Amém, vô! Um beijo grande ❤️', day(2.1), { out: true })
        ]
      }
    ],
    statuses: [
      {
        id: 'me', own: true, name: profile.name, color: profile.color, items: [], viewed: true
      },
      {
        id: 'ana', name: 'Ana Clara', color: 1, viewed: false,
        items: [
          { text: 'Bom dia com café e boas notícias', emoji: '☀️', grad: 4, ts: min(25) },
          { text: 'Hoje tem festa! 🎉', emoji: '🎉', grad: 0, ts: min(24) }
        ]
      },
      {
        id: 'bruno', name: 'Bruno', color: 3, viewed: false,
        items: [
          { text: 'Treino concluído. Foco na semana!', emoji: '💪', grad: 2, ts: hr(2) }
        ]
      },
      {
        id: 'familia', name: 'Família ❤️', color: 9, emoji: '👨‍👩‍👧', viewed: false,
        items: [
          { text: 'Almoço de domingo na casa da vó', emoji: '🍝', grad: 1, ts: hr(5) }
        ]
      },
      {
        id: 'camila', name: 'Camila', color: 4, viewed: true,
        items: [
          { text: 'Gratidão define', emoji: '🙏', grad: 3, ts: hr(8) }
        ]
      },
      {
        id: 'pedro', name: 'Pedro', color: 6, viewed: true,
        items: [
          { text: 'Modo jogo ativado', emoji: '🎮', grad: 5, ts: day(1) }
        ]
      }
    ],
    calls: [
      { id: uid(), chatId: 'ana', name: 'Ana Clara', color: 1, type: 'out', video: true, ts: hr(2), duration: 754 },
      { id: uid(), chatId: 'camila', name: 'Camila', color: 4, type: 'in', video: false, ts: hr(4), duration: 42 },
      { id: uid(), chatId: 'bruno', name: 'Bruno', color: 3, type: 'missed', video: false, ts: day(1) + 3600000 * 8, duration: 0 },
      { id: uid(), chatId: 'familia', name: 'Família ❤️', color: 9, emoji: '👨‍👩‍👧', type: 'in', video: true, ts: day(1) + 3600000 * 4, duration: 302 },
      { id: uid(), chatId: 'pedro', name: 'Pedro', color: 6, type: 'out', video: false, ts: day(3), duration: 72 }
    ]
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.version === 1 && Array.isArray(parsed.chats)) return parsed;
    }
  } catch (err) { /* ignore corrupted storage */ }
  return makeSeed();
}

let state = loadState();

const ui = {
  activeChatId: null,
  tab: 'chats',
  search: '',
  pinnedOnly: false,
  replyTo: null,
  typingChatId: null,
  replyTimers: new Map(),
  sendMode: 'mic',
  msgMenu: null,
  statusView: null,
  statusGrad: 0,
  statusEmoji: '✨',
  call: null,
  recording: null,
  playingVoiceId: null,
  voiceTimer: null,
  toastTimer: null,
  confirmAction: null,
  warnedStorage: false,
  audioCtx: null,
  pressTimer: null
};

function save() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (err) {
    if (!ui.warnedStorage) {
      ui.warnedStorage = true;
      toast('Armazenamento cheio: as fotos podem não ser salvas.');
    }
  }
}

function activeChat() {
  return state.chats.find(c => c.id === ui.activeChatId) || null;
}
function lastMessage(chat) {
  return chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
}
function chatLastTs(chat) {
  const last = lastMessage(chat);
  return last ? last.ts : (chat.createdAt || 0);
}
function totalUnread() {
  return state.chats.reduce((sum, c) => sum + (c.unread || 0), 0);
}
function messagePreview(m) {
  if (!m) return '';
  switch (m.type) {
    case 'image': return '📷 Foto';
    case 'doc': return `📄 ${m.name || 'Documento'}`;
    case 'location': return '📍 Localização';
    case 'voice': return '🎤 Mensagem de voz';
    default: return m.text || '';
  }
}
function senderColor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return SENDER_COLORS[h % SENDER_COLORS.length];
}
function waveFor(id) {
  let h = 0;
  for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const bars = [];
  for (let i = 0; i < 28; i++) {
    h = (h * 1664525 + 1013904223) >>> 0;
    bars.push(4 + (h % 17));
  }
  return bars;
}

function avatarHTML(name, color, emoji, size = 49) {
  const p = PALETTES[color % PALETTES.length];
  const cls = `avatar avatar-${size}${emoji ? ' emoji' : ''}`;
  return `<span class="${cls}" style="--c1:${p[0]};--c2:${p[1]}">${emoji ? esc(emoji) : esc(initials(name))}</span>`;
}
function setAvatar(el, name, color, emoji) {
  if (!el) return;
  const p = PALETTES[color % PALETTES.length];
  el.style.setProperty('--c1', p[0]);
  el.style.setProperty('--c2', p[1]);
  el.textContent = emoji || initials(name);
  el.classList.toggle('emoji', !!emoji);
}
