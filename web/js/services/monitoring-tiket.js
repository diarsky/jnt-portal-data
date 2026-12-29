// web/js/services/monitoring-tiket.js

export const MONITORING_TIKET_CONFIG = {
  id: 'monitoring-tiket',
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
export const MONITORING_TIKET_FIELDS = [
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

/**
 * Bangun payload POST workOrder/page.
 * Catatan: field "oderType" dipertahankan sesuai API J&T.
 */
export function buildMonitoringTiketPayload({
  current = 1,
  size = MONITORING_TIKET_CONFIG.defaultSize,
  startDate = getTodayStr(),
  endDate = getTodayStr(),
} = {}) {
  const start = `${startDate} 00:00:00`;
  const end = `${endDate} 23:59:59`;
  const pageSize = Number(size) > 0 ? Number(size) : MONITORING_TIKET_CONFIG.defaultSize;

  return {
    current,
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

/**
 * Tarik seluruh data secara berpaginasi hingga halaman terakhir.
 * `baseUrl` dapat diisi base URL API gateway atau endpoint proxy backend Go.
 */
export async function fetchAllMonitoringTiket({
  authtoken,
  baseUrl = '',
  size = MONITORING_TIKET_CONFIG.defaultSize,
  startDate = getTodayStr(),
  endDate = getTodayStr(),
  fetcher = defaultFetcher,
  onProgress,
} = {}) {
  const pageSize = Number(size) > 0 ? Number(size) : MONITORING_TIKET_CONFIG.defaultSize;
  const targetUrl = `${baseUrl}${MONITORING_TIKET_CONFIG.endpoint}`;
  const allRows = [];
  let current = 1;
  let total = null;

  while (true) {
    const payload = buildMonitoringTiketPayload({ current, size: pageSize, startDate, endDate });
    const headers = {
      ...MONITORING_TIKET_CONFIG.headers,
      authtoken,
    };

    const json = await fetcher(targetUrl, {
      method: MONITORING_TIKET_CONFIG.method,
      headers,
      body: JSON.stringify(payload),
    });

    const data = json?.data ?? json ?? {};
    const records = Array.isArray(data.records)
      ? data.records
      : Array.isArray(data.list)
        ? data.list
        : [];

    if (total === null && typeof data.total === 'number') {
      total = data.total;
    }

    allRows.push(...records);
    if (typeof onProgress === 'function') {
      onProgress({ current, fetched: allRows.length, total });
    }

    if (records.length === 0 || records.length < pageSize) break;
    if (total !== null && allRows.length >= total) break;

    current += 1;
  }

  return allRows.map(maskMonitoringTiketRow);
}

/**
 * Filter & masking ke array kolom { key, label, value } agar urutan dan duplikat label aman
 * untuk tampilan tabel maupun export CSV/XLSX.
 */
export function maskMonitoringTiketRow(raw = {}) {
  return MONITORING_TIKET_FIELDS.map(({ key, label }) => ({
    key,
    label,
    value: raw[key] ?? '',
  }));
}

export function getMonitoringTiketHeaders() {
  return MONITORING_TIKET_FIELDS.map((f) => f.label);
}

export function toMonitoringTiketMatrix(maskedRows = []) {
  const headers = getMonitoringTiketHeaders();
  const body = maskedRows.map((row) => row.map((col) => col.value));
  return [headers, ...body];
}

async function defaultFetcher(url, options) {
  const res = await fetch(url, options);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat mengakses ${url}`);
  }
  return res.json();
}

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
