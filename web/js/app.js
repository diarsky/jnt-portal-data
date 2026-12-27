const STORAGE_KEY = 'jnt_authtoken_v1';
let currentToken = '';
let isAdmin = false;

let tarikanDB = [];
let logsList = [];
let selectedLogDetail = null;
let showLogPayload = false;

let openTabIds = [];
let activeTabId = 'logs';
let popupCopyValue = '';

const sessionBadge = document.getElementById('sessionBadge');
const tokenShort = document.getElementById('tokenShort');
const sessionBtns = document.getElementById('sessionBtns');
const btnOpenLoginModal = document.getElementById('btnOpenLoginModal');
const tabBtnPortal = document.getElementById('tabBtnPortal');
const viewPortal = document.getElementById('view-portal');
const viewLogs = document.getElementById('view-logs');
const viewWorkspace = document.getElementById('view-workspace');
const tokenInput = document.getElementById('tokenInput');
const tokenCount = document.getElementById('tokenCount');
const saveTokenBtn = document.getElementById('saveTokenBtn');
const gateAlert = document.getElementById('gateAlert');

tokenInput.addEventListener('input', () => {
  tokenInput.value = tokenInput.value.trim();
  tokenCount.textContent = tokenInput.value.length + ' / 32';
});
tokenInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitNewToken(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { closePopup(); closeDbModal(); closeLoginModal(); }
});

window.addEventListener('DOMContentLoaded', async () => {
  await Promise.all([loadTarikanDatabase(), loadLogsFromServer()]);

  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved && saved.length === 32) {
    tokenInput.value = saved;
    tokenCount.textContent = '32 / 32';
    await verifyToken(saved, true);
  } else {
    enterGuestMode();
  }
});

// ================= AUTH & ACCESS MODES =================
function openLoginModal() {
  gateAlert.classList.add('hidden');
  document.getElementById('loginModal').classList.remove('hidden');
  setTimeout(() => tokenInput.focus(), 50);
}

function closeLoginModal() {
  document.getElementById('loginModal').classList.add('hidden');
}

function enterAdminMode(token) {
  currentToken = token;
  isAdmin = true;
  localStorage.setItem(STORAGE_KEY, token);

  sessionBadge.className = 'pill ok';
  sessionBadge.textContent = 'ADMIN AKTIF';
  tokenShort.textContent = token.slice(0, 6) + '...' + token.slice(-4);

  btnOpenLoginModal.classList.add('hidden');
  sessionBtns.classList.remove('hidden');
  tabBtnPortal.classList.remove('hidden');
  document.getElementById('btnClearAllLogs').classList.remove('hidden');
  document.getElementById('logSubHeader').textContent =
    'Mode Administrator (Hak Akses Penuh): Anda dapat melihat seluruh riwayat maupun menghapus log yang tidak diperlukan.';

  closeLoginModal();
  renderPortalGrid();
  renderLogsTable();
  if (selectedLogDetail) renderLogDetailPanel(selectedLogDetail);
  activateTab('portal');
}

function enterGuestMode() {
  currentToken = '';
  isAdmin = false;

  // Tutup tab eksekusi yang terbuka jika sebelumnya admin logout
  openTabIds = [];
  document.getElementById('workspacePanes').innerHTML = '';

  sessionBadge.className = 'pill guest';
  sessionBadge.textContent = 'PUBLIK • VIEW-ONLY';
  tokenShort.textContent = '';

  btnOpenLoginModal.classList.remove('hidden');
  sessionBtns.classList.add('hidden');
  tabBtnPortal.classList.add('hidden');
  document.getElementById('btnClearAllLogs').classList.add('hidden');
  document.getElementById('logSubHeader').textContent =
    'Mode Publik (View-Only): Seluruh riwayat tarikan dapat dilihat kapan saja hingga dihapus oleh Administrator.';

  renderTabBar();
  renderLogsTable();
  if (selectedLogDetail) renderLogDetailPanel(selectedLogDetail);
  activateTab('logs');
}

