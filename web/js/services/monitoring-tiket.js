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

const MT_COL_PREFS_KEY = 'jnt_mt_col_prefs_v2';
const MT_FIXED_FILTERS_KEY = 'jnt_mt_fixed_filters_v1';
const MT_PENDING_FIXED_FILTERS_KEY = 'jnt_mt_pending_fixed_filters_v1';

// 99 field aktif default sesuai urutan & masking custom.
// Field di luar daftar ini yang ditemukan dari API otomatis berstatus inactive (visible: false).
const MONITORING_TIKET_FIELDS = [
  { id: 'c_1', key: 'workOrderNo', label: 'Kode Tiket' },
  { id: 'c_2', key: 'waybillNo', label: 'No. Waybill' },
  { id: 'c_3', key: 'totalDurationStr', fallbackKey: 'totalDuration', label: 'Total Waktu Ticketing' },
  { id: 'c_4', key: 'acceptNetworkName', label: 'DP Penerima' },
  { id: 'c_5', key: 'statusName', label: 'Status Tiket' },
  { id: 'c_6', key: 'problemDescription', label: 'Keterangan masalah' },
  { id: 'c_7', key: 'firstProcessName', label: 'User Penanganan Pertama' },
  { id: 'c_8', key: 'updateByName', label: 'Orang Penanganan Terakhir' },
  { id: 'c_9', key: 'customerOrderId', label: 'No. Order Klien' },
  { id: 'c_10', key: 'orderId', label: 'Nomor Order' },
  { id: 'c_11', key: 'shopId', label: 'ID Seller' },
  { id: 'c_12', key: 'shopName', label: 'Nama Seller' },
  { id: 'c_13', key: 'handlingOpinions', label: 'Hasil' },
  { id: 'c_14', key: 'orderSourceName', label: 'Sumber Order' },
  { id: 'c_15', key: 'sourceName', label: 'Sumber Tiket' },
  { id: 'c_16', key: 'firstTypeName', label: 'Kategori Lv1' },
  { id: 'c_17', key: 'secondTypeName', label: 'Kategori Lv2' },
  { id: 'c_18', key: 'enteringCustomerTypeStr', label: 'Jenis Klien' },
  { id: 'c_19', key: 'surplusProcessTime', label: 'Sisa Waktu Respon' },
  { id: 'c_20', key: 'emergencyLevelName', label: 'Tingkat Urgency' },
  { id: 'c_21', key: 'phoneCount', label: 'Jumlah Panggilan' },
  { id: 'c_22', key: 'registrationNetworkName', label: 'DP Register' },
  { id: 'c_23', key: 'createByName', label: 'Diregister Oleh' },
  { id: 'c_24', key: 'serviceProviderName', label: 'Penyedia layanan afiliasi' },
  { id: 'c_25', key: 'createTimeStr', label: 'Waktu Register' },
  { id: 'c_26', key: 'postName', label: 'Posisi' },
  { id: 'c_27', key: 'customerName', label: 'Penelepon' },
  { id: 'c_28', key: 'customerTypeName', label: 'Jenis Penelepon' },
  { id: 'c_29', key: 'customerSexName', label: 'Jenis Kelamin' },
  { id: 'c_30', key: 'customerPhone', label: 'Hp Penelepon' },
  { id: 'c_31', key: 'customerEmail', label: 'Email Customer' },
  { id: 'c_32', key: 'receiverDetailedAddress', label: 'Alamat Penerima' },
  { id: 'c_33', key: 'acceptByName', label: 'Penerima Tugas' },
  { id: 'c_34', key: 'recordGroupName', label: 'Grup Masalah' },
  { id: 'c_35', key: 'callBackName', label: 'Nama Dihubungi' },
  { id: 'c_36', key: 'callBackPhone', label: 'Nomor Dihubungi' },
  { id: 'c_37', key: 'createOrderSourceName', label: 'Sumber Order' },
  { id: 'c_38', key: 'responseStateName', label: 'Status Tanggapan' },
  { id: 'c_39', key: 'upgradeStatusName', label: 'Status Upgrade' },
  { id: 'c_40', key: 'updateTimeStr', label: 'Waktu Penanganan Terakhir' },
  { id: 'c_41', key: 'createLastScanNetworkName', label: '建单-最后扫描站点' },
  { id: 'c_42', key: 'dutyNetworkName', label: 'DP Penanggung Jawab 1' },
  { id: 'c_43', key: 'dutyProxyName', label: 'Agent Penanggung Jawab 1' },
  { id: 'c_44', key: 'secondDutyNetworkName', label: 'DP Penanggung Jawab 2' },
  { id: 'c_45', key: 'secondDutyProxyName', label: 'Agent Penanggung Jawab 2' },
  { id: 'c_46', key: 'responsibleSalespersonCode', label: 'Kode Penanggung Jawab' },
  { id: 'c_47', key: 'responsibleSalespersonName', label: 'Penanggung Jawab' },
  { id: 'c_48', key: 'isLiabilityDesc', label: 'Apakah Pembebanan' },
  { id: 'c_49', key: 'recordGroupName', label: 'Grup Input' },
  { id: 'c_50', key: 'oldAcceptNetworkName', label: 'Nama DP Penerimaan Original' },
  { id: 'c_51', key: 'reminderCount', label: 'Jumlah Push Tiket' },
  { id: 'c_52', key: 'transferNetworkName', label: 'Assign DP Penanggung Jawab' },
  { id: 'c_53', key: 'allocatorName', label: 'User Assign Pertama' },
  { id: 'c_54', key: 'allocatorTimeStr', label: 'Waktu Assign Pertama' },
  { id: 'c_55', key: 'firstProcessTime', label: 'Waktu Penanganan Pertama' },
  { id: 'c_56', key: 'firstProcessNetworkName', label: 'DP Penanganan Pertama' },
  { id: 'c_57', key: 'firstProcessNetworkProxyName', label: 'Agent DP Penanganan Pertama' },
  { id: 'c_58', key: 'marketOwnerName', label: 'PIC Marketing' },
  { id: 'c_59', key: 'marketOwnerPhone', label: 'No HP PIC Marketing' },
  { id: 'c_60', key: 'marketOwnerMail', label: 'Email PIC Marketing' },
  { id: 'c_61', key: 'creatorPhone', label: 'No HP Pelapor Tiket' },
  { id: 'c_62', key: 'marketRecipientName', label: 'Marketing Penerima' },
  { id: 'c_63', key: 'marketRecipientPhone', label: 'No HP Marketing Penerima' },
  { id: 'c_64', key: 'marketRecipientAddress', label: 'Alamat Marketing Penerima' },
  { id: 'c_65', key: 'handlingOpinionsNoClosed', label: 'Status Penanganan Terakhir' },
  { id: 'c_66', key: 'paths', label: 'Foto Penanganan Terakhir' },
  { id: 'c_67', key: 'pickCustomerCode', label: 'ID client' },
  { id: 'c_68', key: 'predictTimeStr', label: 'Waktu Perkiraan Sampai DP' },
  { id: 'c_69', key: 'appealStatusStr', label: 'Status Ajubanding' },
  { id: 'c_70', key: 'appealTime', label: 'Waktu banding' },
  { id: 'c_71', key: 'appealByCode', label: 'Kode Personil Ajubanding' },
  { id: 'c_72', key: 'appealByName', label: 'Nama Pelapor' },
  { id: 'c_73', key: 'appealNetworkCode', label: 'Kode DP Ajubanding' },
  { id: 'c_74', key: 'appealNetworkName', label: 'DP Ajubanding' },
  { id: 'c_75', key: 'appealProxyCode', label: 'Kode Agent Ajubanding' },
  { id: 'c_76', key: 'appealProxyName', label: 'Agent Ajubanding' },
  { id: 'c_77', key: 'appealType', label: 'Jenis Aju Banding' },
  { id: 'c_78', key: 'appealFormStr', label: 'Alasan Aju Banding' },
  { id: 'c_79', key: 'acceptBelongNetworkName', label: 'Nama kepemilikan DP' },
  { id: 'c_80', key: 'endTime', label: 'Waktu Berakhir' },
  { id: 'c_81', key: 'hqTime', label: 'Waktu Submit ke Pusat' },
  { id: 'c_82', key: 'submitHqNetworkName', label: 'Kirimkan nama jaringan operasi kantor pusat' },
  { id: 'c_83', key: 'codTypeName', label: 'COD' },
  { id: 'c_84', key: 'planTime', label: 'Waktu Prediksi TTD' },
  { id: 'c_85', key: 'scanByName', label: 'Sprinter Penanggung Jawab' },
  { id: 'c_86', key: 'receiptTime', label: 'Waktu TTD Aktual' },
  { id: 'c_87', key: 'claimStatusStr', label: 'Status Klaim' },
  { id: 'c_88', key: 'firstClaimTime', label: 'Waktu Pertama Pengajuan Klaim' },
  { id: 'c_89', key: 'claimNetworkName', label: 'Level Pengajuan Klaim' },
  { id: 'c_90', key: 'claimByName', label: 'Personil Pengajuan Klaim' },
  { id: 'c_91', key: 'claimReviewTime', label: 'Waktu Verifikasi Klaim' },
  { id: 'c_92', key: 'claimReviewNetworkName', label: 'Level Verifikasi Klaim' },
  { id: 'c_93', key: 'claimReviewByName', label: 'Personil Verifikasi Klaim' },
  { id: 'c_94', key: 'claimReviewOpinion', label: 'Keterangan Verifikasi' },
  { id: 'c_95', key: 'firstClaimReviewTime', label: 'Waktu Pertama Pengajuan Pembayaran' },
  { id: 'c_96', key: 'paymentSuccessTime', label: 'Waktu Aktual Pembayaran' },
  { id: 'c_97', key: 'paymentByName', label: 'Personil Pembayaran' },
  { id: 'c_98', key: 'finIsReturnStr', label: 'Tanda Gagal Mutasi Bank' },
  { id: 'c_99', key: 'finReturnDescription', label: 'Alasan Gagal Mutasi Bank' },
];

