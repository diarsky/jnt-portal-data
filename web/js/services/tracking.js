let trackingStore = {};
let awbOrder = [];
let selectedAwb = '';
let sortAsc = true;
let showRawJson = false;
let activeSubTab = 'retur';

// State terpisah untuk Log Viewer (Publik View-Only)
let logTrackingStore = {};
let logAwbOrder = [];
let logSelectedAwb = '';
let logSortAsc = true;
let logShowRaw = false;
let logActiveSubTab = 'retur';

// Konteks aktif untuk popup 【】 (live vs log)
let activePopupStoreRef = () => ({ store: trackingStore, awb: selectedAwb });

function mountJmsTrackingPane(paneEl, cfg) {
  paneEl.innerHTML =
    '<div class="jms-layout">' +
      '<aside class="jms-sidebar">' +
        '<div class="side-actions">' +
          '<button class="btn-red" onclick="copyAllAwbs()">Copy Semua</button>' +
          '<button class="btn-light" onclick="clearAllTracking()">Kosongkan</button>' +
        '</div>' +
        '<textarea id="awbInput" class="awb-textarea" placeholder="Masukkan nomor AWB...\nContoh: JY2056098036"></textarea>' +
        '<button id="btnCariTracking" class="btn-red" onclick="fetchTrackingFromInput()">Cari / Lacak Resi</button>' +
        '<div class="side-hint">Maksimal 1000 data. Pisahkan dengan koma, spasi, atau enter. Hasil otomatis terekam ke Log SQLite.</div>' +
        '<div style="border-top:1px solid var(--border);padding-top:8px;display:flex;justify-content:space-between;font-size:0.76rem;font-weight:600;color:#475569;">' +
          '<span>Daftar AWB (<span id="awbListCount">0</span>)</span>' +
          '<span id="loadingIndicator" style="color:var(--jnt-red);" class="hidden">Memuat...</span>' +
        '</div>' +
        '<div id="awbChipList" class="awb-list"></div>' +
      '</aside>' +
      '<div class="jms-main">' +
        '<div class="jms-topbar">' +
          '<div class="awb-title-group">' +
            '<span class="awb-title">No AWB: <span id="activeAwbTitle">-</span></span>' +
            '<span id="activeAwbStatus" class="status-tag hidden">-</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button class="btn-light" onclick="toggleSortOrder()">Urutan: <span id="sortLabel">Terlama → Terbaru</span></button>' +
            '<button class="btn-light" onclick="toggleRawView()"><span id="rawBtnLabel">Lihat Raw JSON</span></button>' +
            '<button class="btn-light" onclick="downloadCurrentJson()">Download JSON</button>' +
          '</div>' +
        '</div>' +
        '<div class="jms-tabs"><div class="jms-tab">Alur Scan (<span id="cntScan">0</span>)</div></div>' +
        '<div id="trackingTableContainer" class="table-wrap">' +
          '<div class="empty-state">Masukkan nomor AWB di panel kiri lalu klik <strong>Cari / Lacak Resi</strong> untuk menampilkan alur tracking.</div>' +
        '</div>' +
        '<pre id="trackingRawContainer" class="raw-box hidden"></pre>' +
        '<div class="jms-subtabs">' +
          '<div class="jms-subtab active" data-sub="retur" onclick="switchSubTab(this)">Informasi Retur (<span id="cntRetur">0</span>)</div>' +
          '<div class="jms-subtab" data-sub="call" onclick="switchSubTab(this)">Informasi Panggilan / SMS (<span id="cntCall">0</span>)</div>' +
          '<div class="jms-subtab" data-sub="problem" onclick="switchSubTab(this)">Informasi Paket Bermasalah (<span id="cntProblem">0</span>)</div>' +
          '<div class="jms-subtab" data-sub="ticket" onclick="switchSubTab(this)">Informasi Ticketing (<span id="cntTicket">0</span>)</div>' +
          '<div class="jms-subtab" data-sub="flight" onclick="switchSubTab(this)">Informasi Penerbangan (<span id="cntFlight">0</span>)</div>' +
        '</div>' +
        '<div id="subTabContent" class="subtab-body">Tidak ada data pada kategori ini.</div>' +
      '</div>' +
    '</div>';

  renderAwbSidebar();
  renderActiveAwbDetail();
}