function revokeToken() {
  localStorage.removeItem(STORAGE_KEY);
  tokenInput.value = '';
  tokenCount.textContent = '0 / 32';
  enterGuestMode();
}

function verifyStoredToken() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved) verifyToken(saved, false);
}

function submitNewToken() {
  const t = tokenInput.value.trim();
  if (t.length !== 32) {
    gateAlert.textContent = 'Panjang token harus tepat 32 karakter (saat ini ' + t.length + ').';
    gateAlert.classList.remove('hidden');
    return;
  }
  verifyToken(t, false);
}

async function verifyToken(token, isAuto) {
  sessionBadge.className = 'pill wait';
  sessionBadge.textContent = 'Memvalidasi...';
  saveTokenBtn.disabled = true;
  saveTokenBtn.textContent = 'Memeriksa Token...';

  const authCfg = getTarikanById('check_authtoken') || {
    url: 'https://jmsgw.jntexpress.id/authn/checkToken',
    headers: { accept: 'application/json, text/plain, */*', lang: 'ID', langtype: 'ID', routename: 'checkToken', timezone: 'GMT+0700' }
  };

  try {
    const res = await fetch(authCfg.url, {
      method: 'GET',
      headers: { ...authCfg.headers, authtoken: token }
    });
    const raw = await res.text();
    let data = null;
    try { data = JSON.parse(raw); } catch (_) {}

    if (data && data.code === 1 && data.succ === true && data.data === true && !data.fail) {
      enterAdminMode(token);
    } else {
      localStorage.removeItem(STORAGE_KEY);
      enterGuestMode();
      if (!isAuto) {
        openLoginModal();
        gateAlert.textContent = (data && data.msg) ? data.msg : 'Token tidak valid / kadaluarsa (HTTP ' + res.status + ')';
        gateAlert.classList.remove('hidden');
      }
    }
  } catch (err) {
    enterGuestMode();
    if (!isAuto) {
      openLoginModal();
      gateAlert.textContent = 'Gagal menghubungi gateway: ' + err.message;
      gateAlert.classList.remove('hidden');
    }
  } finally {
    saveTokenBtn.disabled = false;
    saveTokenBtn.textContent = 'Verifikasi & Masuk Admin';
  }
}

// ================= DATABASE TARIKAN =================
async function loadTarikanDatabase() {
  try {
    const res = await fetch('/api/tarikan');
    if (res.ok) {
      tarikanDB = await res.json();
      populateLogServiceFilter();
      renderPortalGrid();
      renderTabBar();
    }
  } catch (err) {
    console.error('Gagal memuat DB tarikan:', err);
  }
}

function getTarikanById(id) {
  return tarikanDB.find(t => t.id === id) || null;
}

// ================= RECORD & VIEW SQLITE LOGS =================
async function recordTarikanLog(entry) {
  if (!isAdmin || !currentToken) return;
  try {
    const res = await fetch('/api/logs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': currentToken
      },
      body: JSON.stringify(entry)
    });
    if (res.ok) {
      await loadLogsFromServer();
    }
  } catch (err) {
    console.error('Gagal menyimpan log ke SQLite:', err);
  }
}

async function loadLogsFromServer() {
  try {
    const res = await fetch('/api/logs');
    if (res.ok) {
      logsList = await res.json();
      document.getElementById('navLogCount').textContent = logsList.length;
      renderLogsTable();
    }
  } catch (err) {
    console.error('Gagal memuat logs:', err);
  }
}

function populateLogServiceFilter() {
  const sel = document.getElementById('filterLogService');
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = '<option value="">Semua Layanan</option>' +
    tarikanDB.map(t => '<option value="' + escapeHtml(t.id) + '">' + escapeHtml(t.name) + '</option>').join('');
  sel.value = prev;
}

