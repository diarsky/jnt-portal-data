// web/js/services/monitoring-tiket.js
// Classic script mengikuti pola tracking.js & universal.js (tanpa ES module export)

const MONITORING_TIKET_CONFIG = {
  id: 'monitoring_tiket',
  name: 'Monitoring Tiket',
  endpoint: '/servicequality/workOrder/page',
  method: 'POST',
  defaultSize: 100,
  headers: {
    accept: 'application/json, text/plain, */*',
    'content-type': 'application/json;charset=UTF-8',
    lang: 'ID',
    langtype: 'ID',
    routename: 'ordinaryOrder',
    routernamelist:
      '%E6%9C%8D%E5%8A%A1%E8%B4%A8%E9%87%8F%3E%E5%AE%A2%E6%9C%8D%3E%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86%3E%E6%99%AE%E9%80%9A%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86',
    timezone: 'GMT+0700',
  },
};

const MT_COL_PREFS_KEY = 'jnt_mt_col_prefs_v1';

// 54 field sesuai urutan dan masking (array agar label duplikat "Nama Pelanggan" tidak saling menimpa)
const MONITORING_TIKET_FIELDS = [
  { key: 'workOrderNo', label: 'No. WO' },
  { key: 'waybillNo', label: 'No. Waybill' },
  { key: 'orderSourceName', label: 'Sumber Order' },
  { key: 'pickCustomerCode', label: 'Kode Pelanggan' },
  { key: 'pickCustomerName', label: 'Nama Pelanggan' },
  { key: 'shopName', label: 'Shop Name' },
  { key: 'codTypeName', label: 'Metode Pembayaran' },
  { key: 'sourceName', label: 'Sumber' },
  { key: 'customerTypeName', label: 'Tipe Pelanggan' },
  { key: 'customerName', label: 'Nama Pelanggan' },
  { key: 'customerPhone', label: 'No. Telp Pelanggan' },
  { key: 'firstTypeName', label: 'Kategori Pertama' },
  { key: 'secondTypeName', label: 'Kategori Kedua' },
  { key: 'problemDescription', label: 'Penjabaran Masalah' },
  { key: 'recordGroupName', label: 'Grup Rekam' },
  { key: 'isLiabilityDesc', label: 'Apakah Pertanggungjawaban' },
  { key: 'emergencyLevelName', label: 'Tingkat Urgensi' },
  { key: 'createTimeStr', label: 'Waktu Register' },
  { key: 'registrationNetworkName', label: 'Outlet Register' },
  { key: 'createByName', label: 'Pendaftar' },
  { key: 'oldAcceptNetworkName', label: 'Outlet yang Dituju Sebelumnya' },
  { key: 'acceptNetworkTypeName', label: 'Jenis Outlet yang Dituju' },
  { key: 'acceptNetworkName', label: 'Outlet Tujuan' },
  { key: 'acceptBelongNetworkName', label: 'Agent' },
  { key: 'allocatorName', label: 'Alokator' },
  { key: 'allocatorTimeStr', label: 'Waktu Alokasi' },
  { key: 'firstProcessName', label: 'Follow-up Pertama' },
  { key: 'firstProcessNetworkName', label: 'Outlet Follow-up Pertama' },
  { key: 'firstProcessTime', label: 'Waktu Follow-up Pertama' },
  { key: 'acceptByName', label: 'Follow-up' },
  { key: 'statusName', label: 'Status' },
  { key: 'totalDurationStr', label: 'Durasi Penyelesaian' },
  { key: 'responseStateName', label: 'Status Respon' },
  { key: 'upgradeStatusName', label: 'Status Upgrade' },
  { key: 'handlingOpinions', label: 'Keterangan Penanganan' },
  { key: 'hqTime', label: 'Waktu Penyelesaian' },
  { key: 'dutyNetworkName', label: 'Outlet Tanggung Jawab' },
  { key: 'dutyProxyName', label: 'Agent Tanggung Jawab' },
  { key: 'submitHqNetworkName', label: 'Outlet yang Mengajukan Penyelesaian' },
  { key: 'endTime', label: 'Waktu Selesai' },
  { key: 'predictTimeStr', label: 'Waktu Kedatangan yang Diharapkan' },
  { key: 'appealStatusStr', label: 'Status Banding' },
  { key: 'appealFormStr', label: 'Alasan Banding' },
  { key: 'appealNetworkName', label: 'Outlet yang Mengajukan Banding' },
  { key: 'appealProxyName', label: 'Agent yang Mengajukan Banding' },
  { key: 'appealByName', label: 'Pengaju Banding' },
  { key: 'appealTime', label: 'Waktu Pengajuan Banding' },
  { key: 'appealHandlingOpinions', label: 'Keterangan Banding' },
  { key: 'enteringCustomerTypeStr', label: 'Tipe Pelanggan Masuk' },
  { key: 'claimStatusStr', label: 'Status Klaim' },
  { key: 'serviceProviderName', label: 'Supplier Layanan' },
  { key: 'postName', label: 'Posisi' },
  { key: 'responsibleSalespersonCode', label: 'Kode Sales' },
  { key: 'responsibleSalespersonName', label: 'Nama Sales' },
];