function parseAwbs(raw) {
  return [...new Set(raw.split(/[\s,;]+/).map(s => s.trim().toUpperCase()).filter(Boolean))];
}

async function fetchTrackingFromInput() {
  const list = parseAwbs(document.getElementById('awbInput').value);
  if (list.length === 0) {
    alert('Masukkan minimal 1 nomor AWB.');
    return;
  }
  await queryWaybills(list);
}

async function queryWaybills(keywords) {
  if (!isAdmin || !currentToken) return;
  const cfg = getTarikanById('tracking_waybill');
  if (!cfg) return;

  const btn = document.getElementById('btnCariTracking');
  const loader = document.getElementById('loadingIndicator');
  btn.disabled = true;
  loader.classList.remove('hidden');

  const payload = resolvePayloadTemplate(cfg.payload_template, {
    keywords,
    trackingTypeEnum: 'WAYBILL',
    countryId: '1'
  });

  const t0 = performance.now();
  try {
    const res = await fetch(cfg.url, {
      method: cfg.method || 'POST',
      headers: { ...cfg.headers, authtoken: currentToken },
      body: JSON.stringify(payload)
    });
    const elapsed = Math.round(performance.now() - t0);

    const rawText = await res.text();
    let json = null;
    try { json = JSON.parse(rawText); } catch (_) {}

    if (!json || (json.code !== 1 && json.succ !== true)) {
      alert('Respons Gateway: ' + ((json && json.msg) ? json.msg : 'HTTP ' + res.status));
      return;
    }

    // Rekam otomatis hasil tarikan ke SQLite
    await recordTarikanLog({
      tarikan_id: cfg.id,
      tarikan_name: cfg.name,
      renderer: 'jms_tracking',
      method: cfg.method || 'POST',
      url: cfg.url,
      keywords_summary: keywords.join(', '),
      request_payload: JSON.stringify(payload, null, 2),
      http_status: res.status,
      elapsed_ms: elapsed,
      is_success: true,
      response_json: JSON.stringify(json, null, 2)
    });

    const records = Array.isArray(json.data) ? json.data : (json.data ? [json.data] : []);
    const foundMap = {};
    records.forEach(item => {
      const awb = (item.waybillNo || item.billCode || item.awb || item.keyword || '').toUpperCase();
      if (awb) foundMap[awb] = item;
    });

    keywords.forEach((kw, idx) => {
      const item = foundMap[kw] || (records.length === keywords.length ? records[idx] : null);
      trackingStore[kw] = normalizeTrackingItem(kw, item, json);
      if (!awbOrder.includes(kw)) awbOrder.push(kw);
    });

    if (!selectedAwb || !awbOrder.includes(selectedAwb) || keywords.length === 1) {
      selectedAwb = keywords[0];
    }

    renderAwbSidebar();
    renderActiveAwbDetail();
  } catch (err) {
    alert('Error jaringan: ' + err.message);
  } finally {
    btn.disabled = false;
    loader.classList.add('hidden');
  }
}

