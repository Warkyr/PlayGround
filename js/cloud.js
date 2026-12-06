import { SAVE_KEY, GOOGLE_CLIENT_ID } from './config.js';

/* ============================================================
   GOOGLE DRIVE CLOUD SAVES
   ------------------------------------------------------------
   Optional, serverless cloud backup. The player signs in with
   Google Identity Services and the save JSON is stored in the
   hidden `appDataFolder` of their own Drive. No secret and no
   backend are required: the OAuth Client ID is public.

   Everything degrades gracefully to the local save when the
   feature is not configured or the player is offline.
   ============================================================ */

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const IDENTITY_SCOPES = 'openid email profile';
const SAVE_FILE = 'sabor-e-cia-save.json';
const CLOUD_PREF_KEY = 'sabor-e-cia-cloud-v1';
const CLOUD_DELETE_KEY = 'sabor-e-cia-cloud-delete-v1';
const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const GIS_SRC = 'https://accounts.google.com/gsi/client';

const listeners = new Set();
const state = {
  status: 'disabled', // disabled | idle | connecting | connected | syncing | conflict | error
  email: '',
  error: '',
  lastSync: 0,
  auto: true
};
let token = null;
let tokenExpiresAt = 0;
let gisPromise = null;
let fileId = null;
let pendingRemote = null;
let saveTimer = null;
let busy = false;

function clientId() {
  if (typeof window !== 'undefined' && window.SABOR_CLOUD_CLIENT_ID) {
    return String(window.SABOR_CLOUD_CLIENT_ID).trim();
  }
  return String(GOOGLE_CLIENT_ID || '').trim();
}
function configured() {
  return !!clientId();
}

function emit(patch) {
  Object.assign(state, patch);
  const snapshot = getCloudState();
  for (const cb of listeners) {
    try { cb(snapshot); } catch (e) { /* a listener must never break syncing */ }
  }
}
export function getCloudState() {
  return {
    ...state,
    configured: configured(),
    hasPendingRemote: !!pendingRemote
  };
}
export function onCloudChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
export function cloudConfigured() {
  return configured();
}

function loadPrefs() {
  try {
    const raw = localStorage.getItem(CLOUD_PREF_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (data && typeof data === 'object') state.auto = data.auto !== false;
  } catch (e) { /* ignore */ }
}
function savePrefs() {
  try {
    localStorage.setItem(CLOUD_PREF_KEY, JSON.stringify({ auto: !!state.auto }));
  } catch (e) { /* ignore */ }
}
export function setCloudAuto(on) {
  state.auto = !!on;
  savePrefs();
  emit({ auto: state.auto });
}

export function markCloudDeletePending() {
  try { localStorage.setItem(CLOUD_DELETE_KEY, '1'); } catch (e) { /* ignore */ }
}
export function cloudDeletePending() {
  try { return localStorage.getItem(CLOUD_DELETE_KEY) === '1'; } catch (e) { return false; }
}
export function clearCloudDeletePending() {
  try { localStorage.removeItem(CLOUD_DELETE_KEY); } catch (e) { /* ignore */ }
}

function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (gisPromise) return gisPromise;
  gisPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-gis-client]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Não foi possível carregar o login Google.')));
      return;
    }
    const script = document.createElement('script');
    script.src = GIS_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.gisClient = '1';
    script.onload = () => resolve();
    script.onerror = () => {
      gisPromise = null;
      reject(new Error('Não foi possível carregar o login Google.'));
    };
    document.head.appendChild(script);
  });
  return gisPromise;
}

function requestToken({ prompt = '' } = {}) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let client;
    try {
      client = window.google.accounts.oauth2.initTokenClient({
        client_id: clientId(),
        scope: [DRIVE_SCOPE, IDENTITY_SCOPES].join(' '),
        ux_mode: 'popup',
        callback: (resp) => {
          if (settled) return;
          settled = true;
          if (!resp || resp.error) {
            reject(new Error(resp?.error_description || resp?.error || 'Login cancelado.'));
            return;
          }
          token = resp.access_token;
          const expires = Math.max(30, (Number(resp.expires_in) || 3600) - 60);
          tokenExpiresAt = Date.now() + expires * 1000;
          resolve(token);
        }
      });
    } catch (e) {
      reject(new Error('OAuth Client ID inválido ou origem não autorizada.'));
      return;
    }
    try {
      client.requestAccessToken({ prompt });
    } catch (e) {
      if (!settled) {
        settled = true;
        reject(new Error('O navegador bloqueou a janela de login. Abra o jogo diretamente e tente de novo.'));
      }
    }
  });
}

function tokenValid() {
  return !!token && Date.now() < tokenExpiresAt;
}
async function ensureToken() {
  if (tokenValid()) return token;
  await loadGis();
  return requestToken({ prompt: '' });
}