const DEFAULT_FIXED_FILTERS = {
  mode: 'AND',
  rules: [{ key: 'statusName', values: ['Pending', 'Processing', 'To be assigned'] }],
};

const PENDING_DEFAULT_DP_VALUES = [
  'HQ',
  'AGENT 18',
  'AGENT18',
  'TCCLP241',
  'ADIPALA',
  'CILACAP',
  'CLP03A',
  'KROYA',
  'MERTASINGA',
  'NUSAWUNGU',
  'SALIWANGI',
];

const DEFAULT_PENDING_FIXED_FILTERS = {
  mode: 'OR',
  rules: [
    { key: 'acceptNetworkName', values: PENDING_DEFAULT_DP_VALUES.slice() },
    { key: 'dutyNetworkName', values: PENDING_DEFAULT_DP_VALUES.slice() },
    { key: 'secondDutyNetworkName', values: PENDING_DEFAULT_DP_VALUES.slice() },
    { key: 'oldAcceptNetworkName', values: PENDING_DEFAULT_DP_VALUES.slice() },
    { key: 'transferNetworkName', values: PENDING_DEFAULT_DP_VALUES.slice() },
    { key: 'firstProcessNetworkName', values: PENDING_DEFAULT_DP_VALUES.slice() },
  ],
};