function normalizeTrackingItem(awb, item, fullJson) {
  if (!item) {
    return { awb, status: 'Data Tidak Ditemukan', scans: [], retur: [], calls: [], problems: [], tickets: [], flights: [], raw: fullJson };
  }
  const rawScans = item.details || item.trackList || item.scanList || item.waybillTrackingDetail || item.list || [];
  let scans = Array.isArray(rawScans) ? [...rawScans] : [];

  if (scans.length > 1) {
    const firstT = new Date(scans[0].scanTime || 0).getTime();
    const lastT = new Date(scans[scans.length - 1].scanTime || 0).getTime();
    if (firstT > lastT) scans.reverse();
  }

  const latestScan = scans.length > 0 ? scans[scans.length - 1] : null;
  let statusText = item.statusName || item.waybillStatusName ||
    (latestScan ? (latestScan.scanTypeName || latestScan.status || 'Dalam Proses') : 'Tidak Ada Alur');
  if (/ttd|签收/i.test(statusText)) statusText = 'Telah Diterima';

  return {
    awb,
    status: statusText,
    scans,
    retur: Array.isArray(item.returnList) ? item.returnList : [],
    calls: Array.isArray(item.callList) ? item.callList : [],
    problems: Array.isArray(item.problemList) ? item.problemList : [],
    tickets: Array.isArray(item.ticketList) ? item.ticketList : [],
    flights: Array.isArray(item.flightList) ? item.flightList : [],
    raw: item
  };
}

function renderAwbSidebar() {
  const container = document.getElementById('awbChipList');
  if (!container) return;
  document.getElementById('awbListCount').textContent = awbOrder.length;
  container.innerHTML = '';

  awbOrder.forEach(awb => {
    const div = document.createElement('div');
    div.className = 'awb-chip' + (awb === selectedAwb ? ' active' : '');
    div.onclick = () => { selectedAwb = awb; renderAwbSidebar(); renderActiveAwbDetail(); };

    div.innerHTML =
      '<span>' + escapeHtml(awb) + '</span>' +
      '<span class="chip-icons">' +
        '<button class="chip-icon-btn" title="Refresh AWB" onclick="event.stopPropagation();queryWaybills([\'' + awb + '\'])">↻</button>' +
        '<button class="chip-icon-btn" title="Copy AWB" onclick="event.stopPropagation();copyText(\'' + awb + '\')">❐</button>' +
        '<button class="chip-icon-btn" title="Hapus" onclick="event.stopPropagation();removeAwb(\'' + awb + '\')">⊗</button>' +
      '</span>';
    container.appendChild(div);
  });
}

function renderActiveAwbDetail() {
  activePopupStoreRef = () => ({ store: trackingStore, awb: selectedAwb });
  const titleEl = document.getElementById('activeAwbTitle');
  if (!titleEl) return;
  const statusEl = document.getElementById('activeAwbStatus');
  const tableWrap = document.getElementById('trackingTableContainer');
  const rawBox = document.getElementById('trackingRawContainer');

  if (!selectedAwb || !trackingStore[selectedAwb]) {
    titleEl.textContent = '-';
    statusEl.classList.add('hidden');
    tableWrap.innerHTML = '<div class="empty-state">Belum ada AWB yang dipilih.</div>';
    rawBox.textContent = '';
    return;
  }

  const rec = trackingStore[selectedAwb];
  titleEl.textContent = rec.awb;
  statusEl.textContent = rec.status;
  statusEl.classList.remove('hidden');
  statusEl.classList.toggle('delivered', /terima|ttd|delivered|sign/i.test(rec.status));

  document.getElementById('cntScan').textContent = rec.scans.length;
  document.getElementById('cntRetur').textContent = rec.retur.length;
  document.getElementById('cntCall').textContent = rec.calls.length;
  document.getElementById('cntProblem').textContent = rec.problems.length;
  document.getElementById('cntTicket').textContent = rec.tickets.length;
  document.getElementById('cntFlight').textContent = rec.flights.length;

  rawBox.textContent = JSON.stringify(rec.raw, null, 2);
  tableWrap.classList.toggle('hidden', showRawJson);
  rawBox.classList.toggle('hidden', !showRawJson);

  tableWrap.innerHTML = buildJmsTableHtml(rec, sortAsc);
  renderSubTabBody(rec, 'subTabContent', activeSubTab);
}

