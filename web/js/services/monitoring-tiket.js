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
    'cache-control': 'max-age=2, must-revalidate',
    'content-type': 'application/json;charset=UTF-8',
    lang: 'ID',
    langtype: 'ID',
    routename: 'ordinaryOrder',
    routernamelist:
      '%E6%9C%8D%E5%8A%A1%E8%B4%A8%E9%87%8F%3E%E5%AE%A2%E6%9C%8D%3E%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86%3E%E6%99%AE%E9%80%9A%E5%B7%A5%E5%8D%95%E7%AE%A1%E7%90%86',
    timezone: 'GMT+0700',
  },
};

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

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return y + '-' + m + '-' + d;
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

function buildMonitoringTiketTableHtml(records) {
  if (!Array.isArray(records) || records.length === 0) {
    return '<div class="empty-state">Tidak ada data Monitoring Tiket pada rentang waktu ini.</div>';
  }
  const headHtml = MONITORING_TIKET_FIELDS.map(function (f) {
    return '<th>' + escapeHtml(f.label) + '</th>';
  }).join('');

  const bodyHtml = records.map(function (raw, idx) {
    const tds = MONITORING_TIKET_FIELDS.map(function (f) {
      const val = (raw && raw[f.key] != null) ? raw[f.key] : '';
      return '<td style="white-space:nowrap;">' + escapeHtml(String(val)) + '</td>';
    }).join('');
    return '<tr><td class="col-no">' + (idx + 1) + '</td>' + tds + '</tr>';
  }).join('');

  return (
    '<div class="table-wrap" style="max-height:520px;overflow:auto;">' +
      '<table class="jms-table">' +
        '<thead><tr><th class="col-no">#</th>' + headHtml + '</tr></thead>' +
        '<tbody>' + bodyHtml + '</tbody>' +
      '</table>' +
    '</div>'
  );
}

function exportMonitoringTiketCsv(records, filename) {
  const esc = function (v) {
    const s = String(v == null ? '' : v);
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  };
  const headerLine = MONITORING_TIKET_FIELDS.map(function (f) { return esc(f.label); }).join(',');
  const lines = (records || []).map(function (raw) {
    return MONITORING_TIKET_FIELDS.map(function (f) {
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

function renderMonitoringTiketLogViewer(container, parsedJson) {
  const extracted = extractRecordsFromResponse(parsedJson);
  const records = extracted.records;
  const wrap = document.createElement('div');
  wrap.innerHTML =
    '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 14px;border-bottom:1px solid #e2e8f0;background:#fff;">' +
      '<span style="font-size:0.84rem;color:#334155;">Total Data: <strong>' + records.length + '</strong> baris (54 kolom masked)</span>' +
      '<button class="btn-light btn-xs" data-action="export-csv">Export CSV</button>' +
    '</div>' +
    buildMonitoringTiketTableHtml(records);
  const btn = wrap.querySelector('[data-action="export-csv"]');
  if (btn) {
    btn.onclick = function () { exportMonitoringTiketCsv(records); };
  }
  container.innerHTML = '';
  container.appendChild(wrap);
}

function mountMonitoringTiketPane(pane, cfg) {
  const today = getTodayDateStr();
  const svcId = cfg.id;
  let lastRecords = [];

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
          '<button class="btn-light" id="mt-export-' + svcId + '" disabled>Export CSV</button>' +
        '</div>' +
      '</div>' +
      '<div id="mt-status-' + svcId + '" style="padding:8px 14px;font-size:0.8rem;color:#64748b;border-bottom:1px solid #e2e8f0;background:#f8fafc;">Siap menarik seluruh data Monitoring Tiket (full pagination, default size 100).</div>' +
      '<div id="mt-result-' + svcId + '"><div class="empty-state">Klik "Tarik Semua Data" untuk memulai.</div></div>' +
    '</div>';

  const btnRun = pane.querySelector('#mt-run-' + svcId);
  const btnExport = pane.querySelector('#mt-export-' + svcId);
  const statusEl = pane.querySelector('#mt-status-' + svcId);
  const resultEl = pane.querySelector('#mt-result-' + svcId);

  btnExport.onclick = function () {
    exportMonitoringTiketCsv(lastRecords, 'monitoring-tiket-' + today + '.csv');
  };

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
    btnExport.disabled = true;
    lastRecords = [];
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
        statusEl.textContent = 'Menarik halaman ' + current + ' (size ' + size + ')... terkumpul ' + lastRecords.length + (total !== null ? ' / ' + total : '') + ' data.';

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
        lastRecords = lastRecords.concat(extracted.records);

        if (extracted.records.length === 0 || extracted.records.length < size) break;
        if (total !== null && lastRecords.length >= total) break;
        current += 1;
      }

      const elapsed = Math.round(performance.now() - t0);
      statusEl.textContent = 'Selesai: ' + lastRecords.length + ' data terkumpul dari ' + current + ' halaman dalam ' + elapsed + ' ms.';
      resultEl.innerHTML = buildMonitoringTiketTableHtml(lastRecords);
      btnExport.disabled = lastRecords.length === 0;

      if (typeof recordTarikanLog === 'function') {
        await recordTarikanLog({
          tarikan_id: cfg.id,
          tarikan_name: cfg.name || 'Monitoring Tiket',
          renderer: 'monitoring_tiket',
          method: cfg.method || 'POST',
          url: targetUrl,
          request_payload: JSON.stringify(firstPayload),
          response_json: JSON.stringify({ data: { total: lastRecords.length, records: lastRecords } }),
          keywords_summary: startDate + ' s/d ' + endDate + ' (size ' + size + ', total ' + lastRecords.length + ')',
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