// Inject CSS sekali untuk badge status, countdown, modal kolom, dan popup filter
(function ensureMonitoringTiketStyles() {
  if (document.getElementById('mt-enhanced-styles')) return;
  const style = document.createElement('style');
  style.id = 'mt-enhanced-styles';
  style.textContent = `
    .mt-badge { display:inline-flex; align-items:center; gap:5px; padding:2px 8px; border-radius:999px; font-size:0.75rem; font-weight:600; white-space:nowrap; }
    .mt-badge-dot { width:6px; height:6px; border-radius:50%; display:inline-block; }
    .mt-badge.blue { background:#dbeafe; color:#1d4ed8; }
    .mt-badge.blue .mt-badge-dot { background:#2563eb; }
    .mt-badge.orange { background:#ffedd5; color:#c2410c; }
    .mt-badge.orange .mt-badge-dot { background:#f97316; }
    .mt-badge.yellow { background:#fef9c3; color:#a16207; }
    .mt-badge.yellow .mt-badge-dot { background:#eab308; }
    .mt-badge.red { background:#fee2e2; color:#b91c1c; }
    .mt-badge.red .mt-badge-dot { background:#dc2626; }
    .mt-badge.green { background:#dcfce7; color:#15803d; }
    .mt-badge.green .mt-badge-dot { background:#16a34a; }
    .mt-badge.gray { background:#f1f5f9; color:#475569; }
    .mt-badge.gray .mt-badge-dot { background:#64748b; }

    .mt-timer { font-family:monospace; font-weight:600; font-size:0.78rem; white-space:nowrap; color:#0f172a; }
    .mt-timer.warn { color:#dc2626; }

    .mt-th-inner { display:flex; align-items:center; justify-content:space-between; gap:6px; white-space:nowrap; }
    .mt-th-label { cursor:pointer; user-select:none; }
    .mt-filter-btn { border:none; background:transparent; cursor:pointer; padding:1px 4px; border-radius:4px; color:#64748b; font-size:0.72rem; line-height:1; }
    .mt-filter-btn:hover { background:#e2e8f0; color:#0f172a; }
    .mt-filter-btn.active { background:#fee2e2; color:#dc2626; font-weight:700; }

    .mt-filter-pop { position:fixed; z-index:9999; width:270px; background:#fff; border:1px solid #cbd5e1; border-radius:10px; box-shadow:0 12px 28px rgba(15,23,42,.18); padding:10px; font-size:0.8rem; color:#0f172a; }
    .mt-filter-sort { display:flex; gap:6px; margin-bottom:8px; }
    .mt-filter-sort button { flex:1; padding:4px 6px; font-size:0.72rem; border:1px solid #cbd5e1; background:#f8fafc; border-radius:6px; cursor:pointer; }
    .mt-filter-sort button:hover { background:#e2e8f0; }
    .mt-filter-actions { display:flex; justify-content:space-between; font-size:0.72rem; margin:6px 0; color:#2563eb; }
    .mt-filter-actions span { cursor:pointer; }
    .mt-filter-list { max-height:200px; overflow:auto; border:1px solid #e2e8f0; border-radius:6px; padding:4px; }
    .mt-filter-item { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:3px 4px; border-radius:4px; cursor:pointer; }
    .mt-filter-item:hover { background:#f1f5f9; }
    .mt-filter-item label { display:flex; align-items:center; gap:6px; flex:1; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; cursor:pointer; }
    .mt-filter-cnt { font-size:0.7rem; color:#64748b; font-family:monospace; }
    .mt-filter-foot { display:flex; justify-content:flex-end; gap:6px; margin-top:8px; }

    .mt-col-list { display:flex; flex-direction:column; gap:2px; max-height:60vh; overflow:auto; }
    .mt-col-row { display:flex; align-items:center; justify-content:space-between; padding:7px 10px; border-bottom:1px solid #f1f5f9; background:#fff; cursor:grab; }
    .mt-col-row.dragging { opacity:0.5; background:#f8fafc; }
    .mt-col-left { display:flex; align-items:center; gap:10px; font-size:0.84rem; color:#1e293b; }
    .mt-drag-handle { color:#94a3b8; font-size:1rem; letter-spacing:1px; user-select:none; }
    .mt-switch { position:relative; display:inline-block; width:38px; height:22px; }
    .mt-switch input { opacity:0; width:0; height:0; }
    .mt-slider { position:absolute; cursor:pointer; inset:0; background:#cbd5e1; border-radius:999px; transition:0.18s; }
    .mt-slider:before { content:""; position:absolute; height:16px; width:16px; left:3px; bottom:3px; background:#fff; border-radius:50%; transition:0.18s; }
    .mt-switch input:checked + .mt-slider { background:#dc2626; }
    .mt-switch input:checked + .mt-slider:before { transform:translateX(16px); }
  `;
  document.head.appendChild(style);
})();

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
}