// ================= VIEW-ONLY LOG VIEWER FOR TRACKING =================
function renderJmsLogViewer(containerEl, json, keywordsSummary) {
  logTrackingStore = {};
  logAwbOrder = [];
  logShowRaw = false;

  const records = Array.isArray(json.data) ? json.data : (json.data ? [json.data] : []);
  const hintAwbs = parseAwbs(keywordsSummary || '');

  records.forEach((item, idx) => {
    const awb = (item.waybillNo || item.billCode || item.awb || item.keyword || hintAwbs[idx] || ('AWB_' + (idx + 1))).toUpperCase();
    logTrackingStore[awb] = normalizeTrackingItem(awb, item, json);
    if (!logAwbOrder.includes(awb)) logAwbOrder.push(awb);
  });

  if (logAwbOrder.length === 0 && hintAwbs.length > 0) {
    hintAwbs.forEach(kw => {
      logTrackingStore[kw] = normalizeTrackingItem(kw, null, json);
      logAwbOrder.push(kw);
    });
  }

  logSelectedAwb = logAwbOrder[0] || '';

  containerEl.innerHTML =
    '<div style="display:flex;gap:8px;flex-wrap:wrap;padding:12px 18px;background:#fcfcfd;border-bottom:1px solid var(--border);align-items:center;">' +
      '<span style="font-size:0.78rem;font-weight:600;color:#475569;">Resi dalam Log (' + logAwbOrder.length + '):</span>' +
      '<div id="logAwbPills" style="display:flex;gap:6px;flex-wrap:wrap;flex:1;"></div>' +
      '<button class="btn-light btn-xs" onclick="toggleLogTrackingSort()">Urutan: <span id="logSortLbl">Terlama → Terbaru</span></button>' +
      '<button class="btn-light btn-xs" onclick="toggleLogTrackingRaw()"><span id="logRawLbl">Lihat Raw JSON</span></button>' +
    '</div>' +
    '<div id="logJmsTableWrap" class="table-wrap"></div>' +
    '<pre id="logJmsRawBox" class="raw-box hidden"></pre>' +
    '<div class="jms-subtabs">' +
      '<div class="jms-subtab active" data-sub="retur" onclick="switchLogSubTab(this)">Informasi Retur (<span id="logCntRetur">0</span>)</div>' +
      '<div class="jms-subtab" data-sub="call" onclick="switchLogSubTab(this)">Informasi Panggilan / SMS (<span id="logCntCall">0</span>)</div>' +
      '<div class="jms-subtab" data-sub="problem" onclick="switchLogSubTab(this)">Informasi Paket Bermasalah (<span id="logCntProblem">0</span>)</div>' +
      '<div class="jms-subtab" data-sub="ticket" onclick="switchLogSubTab(this)">Informasi Ticketing (<span id="logCntTicket">0</span>)</div>' +
      '<div class="jms-subtab" data-sub="flight" onclick="switchLogSubTab(this)">Informasi Penerbangan (<span id="logCntFlight">0</span>)</div>' +
    '</div>' +
    '<div id="logSubTabContent" class="subtab-body">Tidak ada data pada kategori ini.</div>';

  renderLogTrackingState();
}

function renderLogTrackingState() {
  activePopupStoreRef = () => ({ store: logTrackingStore, awb: logSelectedAwb });
  const pillsHost = document.getElementById('logAwbPills');
  if (!pillsHost) return;

  pillsHost.innerHTML = logAwbOrder.map(awb =>
    '<button class="' + (awb === logSelectedAwb ? 'btn-red btn-xs' : 'btn-light btn-xs') + '" style="font-family:monospace;" onclick="selectLogAwb(\'' + escapeHtml(awb) + '\')">' +
      escapeHtml(awb) +
    '</button>'
  ).join('');

  const rec = logTrackingStore[logSelectedAwb];
  const tableWrap = document.getElementById('logJmsTableWrap');
  const rawBox = document.getElementById('logJmsRawBox');
  if (!rec) {
    tableWrap.innerHTML = '<div class="empty-state">Tidak ada data AWB pada log ini.</div>';
    return;
  }

  document.getElementById('logCntRetur').textContent = rec.retur.length;
  document.getElementById('logCntCall').textContent = rec.calls.length;
  document.getElementById('logCntProblem').textContent = rec.problems.length;
  document.getElementById('logCntTicket').textContent = rec.tickets.length;
  document.getElementById('logCntFlight').textContent = rec.flights.length;

  rawBox.textContent = JSON.stringify(rec.raw, null, 2);
  tableWrap.classList.toggle('hidden', logShowRaw);
  rawBox.classList.toggle('hidden', !logShowRaw);

  tableWrap.innerHTML = buildJmsTableHtml(rec, logSortAsc);
  renderSubTabBody(rec, 'logSubTabContent', logActiveSubTab);
}

