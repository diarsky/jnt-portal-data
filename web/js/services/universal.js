const universalResults = {};

function resolvePayloadTemplate(tpl, valuesMap) {
  if (tpl === null || tpl === undefined) return null;
  if (typeof tpl === 'string') {
    const m = tpl.match(/^\{\{([^}]+)\}\}$/);
    if (m && Object.prototype.hasOwnProperty.call(valuesMap, m[1])) {
      return valuesMap[m[1]];
    }
    return tpl.replace(/\{\{([^}]+)\}\}/g, (_, k) =>
      Object.prototype.hasOwnProperty.call(valuesMap, k) ? String(valuesMap[k]) : ''
    );
  }
  if (Array.isArray(tpl)) {
    return tpl.map(item => resolvePayloadTemplate(item, valuesMap));
  }
  if (typeof tpl === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(tpl)) {
      out[k] = resolvePayloadTemplate(v, valuesMap);
    }
    return out;
  }
  return tpl;
}

function mountUniversalPane(paneEl, cfg) {
  const fields = Array.isArray(cfg.fields) ? cfg.fields : [];

  const fieldsHtml = fields.map(f => {
    const fid = `uni_${cfg.id}_${f.key}`;
    if (f.type === 'textarea_list') {
      return (
        '<div>' +
          '<label class="field-lbl">' + escapeHtml(f.label || f.key) + ' <span style="color:#94a3b8;font-weight:400;">(Array: pisah koma/spasi/enter)</span></label>' +
          '<textarea id="' + fid + '" class="awb-textarea" style="height:84px;" placeholder="' + escapeHtml(f.placeholder || '') + '" oninput="syncUniversalPayloadPreview(\'' + cfg.id + '\')">' + escapeHtml(f.default || '') + '</textarea>' +
        '</div>'
      );
    }
    const inputType = f.type === 'number' ? 'number' : 'text';
    return (
      '<div>' +
        '<label class="field-lbl">' + escapeHtml(f.label || f.key) + '</label>' +
        '<input type="' + inputType + '" id="' + fid + '" class="input-sm" value="' + escapeHtml(f.default || '') + '" placeholder="' + escapeHtml(f.placeholder || '') + '" oninput="syncUniversalPayloadPreview(\'' + cfg.id + '\')" />' +
      '</div>'
    );
  }).join('');

  paneEl.innerHTML =
    '<div class="uni-grid">' +
      '<div class="uni-card">' +
        '<div>' +
          '<span class="card-tag">' + escapeHtml(cfg.category || 'TARIKAN') + '</span> ' +
          '<span class="card-tag method">' + escapeHtml(cfg.method) + '</span>' +
          '<h3 style="margin:6px 0 4px;font-size:1.05rem;">' + escapeHtml(cfg.name) + '</h3>' +
          '<p style="margin:0;font-size:0.8rem;color:#64748b;">' + escapeHtml(cfg.description || '') + '</p>' +
        '</div>' +
        fieldsHtml +
        (cfg.method === 'POST'
          ? '<div><label class="field-lbl">Resolved Payload JSON (Bisa diedit manual sebelum kirim)</label>' +
            '<textarea id="uni_payload_' + cfg.id + '" class="code-textarea" rows="7"></textarea></div>'
          : '') +
        '<button id="uni_btn_' + cfg.id + '" class="btn-red" onclick="executeUniversalTarikan(\'' + cfg.id + '\')">Eksekusi & Simpan ke Log →</button>' +
      '</div>' +
      '<div class="jms-main">' +
        '<div class="jms-topbar">' +
          '<div class="awb-title-group">' +
            '<span class="awb-title">Hasil Respons</span>' +
            '<span id="uni_status_' + cfg.id + '" class="status-tag hidden">-</span>' +
          '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
            '<button class="btn-light" onclick="toggleUniversalView(\'' + cfg.id + '\', \'table\')">Tampilan Tabel</button>' +
            '<button class="btn-light" onclick="toggleUniversalView(\'' + cfg.id + '\', \'json\')">Raw JSON</button>' +
            '<button class="btn-light" onclick="copyUniversalJson(\'' + cfg.id + '\')">Copy JSON</button>' +
            '<button class="btn-light" onclick="downloadUniversalJson(\'' + cfg.id + '\')">Download .json</button>' +
          '</div>' +
        '</div>' +
        '<div id="uni_table_' + cfg.id + '" class="table-wrap"><div class="empty-state">Isi parameter di panel kiri lalu klik <strong>Eksekusi & Simpan ke Log</strong>.</div></div>' +
        '<pre id="uni_raw_' + cfg.id + '" class="raw-box hidden"></pre>' +
      '</div>' +
    '</div>';

  syncUniversalPayloadPreview(cfg.id);
}

function collectUniversalFieldValues(cfg) {
  const values = {};
  (cfg.fields || []).forEach(f => {
    const el = document.getElementById(`uni_${cfg.id}_${f.key}`);
    if (!el) return;
    const raw = el.value;
    if (f.type === 'textarea_list') {
      values[f.key] = [...new Set(raw.split(/[\s,;]+/).map(s => s.trim()).filter(Boolean))];
    } else if (f.type === 'number') {
      values[f.key] = raw === '' ? 0 : Number(raw);
    } else {
      values[f.key] = raw.trim();
    }
  });
  return values;
}