function getDefaultColumnPrefs() {
  return MONITORING_TIKET_FIELDS.map(function (f) {
    return { key: f.key, label: f.label, visible: true };
  });
}

function loadColumnPrefs() {
  try {
    const raw = localStorage.getItem(MT_COL_PREFS_KEY);
    if (!raw) return getDefaultColumnPrefs();
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || saved.length === 0) return getDefaultColumnPrefs();

    const byKey = {};
    MONITORING_TIKET_FIELDS.forEach(function (f) { byKey[f.key] = f; });
    const seen = {};
    const out = [];

    saved.forEach(function (item) {
      if (item && byKey[item.key] && !seen[item.key]) {
        seen[item.key] = true;
        out.push({ key: item.key, label: byKey[item.key].label, visible: item.visible !== false });
      }
    });
    MONITORING_TIKET_FIELDS.forEach(function (f) {
      if (!seen[f.key]) out.push({ key: f.key, label: f.label, visible: true });
    });
    return out;
  } catch (_) {
    return getDefaultColumnPrefs();
  }
}

function saveColumnPrefs(prefs) {
  try {
    localStorage.setItem(MT_COL_PREFS_KEY, JSON.stringify(prefs));
  } catch (_) {}
}

/**
 * Warna badge status tiket sesuai pola Monitoring Tiket J&T.
 */
function renderStatusBadge(val) {
  const s = String(val == null ? '' : val).trim();
  if (!s) return '';
  const low = s.toLowerCase();
  let cls = 'gray';
  if (low.includes('to be over') || low.includes('akan selesai') || low.includes('menunggu selesai')) cls = 'blue';
  else if (low.includes('pending') || low.includes('tunda') || low.includes('menunggu')) cls = 'orange';
  else if (low.includes('processing') || low.includes('proses') || low.includes('sedang')) cls = 'yellow';
  else if (low.includes('to be assigned') || low.includes('belum') || low.includes('assign') || low.includes('overdue') || low.includes('terlambat')) cls = 'red';
  else if (low === 'end' || low.includes('selesai') || low.includes('closed') || low.includes('finish')) cls = 'green';
  return '<span class="mt-badge ' + cls + '"><span class="mt-badge-dot"></span>' + escapeHtml(s) + '</span>';
}

function parseDateMs(str) {
  if (!str) return null;
  const s = String(str).trim().replace(' ', 'T');
  const d = new Date(s);
  const t = d.getTime();
  return isNaN(t) ? null : t;
}

function formatDurationSec(sec) {
  if (sec <= 0) return '0';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return h + 'h' + m + 'm' + s + 's';
  return m + 'm' + s + 's';
}

/**
 * Menghitung sisa waktu respons (detik) untuk baris tiket.
 * Menggunakan predictTimeStr jika tersedia (menuju deadline), atau fallback null.
 */
function getRemainingSeconds(raw, nowMs) {
  if (!raw) return null;
  const status = String(raw.statusName || '').toLowerCase();
  if (status === 'end' || status.includes('selesai') || status.includes('closed')) return 0;
  const deadlineMs = parseDateMs(raw.predictTimeStr);
  if (!deadlineMs) return null;
  const diff = Math.floor((deadlineMs - nowMs) / 1000);
  return diff > 0 ? diff : 0;
}

/**
 * Bangun payload POST workOrder/page.
 * Catatan: field "oderType" dipertahankan sesuai API J&T.
 */