function selectLogAwb(awb) {
  logSelectedAwb = awb;
  renderLogTrackingState();
}

function toggleLogTrackingSort() {
  logSortAsc = !logSortAsc;
  document.getElementById('logSortLbl').textContent = logSortAsc ? 'Terlama → Terbaru' : 'Terbaru → Terlama';
  renderLogTrackingState();
}

function toggleLogTrackingRaw() {
  logShowRaw = !logShowRaw;
  document.getElementById('logRawLbl').textContent = logShowRaw ? 'Lihat Tabel Tracking' : 'Lihat Raw JSON';
  renderLogTrackingState();
}

function switchLogSubTab(el) {
  el.parentElement.querySelectorAll('.jms-subtab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  logActiveSubTab = el.dataset.sub;
  if (logSelectedAwb && logTrackingStore[logSelectedAwb]) {
    renderSubTabBody(logTrackingStore[logSelectedAwb], 'logSubTabContent', logActiveSubTab);
  }
}

// ================= SHARED TABLE & POPUP BUILDERS =================
function buildJmsTableHtml(rec, asc) {
  const list = rec.scans;
  if (list.length === 0) {
    return '<div class="empty-state">Tidak ada riwayat alur scan pada resi ini (' + escapeHtml(rec.status) + ').</div>';
  }
  const indexed = list.map((item, idx) => ({ no: idx + 1, idx, item }));
  if (!asc) indexed.reverse();

  const rowsHtml = indexed.map(({ no, idx, item }) => {
    const scanTime = item.scanTime || item.operateTime || '-';
    const uploadTime = item.uploadTime || item.createTime || scanTime;
    const scanType = item.scanTypeName || item.scanType || '-';
    const isTtd = /ttd|terima|sign/i.test(scanType);
    const cleanText = item.waybillTrackingContent || item.desc || item.trackingDesc || '-';
    const hasPhoto = item.existImageAndVideo === 1 || item.existImageAndVideo === '1';

    return '<tr>' +
      '<td class="col-no">' + no + '</td>' +
      '<td class="col-time">' + escapeHtml(scanTime) + '</td>' +
      '<td class="col-time">' + escapeHtml(uploadTime) + '</td>' +
      '<td class="col-scan"><span class="tl-line"></span><span class="tl-dot' + (isTtd ? ' ttd' : '') + '"></span>' +
        '<span class="' + (isTtd ? 'scan-ttd-text' : '') + '">' + escapeHtml(scanType) + '</span>' +
      '</td>' +
      '<td>' + renderHumanContent(cleanText, idx, rec) + '</td>' +
      '<td class="col-act">' +
        (hasPhoto ? '<button class="row-icon-btn" title="Terdapat Bukti Foto/TTD" onclick="openScanRowPopup(' + idx + ')">🖼</button>' : '') +
        '<button class="row-icon-btn" title="Detail Lengkap Langkah Ini" onclick="openScanRowPopup(' + idx + ')">ⓘ</button>' +
      '</td>' +
    '</tr>';
  }).join('');

  return (
    '<table class="jms-table">' +
      '<thead><tr><th class="col-no">No.</th><th>Waktu Scan</th><th>Waktu Upload</th><th>Jenis Scan</th><th>Detail Tracking</th><th class="col-act">Info</th></tr></thead>' +
      '<tbody>' + rowsHtml + '</tbody>' +
    '</table>'
  );
}

function renderHumanContent(rawText, scanIdx, rec) {
  const item = rec ? rec.scans[scanIdx] : null;
  const parts = String(rawText).split(/(【[^】]+】)/g);

  return parts.map(part => {
    if (!part.startsWith('【') || !part.endsWith('】')) return escapeHtml(part);
    const inner = part.slice(1, -1).trim();
    const meta = detectBracketEntity(inner, item);

    if (meta) {
      const cls = meta.color === 'red' ? 'tok-loc tok-clickable' : 'tok-blue tok-clickable';
      return '<span class="' + cls + '" title="Klik untuk detail ' + escapeHtml(meta.type) + '" onclick="openBracketPopup(' + scanIdx + ', \'' + meta.kind + '\')">【' + escapeHtml(inner) + '】</span>';
    }
    const isCodeLike = /^[A-Z0-9_-]{5,}$/.test(inner);
    return '<span class="' + (isCodeLike ? 'tok-blue' : 'tok-loc') + '">【' + escapeHtml(inner) + '】</span>';
  }).join('');
}

function detectBracketEntity(inner, item) {
  if (!item || !inner) return null;
  const norm = inner.toLowerCase();
  if (item.scanNetworkName && norm === String(item.scanNetworkName).trim().toLowerCase()) return { kind: 'network', type: 'Droppoint / Gateway', color: 'red' };
  if (item.staffName && norm === String(item.staffName).trim().toLowerCase()) return { kind: 'staff', type: 'Sprinter / Petugas', color: 'blue' };
  if (item.scanByName && norm === String(item.scanByName).trim().toLowerCase()) return { kind: 'scanner', type: 'Petugas Scan', color: 'blue' };
  if (item.packageNumber && norm === String(item.packageNumber).trim().toLowerCase()) return { kind: 'bagging', type: 'Nomor Bagging', color: 'blue' };
  return null;
}

function openBracketPopup(scanIdx, kind) {
  const ctx = activePopupStoreRef();
  const rec = ctx.store[ctx.awb];
  if (!rec || !rec.scans[scanIdx]) return;
  const s = rec.scans[scanIdx];

  if (kind === 'network') {
    showPopup('Informasi Droppoint / Gateway', [
      ['Nama Droppoint', s.scanNetworkName || '-'],
      ['Kode DP Scan', s.scanNetworkCode || '-'],
      ['Network ID', s.scanNetworkId || '-'],
      ['Waktu Scan', s.scanTime || '-'],
      ['Sumber Data', s.dataSource || '-']
    ], s.scanNetworkCode || s.scanNetworkName || '');
  } else if (kind === 'staff') {
    showPopup('Informasi Sprinter / Kurir', [
      ['Nama Petugas', s.staffName || '-'],
      ['Kode Petugas', s.staffCode || '-'],
      ['No. Telepon', s.staffContact || '-'],
      ['Droppoint Asal', s.scanNetworkName || '-']
    ], s.staffContact || s.staffCode || '');
  } else if (kind === 'scanner') {
    showPopup('Informasi Petugas Scan', [
      ['Nama Petugas Scan', s.scanByName || '-'],
      ['Kode Petugas Scan', s.scanByCode || '-'],
      ['Lokasi Scan', (s.scanNetworkName || '-') + (s.scanNetworkCode ? ' (' + s.scanNetworkCode + ')' : '')],
      ['Waktu Scan', s.scanTime || '-']
    ], s.scanByCode || s.scanByName || '');
  } else if (kind === 'bagging') {
    showPopup('Informasi Nomor Bagging', [
      ['Nomor Bagging', s.packageNumber || '-'],
      ['No. Waybill', s.waybillNo || s.billCode || '-'],
      ['Lokasi Scan', s.scanNetworkName || '-'],
      ['Waktu Scan', s.scanTime || '-']
    ], s.packageNumber || '');
  }
}

function openScanRowPopup(scanIdx) {
  const ctx = activePopupStoreRef();
  const rec = ctx.store[ctx.awb];
  if (!rec || !rec.scans[scanIdx]) return;
  const s = rec.scans[scanIdx];

  showPopup('Detail Langkah Scan #' + (scanIdx + 1), [
    ['Jenis Scan', s.scanTypeName || '-'],
    ['Status', s.status || '-'],
    ['Waktu Scan', s.scanTime || '-'],
    ['Waktu Upload', s.uploadTime || '-'],
    ['Droppoint', (s.scanNetworkName || '-') + (s.scanNetworkCode ? ' [' + s.scanNetworkCode + ']' : '')],
    ['Petugas Scan', (s.scanByName || '-') + (s.scanByCode ? ' (' + s.scanByCode + ')' : '')],
    ['Sprinter / Kurir', (s.staffName || '-') + (s.staffCode ? ' (' + s.staffCode + ')' : '')],
    ['Kontak Sprinter', s.staffContact || '-'],
    ['No. Bagging', s.packageNumber || '-'],
    ['Penerima / Remark', s.remark1 || '-'],
    ['Bukti Foto/TTD', (s.existImageAndVideo === 1 || s.existImageAndVideo === '1') ? 'Tersedia (imgType: ' + (s.imgType || '-') + ')' : 'Tidak Ada'],
    ['Sumber Input', s.dataSource || '-']
  ], s.waybillTrackingContent || '');
}

function switchSubTab(el) {
  document.querySelectorAll('#view-workspace .jms-subtab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
  activeSubTab = el.dataset.sub;
  if (selectedAwb && trackingStore[selectedAwb]) {
    renderSubTabBody(trackingStore[selectedAwb], 'subTabContent', activeSubTab);
  }
}

function renderSubTabBody(rec, boxId, subKey) {
  const box = document.getElementById(boxId);
  if (!box) return;
  const map = { retur: rec.retur, call: rec.calls, problem: rec.problems, ticket: rec.tickets, flight: rec.flights };
  const arr = map[subKey] || [];
  box.innerHTML = arr.length === 0
    ? 'Tidak ada data pada kategori ini.'
    : '<pre style="margin:0;font-family:monospace;font-size:0.78rem;color:#1e293b;">' + escapeHtml(JSON.stringify(arr, null, 2)) + '</pre>';
}

function toggleSortOrder() {
  sortAsc = !sortAsc;
  document.getElementById('sortLabel').textContent = sortAsc ? 'Terlama → Terbaru' : 'Terbaru → Terlama';
  renderActiveAwbDetail();
}

function toggleRawView() {
  showRawJson = !showRawJson;
  document.getElementById('rawBtnLabel').textContent = showRawJson ? 'Lihat Tabel Tracking' : 'Lihat Raw JSON';
  renderActiveAwbDetail();
}

function removeAwb(awb) {
  delete trackingStore[awb];
  awbOrder = awbOrder.filter(x => x !== awb);
  if (selectedAwb === awb) selectedAwb = awbOrder[0] || '';
  renderAwbSidebar();
  renderActiveAwbDetail();
}

function clearAllTracking() {
  trackingStore = {};
  awbOrder = [];
  selectedAwb = '';
  document.getElementById('awbInput').value = '';
  renderAwbSidebar();
  renderActiveAwbDetail();
}

function copyAllAwbs() {
  if (awbOrder.length > 0) copyText(awbOrder.join('\n'));
}

function downloadCurrentJson() {
  if (!selectedAwb || !trackingStore[selectedAwb]) return;
  const blob = new Blob([JSON.stringify(trackingStore[selectedAwb].raw, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tracking-' + selectedAwb + '.json';
  a.click();
  URL.revokeObjectURL(url);
}