// Inject CSS sekali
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

    .mt-filter-pop { position:fixed; z-index:9999; width:280px; background:#fff; border:1px solid #cbd5e1; border-radius:10px; box-shadow:0 12px 28px rgba(15,23,42,.18); padding:10px; font-size:0.8rem; color:#0f172a; }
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

    .mt-col-list { display:flex; flex-direction:column; gap:2px; max-height:58vh; overflow:auto; border:1px solid #e2e8f0; border-radius:8px; }
    .mt-col-row { display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 10px; border-bottom:1px solid #f1f5f9; background:#fff; cursor:grab; }
    .mt-col-row.dragging { opacity:0.5; background:#f8fafc; }
    .mt-col-row.inactive { opacity:0.62; background:#f8fafc; }
    .mt-col-left { display:flex; align-items:center; gap:8px; flex:1; min-width:0; }
    .mt-drag-handle { color:#94a3b8; font-size:1rem; letter-spacing:1px; user-select:none; cursor:grab; }
    .mt-pos-input { width:44px; padding:2px 4px; font-size:0.75rem; text-align:center; border:1px solid #cbd5e1; border-radius:5px; }
    .mt-label-input { flex:1; min-width:110px; padding:3px 6px; font-size:0.8rem; border:1px solid #e2e8f0; border-radius:5px; color:#0f172a; }
    .mt-label-input:focus { outline:none; border-color:#2563eb; background:#fff; }
    .mt-col-key { font-size:0.7rem; color:#64748b; font-family:monospace; white-space:nowrap; max-width:140px; overflow:hidden; text-overflow:ellipsis; }
    .mt-switch { position:relative; display:inline-block; width:36px; height:20px; flex-shrink:0; }
    .mt-switch input { opacity:0; width:0; height:0; }
    .mt-slider { position:absolute; cursor:pointer; inset:0; background:#cbd5e1; border-radius:999px; transition:0.18s; }
    .mt-slider:before { content:""; position:absolute; height:14px; width:14px; left:3px; bottom:3px; background:#fff; border-radius:50%; transition:0.18s; }
    .mt-switch input:checked + .mt-slider { background:#dc2626; }
    .mt-switch input:checked + .mt-slider:before { transform:translateX(16px); }

    .mt-fixed-rule { border:1px solid #e2e8f0; border-radius:8px; padding:8px 10px; margin-bottom:8px; background:#f8fafc; }
    .mt-fixed-chips { display:flex; flex-wrap:wrap; gap:4px; margin-top:6px; }
    .mt-chip { display:inline-flex; align-items:center; gap:4px; padding:2px 8px; border-radius:999px; background:#e2e8f0; color:#1e293b; font-size:0.74rem; }
    .mt-chip button { border:none; background:transparent; cursor:pointer; color:#64748b; font-size:0.74rem; padding:0; line-height:1; }
    .mt-chip button:hover { color:#dc2626; }
    .mt-mode-group { display:inline-flex; border:1px solid #cbd5e1; border-radius:6px; overflow:hidden; }
    .mt-mode-btn { border:none; background:#fff; padding:4px 12px; font-size:0.76rem; font-weight:700; cursor:pointer; color:#475569; }
    .mt-mode-btn.active { background:#dc2626; color:#fff; }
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
    return {
      id: f.id,
      key: f.key,
      fallbackKey: f.fallbackKey || '',
      label: f.label,
      visible: true,
    };
  });
}

function loadColumnPrefs() {
  try {
    const raw = localStorage.getItem(MT_COL_PREFS_KEY);
    if (!raw) return getDefaultColumnPrefs();
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved) || saved.length === 0) return getDefaultColumnPrefs();

    const byId = {};
    MONITORING_TIKET_FIELDS.forEach(function (f) { byId[f.id] = f; });
    const seen = {};
    const out = [];

    saved.forEach(function (item) {
      if (!item || !item.id || seen[item.id]) return;
      seen[item.id] = true;
      const base = byId[item.id];
      out.push({
        id: item.id,
        key: (base && base.key) || item.key,
        fallbackKey: (base && base.fallbackKey) || item.fallbackKey || '',
        label: (typeof item.label === 'string' && item.label.trim() !== '') ? item.label : ((base && base.label) || item.key),
        visible: item.visible !== false,
      });
    });

    MONITORING_TIKET_FIELDS.forEach(function (f) {
      if (!seen[f.id]) {
        out.push({
          id: f.id,
          key: f.key,
          fallbackKey: f.fallbackKey || '',
          label: f.label,
          visible: true,
        });
      }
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

// Tambah otomatis field ekstra yang muncul di response API sebagai inactive (visible: false)
function mergeDiscoveredFields(colPrefs, records) {
  if (!Array.isArray(records) || records.length === 0) return colPrefs;
  const knownKeys = {};
  colPrefs.forEach(function (c) {
    knownKeys[c.key] = true;
    if (c.fallbackKey) knownKeys[c.fallbackKey] = true;
  });
  let changed = false;
  const sample = records.slice(0, 50);
  sample.forEach(function (row) {
    if (!row || typeof row !== 'object') return;
    Object.keys(row).forEach(function (k) {
      if (!knownKeys[k]) {
        knownKeys[k] = true;
        colPrefs.push({
          id: 'ext_' + k,
          key: k,
          fallbackKey: '',
          label: k,
          visible: false,
        });
        changed = true;
      }
    });
  });
  if (changed) saveColumnPrefs(colPrefs);
  return colPrefs;
}

function cloneFixedConfig(cfg) {
  return {
    mode: cfg && cfg.mode === 'OR' ? 'OR' : 'AND',
    rules: (cfg && Array.isArray(cfg.rules) ? cfg.rules : [])
      .filter(function (r) { return r && r.key && Array.isArray(r.values) && r.values.length > 0; })
      .map(function (r) { return { key: r.key, values: r.values.slice() }; }),
  };
}

function getFixedFilterMeta(serviceId) {
  if (serviceId === 'monitoring_tiket_pending') {
    return {
      storageKey: MT_PENDING_FIXED_FILTERS_KEY,
      defaults: DEFAULT_PENDING_FIXED_FILTERS,
    };
  }
  return {
    storageKey: MT_FIXED_FILTERS_KEY,
    defaults: DEFAULT_FIXED_FILTERS,
  };
}

function loadFixedFilterConfig(serviceId) {
  const meta = getFixedFilterMeta(serviceId);
  try {
    const raw = localStorage.getItem(meta.storageKey);
    if (!raw) return cloneFixedConfig(meta.defaults);
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      // Kompatibilitas format lama (array rules saja)
      return cloneFixedConfig({ mode: meta.defaults.mode, rules: parsed });
    }
    return cloneFixedConfig(parsed);
  } catch (_) {
    return cloneFixedConfig(meta.defaults);
  }
}

function saveFixedFilterConfig(serviceId, config) {
  const meta = getFixedFilterMeta(serviceId);
  try {
    localStorage.setItem(meta.storageKey, JSON.stringify(cloneFixedConfig(config)));
  } catch (_) {}
}

function getRawFieldValue(raw, col) {
  if (!raw) return '';
  let val = raw[col.key];
  if ((val === undefined || val === null || val === '') && col.fallbackKey) {
    val = raw[col.fallbackKey];
  }
  return val == null ? '' : val;
}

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

function parseDurationToSeconds(val) {
  if (val === undefined || val === null || val === '') return null;
  if (typeof val === 'number' && !isNaN(val)) return Math.max(0, Math.floor(val));
  const s = String(val).trim();
  if (/^\d+$/.test(s)) return parseInt(s, 10);
  let total = 0;
  let matched = false;
  const dm = s.match(/(\d+)\s*[dD]/);
  if (dm) { total += parseInt(dm[1], 10) * 86400; matched = true; }
  const hm = s.match(/(\d+)\s*[hHjJ]/);
  if (hm) { total += parseInt(hm[1], 10) * 3600; matched = true; }
  const mm = s.match(/(\d+)\s*[mM]/);
  if (mm) { total += parseInt(mm[1], 10) * 60; matched = true; }
  const sm = s.match(/(\d+)\s*[sS]/);
  if (sm) { total += parseInt(sm[1], 10); matched = true; }
  return matched ? total : null;
}

function formatDurationSec(sec) {
  if (sec <= 0) return '0';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return h + 'h' + m + 'm' + s + 's';
  return m + 'm' + s + 's';
}

function isTicketClosed(raw) {
  const status = String((raw && raw.statusName) || '').toLowerCase();
  return status === 'end' || status.includes('selesai') || status.includes('closed') || status.includes('finish');
}

function buildMonitoringTiketPayload(opts) {
  opts = opts || {};
  const current = Number(opts.current) > 0 ? Number(opts.current) : 1;
  const pageSize = Number(opts.size) > 0 ? Number(opts.size) : MONITORING_TIKET_CONFIG.defaultSize;
  const startDate = opts.startDate || getTodayDateStr();
  const endDate = opts.endDate || getTodayDateStr();
  const start = startDate + ' 00:00:00';
  const end = endDate + ' 23:59:59';

  const payload = {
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

  if (opts.statusList && Array.isArray(opts.statusList) && opts.statusList.length > 0) {
    payload.statusList = opts.statusList;
  }
  return payload;
}

function downloadBlobFile(content, mimeType, filename) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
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
      return esc(getRawFieldValue(raw, f));
    }).join(',');
  });
  const csv = '\uFEFF' + [headerLine].concat(lines).join('\r\n');
  downloadBlobFile(csv, 'text/csv;charset=utf-8;', filename || ('monitoring-tiket-' + getTodayDateStr() + '.csv'));
}

function exportMonitoringTiketPureCsv(records, filename) {
  const cols = MONITORING_TIKET_FIELDS;
  const esc = function (v) {
    const s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const headerLine = cols.map(function (f) { return esc(f.label); }).join(',');
  const lines = (records || []).map(function (raw) {
    return cols.map(function (f) {
      return esc(getRawFieldValue(raw, f));
    }).join(',');
  });
  const csv = '\uFEFF' + [headerLine].concat(lines).join('\r\n');
  downloadBlobFile(csv, 'text/csv;charset=utf-8;', filename || ('monitoring-tiket-murni-' + getTodayDateStr() + '.csv'));
}

function exportMonitoringTiketJson(records, filename) {
  const data = { total: (records || []).length, records: records || [] };
  downloadBlobFile(JSON.stringify(data, null, 2), 'application/json;charset=utf-8;', filename || ('monitoring-tiket-' + getTodayDateStr() + '.json'));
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
    '<div class="modal-card" style="max-width:680px;width:95%;">' +
      '<div class="popup-head">' +
        '<span class="popup-title">Atur Kolom, Urutan &amp; Custom Nama Masking</span>' +
        '<button class="popup-close" data-act="close">✕</button>' +
      '</div>' +
      '<div class="modal-body" style="padding:10px 14px;">' +
        '<div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;flex-wrap:wrap;">' +
          '<input type="text" class="input-sm" id="mt-col-search" placeholder="Cari nama kolom atau field key..." style="flex:1;min-width:180px;" />' +
          '<button class="btn-light btn-xs" data-act="all-on">Aktifkan Semua</button>' +
          '<button class="btn-light btn-xs" data-act="reset">Reset 99 Default</button>' +
        '</div>' +
        '<div style="font-size:0.74rem;color:#64748b;margin-bottom:6px;">Seret ikon <strong>⋮⋮</strong> atau ketik <strong>nomor urutan</strong> lalu Enter/blur untuk memindahkan posisi. Edit teks untuk custom nama masking.</div>' +
        '<div class="mt-col-list" id="mt-col-list"></div>' +
      '</div>' +
      '<div class="popup-foot">' +
        '<button class="btn-dark-sm" data-act="close">Batal</button>' +
        '<button class="btn-red" style="padding:6px 14px;" data-act="save">Simpan Kolom</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(backdrop);
  const searchEl = backdrop.querySelector('#mt-col-search');
  const listEl = backdrop.querySelector('#mt-col-list');
  let dragIdx = null;

  function renderList() {
    const q = (searchEl.value || '').trim().toLowerCase();
    listEl.innerHTML = '';
    working.forEach(function (col, idx) {
      if (q) {
        const matchLabel = String(col.label || '').toLowerCase().includes(q);
        const matchKey = String(col.key || '').toLowerCase().includes(q);
        if (!matchLabel && !matchKey) return;
      }

      const row = document.createElement('div');
      row.className = 'mt-col-row' + (col.visible ? '' : ' inactive');
      row.draggable = true;
      row.innerHTML =
        '<div class="mt-col-left">' +
          '<span class="mt-drag-handle" title="Seret untuk mengurutkan">⋮⋮</span>' +
          '<input type="number" class="mt-pos-input" min="1" max="' + working.length + '" value="' + (idx + 1) + '" title="Urutan ke- (ketik angka lalu Enter)" />' +
          '<input type="text" class="mt-label-input" value="' + escapeHtml(col.label) + '" title="Custom nama masking" />' +
          '<span class="mt-col-key" title="' + escapeHtml(col.key) + '">' + escapeHtml(col.key) + '</span>' +
        '</div>' +
        '<label class="mt-switch">' +
          '<input type="checkbox" ' + (col.visible ? 'checked' : '') + ' />' +
          '<span class="mt-slider"></span>' +
        '</label>';

      const posInput = row.querySelector('.mt-pos-input');
      const labelInput = row.querySelector('.mt-label-input');
      const toggleInput = row.querySelector('input[type="checkbox"]');

      const applyMove = function () {
        let target = parseInt(posInput.value, 10);
        if (isNaN(target)) { posInput.value = idx + 1; return; }
        target = Math.max(1, Math.min(working.length, target)) - 1;
        if (target === idx) return;
        const moved = working.splice(idx, 1)[0];
        working.splice(target, 0, moved);
        renderList();
      };

      posInput.onchange = applyMove;
      posInput.onkeydown = function (e) {
        if (e.key === 'Enter') { e.preventDefault(); applyMove(); }
      };
      labelInput.oninput = function (e) {
        working[idx].label = e.target.value;
      };
      toggleInput.onchange = function (e) {
        working[idx].visible = e.target.checked;
        row.classList.toggle('inactive', !e.target.checked);
      };

      row.ondragstart = function (e) {
        if (e.target === labelInput || e.target === posInput) { e.preventDefault(); return; }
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
  searchEl.oninput = renderList;
  searchEl.focus();

  backdrop.onclick = function (e) { if (e.target === backdrop) backdrop.remove(); };
  backdrop.querySelectorAll('[data-act="close"]').forEach(function (b) {
    b.onclick = function () { backdrop.remove(); };
  });
  backdrop.querySelector('[data-act="all-on"]').onclick = function () {
    working.forEach(function (c) { c.visible = true; });
    renderList();
  };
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

function openFixedFilterModal(serviceId, colPrefs, currentConfig, onSave) {
  const existing = document.getElementById('mt-fixed-modal');
  if (existing) existing.remove();

  const meta = getFixedFilterMeta(serviceId);
  const working = cloneFixedConfig(currentConfig);
  const keyToLabel = {};
  colPrefs.forEach(function (c) {
    if (!keyToLabel[c.key]) keyToLabel[c.key] = c.label;
  });
  const uniqueCols = [];
  const seenKeys = {};
  colPrefs.forEach(function (c) {
    if (!seenKeys[c.key]) { seenKeys[c.key] = true; uniqueCols.push(c); }
  });

  const backdrop = document.createElement('div');
  backdrop.id = 'mt-fixed-modal';
  backdrop.className = 'popup-backdrop';
  backdrop.innerHTML =
    '<div class="modal-card" style="max-width:600px;width:95%;">' +
      '<div class="popup-head">' +
        '<span class="popup-title">Filter Fixed (Otomatis Aktif Setelah Tarik Data)</span>' +
        '<button class="popup-close" data-act="close">✕</button>' +
      '</div>' +
      '<div class="modal-body" style="padding:12px 14px;">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;flex-wrap:wrap;gap:8px;">' +
          '<div style="font-size:0.78rem;color:#334155;">' +
            '<strong>Mode Kombinasi Antar Kolom:</strong><br/>' +
            '<span style="color:#64748b;">OR = salah satu kolom cocok • AND = semua kolom harus cocok</span>' +
          '</div>' +
          '<div class="mt-mode-group">' +
            '<button class="mt-mode-btn' + (working.mode === 'AND' ? ' active' : '') + '" data-mode="AND">AND</button>' +
            '<button class="mt-mode-btn' + (working.mode === 'OR' ? ' active' : '') + '" data-mode="OR">OR</button>' +
          '</div>' +
        '</div>' +
        '<div id="mt-fixed-list" style="max-height:38vh;overflow:auto;"></div>' +
        '<div style="border-top:1px solid #e2e8f0;padding-top:10px;margin-top:8px;">' +
          '<div style="font-size:0.78rem;font-weight:700;margin-bottom:6px;">Tambah / Edit Aturan Filter Fixed</div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
            '<select id="mt-fixed-col" class="input-sm" style="flex:1;min-width:160px;">' +
              uniqueCols.map(function (c) {
                return '<option value="' + escapeHtml(c.key) + '">' + escapeHtml(c.label) + ' (' + escapeHtml(c.key) + ')</option>';
              }).join('') +
            '</select>' +
            '<input type="text" id="mt-fixed-val" class="input-sm" placeholder="Nilai (pisahkan koma, cth: HQ, AGENT 18, CILACAP)" style="flex:2;min-width:200px;" />' +
            '<button class="btn-dark-sm" data-act="add-rule">+ Tambah</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="popup-foot">' +
        '<button class="btn-light btn-xs" data-act="reset-default" style="margin-right:auto;">Reset Default</button>' +
        '<button class="btn-dark-sm" data-act="close">Batal</button>' +
        '<button class="btn-red" style="padding:6px 14px;" data-act="save">Simpan &amp; Terapkan</button>' +
      '</div>' +
    '</div>';

  document.body.appendChild(backdrop);
  const listEl = backdrop.querySelector('#mt-fixed-list');
  const colSel = backdrop.querySelector('#mt-fixed-col');
  const valInput = backdrop.querySelector('#mt-fixed-val');
  const modeBtns = backdrop.querySelectorAll('[data-mode]');

  modeBtns.forEach(function (btn) {
    btn.onclick = function () {
      working.mode = btn.getAttribute('data-mode');
      modeBtns.forEach(function (b) {
        b.classList.toggle('active', b.getAttribute('data-mode') === working.mode);
      });
    };
  });

  function renderRules() {
    if (working.rules.length === 0) {
      listEl.innerHTML = '<div style="font-size:0.8rem;color:#64748b;padding:8px 0;">Belum ada filter fixed. Semua data akan tampil saat tarik data.</div>';
      return;
    }
    listEl.innerHTML = '';
    working.rules.forEach(function (rule, rIdx) {
      const box = document.createElement('div');
      box.className = 'mt-fixed-rule';
      const label = keyToLabel[rule.key] || rule.key;
      box.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
          '<span style="font-weight:700;font-size:0.82rem;">' + escapeHtml(label) + ' <span style="color:#64748b;font-weight:400;font-family:monospace;">(' + escapeHtml(rule.key) + ')</span></span>' +
          '<button class="btn-light btn-xs" style="color:#dc2626;" data-del-rule="' + rIdx + '">Hapus</button>' +
        '</div>' +
        '<div class="mt-fixed-chips"></div>';
      const chipsEl = box.querySelector('.mt-fixed-chips');
      rule.values.forEach(function (v, vIdx) {
        const chip = document.createElement('span');
        chip.className = 'mt-chip';
        chip.innerHTML = escapeHtml(v) + ' <button title="Hapus nilai">✕</button>';
        chip.querySelector('button').onclick = function () {
          rule.values.splice(vIdx, 1);
          if (rule.values.length === 0) working.rules.splice(rIdx, 1);
          renderRules();
        };
        chipsEl.appendChild(chip);
      });
      box.querySelector('[data-del-rule]').onclick = function () {
        working.rules.splice(rIdx, 1);
        renderRules();
      };
      listEl.appendChild(box);
    });
  }

  renderRules();

  backdrop.querySelector('[data-act="add-rule"]').onclick = function () {
    const key = colSel.value;
    const rawVals = (valInput.value || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!key || rawVals.length === 0) return;
    const existingRule = working.rules.find(function (r) { return r.key === key; });
    if (existingRule) {
      rawVals.forEach(function (v) {
        if (!existingRule.values.includes(v)) existingRule.values.push(v);
      });
    } else {
      working.rules.push({ key: key, values: rawVals });
    }
    valInput.value = '';
    renderRules();
  };

  backdrop.querySelector('[data-act="reset-default"]').onclick = function () {
    const def = cloneFixedConfig(meta.defaults);
    working.mode = def.mode;
    working.rules = def.rules;
    modeBtns.forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-mode') === working.mode);
    });
    renderRules();
  };
  backdrop.onclick = function (e) { if (e.target === backdrop) backdrop.remove(); };
  backdrop.querySelectorAll('[data-act="close"]').forEach(function (b) {
    b.onclick = function () { backdrop.remove(); };
  });
  backdrop.querySelector('[data-act="save"]').onclick = function () {
    saveFixedFilterConfig(serviceId, working);
    if (onSave) onSave(cloneFixedConfig(working));
    backdrop.remove();
  };
}

function closeActiveFilterPopup() {
  const pop = document.getElementById('mt-filter-pop');
  if (pop) pop.remove();
}

function createMonitoringTiketViewer(container, initialRecords, serviceId) {
  const svcKey = serviceId || 'monitoring_tiket';
  let allRecords = Array.isArray(initialRecords) ? initialRecords : [];
  let colPrefs = mergeDiscoveredFields(loadColumnPrefs(), allRecords);
  let fixedConfig = loadFixedFilterConfig(svcKey);
  let fixedActive = true;
  let filters = {}; // filter manual per kolom (selalu AND)
  let sortState = { key: null, dir: 'asc' };
  let timerId = null;
  const fetchTimeMs = { value: Date.now() };

  container.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #e2e8f0;background:#fff;flex-wrap:wrap;gap:8px;">' +
      '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
        '<span style="font-size:0.84rem;color:#334155;" data-role="count">Total: <strong>0</strong> baris</span>' +
        '<button class="btn-light btn-xs" data-role="clear-filters" style="display:none;color:#dc2626;">Reset Semua Filter</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button class="btn-light btn-xs" data-role="manage-fixed">★ Filter Fixed (<span data-role="fixed-info">-</span>)</button>' +
        '<button class="btn-light btn-xs" data-role="manage-cols">⋮⋮ Atur Kolom</button>' +
        '<button class="btn-light btn-xs" data-role="export-pure" title="Semua data + masking saja (tanpa filter/sort)">Export Murni</button>' +
        '<button class="btn-light btn-xs" data-role="export-json" title="Unduh raw JSON semua data">Export JSON</button>' +
        '<button class="btn-red btn-xs" data-role="export-custom" title="Export sesuai view saat ini (filter, sort, kolom aktif)">Export Custom</button>' +
      '</div>' +
    '</div>' +
    '<div class="table-wrap" style="max-height:540px;overflow:auto;" data-role="table-host"></div>';

  const countEl = container.querySelector('[data-role="count"]');
  const fixedInfoEl = container.querySelector('[data-role="fixed-info"]');
  const clearBtn = container.querySelector('[data-role="clear-filters"]');
  const tableHost = container.querySelector('[data-role="table-host"]');

  function updateFixedBadge() {
    if (!fixedActive || fixedConfig.rules.length === 0) {
      fixedInfoEl.textContent = 'OFF';
      return;
    }
    fixedInfoEl.textContent = fixedConfig.mode + ': ' + fixedConfig.rules.length;
  }

  function matchesFixedRules(raw) {
    if (!fixedActive || fixedConfig.rules.length === 0) return true;
    const isOr = fixedConfig.mode === 'OR';
    for (let i = 0; i < fixedConfig.rules.length; i++) {
      const rule = fixedConfig.rules[i];
      const rawVal = raw ? raw[rule.key] : '';
      const val = String((rawVal != null && rawVal !== '') ? rawVal : '(Kosong)').trim();
      const hit = rule.values.some(function (v) {
        return String(v).trim().toLowerCase() === val.toLowerCase();
      });
      if (isOr && hit) return true;
      if (!isOr && !hit) return false;
    }
    return !isOr;
  }

  function getFilteredRecords() {
    const manualKeys = Object.keys(filters);
    let out = allRecords.filter(function (raw) {
      if (!matchesFixedRules(raw)) return false;
      for (let i = 0; i < manualKeys.length; i++) {
        const k = manualKeys[i];
        const allowed = filters[k];
        if (!allowed) continue;
        const rawVal = raw ? raw[k] : '';
        const val = String((rawVal != null && rawVal !== '') ? rawVal : '(Kosong)');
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

  function updateLiveTimers() {
    if (!document.body.contains(container)) {
      if (timerId) { clearInterval(timerId); timerId = null; }
      return;
    }
    const nowMs = Date.now();
    const downNodes = tableHost.querySelectorAll('.mt-timer[data-countdown-end]');
    for (let i = 0; i < downNodes.length; i++) {
      const el = downNodes[i];
      if (el.getAttribute('data-closed') === '1') {
        el.textContent = '0';
        el.classList.add('warn');
        continue;
      }
      const endMs = Number(el.getAttribute('data-countdown-end'));
      if (!endMs) continue;
      const rem = Math.max(0, Math.floor((endMs - nowMs) / 1000));
      el.textContent = formatDurationSec(rem);
      el.classList.toggle('warn', rem <= 900);
    }
    const upNodes = tableHost.querySelectorAll('.mt-timer[data-countup-start]');
    for (let i = 0; i < upNodes.length; i++) {
      const el = upNodes[i];
      if (el.getAttribute('data-closed') === '1') continue;
      const startMs = Number(el.getAttribute('data-countup-start'));
      if (!startMs) continue;
      const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
      el.textContent = formatDurationSec(elapsed);
    }
  }

  function openFilterPopup(anchorEl, colKey, colLabel) {
    closeActiveFilterPopup();
    const counts = {};
    allRecords.forEach(function (raw) {
      const rawVal = raw ? raw[colKey] : '';
      const v = String((rawVal != null && rawVal !== '') ? rawVal : '(Kosong)');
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
    pop.style.top = Math.min(window.innerHeight - 360, rect.bottom + 4) + 'px';
    pop.style.left = Math.min(window.innerWidth - 295, Math.max(8, rect.left - 120)) + 'px';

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
      '<div class="mt-filter-foot" style="justify-content:space-between;">' +
        '<button class="btn-light btn-xs" data-act="pin-fixed" title="Simpan sebagai Filter Fixed">★ Fixed</button>' +
        '<div style="display:flex;gap:6px;">' +
          '<button class="btn-light btn-xs" data-act="clear">Reset</button>' +
          '<button class="btn-red btn-xs" data-act="apply">Terapkan</button>' +
        '</div>' +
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
    pop.querySelector('[data-act="pin-fixed"]').onclick = function () {
      const vals = Array.from(selected);
      const existing = fixedConfig.rules.find(function (r) { return r.key === colKey; });
      if (vals.length === 0 || vals.length === allValues.length) {
        fixedConfig.rules = fixedConfig.rules.filter(function (r) { return r.key !== colKey; });
      } else if (existing) {
        existing.values = vals;
      } else {
        fixedConfig.rules.push({ key: colKey, values: vals });
      }
      fixedActive = true;
      saveFixedFilterConfig(svcKey, fixedConfig);
      updateFixedBadge();
      delete filters[colKey];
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
    updateFixedBadge();
    const visibleCols = colPrefs.filter(function (c) { return c.visible; });
    const rows = getFilteredRecords();
    const hasFilter = (fixedActive && fixedConfig.rules.length > 0) || Object.keys(filters).length > 0;
    clearBtn.style.display = hasFilter ? 'inline-block' : 'none';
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
      const closed = isTicketClosed(raw);
      const tds = visibleCols.map(function (c) {
        const val = getRawFieldValue(raw, c);
        if (c.key === 'statusName') {
          return '<td style="white-space:nowrap;">' + renderStatusBadge(val) + '</td>';
        }
        if (c.key === 'surplusProcessTime') {
          if (closed) {
            return '<td style="white-space:nowrap;"><span class="mt-timer warn" data-closed="1">0</span></td>';
          }
          const parsedSec = parseDurationToSeconds(val);
          if (parsedSec !== null) {
            const endMs = fetchTimeMs.value + parsedSec * 1000;
            const rem = Math.max(0, Math.floor((endMs - nowMs) / 1000));
            const warn = rem <= 900 ? ' warn' : '';
            return '<td style="white-space:nowrap;" title="' + escapeHtml(String(val)) + '"><span class="mt-timer' + warn + '" data-countdown-end="' + endMs + '" data-closed="0">' + formatDurationSec(rem) + '</span></td>';
          }
        }
        if (c.key === 'totalDurationStr') {
          if (closed) {
            return '<td style="white-space:nowrap;"><span class="mt-timer" data-closed="1">' + escapeHtml(String(val)) + '</span></td>';
          }
          const startMs = parseDateMs(raw && raw.createTimeStr);
          if (startMs) {
            const elapsed = Math.max(0, Math.floor((nowMs - startMs) / 1000));
            return '<td style="white-space:nowrap;" title="' + escapeHtml(String(val)) + '"><span class="mt-timer" data-countup-start="' + startMs + '" data-closed="0">' + formatDurationSec(elapsed) + '</span></td>';
          }
          const baseSec = parseDurationToSeconds(val);
          if (baseSec !== null) {
            const syntheticStart = fetchTimeMs.value - baseSec * 1000;
            const elapsed = Math.max(0, Math.floor((nowMs - syntheticStart) / 1000));
            return '<td style="white-space:nowrap;" title="' + escapeHtml(String(val)) + '"><span class="mt-timer" data-countup-start="' + syntheticStart + '" data-closed="0">' + formatDurationSec(elapsed) + '</span></td>';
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
      timerId = setInterval(updateLiveTimers, 1000);
    }
  }

  container.querySelector('[data-role="manage-cols"]').onclick = function () {
    openColumnManagerModal(colPrefs, function (updated) {
      colPrefs = updated;
      renderTable();
    });
  };
  container.querySelector('[data-role="manage-fixed"]').onclick = function () {
    openFixedFilterModal(svcKey, colPrefs, fixedConfig, function (updated) {
      fixedConfig = updated;
      fixedActive = true;
      renderTable();
    });
  };
  container.querySelector('[data-role="clear-filters"]').onclick = function () {
    filters = {};
    fixedActive = false;
    renderTable();
  };
  container.querySelector('[data-role="export-pure"]').onclick = function () {
    exportMonitoringTiketPureCsv(allRecords, svcKey + '-murni-' + getTodayDateStr() + '.csv');
  };
  container.querySelector('[data-role="export-json"]').onclick = function () {
    exportMonitoringTiketJson(allRecords, svcKey + '-' + getTodayDateStr() + '.json');
  };
  container.querySelector('[data-role="export-custom"]').onclick = function () {
    exportMonitoringTiketCsv(getFilteredRecords(), svcKey + '-custom-' + getTodayDateStr() + '.csv', colPrefs);
  };

  renderTable();

  return {
    setRecords: function (records) {
      allRecords = Array.isArray(records) ? records : [];
      fetchTimeMs.value = Date.now();
      colPrefs = mergeDiscoveredFields(colPrefs, allRecords);
      filters = {};
      fixedActive = true; // otomatis aktifkan Filter Fixed (AND / OR) setiap selesai tarik data
      renderTable();
    },
    getFiltered: getFilteredRecords,
    destroy: function () {
      if (timerId) { clearInterval(timerId); timerId = null; }
    },
  };
}

function renderMonitoringTiketLogViewer(container, parsedJson, meta) {
  const extracted = extractRecordsFromResponse(parsedJson);
  createMonitoringTiketViewer(container, extracted.records, (meta && meta.tarikan_id) || 'monitoring_tiket');
}

function mountMonitoringTiketPane(pane, cfg) {
  const today = getTodayDateStr();
  const svcId = cfg.id;
  const defaultStatusList = (cfg.payload_template && Array.isArray(cfg.payload_template.statusList))
    ? cfg.payload_template.statusList
    : (svcId === 'monitoring_tiket_pending' ? [2] : null);
  let viewer = null;

  pane.innerHTML =
    '<div class="jms-main">' +
      '<div class="jms-topbar" style="flex-wrap:wrap;gap:10px;">' +
        '<div class="awb-title-group">' +
          '<span class="awb-title">' + escapeHtml(cfg.name || 'Monitoring Tiket') + '</span>' +
          '<span class="status-tag">' + (defaultStatusList ? 'POST workOrder/page (statusList: ' + JSON.stringify(defaultStatusList) + ')' : 'POST workOrder/page') + '</span>' +
        '</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
          '<label style="font-size:0.78rem;color:#475569;">Mulai <input type="date" id="mt-start-' + svcId + '" class="input-sm" value="' + today + '" style="width:auto;" /></label>' +
          '<label style="font-size:0.78rem;color:#475569;">Selesai <input type="date" id="mt-end-' + svcId + '" class="input-sm" value="' + today + '" style="width:auto;" /></label>' +
          '<label style="font-size:0.78rem;color:#475569;">Size <input type="number" id="mt-size-' + svcId + '" class="input-sm" min="1" max="500" value="100" style="width:82px;" /></label>' +
          '<button class="btn-red" id="mt-run-' + svcId + '">Tarik Semua Data</button>' +
        '</div>' +
      '</div>' +
      '<div id="mt-status-' + svcId + '" style="padding:8px 14px;font-size:0.8rem;color:#64748b;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Siap menarik seluruh data ' + escapeHtml(cfg.name || 'Monitoring Tiket') + ' (full pagination, default size 100, Filter Fixed ' + (svcId === 'monitoring_tiket_pending' ? 'OR' : 'AND') + ').</div>' +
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
        const payload = buildMonitoringTiketPayload({
          current: current,
          size: size,
          startDate: startDate,
          endDate: endDate,
          statusList: defaultStatusList,
        });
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

      if (!viewer) viewer = createMonitoringTiketViewer(resultEl, allRecords, svcId);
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
          request_payload: JSON.stringify(firstPayload || buildMonitoringTiketPayload({ current: 1, size: size, startDate: startDate, endDate: endDate, statusList: defaultStatusList })),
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