function buildMonitoringTiketPayload(opts) {
  opts = opts || {};
  const current = Number(opts.current) > 0 ? Number(opts.current) : 1;
  const pageSize = Number(opts.size) > 0 ? Number(opts.size) : MONITORING_TIKET_CONFIG.defaultSize;
  const startDate = opts.startDate || getTodayDateStr();
  const endDate = opts.endDate || getTodayDateStr();
  const start = startDate + ' 00:00:00';
  const end = endDate + ' 23:59:59';

  return {
    current: current,
    size: pageSize,
    otherType: 0,
    orderNoList: [],
    timeType: 1,
    searchTime: [start, end],
    registrationStartTime: start,
    registrationEndTime: end,
    pickCustomerCode: [],
    orderSourceCodeList: [],
    orderSourceIncludeFlag: 1,
    oderType: 1,
    numberType: 1,
    type: '1',
    appealStatus: [],
    countryId: '1',
  };
}

function exportMonitoringTiketCsv(records, filename, colPrefs) {
  const cols = (colPrefs || loadColumnPrefs()).filter(function (c) { return c.visible; });
  const esc = function (v) {
    const s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const headerLine = cols.map(function (f) { return esc(f.label); }).join(',');
  const lines = (records || []).map(function (raw) {
    return cols.map(function (f) {
      return esc((raw && raw[f.key] != null) ? raw[f.key] : '');
    }).join(',');
  });
  const csv = '\uFEFF' + [headerLine].concat(lines).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename || ('monitoring-tiket-' + getTodayDateStr() + '.csv');
  a.click();
  URL.revokeObjectURL(url);
}

function extractRecordsFromResponse(json) {
  const data = (json && json.data) ? json.data : (json || {});
  if (Array.isArray(data.records)) return { records: data.records, total: typeof data.total === 'number' ? data.total : null };
  if (Array.isArray(data.list)) return { records: data.list, total: typeof data.total === 'number' ? data.total : null };
  if (Array.isArray(data)) return { records: data, total: data.length };
  return { records: [], total: null };
}

function openColumnManagerModal(prefs, onSave) {
  const existing = document.getElementById('mt-col-modal');
  if (existing) existing.remove();

  const working = prefs.map(function (c) { return Object.assign({}, c); });
  const backdrop = document.createElement('div');
  backdrop.id = 'mt-col-modal';
  backdrop.className = 'popup-backdrop';
  backdrop.innerHTML =
    '<div class="modal-card" style="max-width:440px;">' +
      '<div class="popup-head">' +
        '<span class="popup-title">Atur Urutan & Tampilkan Kolom</span>' +
        '<button class="popup-close" data-act="close">✕</button>' +
      '</div>' +
      '<div class="modal-body" style="padding:10px 14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:0.78rem;color:#64748b;">' +
          '<span>Seret ikon ⋮⋮ untuk mengubah urutan kolom.</span>' +
          '<button class="btn-light btn-xs" data-act="reset">Reset Default</button>' +
        '</div>' +
        '<div class="mt-col-list" id="mt-col-list"></div>' +
      '</div>' +
      '<div class="popup-foot">' +
        '<button class="btn-dark-sm" data-act="close">Batal</button>' +
        '<button class="btn-red" style="padding:6px 14px;" data-act="save">Simpan Kolom</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(backdrop);
  const listEl = backdrop.querySelector('#mt-col-list');
  let dragIdx = null;

  function renderList() {
    listEl.innerHTML = '';
    working.forEach(function (col, idx) {
      const row = document.createElement('div');
      row.className = 'mt-col-row';
      row.draggable = true;
      row.innerHTML =
        '<div class="mt-col-left">' +
          '<span class="mt-drag-handle" title="Seret untuk mengurutkan">⋮⋮</span>' +
          '<span>' + escapeHtml(col.label) + '</span>' +
        '</div>' +
        '<label class="mt-switch">' +
          '<input type="checkbox" ' + (col.visible ? 'checked' : '') + ' />' +
          '<span class="mt-slider"></span>' +
        '</label>';

      row.querySelector('input').onchange = function (e) {
        working[idx].visible = e.target.checked;
      };
      row.ondragstart = function () {
        dragIdx = idx;
        row.classList.add('dragging');
      };
      row.ondragend = function () {
        row.classList.remove('dragging');
        dragIdx = null;
      };
      row.ondragover = function (e) { e.preventDefault(); };
      row.ondrop = function (e) {
        e.preventDefault();
        if (dragIdx === null || dragIdx === idx) return;
        const moved = working.splice(dragIdx, 1)[0];
        working.splice(idx, 0, moved);
        renderList();
      };
      listEl.appendChild(row);
    });
  }

  renderList();

  backdrop.onclick = function (e) {
    if (e.target === backdrop) backdrop.remove();
  };
  backdrop.querySelectorAll('[data-act="close"]').forEach(function (b) {
    b.onclick = function () { backdrop.remove(); };
  });
  backdrop.querySelector('[data-act="reset"]').onclick = function () {
    const def = getDefaultColumnPrefs();
    working.splice(0, working.length, ...def);
    renderList();
  };
  backdrop.querySelector('[data-act="save"]').onclick = function () {
    saveColumnPrefs(working);
    if (onSave) onSave(working);
    backdrop.remove();
  };
}

function closeActiveFilterPopup() {
  const pop = document.getElementById('mt-filter-pop');
  if (pop) pop.remove();
}

function createMonitoringTiketViewer(container, initialRecords) {
  let allRecords = Array.isArray(initialRecords) ? initialRecords : [];
  let colPrefs = loadColumnPrefs();
  let filters = {}; // { key: Set<string> }
  let sortState = { key: null, dir: 'asc' };
  let timerId = null;

  container.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #e2e8f0;background:#fff;flex-wrap:wrap;gap:8px;">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
        '<span style="font-size:0.84rem;color:#334155;" data-role="count">Total: <strong>0</strong> baris</span>' +
        '<button class="btn-light btn-xs" data-role="clear-filters" style="display:none;color:#dc2626;">Reset Semua Filter</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;">' +
        '<button class="btn-light btn-xs" data-role="manage-cols">⋮⋮ Atur Kolom</button>' +
        '<button class="btn-light btn-xs" data-role="export-csv">Export CSV</button>' +
      '</div>' +
    '</div>' +
    '<div class="table-wrap" style="max-height:540px;overflow:auto;" data-role="table-host"></div>';

  const countEl = container.querySelector('[data-role="count"]');
  const clearBtn = container.querySelector('[data-role="clear-filters"]');
  const tableHost = container.querySelector('[data-role="table-host"]');

  function getFilteredRecords() {
    const keys = Object.keys(filters);
    let out = allRecords.filter(function (raw) {
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const allowed = filters[k];
        if (!allowed) continue;
        const val = String((raw && raw[k] != null) ? raw[k] : '(Kosong)');
        if (!allowed.has(val)) return false;
      }
      return true;
    });

    if (sortState.key) {
      const k = sortState.key;
      const mult = sortState.dir === 'desc' ? -1 : 1;
      out = out.slice().sort(function (a, b) {
        const va = String((a && a[k] != null) ? a[k] : '');
        const vb = String((b && b[k] != null) ? b[k] : '');
        return va.localeCompare(vb, 'id', { numeric: true }) * mult;
      });
    }
    return out;
  }

  function updateCountdowns() {
    if (!document.body.contains(container)) {
      if (timerId) { clearInterval(timerId); timerId = null; }
      return;
    }
    const nowMs = Date.now();
    const nodes = tableHost.querySelectorAll('.mt-timer[data-deadline]');
    for (let i = 0; i < nodes.length; i++) {
      const el = nodes[i];
      const dl = Number(el.getAttribute('data-deadline'));
      const closed = el.getAttribute('data-closed') === '1';
      if (closed) {
        el.textContent = '0';
        el.classList.add('warn');
        continue;
      }
      if (!dl) continue;
      const rem = Math.max(0, Math.floor((dl - nowMs) / 1000));
      el.textContent = formatDurationSec(rem);
      el.classList.toggle('warn', rem <= 900); // merah jika <= 15 menit atau 0
    }
  }

  function openFilterPopup(anchorEl, colKey, colLabel) {
    closeActiveFilterPopup();
    const counts = {};
    allRecords.forEach(function (raw) {
      const v = String((raw && raw[colKey] != null && raw[colKey] !== '') ? raw[colKey] : '(Kosong)');
      counts[v] = (counts[v] || 0) + 1;
    });
    const allValues = Object.keys(counts).sort(function (a, b) {
      return a.localeCompare(b, 'id', { numeric: true });
    });
    const selected = new Set(filters[colKey] ? Array.from(filters[colKey]) : allValues);

    const rect = anchorEl.getBoundingClientRect();
    const pop = document.createElement('div');
    pop.id = 'mt-filter-pop';
    pop.className = 'mt-filter-pop';
    pop.style.top = Math.min(window.innerHeight - 340, rect.bottom + 4) + 'px';
    pop.style.left = Math.min(window.innerWidth - 285, Math.max(8, rect.left - 120)) + 'px';

    pop.innerHTML =
      '<div style="font-weight:700;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center;">' +
        '<span>Filter: ' + escapeHtml(colLabel) + '</span>' +
        '<span style="cursor:pointer;color:#64748b;" data-act="close">✕</span>' +
      '</div>' +
      '<div class="mt-filter-sort">' +
        '<button data-act="sort-asc">↑ Ascending</button>' +
        '<button data-act="sort-desc">↓ Descending</button>' +
      '</div>' +
      '<input type="text" class="input-sm" placeholder="Cari nilai..." data-role="search" style="margin-bottom:4px;" />' +
      '<div class="mt-filter-actions">' +
        '<span data-act="select-all">Select All (' + allValues.length + ')</span>' +
        '<span data-act="select-invert">Select Invert</span>' +
      '</div>' +
      '<div class="mt-filter-list" data-role="list"></div>' +
      '<div class="mt-filter-foot">' +
        '<button class="btn-light btn-xs" data-act="clear">Reset</button>' +
        '<button class="btn-red btn-xs" data-act="apply">Terapkan</button>' +
      '</div>';

    document.body.appendChild(pop);
    const searchEl = pop.querySelector('[data-role="search"]');
    const listEl = pop.querySelector('[data-role="list"]');

    function renderItems() {
      const q = (searchEl.value || '').trim().toLowerCase();
      const shown = allValues.filter(function (v) { return !q || v.toLowerCase().includes(q); });
      listEl.innerHTML = shown.map(function (v) {
        const chk = selected.has(v) ? 'checked' : '';
        return (
          '<div class="mt-filter-item">' +
            '<label><input type="checkbox" value="' + escapeHtml(v) + '" ' + chk + ' /> ' + escapeHtml(v) + '</label>' +
            '<span class="mt-filter-cnt">(' + counts[v] + ')</span>' +
          '</div>'
        );
      }).join('');
      listEl.querySelectorAll('input[type="checkbox"]').forEach(function (cb) {
        cb.onchange = function () {
          if (cb.checked) selected.add(cb.value);
          else selected.delete(cb.value);
        };
      });
    }

    renderItems();
    searchEl.oninput = renderItems;
    searchEl.focus();

    pop.querySelector('[data-act="close"]').onclick = closeActiveFilterPopup;
    pop.querySelector('[data-act="sort-asc"]').onclick = function () {
      sortState = { key: colKey, dir: 'asc' };
      renderTable();
      closeActiveFilterPopup();
    };
    pop.querySelector('[data-act="sort-desc"]').onclick = function () {
      sortState = { key: colKey, dir: 'desc' };
      renderTable();
      closeActiveFilterPopup();
    };
    pop.querySelector('[data-act="select-all"]').onclick = function () {
      allValues.forEach(function (v) { selected.add(v); });
      renderItems();
    };
    pop.querySelector('[data-act="select-invert"]').onclick = function () {
      allValues.forEach(function (v) {
        if (selected.has(v)) selected.delete(v);
        else selected.add(v);
      });
      renderItems();
    };
    pop.querySelector('[data-act="clear"]').onclick = function () {
      delete filters[colKey];
      renderTable();
      closeActiveFilterPopup();
    };
    pop.querySelector('[data-act="apply"]').onclick = function () {
      if (selected.size === allValues.length) delete filters[colKey];
      else filters[colKey] = selected;
      renderTable();
      closeActiveFilterPopup();
    };

    setTimeout(function () {
      const onDocClick = function (e) {
        if (!pop.contains(e.target) && e.target !== anchorEl) {
          closeActiveFilterPopup();
          document.removeEventListener('mousedown', onDocClick);
        }
      };
      document.addEventListener('mousedown', onDocClick);
    }, 0);
  }

  function renderTable() {
    const visibleCols = colPrefs.filter(function (c) { return c.visible; });
    const rows = getFilteredRecords();
    const activeFilterCount = Object.keys(filters).length;
    clearBtn.style.display = activeFilterCount > 0 ? 'inline-block' : 'none';
    countEl.innerHTML = 'Menampilkan <strong>' + rows.length + '</strong> dari <strong>' + allRecords.length + '</strong> baris (' + visibleCols.length + ' kolom aktif)';

    if (allRecords.length === 0) {
      tableHost.innerHTML = '<div class="empty-state">Tidak ada data Monitoring Tiket pada rentang waktu ini.</div>';
      return;
    }

    const headHtml = visibleCols.map(function (c) {
      const isActive = Boolean(filters[c.key]);
      const arrow = sortState.key === c.key ? (sortState.dir === 'asc' ? ' ↑' : ' ↓') : '';
      return (
        '<th>' +
          '<div class="mt-th-inner">' +
            '<span class="mt-th-label" data-sort-key="' + escapeHtml(c.key) + '">' + escapeHtml(c.label) + arrow + '</span>' +
            '<button class="mt-filter-btn' + (isActive ? ' active' : '') + '" title="Filter ' + escapeHtml(c.label) + '" data-filter-key="' + escapeHtml(c.key) + '" data-filter-label="' + escapeHtml(c.label) + '">▼</button>' +
          '</div>' +
        '</th>'
      );
    }).join('');

    const nowMs = Date.now();
    const bodyHtml = rows.map(function (raw, idx) {
      const tds = visibleCols.map(function (c) {
        const val = (raw && raw[c.key] != null) ? raw[c.key] : '';
        if (c.key === 'statusName') {
          return '<td style="white-space:nowrap;">' + renderStatusBadge(val) + '</td>';
        }
        if (c.key === 'predictTimeStr') {
          const dl = parseDateMs(val);
          const status = String((raw && raw.statusName) || '').toLowerCase();
          const isClosed = status === 'end' || status.includes('selesai') || status.includes('closed');
          if (dl) {
            const rem = isClosed ? 0 : Math.max(0, Math.floor((dl - nowMs) / 1000));
            const warn = isClosed || rem <= 900 ? ' warn' : '';
            return '<td style="white-space:nowrap;" title="' + escapeHtml(String(val)) + '"><span class="mt-timer' + warn + '" data-deadline="' + dl + '" data-closed="' + (isClosed ? '1' : '0') + '">' + formatDurationSec(rem) + '</span></td>';
          }
        }
        return '<td style="white-space:nowrap;">' + escapeHtml(String(val)) + '</td>';
      }).join('');
      return '<tr><td class="col-no">' + (idx + 1) + '</td>' + tds + '</tr>';
    }).join('');

    tableHost.innerHTML =
      '<table class="jms-table">' +
        '<thead><tr><th class="col-no">#</th>' + headHtml + '</tr></thead>' +
        '<tbody>' + bodyHtml + '</tbody>' +
      '</table>';

    tableHost.querySelectorAll('[data-sort-key]').forEach(function (el) {
      el.onclick = function () {
        const k = el.getAttribute('data-sort-key');
        if (sortState.key === k) sortState.dir = sortState.dir === 'asc' ? 'desc' : 'asc';
        else sortState = { key: k, dir: 'asc' };
        renderTable();
      };
    });
    tableHost.querySelectorAll('[data-filter-key]').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        openFilterPopup(btn, btn.getAttribute('data-filter-key'), btn.getAttribute('data-filter-label'));
      };
    });

    if (!timerId) {
      timerId = setInterval(updateCountdowns, 1000);
    }
  }

  container.querySelector('[data-role="manage-cols"]').onclick = function () {
    openColumnManagerModal(colPrefs, function (updated) {
      colPrefs = updated;
      renderTable();
    });
  };
  container.querySelector('[data-role="clear-filters"]').onclick = function () {
    filters = {};
    renderTable();
  };
  container.querySelector('[data-role="export-csv"]').onclick = function () {
    exportMonitoringTiketCsv(getFilteredRecords(), 'monitoring-tiket-' + getTodayDateStr() + '.csv', colPrefs);
  };

  renderTable();

  return {
    setRecords: function (records) {
      allRecords = Array.isArray(records) ? records : [];
      filters = {};
      renderTable();
    },
    getFiltered: getFilteredRecords,
    destroy: function () {
      if (timerId) { clearInterval(timerId); timerId = null; }
    },
  };
}