function renderLogsTable() {
  const wrap = document.getElementById('logsTableWrap');
  if (!wrap) return;

  const q = (document.getElementById('searchLogInput')?.value || '').trim().toLowerCase();
  const svcFilter = document.getElementById('filterLogService')?.value || '';

  const filtered = logsList.filter(item => {
    if (svcFilter && item.tarikan_id !== svcFilter) return false;
    if (!q) return true;
    return (
      String(item.id).includes(q) ||
      item.tarikan_name.toLowerCase().includes(q) ||
      (item.keywords_summary || '').toLowerCase().includes(q) ||
      item.created_at.toLowerCase().includes(q)
    );
  });

  if (filtered.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Belum ada log hasil tarikan yang tersimpan di database.</div>';
    return;
  }

  const rowsHtml = filtered.map(item => {
    const isSel = selectedLogDetail && selectedLogDetail.id === item.id;
    return (
      '<tr class="' + (isSel ? 'selected-row' : '') + '" style="cursor:pointer;" onclick="openLogDetail(' + item.id + ')">' +
        '<td class="col-no">#' + item.id + '</td>' +
        '<td class="col-time">' + escapeHtml(item.created_at) + '</td>' +
        '<td><strong>' + escapeHtml(item.tarikan_name) + '</strong> <span class="card-tag method">' + escapeHtml(item.method) + '</span></td>' +
        '<td style="font-family:monospace;font-size:0.8rem;max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="' + escapeHtml(item.keywords_summary) + '">' +
          escapeHtml(item.keywords_summary || '-') +
        '</td>' +
        '<td><span class="status-tag' + (item.is_success ? ' delivered' : '') + '">HTTP ' + item.http_status + ' • ' + item.elapsed_ms + 'ms</span></td>' +
        '<td style="font-family:monospace;font-size:0.76rem;color:#64748b;">' + escapeHtml(item.actor_token_hint || '-') + '</td>' +
        '<td class="col-act" style="width:120px;">' +
          '<button class="btn-light btn-xs" onclick="event.stopPropagation();openLogDetail(' + item.id + ')">Lihat</button>' +
          (isAdmin
            ? ' <button class="btn-light btn-xs" style="color:#dc2626;" title="Hapus Log" onclick="event.stopPropagation();deleteLogById(' + item.id + ')">🗑</button>'
            : '') +
        '</td>' +
      '</tr>'
    );
  }).join('');

  wrap.innerHTML =
    '<table class="jms-table">' +
      '<thead><tr><th class="col-no">ID</th><th>Waktu Tarikan</th><th>Layanan</th><th>Parameter / Resi</th><th>Status</th><th>Admin</th><th class="col-act">Aksi</th></tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody>' +
    '</table>';
}

