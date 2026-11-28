/* =====================================================================
   Tableurs : lecture (XLSX, ODS, CSV) et écriture XLSX, sans SheetJS
   Bibliothèque de compression : fflate (MIT). Protections : taille de
   fichier, bombe de décompression, pollution de prototype, XML inerte.
   ===================================================================== */
const SHEET_MAX_FILE = 10 * 1024 * 1024;       // 10 Mo au plus par fichier importé
const SHEET_MAX_UNZIP = 60 * 1024 * 1024;      // 60 Mo décompressés au plus
const SHEET_MAX_ROWS = 20000, SHEET_MAX_COLS = 200;
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
async function ensureZip() { if (!window.fflate) await loadScript(LIBS.zip); if (!window.fflate) throw new Error('Le module de compression n’est pas chargé.'); }
const ensureXlsx = ensureZip;

function xmlDoc(txt) {
  const d = new DOMParser().parseFromString(txt, 'application/xml');
  if (d.getElementsByTagName('parsererror').length) throw new Error('Fichier tableur endommagé (XML illisible).');
  return d;
}
const byTag = (node, local) => [...node.getElementsByTagNameNS('*', local)];
const colIndex = ref => { let n = 0; for (const ch of String(ref).replace(/\d+/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
const colName = i => { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
/* Date et heure Excel (système 1900) vers texte ISO */
function excelSerialToISO(v, withTime) {
  const ms = Math.round((v - 25569) * 86400000); const d = new Date(ms);
  const iso = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1, 2)}-${pad(d.getUTCDate(), 2)}`;
  return withTime ? `${iso} ${pad(d.getUTCHours(), 2)}:${pad(d.getUTCMinutes(), 2)}` : iso;
}
const fractionToTime = f => { const m = Math.round((f % 1) * 1440); return `${pad(Math.floor(m / 60) % 24, 2)}:${pad(m % 60, 2)}`; };
const isDateFormat = code => { const c = String(code).replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''); return /[dy]/i.test(c) || (/m/i.test(c) && /[hs]/i.test(c)); };
const isTimeOnly = code => { const c = String(code).replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''); return /[hs]/i.test(c) && !/[dy]/i.test(c); };
const numText = n => Number.isInteger(n) ? String(n) : String(Math.round(n * 1e9) / 1e9);

function unzipSafe(buf, wanted) {
  let total = 0;
  return window.fflate.unzipSync(new Uint8Array(buf), { filter: f => {
    if (!wanted(f.name)) return false;
    total += f.originalSize || 0;
    if (f.originalSize > SHEET_MAX_UNZIP || total > SHEET_MAX_UNZIP) throw new Error('Fichier refusé : contenu décompressé trop volumineux.');
    return true;
  } });
}
const utf8 = u => new TextDecoder('utf-8').decode(u);

function readXlsx(buf) {
  const z = unzipSafe(buf, n => /^(xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^/]+\.xml)|\[Content_Types\]\.xml)$/.test(n));
  if (!z['xl/workbook.xml']) throw new Error('Ce fichier n’est pas un classeur Excel (.xlsx).');
  const wb = xmlDoc(utf8(z['xl/workbook.xml']));
  const first = byTag(wb, 'sheet')[0]; if (!first) throw new Error('Classeur sans feuille.');
  const rid = first.getAttribute('r:id') || first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
  let path = 'xl/worksheets/sheet1.xml';
  if (z['xl/_rels/workbook.xml.rels'] && rid) { const rel = byTag(xmlDoc(utf8(z['xl/_rels/workbook.xml.rels'])), 'Relationship').find(r => r.getAttribute('Id') === rid); if (rel) { const t = rel.getAttribute('Target').replace(/^\/?(xl\/)?/, ''); path = 'xl/' + t; } }
  const shared = z['xl/sharedStrings.xml'] ? byTag(xmlDoc(utf8(z['xl/sharedStrings.xml'])), 'si').map(si => byTag(si, 't').filter(t => !t.closest || !t.parentNode || t.parentNode.localName !== 'rPh').map(t => t.textContent).join('')) : [];
  const dateStyle = [], timeStyle = [];
  if (z['xl/styles.xml']) {
    const st = xmlDoc(utf8(z['xl/styles.xml'])); const custom = {};
    byTag(st, 'numFmt').forEach(n => custom[n.getAttribute('numFmtId')] = n.getAttribute('formatCode'));
    const xfs = byTag(st, 'cellXfs')[0]; (xfs ? [...xfs.children].filter(e => e.localName === 'xf') : []).forEach((xf, i) => {
      const id = +xf.getAttribute('numFmtId'); const code = custom[id];
      const builtinDate = (id >= 14 && id <= 17) || id === 22 || (id >= 27 && id <= 36) || (id >= 50 && id <= 58);
      const builtinTime = (id >= 18 && id <= 21) || (id >= 45 && id <= 47);
      dateStyle[i] = builtinDate || (code ? isDateFormat(code) && !isTimeOnly(code) : false); timeStyle[i] = builtinTime || (code ? isTimeOnly(code) : false);
    });
  }
  if (!z[path]) throw new Error('Feuille introuvable dans le classeur.');
  const sh = xmlDoc(utf8(z[path])); const grid = [];
  byTag(sh, 'row').slice(0, SHEET_MAX_ROWS).forEach(row => {
    const r = +row.getAttribute('r') - 1; const out = grid[r >= 0 ? r : grid.length] = [];
    byTag(row, 'c').forEach((c, k) => {
      const ci = c.getAttribute('r') ? colIndex(c.getAttribute('r')) : k; if (ci >= SHEET_MAX_COLS) return;
      const t = c.getAttribute('t'), s = +(c.getAttribute('s') || 0), v = byTag(c, 'v')[0]?.textContent ?? '';
      let val = '';
      if (t === 's') val = shared[+v] ?? '';
      else if (t === 'inlineStr') val = byTag(c, 't').map(x => x.textContent).join('');
      else if (t === 'str' || t === 'e') val = v;
      else if (t === 'b') val = v === '1' ? 'VRAI' : 'FAUX';
      else if (v !== '') { const n = +v; val = timeStyle[s] ? fractionToTime(n) : dateStyle[s] ? excelSerialToISO(n, n % 1 > 1e-6) : numText(n); }
      out[ci] = val;
    });
  });
  return grid;
}
function readOds(buf) {
  const z = unzipSafe(buf, n => n === 'content.xml');
  if (!z['content.xml']) throw new Error('Ce fichier n’est pas un classeur OpenDocument (.ods).');
  const d = xmlDoc(utf8(z['content.xml'])); const table = byTag(d, 'table')[0]; if (!table) throw new Error('Classeur sans feuille.');
  const grid = [];
  for (const row of byTag(table, 'table-row')) {
    const rep = Math.min(+(row.getAttribute('table:number-rows-repeated') || 1), 50);
    const cells = []; let col = 0;
    for (const c of [...row.children].filter(e => e.localName === 'table-cell' || e.localName === 'covered-table-cell')) {
      const crep = Math.min(+(c.getAttribute('table:number-columns-repeated') || 1), SHEET_MAX_COLS);
      const type = c.getAttribute('office:value-type');
      let val = byTag(c, 'p').map(p => p.textContent).join('\n');
      if (type === 'date') val = (c.getAttribute('office:date-value') || '').replace('T', ' ').slice(0, 16).replace(/ 00:00$/, '');
      else if (type === 'time') { const m = (c.getAttribute('office:time-value') || '').match(/PT(\d+)H(\d+)M/); if (m) val = `${pad(+m[1] % 24, 2)}:${pad(m[2], 2)}`; }
      else if (type === 'float' || type === 'percentage' || type === 'currency') val = numText(+c.getAttribute('office:value'));
      for (let i = 0; i < crep && col < SHEET_MAX_COLS; i++) cells[col++] = val;
    }
    for (let i = 0; i < rep && grid.length < SHEET_MAX_ROWS; i++) grid.push(cells.slice());
  }
  return grid;
}
function readCsv(text) {
  text = text.replace(/^﻿/, '');
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const sep = [';', '\t', ','].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === sep) { row.push(cur); cur = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; if (rows.length >= SHEET_MAX_ROWS) break; }
    else cur += ch;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows;
}
/* Première feuille en tableau d'objets indexés par l'en-tête (cellules vides : '') */
function gridToRows(grid) {
  const g = grid.filter(r => r && r.some(v => String(v ?? '').trim() !== ''));
  if (!g.length) return [];
  /* Colonnes utiles seulement : en-tête renseigné ou au moins une valeur (les ODS répètent des centaines de colonnes vides) */
  const width = Math.max(...g.map(r => r.length));
  const used = []; for (let i = 0; i < width; i++) if (g.some(r => String(r[i] ?? '').trim() !== '')) used.push(i);
  const head = used.map(i => { const k = safeText(String(g[0][i] ?? '').trim(), 80) || colName(i); return BAD_KEYS.has(k) ? '_' + k : k; });
  return g.slice(1).map(r => { const o = Object.create(null); used.forEach((ci, j) => { o[head[j]] = safeText(String(r[ci] ?? '').trim(), 500); }); return o; });
}
async function readSheet(file) {
  if (!file) throw new Error('Aucun fichier.');
  if (file.size > SHEET_MAX_FILE) throw new Error('Fichier trop volumineux : 10 Mo au plus.');
  const ext = (file.name.match(/\.([a-z0-9]+)$/i) || [])[1]?.toLowerCase();
  if (ext === 'xls') throw new Error('Format .xls (Excel 97-2003) non pris en charge : enregistrez le fichier en .xlsx, .ods ou .csv.');
  const buf = await file.arrayBuffer();
  let grid;
  if (ext === 'csv' || ext === 'txt') grid = readCsv(new TextDecoder('utf-8').decode(buf));
  else { await ensureZip(); grid = ext === 'ods' ? readOds(buf) : readXlsx(buf); }
  return { rows: gridToRows(grid), sheets: ['Feuille 1'] };
}
const pickCol = (row, names) => { const keys = Object.keys(row); for (const n of names) { const k = keys.find(k => norm(k).replace(/[^a-z0-9]/g, '') === n); if (k !== undefined) return String(row[k] ?? '').trim(); } return ''; };

/* ---------- Écriture XLSX (OOXML minimal, chaînes en ligne : aucune formule n'est jamais créée) ---------- */
const xesc = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function sheetXml(rows, cols) {
  const cw = cols && cols.length ? `<cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.max(3, +w || 10)}" customWidth="1"/>`).join('')}</cols>` : '';
  const body = rows.map((r, ri) => `<row r="${ri + 1}">${(r || []).map((v, ci) => {
    if (v === null || v === undefined || v === '') return '';
    const ref = colName(ci) + (ri + 1);
    if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xesc(v)}</t></is></c>`;
  }).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${cw}<sheetData>${body}</sheetData></worksheet>`;
}
async function xlsxSave(filename, sheets) {
  try { await ensureZip(); } catch (e) { toast(e.message, 'bad'); return; }
  const enc = s => new TextEncoder().encode(s); const used = new Set();
  const names = sheets.map(({ name }, i) => { let n = String(name || 'Feuille ' + (i + 1)).replace(/[\\/?*\[\]:]/g, '-').slice(0, 31).trim() || 'Feuille ' + (i + 1); let k = n, j = 2; while (used.has(k.toLowerCase())) k = n.slice(0, 28) + ' ' + j++; used.add(k.toLowerCase()); return k; });
  const files = {
    '[Content_Types].xml': enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`),
    '_rels/.rels': enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`),
    'docProps/core.xml': enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${xesc(filename)}</dc:title><dc:creator>AI721_ASTRA_LUZ_2.0</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`),
    'xl/workbook.xml': enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${xesc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`),
    'xl/_rels/workbook.xml.rels': enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`),
    'xl/styles.xml': enc(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="1"><font><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`)
  };
  sheets.forEach(({ rows, cols }, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = enc(sheetXml(rows || [], cols)); });
  const out = window.fflate.zipSync(files, { level: 6 });
  return saveBlob(filename, new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