function renderMonitoringTiketLogViewer(container, parsedJson) {
  const extracted = extractRecordsFromResponse(parsedJson);
  createMonitoringTiketViewer(container, extracted.records);
}

function mountMonitoringTiketPane(pane, cfg) {
  const today = getTodayDateStr();
  const svcId = cfg.id;
  let viewer = null;

  pane.innerHTML =
    '<div class="jms-main">' +
      '<div class="jms-topbar" style="flex-wrap:wrap;gap:10px;">' +
        '<div class="awb-title-group">' +
          '<span class="awb-title">' + escapeHtml(cfg.name || 'Monitoring Tiket') + '</span>' +
          '<span class="status-tag">POST workOrder/page</span>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<label style="font-size:0.78rem;color:#475569;">Mulai <input type="date" id="mt-start-' + svcId + '" class="input-sm" value="' + today + '" style="width:auto;" /></label>' +
          '<label style="font-size:0.78rem;color:#475569;">Selesai <input type="date" id="mt-end-' + svcId + '" class="input-sm" value="' + today + '" style="width:auto;" /></label>' +
          '<label style="font-size:0.78rem;color:#475569;">Size <input type="number" id="mt-size-' + svcId + '" class="input-sm" min="1" max="500" value="100" style="width:82px;" /></label>' +
          '<button class="btn-red" id="mt-run-' + svcId + '">Tarik Semua Data</button>' +
        '</div>' +
      '</div>' +
      '<div id="mt-status-' + svcId + '" style="padding:8px 14px;font-size:0.8rem;color:#64748b;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Siap menarik seluruh data Monitoring Tiket (full pagination, default size 100).</div>' +
      '<div id="mt-result-' + svcId + '"><div class="empty-state">Klik "Tarik Semua Data" untuk memulai.</div></div>' +
    '</div>';

  const btnRun = pane.querySelector('#mt-run-' + svcId);
  const statusEl = pane.querySelector('#mt-status-' + svcId);
  const resultEl = pane.querySelector('#mt-result-' + svcId);

  btnRun.onclick = async function () {
    if (!currentToken) {
      alert('Silakan login Admin (authtoken) terlebih dahulu.');
      return;
    }
    const startDate = pane.querySelector('#mt-start-' + svcId).value || today;
    const endDate = pane.querySelector('#mt-end-' + svcId).value || today;
    const size = Number(pane.querySelector('#mt-size-' + svcId).value) || 100;
    const targetUrl = cfg.url || MONITORING_TIKET_CONFIG.endpoint;
    const headers = Object.assign({}, MONITORING_TIKET_CONFIG.headers, cfg.headers || {}, { authtoken: currentToken });

    btnRun.disabled = true;
    const allRecords = [];
    const t0 = performance.now();
    let current = 1;
    let total = null;
    let lastHttpStatus = 200;
    let isSuccess = true;
    let firstPayload = null;

    try {
      while (true) {
        const payload = buildMonitoringTiketPayload({ current: current, size: size, startDate: startDate, endDate: endDate });
        if (!firstPayload) firstPayload = payload;
        statusEl.textContent = 'Menarik halaman ' + current + ' (size ' + size + ')... terkumpul ' + allRecords.length + (total !== null ? ' / ' + total : '') + ' data.';

        const res = await fetch(targetUrl, {
          method: cfg.method || 'POST',
          headers: headers,
          body: JSON.stringify(payload),
        });
        lastHttpStatus = res.status;
        if (!res.ok) {
          isSuccess = false;
          throw new Error('HTTP ' + res.status);
        }
        const json = await res.json();
        const extracted = extractRecordsFromResponse(json);
        if (total === null && extracted.total !== null) total = extracted.total;
        allRecords.push.apply(allRecords, extracted.records);

        if (extracted.records.length === 0 || extracted.records.length < size) break;
        if (total !== null && allRecords.length >= total) break;
        current += 1;
      }

      const elapsed = Math.round(performance.now() - t0);
      statusEl.textContent = 'Selesai: ' + allRecords.length + ' data terkumpul dari ' + current + ' halaman dalam ' + elapsed + ' ms.';

      if (!viewer) viewer = createMonitoringTiketViewer(resultEl, allRecords);
      else viewer.setRecords(allRecords);

      if (typeof recordTarikanLog === 'function') {
        await recordTarikanLog({
          tarikan_id: cfg.id,
          tarikan_name: cfg.name || 'Monitoring Tiket',
          renderer: 'monitoring_tiket',
          method: cfg.method || 'POST',
          url: targetUrl,
          request_payload: JSON.stringify(firstPayload),
          response_json: JSON.stringify({ data: { total: allRecords.length, records: allRecords } }),
          keywords_summary: startDate + ' s/d ' + endDate + ' (size ' + size + ', total ' + allRecords.length + ')',
          http_status: lastHttpStatus,
          elapsed_ms: elapsed,
          is_success: isSuccess,
        });
      }
    } catch (err) {
      const elapsed = Math.round(performance.now() - t0);
      statusEl.textContent = 'Gagal: ' + err.message;
      resultEl.innerHTML = '<div class="empty-state" style="color:#dc2626;">Gagal menarik data: ' + escapeHtml(err.message) + '</div>';
      if (typeof recordTarikanLog === 'function') {
        await recordTarikanLog({
          tarikan_id: cfg.id,
          tarikan_name: cfg.name || 'Monitoring Tiket',
          renderer: 'monitoring_tiket',
          method: cfg.method || 'POST',
          url: targetUrl,
          request_payload: JSON.stringify(firstPayload || buildMonitoringTiketPayload({ current: 1, size: size, startDate: startDate, endDate: endDate })),
          response_json: JSON.stringify({ error: err.message }),
          keywords_summary: startDate + ' s/d ' + endDate + ' (ERROR)',
          http_status: lastHttpStatus,
          elapsed_ms: elapsed,
          is_success: false,
        });
      }
    } finally {
      btnRun.disabled = false;
    }
  };
}