function summarizeInputValues(vals) {
  const parts = [];
  for (const [k, v] of Object.entries(vals)) {
    if (Array.isArray(v)) {
      if (v.length > 0) parts.push(`${k}: ${v.slice(0, 4).join(', ')}${v.length > 4 ? ` (+${v.length - 4})` : ''}`);
    } else if (v !== '' && v !== null && v !== undefined) {
      const str = String(v);
      parts.push(`${k}: ${str.length > 16 ? str.slice(0, 6) + '...' + str.slice(-4) : str}`);
    }
  }
  return parts.join(' | ') || 'Default / GET';
}

function syncUniversalPayloadPreview(id) {
  const cfg = getTarikanById(id);
  const box = document.getElementById('uni_payload_' + id);
  if (!cfg || !box) return;
  const vals = collectUniversalFieldValues(cfg);
  const resolved = resolvePayloadTemplate(cfg.payload_template, vals);
  box.value = JSON.stringify(resolved, null, 2);
}

async function executeUniversalTarikan(id) {
  if (!isAdmin || !currentToken) return;
  const cfg = getTarikanById(id);
  if (!cfg) return;

  const btn = document.getElementById('uni_btn_' + id);
  const statusEl = document.getElementById('uni_status_' + id);
  const tableEl = document.getElementById('uni_table_' + id);
  const rawEl = document.getElementById('uni_raw_' + id);

  const vals = collectUniversalFieldValues(cfg);
  const tokenToUse = (cfg.renderer === 'auth_check' && vals.token) ? vals.token : currentToken;

  let bodyStr = null;
  if (cfg.method === 'POST') {
    const payloadBox = document.getElementById('uni_payload_' + id);
    try {
      const parsed = JSON.parse(payloadBox.value || 'null');
      bodyStr = JSON.stringify(parsed, null, 2);
    } catch (err) {
      alert('Format JSON pada payload tidak valid: ' + err.message);
      return;
    }
  }

  btn.disabled = true;
  btn.textContent = 'Mengirim & Merekam Log...';
  const t0 = performance.now();

  try {
    const res = await fetch(cfg.url, {
      method: cfg.method || 'POST',
      headers: { ...cfg.headers, authtoken: tokenToUse },
      body: bodyStr
    });
    const elapsed = Math.round(performance.now() - t0);
    const rawText = await res.text();
    let json = null;
    try { json = JSON.parse(rawText); } catch (_) {}

    const pretty = json ? JSON.stringify(json, null, 2) : rawText;
    universalResults[id] = pretty;
    rawEl.textContent = pretty;

    const isOk = Boolean(json && (json.code === 1 || json.succ === true));
    statusEl.textContent = `HTTP ${res.status} • ${elapsed} ms` + (json && json.msg ? ` • ${json.msg}` : '');
    statusEl.classList.remove('hidden');
    statusEl.classList.toggle('delivered', isOk);

    tableEl.innerHTML = buildSmartTableFromJson(json, pretty);
    toggleUniversalView(id, 'table');

    // Rekam otomatis hasil tarikan ke SQLite
    await recordTarikanLog({
      tarikan_id: cfg.id,
      tarikan_name: cfg.name,
      renderer: cfg.renderer || 'universal',
      method: cfg.method || 'POST',
      url: cfg.url,
      keywords_summary: summarizeInputValues(vals),
      request_payload: bodyStr || '',
      http_status: res.status,
      elapsed_ms: elapsed,
      is_success: isOk,
      response_json: pretty
    });
  } catch (err) {
    statusEl.textContent = 'Error Jaringan';
    statusEl.classList.remove('hidden', 'delivered');
    tableEl.innerHTML = '<div class="empty-state" style="color:#dc2626;">' + escapeHtml(err.message) + '</div>';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Eksekusi & Simpan ke Log →';
  }
}

function buildSmartTableFromJson(json, fallbackText) {
  if (!json || typeof json !== 'object') {
    return '<pre class="raw-box">' + escapeHtml(fallbackText) + '</pre>';
  }
  let rows = null;
  if (Array.isArray(json.data)) rows = json.data;
  else if (json.data && Array.isArray(json.data.records)) rows = json.data.records;
  else if (json.data && Array.isArray(json.data.list)) rows = json.data.list;

  if (!rows || rows.length === 0 || typeof rows[0] !== 'object') {
    return '<pre class="raw-box">' + escapeHtml(fallbackText) + '</pre>';
  }

  const cols = Object.keys(rows[0]);
  const thead = '<thead><tr><th class="col-no">No.</th>' + cols.map(c => '<th>' + escapeHtml(c) + '</th>').join('') + '</tr></thead>';
  const tbody = '<tbody>' + rows.map((r, i) =>
    '<tr><td class="col-no">' + (i + 1) + '</td>' +
    cols.map(c => {
      const val = r[c];
      const str = (val !== null && typeof val === 'object') ? JSON.stringify(val) : String(val ?? '-');
      return '<td>' + escapeHtml(str) + '</td>';
    }).join('') +
    '</tr>'
  ).join('') + '</tbody>';

  return '<table class="jms-table">' + thead + tbody + '</table>';
}

function toggleUniversalView(id, mode) {
  const tableEl = document.getElementById('uni_table_' + id);
  const rawEl = document.getElementById('uni_raw_' + id);
  if (!tableEl || !rawEl) return;
  tableEl.classList.toggle('hidden', mode === 'json');
  rawEl.classList.toggle('hidden', mode !== 'json');
}

function copyUniversalJson(id) {
  if (universalResults[id]) copyText(universalResults[id]);
}

function downloadUniversalJson(id) {
  if (!universalResults[id]) return;
  const blob = new Blob([universalResults[id]], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = id + '-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json';
  a.click();
  URL.revokeObjectURL(url);
}