async function api(url, opts = {}) {
  await ensureToken();
  const headers = { ...(opts.headers || {}), Authorization: 'Bearer ' + token };
  const res = await fetch(url, { ...opts, headers });
  if (res.status === 401) {
    token = null;
    tokenExpiresAt = 0;
    throw new Error('A sessão do Google expirou. Conecte novamente.');
  }
  if (!res.ok) {
    let message = `Erro ${res.status} no Google Drive.`;
    try {
      const body = await res.json();
      if (body?.error?.message) message = body.error.message;
    } catch (e) { /* response may not be JSON */ }
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  return res;
}

async function fetchEmail() {
  try {
    const res = await api('https://www.googleapis.com/oauth2/v3/userinfo');
    const body = await res.json();
    return body.email || '';
  } catch (e) {
    return '';
  }
}

async function findFile() {
  const q = encodeURIComponent(`name='${SAVE_FILE}' and trashed=false`);
  const res = await api(`${DRIVE_API}/files?spaces=appDataFolder&orderBy=modifiedTime%20desc&fields=files(id,name,modifiedTime,size)&q=${q}`);
  const body = await res.json();
  const file = (body.files || [])[0] || null;
  fileId = file ? file.id : null;
  return file;
}

export async function connectCloud() {
  if (!configured()) {
    emit({ status: 'disabled' });
    throw new Error('Nuvem não configurada. Adicione um OAuth Client ID em js/config.js.');
  }
  if (busy) throw new Error('Conexão já em andamento.');
  busy = true;
  emit({ status: 'connecting', error: '' });
  try {
    await loadGis();
    await requestToken({ prompt: 'select_account' });
    const email = await fetchEmail();
    await findFile();
    emit({ status: 'connected', email, error: '' });
    return getCloudState();
  } catch (e) {
    emit({ status: 'error', error: e.message || 'Falha ao conectar ao Google.' });
    throw e;
  } finally {
    busy = false;
  }
}

export async function disconnectCloud() {
  const revoked = token;
  token = null;
  tokenExpiresAt = 0;
  fileId = null;
  pendingRemote = null;
  if (revoked && window.google?.accounts?.oauth2?.revoke) {
    try { window.google.accounts.oauth2.revoke(revoked, () => {}); } catch (e) { /* ignore */ }
  }
  emit({ status: configured() ? 'idle' : 'disabled', email: '', error: '' });
}

export async function pullCloudSave() {
  if (!configured()) return null;
  emit({ status: 'syncing', error: '' });
  try {
    if (!fileId) await findFile();
    if (!fileId) {
      emit({ status: 'connected', error: '' });
      return null;
    }
    const res = await api(`${DRIVE_API}/files/${fileId}?alt=media`);
    const text = (await res.text()).trim();
    // An empty or damaged cloud file should not lock the player out: treat it
    // as "no cloud save" so the local save can be uploaded over it.
    if (!text) {
      emit({ status: 'connected', error: '' });
      return null;
    }
    let data = null;
    try { data = JSON.parse(text); } catch (e) { data = null; }
    emit({ status: 'connected', error: '' });
    return data && typeof data === 'object' && !Array.isArray(data) ? data : null;
  } catch (e) {
    emit({ status: 'error', error: e.message || 'Falha ao ler o save da nuvem.' });
    throw e;
  }
}

function localSaveJSON() {
  try { return localStorage.getItem(SAVE_KEY); } catch (e) { return null; }
}

async function createFile(json) {
  const res = await api(`${DRIVE_API}/files`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: SAVE_FILE,
      parents: ['appDataFolder'],
      appProperties: { app: 'sabor-e-cia' }
    })
  });
  const body = await res.json();
  fileId = body.id || null;
  if (!fileId) throw new Error('O Google Drive não devolveu o arquivo criado.');
  // The metadata call creates an empty file; upload the actual save next.
  await updateFile(json);
  return fileId;
}

async function updateFile(json) {
  await api(`${DRIVE_UPLOAD}/files/${fileId}?uploadType=media`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: json
  });
}

export async function pushCloudSave() {
  if (!configured()) return false;
  const json = localSaveJSON();
  if (!json) throw new Error('Ainda não há um save local para enviar.');
  emit({ status: 'syncing', error: '' });
  try {
    if (!fileId) await findFile();
    if (!fileId) {
      await createFile(json);
    } else {
      try {
        await updateFile(json);
      } catch (e) {
        // The file may have been deleted on another device (or by "Apagar
        // progresso"); recreate it instead of leaving sync stuck.
        if (e.status !== 404) throw e;
        fileId = null;
        await createFile(json);
      }
    }
    emit({ status: 'connected', lastSync: Date.now(), error: '' });
    return true;
  } catch (e) {
    emit({ status: 'error', error: e.message || 'Falha ao enviar o save.' });
    throw e;
  }
}

export async function deleteCloudSave() {
  if (!configured()) return false;
  try {
    if (!fileId) await findFile();
    if (!fileId) return true;
    await api(`${DRIVE_API}/files/${fileId}`, { method: 'DELETE' });
    fileId = null;
    return true;
  } catch (e) {
    emit({ status: 'error', error: e.message || 'Falha ao apagar o save da nuvem.' });
    return false;
  }
}

export function setPendingRemote(data) {
  pendingRemote = data && typeof data === 'object' ? data : null;
  emit({ status: pendingRemote ? 'conflict' : 'connected', error: '' });
}
export function takePendingRemote() {
  const data = pendingRemote;
  pendingRemote = null;
  if (state.status === 'conflict') emit({ status: 'connected', error: '' });
  return data;
}

// Debounced autosave. Only runs while connected and with auto-sync enabled.
export function scheduleCloudSave(delay = 6000) {
  if (!configured() || !state.auto || state.status !== 'connected') return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    if (state.status !== 'connected') return;
    pushCloudSave().catch(() => { /* surfaced in the settings panel */ });
  }, delay);
}

export function initCloud() {
  loadPrefs();
  emit({ status: configured() ? 'idle' : 'disabled', error: '' });
}