async function openLogDetail(id) {
  try {
    const res = await fetch('/api/logs/detail?id=' + encodeURIComponent(id));
    if (!res.ok) {
      alert('Gagal membuka detail log.');
      return;
    }
    selectedLogDetail = await res.json();
    renderLogsTable();
    renderLogDetailPanel(selectedLogDetail);
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

function renderLogDetailPanel(detail) {
  const sec = document.getElementById('logDetailSection');
  sec.classList.remove('hidden');

  document.getElementById('logDetailTitle').textContent = 'Log #' + detail.id + ' — ' + detail.tarikan_name;
  const badge = document.getElementById('logDetailBadge');
  badge.textContent = 'HTTP ' + detail.http_status + ' • ' + detail.elapsed_ms + ' ms';
  badge.classList.toggle('delivered', Boolean(detail.is_success));

  document.getElementById('logDetailMeta').textContent =
    detail.created_at + (detail.actor_token_hint ? ' • oleh ' + detail.actor_token_hint : '');

  const delBtn = document.getElementById('btnDeleteSelectedLog');
  delBtn.classList.toggle('hidden', !isAdmin);

  const payloadBox = document.getElementById('logPayloadBox');
  payloadBox.textContent = 'Request URL: ' + detail.method + ' ' + detail.url + '\n\nPayload:\n' + (detail.request_payload || 'null');
  payloadBox.classList.toggle('hidden', !showLogPayload);

  const body = document.getElementById('logDetailViewerBody');
  let parsedJson = null;
  try { parsedJson = JSON.parse(detail.response_json); } catch (_) {}

  if (detail.renderer === 'jms_tracking' && parsedJson && typeof renderJmsLogViewer === 'function') {
    renderJmsLogViewer(body, parsedJson, detail.keywords_summary);
  } else {
    const pretty = parsedJson ? JSON.stringify(parsedJson, null, 2) : detail.response_json;
    body.innerHTML = buildSmartTableFromJson(parsedJson, pretty);
  }
}

function toggleLogPayloadBox() {
  showLogPayload = !showLogPayload;
  const box = document.getElementById('logPayloadBox');
  if (box) box.classList.toggle('hidden', !showLogPayload);
}

function copySelectedLogJson() {
  if (selectedLogDetail && selectedLogDetail.response_json) {
    copyText(selectedLogDetail.response_json);
  }
}

function downloadSelectedLogJson() {
  if (!selectedLogDetail) return;
  const blob = new Blob([selectedLogDetail.response_json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'log-' + selectedLogDetail.id + '-' + selectedLogDetail.tarikan_id + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

async function deleteLogById(id) {
  if (!isAdmin || !currentToken) return;
  if (!confirm('Hapus permanen Log #' + id + ' dari SQLite?')) return;

  try {
    const res = await fetch('/api/logs/delete?id=' + encodeURIComponent(id), {
      method: 'POST',
      headers: { 'X-Admin-Token': currentToken }
    });
    const out = await res.json();
    if (!res.ok) {
      alert(out.error || 'Gagal menghapus log');
      return;
    }
    if (selectedLogDetail && selectedLogDetail.id === id) {
      selectedLogDetail = null;
      document.getElementById('logDetailSection').classList.add('hidden');
    }
    await loadLogsFromServer();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

function deleteCurrentLogDetail() {
  if (selectedLogDetail) deleteLogById(selectedLogDetail.id);
}

async function clearAllLogsAdmin() {
  if (!isAdmin || !currentToken) return;
  if (!confirm('Hapus SEMUA riwayat log dari database SQLite? Tindakan ini tidak bisa dibatalkan.')) return;

  try {
    const res = await fetch('/api/logs/clear', {
      method: 'POST',
      headers: { 'X-Admin-Token': currentToken }
    });
    const out = await res.json();
    if (!res.ok) {
      alert(out.error || 'Gagal mengosongkan log');
      return;
    }
    selectedLogDetail = null;
    document.getElementById('logDetailSection').classList.add('hidden');
    await loadLogsFromServer();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

// ================= DYNAMIC TAB WORKSPACE =================
function openServiceTab(id) {
  if (!isAdmin) return;
  const cfg = getTarikanById(id);
  if (!cfg) return;

  if (!openTabIds.includes(id)) {
    openTabIds.push(id);
    mountServicePane(cfg);
  }
  activateTab(id);
  renderPortalGrid();
}

function closeServiceTab(e, id) {
  if (e) e.stopPropagation();
  openTabIds = openTabIds.filter(x => x !== id);

  const pane = document.getElementById('pane-' + id);
  if (pane) pane.remove();

  if (activeTabId === id) {
    const fallback = openTabIds.length > 0 ? openTabIds[openTabIds.length - 1] : 'portal';
    activateTab(fallback);
  } else {
    renderTabBar();
  }
  renderPortalGrid();
}

function activateTab(tabId) {
  if (!isAdmin && tabId !== 'logs') {
    tabId = 'logs';
  }
  activeTabId = tabId;

  viewPortal.classList.toggle('hidden', tabId !== 'portal');
  viewLogs.classList.toggle('hidden', tabId !== 'logs');

  const isServiceTab = tabId !== 'portal' && tabId !== 'logs';
  viewWorkspace.classList.toggle('hidden', !isServiceTab);
  if (isServiceTab) {
    document.querySelectorAll('.service-pane').forEach(p => {
      p.classList.toggle('hidden', p.id !== 'pane-' + tabId);
    });
  }
  renderTabBar();
}

function renderTabBar() {
  tabBtnPortal.classList.toggle('active', activeTabId === 'portal');
  document.getElementById('tabBtnLogs').classList.toggle('active', activeTabId === 'logs');

  const container = document.getElementById('openedTabsContainer');
  container.innerHTML = '';

  if (!isAdmin) return;

  openTabIds.forEach(id => {
    const cfg = getTarikanById(id);
    if (!cfg) return;
    const btn = document.createElement('button');
    btn.className = 'dyn-tab' + (activeTabId === id ? ' active' : '');
    btn.onclick = () => activateTab(id);
    btn.innerHTML =
      '<span>' + escapeHtml(cfg.name) + '</span>' +
      '<span class="tab-close" title="Tutup Tab" onclick="closeServiceTab(event, \'' + escapeHtml(id) + '\')">✕</span>';
    container.appendChild(btn);
  });
}

function mountServicePane(cfg) {
  const host = document.getElementById('workspacePanes');
  const pane = document.createElement('div');
  pane.id = 'pane-' + cfg.id;
  pane.className = 'service-pane';
  host.appendChild(pane);

  if (cfg.renderer === 'jms_tracking' && typeof mountJmsTrackingPane === 'function') {
    mountJmsTrackingPane(pane, cfg);
  } else {
    mountUniversalPane(pane, cfg);
  }
}

// ================= BERANDA PORTAL GRID =================
function renderPortalGrid() {
  const grid = document.getElementById('portalGrid');
  if (!grid) return;
  const q = (document.getElementById('searchServiceInput')?.value || '').trim().toLowerCase();

  const filtered = tarikanDB.filter(item =>
    !q ||
    item.name.toLowerCase().includes(q) ||
    item.category.toLowerCase().includes(q) ||
    item.url.toLowerCase().includes(q) ||
    (item.description || '').toLowerCase().includes(q)
  );

  grid.innerHTML = filtered.map(item => {
    const isOpen = openTabIds.includes(item.id);
    const shortUrl = item.url.replace(/^https?:\/\/[^/]+/, '');
    return (
      '<div class="portal-card' + (isOpen ? ' is-open' : '') + '">' +
        '<div>' +
          '<div class="card-badges">' +
            '<span class="card-tag">' + escapeHtml(item.category || 'LAYANAN') + '</span>' +
            '<span class="card-tag method">' + escapeHtml(item.method) + '</span>' +
            (isOpen ? '<span class="card-tag open-tag">TAB TERBUKA</span>' : '') +
          '</div>' +
          '<h3>' + escapeHtml(item.name) + '</h3>' +
          '<p>' + escapeHtml(item.description || 'Tarikan gateway custom.') + '</p>' +
          '<div class="endpoint-preview">' + escapeHtml(shortUrl) + '</div>' +
        '</div>' +
        '<div class="card-footer-btns">' +
          '<button class="btn-red" onclick="openServiceTab(\'' + escapeHtml(item.id) + '\')">' +
            (isOpen ? 'Fokus ke Tab →' : 'Buka Tab Layanan →') +
          '</button>' +
          '<div style="display:flex;gap:4px;">' +
            '<button class="btn-light btn-xs" onclick="openDbModal(\'' + escapeHtml(item.id) + '\')">Edit</button>' +
            '<button class="btn-light btn-xs" onclick="cloneTarikan(\'' + escapeHtml(item.id) + '\')">Duplikat</button>' +
            (!item.protected ? '<button class="btn-light btn-xs" style="color:#dc2626;" onclick="deleteTarikan(\'' + escapeHtml(item.id) + '\')">Hapus</button>' : '') +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

// ================= DATABASE CRUD MODAL =================
function openDbModal(editId = null) {
  if (!isAdmin) return;
  const modal = document.getElementById('dbModal');
  const idInput = document.getElementById('dbId');

  if (editId) {
    const cfg = getTarikanById(editId);
    if (!cfg) return;
    document.getElementById('dbModalTitle').textContent = 'Edit Base Tarikan: ' + cfg.name;
    idInput.value = cfg.id;
    idInput.disabled = true;
    document.getElementById('dbName').value = cfg.name;
    document.getElementById('dbCategory').value = cfg.category || '';
    document.getElementById('dbMethod').value = cfg.method || 'POST';
    document.getElementById('dbRenderer').value = cfg.renderer || 'universal';
    document.getElementById('dbUrl').value = cfg.url;
    document.getElementById('dbDesc').value = cfg.description || '';
    document.getElementById('dbHeaders').value = JSON.stringify(cfg.headers || {}, null, 2);
    document.getElementById('dbPayload').value = JSON.stringify(cfg.payload_template, null, 2);
    document.getElementById('dbFields').value = JSON.stringify(cfg.fields || [], null, 2);
  } else {
    document.getElementById('dbModalTitle').textContent = 'Tambah Base Tarikan Baru ke SQLite';
    idInput.value = '';
    idInput.disabled = false;
    document.getElementById('dbName').value = '';
    document.getElementById('dbCategory').value = 'CUSTOM';
    document.getElementById('dbMethod').value = 'POST';
    document.getElementById('dbRenderer').value = 'universal';
    document.getElementById('dbUrl').value = 'https://jmsgw.jntexpress.id/';
    document.getElementById('dbDesc').value = '';
    document.getElementById('dbHeaders').value = JSON.stringify({
      accept: 'application/json, text/plain, */*',
      'content-type': 'application/json;charset=UTF-8',
      lang: 'ID',
      langtype: 'ID',
      routename: '',
      timezone: 'GMT+0700'
    }, null, 2);
    document.getElementById('dbPayload').value = JSON.stringify({
      current: 1,
      size: 250,
      waybillList: '{{waybills}}'
    }, null, 2);
    document.getElementById('dbFields').value = JSON.stringify([
      {
        key: 'waybills',
        label: 'Daftar Resi',
        type: 'textarea_list',
        default: '',
        placeholder: 'Pisahkan dengan baris baru atau koma...'
      }
    ], null, 2);
  }
  modal.classList.remove('hidden');
}

function cloneTarikan(id) {
  const src = getTarikanById(id);
  if (!src) return;
  openDbModal(null);
  document.getElementById('dbModalTitle').textContent = 'Duplikat dari: ' + src.name;
  document.getElementById('dbId').value = src.id + '_copy';
  document.getElementById('dbName').value = src.name + ' (Copy)';
  document.getElementById('dbCategory').value = src.category || 'CUSTOM';
  document.getElementById('dbMethod').value = src.method;
  document.getElementById('dbRenderer').value = src.renderer;
  document.getElementById('dbUrl').value = src.url;
  document.getElementById('dbDesc').value = src.description || '';
  document.getElementById('dbHeaders').value = JSON.stringify(src.headers || {}, null, 2);
  document.getElementById('dbPayload').value = JSON.stringify(src.payload_template, null, 2);
  document.getElementById('dbFields').value = JSON.stringify(src.fields || [], null, 2);
}

function closeDbModal() {
  document.getElementById('dbModal').classList.add('hidden');
}

async function saveDbForm() {
  if (!isAdmin || !currentToken) return;
  const id = document.getElementById('dbId').value.trim().replace(/\s+/g, '_').toLowerCase();
  const name = document.getElementById('dbName').value.trim();
  const url = document.getElementById('dbUrl').value.trim();

  if (!id || !name || !url) {
    alert('ID, Nama Layanan, dan Request URL wajib diisi.');
    return;
  }

  let headers, payloadTemplate, fields;
  try {
    headers = JSON.parse(document.getElementById('dbHeaders').value || '{}');
    payloadTemplate = JSON.parse(document.getElementById('dbPayload').value || 'null');
    fields = JSON.parse(document.getElementById('dbFields').value || '[]');
  } catch (err) {
    alert('Format JSON pada Headers / Payload / Fields tidak valid:\n' + err.message);
    return;
  }

  const body = {
    id,
    name,
    category: document.getElementById('dbCategory').value.trim() || 'CUSTOM',
    description: document.getElementById('dbDesc').value.trim(),
    renderer: document.getElementById('dbRenderer').value,
    method: document.getElementById('dbMethod').value,
    url,
    headers,
    payload_template: payloadTemplate,
    fields
  };

  try {
    const res = await fetch('/api/tarikan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': currentToken
      },
      body: JSON.stringify(body)
    });
    const out = await res.json();
    if (!res.ok) {
      alert(out.error || 'Gagal menyimpan');
      return;
    }
    tarikanDB = out.items;
    populateLogServiceFilter();
    closeDbModal();
    renderPortalGrid();
    renderTabBar();

    if (openTabIds.includes(id)) {
      const oldPane = document.getElementById('pane-' + id);
      if (oldPane) oldPane.remove();
      mountServicePane(getTarikanById(id));
      activateTab(activeTabId);
    }
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

async function deleteTarikan(id) {
  if (!isAdmin || !currentToken) return;
  if (!confirm('Hapus base tarikan "' + id + '" dari SQLite?')) return;
  try {
    const res = await fetch('/api/tarikan/delete?id=' + encodeURIComponent(id), {
      method: 'POST',
      headers: { 'X-Admin-Token': currentToken }
    });
    const out = await res.json();
    if (!res.ok) {
      alert(out.error || 'Gagal menghapus');
      return;
    }
    tarikanDB = out.items;
    populateLogServiceFilter();
    if (openTabIds.includes(id)) closeServiceTab(null, id);
    renderPortalGrid();
  } catch (err) {
    alert('Error: ' + err.message);
  }
}

function exportDatabase() {
  const blob = new Blob([JSON.stringify(tarikanDB, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tarikan-database-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  URL.revokeObjectURL(url);
}

async function importDatabase(e) {
  const file = e.target.files[0];
  if (!file || !isAdmin || !currentToken) return;
  try {
    const text = await file.text();
    const items = JSON.parse(text);
    const res = await fetch('/api/tarikan/import', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Token': currentToken
      },
      body: JSON.stringify(items)
    });
    const out = await res.json();
    if (!res.ok) {
      alert(out.error || 'Gagal import database');
      return;
    }
    tarikanDB = out.items;
    populateLogServiceFilter();
    renderPortalGrid();
    alert('Database berhasil diimpor (' + tarikanDB.length + ' tarikan).');
  } catch (err) {
    alert('File JSON tidak valid: ' + err.message);
  } finally {
    e.target.value = '';
  }
}

// ================= SHARED POPUP & HELPERS =================
function showPopup(title, pairs, copyVal) {
  document.getElementById('popupTitle').textContent = title;
  popupCopyValue = copyVal || '';
  const copyBtn = document.getElementById('popupCopyBtn');
  copyBtn.classList.toggle('hidden', !popupCopyValue);

  document.getElementById('popupBody').innerHTML = pairs.map(([k, v]) =>
    '<div class="kv-row"><span class="kv-key">' + escapeHtml(k) + '</span><span class="kv-val">' + escapeHtml(String(v)) + '</span></div>'
  ).join('');
  document.getElementById('infoPopup').classList.remove('hidden');
}

function closePopup() {
  document.getElementById('infoPopup').classList.add('hidden');
}

function copyPopupMainValue() {
  if (popupCopyValue) copyText(popupCopyValue);
}

function copyText(txt) {
  navigator.clipboard.writeText(txt);
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}