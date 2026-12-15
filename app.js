/* Dokumente – PDF- und Texteditor als Web-App (iOS / iPadOS / Desktop) */
{
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ICONS = {
  pan:'M9 11V5.5a1.5 1.5 0 013 0V10m0-1V4.5a1.5 1.5 0 013 0V10m0-3.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a6 6 0 01-5-2.7l-2.6-4a1.5 1.5 0 012.5-1.7L9 15',
  move:'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  pen:'M12 20h9M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z',
  marker:'M9 11l-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4',
  text:'M4 7V4h16v3M9 20h6M12 4v16',
  rect:'M3 5h18v14H3z',
  cover:'M3 5h18v14H3zM3 9.5h18M3 14h18',
  eraser:'M20 20H8l-4.3-4.3a2 2 0 010-2.8L13.2 3.4a2 2 0 012.8 0l4.6 4.6a2 2 0 010 2.8L11 20M6.5 10.5l7 7',
  image:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9.5h.01',
  undo:'M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3',
  redo:'M15 14l5-5-5-5M20 9H9a5 5 0 000 10h3',
  pages:'M8 3h9l4 4v11H8zM4 7v14h12',
  search:'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  trash:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  rotate:'M20 12a8 8 0 11-2.3-5.7L20 8.5M20 3.5v5h-5',
  left:'M15 18l-6-6 6-6', right:'M9 18l6-6-6-6',
  plus:'M12 5v14M5 12h14', minus:'M5 12h14',
  file:'M14 3H6v18h12V7zM14 3v4h4',
  form:'M4 4h16v16H4zM8 9h8M8 13h8M8 17h4',
  copy:'M9 9h11v11H9zM5 15V4h11',
  doc:'M14 3H6v18h12V7zM14 3v4h4M9 12h6M9 16h6',
  merge:'M8 3h9l4 4v11H8zM4 7v14h12M12 10v6M9 13h6',
  wrap:'M3 6h18M3 12h15a3 3 0 010 6h-4M16 16l-2 2 2 2M3 18h7',
  aMinus:'M4 18l5-12 5 12M6 14h6M16 12h5', aPlus:'M4 18l5-12 5 12M6 14h6M16 12h6M19 9v6',
  json:'M8 4c-2 0-2 2-2 4s-1 4-3 4c2 0 3 2 3 4s0 4 2 4M16 4c2 0 2 2 2 4s1 4 3 4c-2 0-3 2-3 4s0 4-2 4',
  dup:'M8 8h12v12H8zM4 16V4h12M14 11v6M11 14h6',
  share:'M12 3v12M7 8l5-5 5 5M5 14v5a2 2 0 002 2h10a2 2 0 002-2v-5',
  down:'M12 4v12M7 11l5 5 5-5M5 20h14',
  table:'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14',
  pencil:'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  printer:'M7 9V3h10v6M7 18H5a2 2 0 01-2-2v-5a2 2 0 012-2h14a2 2 0 012 2v5a2 2 0 01-2 2h-2M7 14h10v7H7z',
  up:'M12 19V5M6 11l6-6 6 6', downArrow:'M12 5v14M6 13l6 6 6-6', x:'M6 6l12 12M18 6L6 18'
};
const ic = (n, extra='') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${extra}><path d="${ICONS[n]}"/></svg>`;

/* ---------- Umgebung ---------- */
const inArtifact = !!(window.claude && typeof window.claude.use === 'function');
let dlPromise = null;
if (inArtifact) { try { dlPromise = window.claude.use('downloads'); } catch (e) { dlPromise = Promise.resolve(null); } }
const ARTIFACT_EXT = new Set('txt json md csv html svg pdf docx'.split(' '));
const isStandalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
if (isStandalone || inArtifact) $('#installNote').classList.add('hidden');
if (!inArtifact && 'serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'lib/pdf.worker.min.js';

/* ---------- UI-Helfer ---------- */
let toastT;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.remove('hidden');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.add('hidden'), ms);
}
function busy(on, msg = 'Bitte warten…') { $('#busyTxt').textContent = msg; $('#busy').classList.toggle('hidden', !on); }
let sheetClose = null;
function sheet(title, html, onClose) {
  $('#sheetTitle').textContent = title; $('#sheetBody').innerHTML = html;
  $('#sheetBg').classList.remove('hidden'); sheetClose = onClose || null;
  return $('#sheetBody');
}
function closeSheet() { $('#sheetBg').classList.add('hidden'); $('#sheetBody').innerHTML = ''; const f = sheetClose; sheetClose = null; f && f(); }
$('#sheetX').onclick = closeSheet;
$('#sheetBg').addEventListener('click', e => { if (e.target.id === 'sheetBg') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheetBg').classList.contains('hidden')) closeSheet(); });
function ask(title, label, value = '', type = 'text') {
  return new Promise(res => {
    const b = sheet(title, `<form id="askF"><label class="field"><span>${esc(label)}</span><input type="${type}" id="askI" value="${esc(value)}" autocomplete="off"></label><div class="acts"><button type="button" class="btn g" id="askC">Abbrechen</button><button class="btn p">OK</button></div></form>`, () => res(null));
    const i = b.querySelector('#askI'); setTimeout(() => { i.focus(); i.select(); }, 50);
    b.querySelector('#askC').onclick = closeSheet;
    b.querySelector('#askF').onsubmit = e => { e.preventDefault(); const v = i.value; sheetClose = null; closeSheet(); res(v); };
  });
}
function confirmBox(title, text, okLabel = 'OK') {
  return new Promise(res => {
    const b = sheet(title, `<p>${esc(text)}</p><div class="acts"><button class="btn g" id="cC">Abbrechen</button><button class="btn p" id="cO">${esc(okLabel)}</button></div>`, () => res(false));
    b.querySelector('#cC').onclick = closeSheet;
    b.querySelector('#cO').onclick = () => { sheetClose = null; closeSheet(); res(true); };
  });
}
const fmtSize = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
const fmtDate = t => new Date(t).toLocaleString('de-DE', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'});
const extOf = n => (n.match(/\.([^.]+)$/) || [, ''])[1].toLowerCase();
const baseName = n => n.replace(/\.[^.]+$/, '');
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Laden fehlgeschlagen: ' + src)); document.head.appendChild(s); });
}

/* ---------- Speicher (IndexedDB) ---------- */
let dbP = null;
function idb() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('dokumente', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('docs', {keyPath: 'id'}); d.createObjectStore('bin'); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbP;
}
async function tx(store, mode, fn) {
  const d = await idb();
  return new Promise((res, rej) => {
    const t = d.transaction(store, mode); const s = t.objectStore(store); let out;
    const r = fn(s); if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
  });
}
const dbPutDoc = doc => tx('docs', 'readwrite', s => s.put(doc)).catch(() => {});
const dbGetDoc = id => tx('docs', 'readonly', s => s.get(id));
const dbAllDocs = () => tx('docs', 'readonly', s => s.getAll()).catch(() => []);
const dbPutBin = (k, v) => tx('bin', 'readwrite', s => s.put(v, k)).catch(() => {});
const dbGetBin = k => tx('bin', 'readonly', s => s.get(k));
async function dbDelete(id) {
  const doc = await dbGetDoc(id).catch(() => null);
  await tx('docs', 'readwrite', s => s.delete(id)).catch(() => {});
  if (doc && doc.nsrc) for (let k = 0; k < doc.nsrc; k++) await tx('bin', 'readwrite', s => s.delete(id + '/' + k)).catch(() => {});
}

/* ---------- Startseite ---------- */
const TEXT_EXT = new Set('txt md markdown json csv tsv html htm xml js mjs ts css log yaml yml ini conf cfg toml sql sh py rb java c h cpp swift kt go rs php tex srt vtt rtf env properties'.split(' '));
function badgeClass(type) { return ({pdf:'pdf', md:'md', markdown:'md', json:'json', csv:'csv', tsv:'csv', html:'html', htm:'html', txt:'txt'})[type] || ''; }
async function renderRecent() {
  const docs = (await dbAllDocs()).sort((a, b) => b.updated - a.updated);
  const el = $('#recent');
  if (!docs.length) { el.innerHTML = '<div class="empty">Noch keine Dokumente. Tippe auf „Datei öffnen“.</div>'; return; }
  el.innerHTML = docs.map(d => `<div class="row"><button class="open" data-id="${esc(d.id)}"><span class="badge ${badgeClass(d.type)}">${esc((d.type || '?').slice(0, 4))}</span><span><div class="t">${esc(d.name)}</div><div class="s">${esc(fmtDate(d.updated))}${d.size ? ' · ' + esc(fmtSize(d.size)) : ''}${d.sample ? ' · Beispiel' : ''}</div></span></button><button class="ib" data-del="${esc(d.id)}" aria-label="${esc(d.name)} entfernen">${ic('trash')}</button></div>`).join('');
}
$('#recent').addEventListener('click', async e => {
  const o = e.target.closest('[data-id]'), d = e.target.closest('[data-del]');
  if (o) openStored(o.dataset.id);
  if (d) { if (await confirmBox('Aus Liste entfernen?', 'Das Dokument und seine Änderungen werden von diesem Gerät gelöscht. Bereits gesicherte Dateien bleiben erhalten.', 'Entfernen')) { await dbDelete(d.dataset.del); renderRecent(); } }
});
$('#openBtn').onclick = () => $('#fileIn').click();
$('#mergeBtn').onclick = () => mergeSheet();
$('#pdfPrint').onclick = () => doPrint();
$('#textPrint').onclick = () => doPrint();
$('#newBtn').onclick = async () => {
  const n = await ask('Neues Textdokument', 'Dateiname (Endung bestimmt das Format: .txt, .md, .json, .csv, .html)', 'Notiz.md');
  if (!n) return;
  openText({id: uid(), name: n.includes('.') ? n : n + '.txt', text: ''});
};
$('#fileIn').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; openFiles(fs); };
document.querySelectorAll('[data-act=home]').forEach(b => b.onclick = goHome);
function show(id) { for (const v of ['home', 'pdfView', 'textView']) $('#' + v).classList.toggle('hidden', v !== id); }
async function goHome() {
  if (P) { await savePdfState(true); teardownPdf(); }
  if (T) { saveTextState(true); T = null; }
  show('home'); renderRecent();
}

/* Drag & Drop (iPad, Mac) */
let dragN = 0;
addEventListener('dragenter', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { dragN++; $('#drop').classList.remove('hidden'); } });
addEventListener('dragleave', () => { if (--dragN <= 0) { dragN = 0; $('#drop').classList.add('hidden'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault(); dragN = 0; $('#drop').classList.add('hidden');
  const fs = [...(e.dataTransfer?.files || [])]; if (!fs.length) return;
  if (P) mergePdfs(fs); else if (fs.length > 1) { M = {items: fs.map(f => ({name: f.name, file: f})), mode: 'pdf', name: 'Zusammengefügt'}; mergeSheet(); } else openFiles(fs);
});

async function openFiles(files) {
  if (!files.length) return;
  if (files.length > 1) { M = {items: files.map(f => ({name: f.name, file: f})), mode: 'pdf', name: 'Zusammengefügt'}; mergeSheet(); toast('Mehrere Dateien: Reihenfolge prüfen und zusammenfügen', 3500); return; }
  const f = files[0];
  const ext = extOf(f.name);
  try {
    if (ext === 'pdf' || f.type === 'application/pdf') {
      busy(true, 'PDF wird geöffnet…');
      const bytes = new Uint8Array(await f.arrayBuffer());
      await openPdf({id: uid(), name: f.name, sources: [bytes], pages: null});
      if (files.length > 1) await mergePdfs(files.slice(1).filter(x => extOf(x.name) === 'pdf'));
    } else if (ext === 'docx') {
      busy(true, 'Word-Datei wird umgewandelt…');
      if (!window.mammoth) await loadScript('lib/mammoth.browser.min.js');
      const r = await mammoth.convertToMarkdown({arrayBuffer: await f.arrayBuffer()});
      const md = r.value.replace(/\\([.\-()!#_*\[\]])/g, '$1').replace(/__(.+?)__/g, '**$1**');
      openText({id: uid(), name: baseName(f.name) + '.md', text: md});
      toast('Word-Datei als Markdown geöffnet. Sichern als .md, .txt, .html oder .pdf.', 4500);
    } else if (/^image\//.test(f.type)) {
      toast('Bilder lassen sich in einem geöffneten PDF über „Bild“ einfügen.');
    } else {
      busy(true, 'Wird geöffnet…');
      const buf = new Uint8Array(await f.arrayBuffer());
      if (looksBinary(buf) && !TEXT_EXT.has(ext)) { toast('Dieses Format wird nicht unterstützt.'); return; }
      let text = decodeText(buf);
      if (ext === 'rtf') text = rtfToText(text);
      openText({id: uid(), name: ext === 'rtf' ? baseName(f.name) + '.txt' : f.name, text});
    }
  } catch (err) {
    console.error(err); toast('Öffnen fehlgeschlagen: ' + (err.message || err), 5000);
  } finally { busy(false); }
}
function looksBinary(b) { const n = Math.min(b.length, 4000); let z = 0; for (let i = 0; i < n; i++) if (b[i] === 0) z++; return z > 2; }
function decodeText(buf) {
  if (buf[0] === 0xFF && buf[1] === 0xFE) return new TextDecoder('utf-16le').decode(buf.subarray(2));
  if (buf[0] === 0xFE && buf[1] === 0xFF) return new TextDecoder('utf-16be').decode(buf.subarray(2));
  try { return new TextDecoder('utf-8', {fatal: true}).decode(buf).replace(/^﻿/, ''); }
  catch (e) { return new TextDecoder('windows-1252').decode(buf); }
}
function rtfToText(s) {
  return s.replace(/\\par[d]?/g, '\n').replace(/\{\\\*[^{}]*\}/g, '').replace(/\\'([0-9a-f]{2})/gi, (m, h) => new TextDecoder('windows-1252').decode(new Uint8Array([parseInt(h, 16)])))
    .replace(/\\u(-?\d+)\??/g, (m, n) => String.fromCharCode(n < 0 ? 65536 + +n : +n)).replace(/\\[a-z]+-?\d* ?/gi, '').replace(/[{}]/g, '').replace(/\n{3,}/g, '\n\n').trim();
}
async function openStored(id) {
  busy(true, 'Wird geöffnet…');
  try {
    const d = await dbGetDoc(id);
    if (!d) { toast('Dokument nicht gefunden.'); return; }
    if (d.kind === 'pdf') {
      const sources = [];
      for (let k = 0; k < d.nsrc; k++) { const b = await dbGetBin(id + '/' + k); sources.push(new Uint8Array(b)); }
      await openPdf({id, name: d.name, sources, pages: d.pages, form: d.form, sample: d.sample});
    } else openText(d);
  } catch (err) { console.error(err); toast('Öffnen fehlgeschlagen: ' + (err.message || err), 5000); }
  finally { busy(false); }
}

/* ---------- Speichern / Teilen ---------- */
const MIME = {pdf:'application/pdf', txt:'text/plain', md:'text/markdown', json:'application/json', csv:'text/csv', tsv:'text/tab-separated-values', html:'text/html', htm:'text/html', xml:'application/xml', svg:'image/svg+xml'};
function exportSheet(blob, filename) {
  let name = filename;
  if (inArtifact && !ARTIFACT_EXT.has(extOf(name))) name = name + '.txt';
  const file = new File([blob], name, {type: blob.type || MIME[extOf(name)] || 'application/octet-stream'});
  const canShare = !inArtifact && navigator.canShare && navigator.canShare({files: [file]});
  const b = sheet('Datei sichern', `<p><b>${esc(name)}</b> · ${esc(fmtSize(blob.size))}</p><div class="grp">${canShare ? `<button id="exShare">${ic('share')}In Dateien sichern oder teilen</button>` : ''}<button id="exDown">${ic('down')}Herunterladen</button></div><p class="note">${canShare ? 'Im Teilen-Menü „In Dateien sichern“ wählen, um die Datei in iCloud Drive oder auf dem iPhone abzulegen.' : ''}</p>`);
  const sh = b.querySelector('#exShare');
  if (sh) sh.onclick = async () => {
    try { await navigator.share({files: [file], title: name}); closeSheet(); toast('Gesichert'); }
    catch (e) { if (e.name !== 'AbortError') toast('Teilen nicht möglich: ' + e.message); }
  };
  b.querySelector('#exDown').onclick = async () => {
    if (inArtifact) {
      const dl = await dlPromise.catch(() => null);
      if (!dl) { toast('Herunterladen ist in dieser Ansicht nicht verfügbar.', 4000); return; }
      try { await dl.save({filename: name, data: blob}); closeSheet(); toast('Gespeichert'); }
      catch (e) { if (e.code !== 'declined') toast('Speichern nicht möglich (' + (e.code || e.message) + ')', 4000); }
      return;
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000); closeSheet();
  };
}

/* =====================================================================
   PDF
   ===================================================================== */
let P = null; // aktueller PDF-Zustand
const TOOLS = [
  ['pan', 'Ansehen'], ['move', 'Verschieben'], ['pen', 'Stift'], ['marker', 'Marker'], ['text', 'Text'],
  ['rect', 'Rahmen'], ['cover', 'Abdecken'], ['eraser', 'Radierer'], ['image', 'Bild']
];
const PALETTE = ['#111111', '#1d3fa8', '#e5372b', '#1f8f5f', '#ffd60a', '#ff9f0a', '#af52de', '#ffffff'];
const prefs = (() => { try { return JSON.parse(localStorage.getItem('dok.prefs') || '{}'); } catch (e) { return {}; } })();
const savePrefs = () => { try { localStorage.setItem('dok.prefs', JSON.stringify(prefs)); } catch (e) {} };
const style = Object.assign({pen: {c: '#1d3fa8', w: 2.5}, marker: {c: '#ffd60a', w: 14}, text: {c: '#111111', w: 14}, rect: {c: '#e5372b', w: 2}}, prefs.style || {});

async function openPdf({id, name, sources, pages, form, sample, fresh}) {
  teardownPdf();
  P = {id, name, sample, srcBytes: sources, src: [], pages: [], tool: 'pan', zoom: 1, undo: [], redo: [], form: form || {}, vp: {}, dirty: false, encrypted: false};
  for (const bytes of sources) P.src.push(await loadPdfJs(bytes));
  if (pages) P.pages = pages;
  else P.pages = await pagesOf(0);
  show('pdfView');
  $('#pdfTitle').textContent = name;
  buildPdfTools();
  setTool('pan');
  await layoutPages(true);
  if (!pages || fresh) savePdfState(true, true);
}
async function loadPdfJs(bytes) {
  let task = pdfjsLib.getDocument({data: bytes.slice(), cMapUrl: 'lib/cmaps/', cMapPacked: true, isEvalSupported: false});
  task.onPassword = async (update, reason) => {
    busy(false);
    const pw = await ask(reason === 2 ? 'Falsches Passwort' : 'Passwortgeschützte PDF', 'Passwort', '', 'password');
    if (pw === null) { task.destroy(); return; }
    P && (P.encrypted = true); busy(true, 'PDF wird geöffnet…'); update(pw);
  };
  const doc = await task.promise;
  return doc;
}
async function pagesOf(s) {
  const d = P.src[s], out = [];
  for (let i = 0; i < d.numPages; i++) out.push({s, i, rot: 0, ann: []});
  return out;
}
function teardownPdf() {
  if (!P) return;
  pageObs && pageObs.disconnect();
  for (const d of P.src) { try { d.destroy(); } catch (e) {} }
  $('#pages').innerHTML = '';
  P = null;
}
async function baseVp(pg, S = P) {
  const k = pg.s + ':' + pg.i;
  if (S.vp[k]) return S.vp[k];
  if (pg.s < 0) { const v = {w: pg.w, h: pg.h, rotate: 0, toPdf: (x, y) => [x, pg.h - y]}; return S.vp[k] = v; }
  const page = await S.src[pg.s].getPage(pg.i + 1);
  const vp = page.getViewport({scale: 1});
  return S.vp[k] = {w: vp.width, h: vp.height, rotate: page.rotate, toPdf: (x, y) => vp.convertToPdfPoint(x, y), page};
}
// Ansicht: Basis (W,H) -> gedreht um r (im Uhrzeigersinn)
const viewSize = (b, r) => (r % 180 ? [b.h, b.w] : [b.w, b.h]);
function rotMatrix(r, W, H) { return r === 90 ? `matrix(0,1,-1,0,${H},0)` : r === 180 ? `matrix(-1,0,0,-1,${W},${H})` : r === 270 ? `matrix(0,-1,1,0,0,${W})` : ''; }
function viewToBase(r, W, H, u, v) { return r === 90 ? [v, H - u] : r === 180 ? [W - u, H - v] : r === 270 ? [W - v, u] : [u, v]; }

let pageObs = null;
async function layoutPages(fit) {
  const box = $('#pages');
  for (const pg of P.pages) await baseVp(pg);
  if (fit) {
    const avail = $('#pdfScroll').clientWidth - 24;
    const maxW = Math.max(...P.pages.map(pg => { const b = P.vp[pg.s + ':' + pg.i]; return viewSize(b, pg.rot)[0]; }), 100);
    P.zoom = Math.max(0.2, Math.min(4, avail / maxW));
  }
  $('#zoomLbl').textContent = Math.round(P.zoom * 100) + '%';
  pageObs && pageObs.disconnect();
  pageObs = new IntersectionObserver(ents => {
    for (const en of ents) { const el = en.target; if (en.isIntersecting) renderCanvas(el); else releaseCanvas(el); }
  }, {root: $('#pdfScroll'), rootMargin: '1200px 0px'});
  box.innerHTML = P.pages.map((pg, k) => {
    const b = P.vp[pg.s + ':' + pg.i]; const [w, h] = viewSize(b, pg.rot);
    return `<div class="page" data-k="${k}" style="width:${w * P.zoom}px;height:${h * P.zoom}px"><canvas></canvas><svg class="ov" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><g transform="${rotMatrix(pg.rot, b.w, b.h)}"></g></svg><div class="pn">${k + 1} / ${P.pages.length}</div></div>`;
  }).join('');
  box.querySelectorAll('.page').forEach(el => { drawAnn(+el.dataset.k); pageObs.observe(el); });
}
const renderTasks = new WeakMap();
async function renderCanvas(el) {
  const k = +el.dataset.k, pg = P.pages[k]; if (!pg) return;
  const want = P.zoom;
  if (el._rz === want) return;
  el._rz = want;
  const cv = el.querySelector('canvas'), b = P.vp[pg.s + ':' + pg.i];
  const [w, h] = viewSize(b, pg.rot);
  let dpr = Math.min(window.devicePixelRatio || 1, 3);
  const maxPx = 12e6; // iOS-Canvas-Grenze
  let sc = want * dpr; if (w * h * sc * sc > maxPx) sc = Math.sqrt(maxPx / (w * h));
  const prev = renderTasks.get(el); if (prev) { try { prev.cancel(); } catch (e) {} }
  const tmp = document.createElement('canvas');
  tmp.width = Math.floor(w * sc); tmp.height = Math.floor(h * sc);
  const ctx = tmp.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, tmp.width, tmp.height);
  if (pg.s >= 0) {
    try {
      const page = b.page || await P.src[pg.s].getPage(pg.i + 1);
      const vp = page.getViewport({scale: sc, rotation: (page.rotate + pg.rot) % 360});
      const task = page.render({canvasContext: ctx, viewport: vp, annotationMode: pdfjsLib.AnnotationMode.ENABLE});
      renderTasks.set(el, task);
      await task.promise;
    } catch (e) { if (e && e.name === 'RenderingCancelledException') return; console.warn(e); }
  }
  if (el._rz !== want) return;
  cv.width = tmp.width; cv.height = tmp.height;
  cv.getContext('2d').drawImage(tmp, 0, 0);
  tmp.width = tmp.height = 0;
}
function releaseCanvas(el) { const cv = el.querySelector('canvas'); const t = renderTasks.get(el); if (t) { try { t.cancel(); } catch (e) {} } cv.width = cv.height = 0; el._rz = null; }

/* Anmerkungen zeichnen */
const ptsToPath = pts => pts.length ? 'M' + pts.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + (pts.length === 1 ? 'l.1,0' : '') : '';
function annSvg(a) {
  if (a.t === 'pen' || a.t === 'marker') return `<path d="${ptsToPath(a.pts)}" fill="none" stroke="${esc(a.c)}" stroke-width="${a.w}" stroke-linecap="round" stroke-linejoin="round"${a.t === 'marker' ? ' opacity=".4" class="hl"' : ''}/>`;
  if (a.t === 'rect') return `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" fill="none" stroke="${esc(a.c)}" stroke-width="${a.lw}"/>`;
  if (a.t === 'cover') return `<rect x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" fill="${esc(a.c)}"/>`;
  if (a.t === 'text') {
    const lines = a.text.split('\n');
    return `<text x="${a.x}" y="${a.y}" fill="${esc(a.c)}" font-size="${a.size}" font-family="Helvetica, Arial, sans-serif" transform="rotate(${a.angle || 0} ${a.x} ${a.y})">${lines.map((l, i) => `<tspan x="${a.x}" dy="${i ? a.size * 1.25 : 0}" xml:space="preserve">${esc(l) || ' '}</tspan>`).join('')}</text>`;
  }
  if (a.t === 'img') return `<image href="${a.data}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" preserveAspectRatio="none" transform="rotate(${a.angle || 0} ${a.x + a.w / 2} ${a.y + a.h / 2})"/>`;
  return '';
}
function drawAnn(k, extra) {
  const el = document.querySelector(`.page[data-k="${k}"]`); if (!el) return;
  const g = el.querySelector('svg.ov g'), pg = P.pages[k];
  let h = pg.ann.map(annSvg).join('');
  if (extra) h += extra;
  if (P.sel && P.sel.k === k) { const bb = annBox(pg.ann[P.sel.i]); if (bb) h += `<rect x="${bb[0] - 4}" y="${bb[1] - 4}" width="${bb[2] - bb[0] + 8}" height="${bb[3] - bb[1] + 8}" fill="none" stroke="#0a84ff" stroke-width="${1.5 / P.zoom}" stroke-dasharray="${4 / P.zoom}"/><circle cx="${bb[2] + 4}" cy="${bb[3] + 4}" r="${9 / P.zoom}" fill="#0a84ff" stroke="#fff" stroke-width="${2 / P.zoom}"/>`; }
  g.innerHTML = h;
}
function annBox(a) {
  if (!a) return null;
  if (a.pts) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of a.pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } const p = a.w / 2; return [x0 - p, y0 - p, x1 + p, y1 + p]; }
  if (a.t === 'text') {
    const lines = a.text.split('\n'), wd = Math.max(...lines.map(l => l.length)) * a.size * 0.55, ht = lines.length * a.size * 1.25;
    const ang = (a.angle || 0) * Math.PI / 180, c = Math.cos(ang), s = Math.sin(ang);
    const cs = [[0, -a.size], [wd, -a.size], [0, ht - a.size], [wd, ht - a.size]].map(([dx, dy]) => [a.x + dx * c - dy * s, a.y + dx * s + dy * c]);
    return [Math.min(...cs.map(p => p[0])), Math.min(...cs.map(p => p[1])), Math.max(...cs.map(p => p[0])), Math.max(...cs.map(p => p[1]))];
  }
  return [a.x, a.y, a.x + a.w, a.y + a.h];
}
function distSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0; t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function hitTest(pg, x, y, tol) {
  for (let i = pg.ann.length - 1; i >= 0; i--) {
    const a = pg.ann[i];
    if (a.pts) { const r = tol + a.w / 2; for (let j = 0; j < a.pts.length; j++) { const p = a.pts[j], q = a.pts[j + 1] || p; if (distSeg(x, y, p[0], p[1], q[0], q[1]) < r) return i; } }
    else { const b = annBox(a); if (b && x > b[0] - tol && x < b[2] + tol && y > b[1] - tol && y < b[3] + tol) return i; }
  }
  return -1;
}

/* Werkzeugleiste */
function buildPdfTools() {
  $('#pdfTools').innerHTML = TOOLS.map(([t, l]) => `<button class="ib" data-tool="${t}" aria-label="${l}" title="${l}">${ic(t)}</button>`).join('') +
    `<button class="ib" id="styleBtn" aria-label="Farbe und Stärke"><span class="swatch" id="swatch"></span></button><span class="sep"></span>` +
    `<button class="ib" id="undoBtn" aria-label="Rückgängig">${ic('undo')}</button><button class="ib" id="redoBtn" aria-label="Wiederholen">${ic('redo')}</button><span class="sep"></span>` +
    `<button class="ib" id="pagesBtn" aria-label="Seiten verwalten">${ic('pages')}</button>`;
  $('#pdfTools').onclick = e => {
    const t = e.target.closest('[data-tool]');
    if (t) { if (t.dataset.tool === 'image') { $('#imgIn').click(); return; } setTool(t.dataset.tool); }
  };
  $('#styleBtn').onclick = styleSheet; $('#undoBtn').onclick = undo; $('#redoBtn').onclick = redo; $('#pagesBtn').onclick = pagesSheet;
  updUndo();
}
function setTool(t) {
  if (!P) return;
  P.tool = t; P.sel = null;
  document.querySelectorAll('#pdfTools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === t));
  const sc = $('#pdfScroll'); sc.classList.toggle('pan', t === 'pan'); sc.classList.toggle('drawing', t !== 'pan');
  const st = style[t === 'cover' ? 'rect' : t];
  $('#swatch').style.background = t === 'cover' ? '#fff' : st ? st.c : 'transparent';
  $('#styleBtn').classList.toggle('hidden', !['pen', 'marker', 'text', 'rect'].includes(t));
  document.querySelectorAll('.page').forEach(el => drawAnn(+el.dataset.k));
}
function styleSheet() {
  const t = P.tool, st = style[t]; if (!st) return;
  const names = {pen: 'Stift', marker: 'Marker', text: 'Text', rect: 'Rahmen'};
  const range = t === 'text' ? [8, 48, 1, 'Schriftgröße'] : t === 'marker' ? [6, 30, 1, 'Breite'] : [0.5, 10, 0.5, 'Strichstärke'];
  const b = sheet(names[t], `<div class="colors">${PALETTE.map(c => `<button data-c="${c}" style="background:${c}" aria-label="Farbe ${c}" class="${c === st.c ? 'on' : ''}"></button>`).join('')}</div><label class="field"><span>${range[3]}: <b id="wv">${st.w}</b></span><input type="range" id="wr" min="${range[0]}" max="${range[1]}" step="${range[2]}" value="${st.w}"></label>`);
  b.querySelector('.colors').onclick = e => { const c = e.target.closest('[data-c]'); if (!c) return; st.c = c.dataset.c; b.querySelectorAll('.colors button').forEach(x => x.classList.toggle('on', x === c)); $('#swatch').style.background = st.c; persistStyle(); };
  b.querySelector('#wr').oninput = e => { st.w = +e.target.value; b.querySelector('#wv').textContent = st.w; persistStyle(); };
}
function persistStyle() { prefs.style = style; savePrefs(); }

/* Rückgängig */
function snapshot() { P.undo.push(JSON.stringify(P.pages)); if (P.undo.length > 60) P.undo.shift(); P.redo = []; updUndo(); }
function changed(relayout) { P.dirty = true; updUndo(); savePdfState(); if (relayout) layoutPages(false); }
function undo() { if (!P.undo.length) return; P.redo.push(JSON.stringify(P.pages)); restore(P.undo.pop()); }
function redo() { if (!P.redo.length) return; P.undo.push(JSON.stringify(P.pages)); restore(P.redo.pop()); }
function restore(json) {
  const old = P.pages.map(p => p.s + ':' + p.i + ':' + p.rot).join();
  P.pages = JSON.parse(json); P.sel = null;
  const now = P.pages.map(p => p.s + ':' + p.i + ':' + p.rot).join();
  if (old !== now) layoutPages(false); else P.pages.forEach((_, k) => drawAnn(k));
  changed(false);
}
function updUndo() { if (!$('#undoBtn')) return; $('#undoBtn').disabled = !P.undo.length; $('#redoBtn').disabled = !P.redo.length; }

/* Zeiger-Eingabe auf Seiten */
let drag = null;
function pointerInfo(e) {
  const el = e.target.closest('.page'); if (!el) return null;
  const k = +el.dataset.k, pg = P.pages[k], b = P.vp[pg.s + ':' + pg.i];
  const r = el.getBoundingClientRect();
  const [W, H] = viewSize(b, pg.rot);
  const u = (e.clientX - r.left) / r.width * W, v = (e.clientY - r.top) / r.height * H;
  const [x, y] = viewToBase(pg.rot, b.w, b.h, u, v);
  return {el, k, pg, x, y, b};
}
const pagesEl = $('#pages');
pagesEl.addEventListener('pointerdown', e => {
  if (!P || P.tool === 'pan' || e.button > 0) return;
  if ($('.textedit')) return;
  const pi = pointerInfo(e); if (!pi) return;
  if (e.pointerType === 'touch' && drag && drag.multi) return;
  const {k, pg, x, y} = pi, t = P.tool, tol = 10 / P.zoom;
  if (t === 'text') return;
  e.preventDefault();
  if (t === 'pen' || t === 'marker') {
    const st = style[t];
    drag = {k, t, a: {t, c: st.c, w: st.w, pts: [[x, y]]}, pid: e.pointerId};
  } else if (t === 'rect' || t === 'cover') {
    drag = {k, t, x0: x, y0: y, a: t === 'rect' ? {t, c: style.rect.c, lw: style.rect.w, x, y, w: 0, h: 0} : {t, c: '#ffffff', x, y, w: 0, h: 0}, pid: e.pointerId};
  } else if (t === 'eraser') {
    snapshot(); drag = {k, t, hit: false, pid: e.pointerId};
    eraseAt(pi, tol);
  } else if (t === 'move') {
    let i = hitTest(pg, x, y, tol), resize = false;
    if (P.sel && P.sel.k === k) {
      const bb = annBox(pg.ann[P.sel.i]);
      if (bb && Math.hypot(x - bb[2] - 4, y - bb[3] - 4) < 18 / P.zoom) { i = P.sel.i; resize = true; }
    }
    if (i < 0) { P.sel = null; drawAnn(k); return; }
    P.sel = {k, i}; snapshot();
    drag = {k, t, i, x0: x, y0: y, orig: JSON.parse(JSON.stringify(pg.ann[i])), resize, moved: false, pid: e.pointerId};
    drawAnn(k);
  }
  try { e.target.setPointerCapture(e.pointerId); } catch (er) {}
});
pagesEl.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.pid) return;
  const el = document.querySelector(`.page[data-k="${drag.k}"]`); if (!el) return;
  const pi = pointerInfo({target: el, clientX: e.clientX, clientY: e.clientY});
  const {x, y} = pi;
  if (drag.t === 'pen' || drag.t === 'marker') {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ce of evs) { const q = pointerInfo({target: el, clientX: ce.clientX, clientY: ce.clientY}); const l = drag.a.pts[drag.a.pts.length - 1]; if (Math.hypot(q.x - l[0], q.y - l[1]) > 0.6 / P.zoom) drag.a.pts.push([q.x, q.y]); }
    drawAnn(drag.k, annSvg(drag.a));
  } else if (drag.t === 'rect' || drag.t === 'cover') {
    Object.assign(drag.a, {x: Math.min(x, drag.x0), y: Math.min(y, drag.y0), w: Math.abs(x - drag.x0), h: Math.abs(y - drag.y0)});
    drawAnn(drag.k, annSvg(drag.a));
  } else if (drag.t === 'eraser') {
    eraseAt(pi, 10 / P.zoom);
  } else if (drag.t === 'move') {
    const dx = x - drag.x0, dy = y - drag.y0, a = P.pages[drag.k].ann[drag.i], o = drag.orig;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) drag.moved = true;
    if (drag.resize) resizeAnn(a, o, dx, dy); else moveAnn(a, o, dx, dy);
    drawAnn(drag.k);
  }
});
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.pid)) return;
  const d = drag; drag = null;
  const pg = P.pages[d.k];
  if (d.t === 'pen' || d.t === 'marker') {
    if (d.a.pts.length) { snapshot(); d.a.pts = simplify(d.a.pts, 0.35 / P.zoom); pg.ann.push(d.a); changed(); }
    drawAnn(d.k);
  } else if (d.t === 'rect' || d.t === 'cover') {
    if (d.a.w > 2 && d.a.h > 2) { snapshot(); pg.ann.push(d.a); changed(); }
    drawAnn(d.k);
  } else if (d.t === 'eraser') {
    if (d.hit) changed(); else P.undo.pop(), updUndo();
  } else if (d.t === 'move') {
    if (d.moved) changed(); else { P.undo.pop(); updUndo(); }
  }
}
pagesEl.addEventListener('pointerup', endDrag);
// Text: im click-Handler, damit iOS die Tastatur öffnet
pagesEl.addEventListener('click', e => {
  if (!P || P.tool !== 'text' || $('.textedit')) return;
  const pi = pointerInfo(e); if (!pi) return;
  const i = hitTest(pi.pg, pi.x, pi.y, 10 / P.zoom);
  editText(pi, i >= 0 && pi.pg.ann[i].t === 'text' ? i : -1);
});
pagesEl.addEventListener('pointercancel', endDrag);
function eraseAt(pi, tol) {
  const i = hitTest(pi.pg, pi.x, pi.y, tol);
  if (i >= 0) { pi.pg.ann.splice(i, 1); drag.hit = true; drawAnn(pi.k); }
}
function moveAnn(a, o, dx, dy) {
  if (a.pts) a.pts = o.pts.map(([x, y]) => [x + dx, y + dy]);
  else { a.x = o.x + dx; a.y = o.y + dy; }
}
function resizeAnn(a, o, dx, dy) {
  if (a.t === 'text') { a.size = Math.max(5, Math.min(120, o.size + dy * 0.5)); return; }
  if (a.pts) {
    const b = annBox(o), w = b[2] - b[0], h = b[3] - b[1];
    const sx = Math.max(0.1, (w + dx) / w), sy = Math.max(0.1, (h + dy) / h);
    a.pts = o.pts.map(([x, y]) => [b[0] + (x - b[0]) * sx, b[1] + (y - b[1]) * sy]); return;
  }
  if (a.t === 'img') { const r = o.h / o.w; a.w = Math.max(10, o.w + dx); a.h = a.w * r; return; }
  a.w = Math.max(4, o.w + dx); a.h = Math.max(4, o.h + dy);
}
function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(); let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = distSeg(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]); if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]).map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
}

/* Text-Anmerkung bearbeiten */
function editText(pi, idx) {
  const {el, k, pg} = pi;
  const a = idx >= 0 ? pg.ann[idx] : {t: 'text', x: pi.x, y: pi.y + style.text.w * 0.8, size: style.text.w, c: style.text.c, text: '', angle: (360 - pg.rot) % 360};
  const ta = document.createElement('textarea');
  ta.className = 'textedit';
  const r = el.getBoundingClientRect(), sr = $('#pdfScroll').getBoundingClientRect();
  const W = viewSize(pi.b, pg.rot)[0];
  const scale = r.width / W;
  // Position in Ansichtskoordinaten
  const inv = basePtToView(pg.rot, pi.b.w, pi.b.h, a.x, a.y);
  ta.style.left = (r.left - sr.left + $('#pdfScroll').scrollLeft + inv[0] * scale - 6) + 'px';
  ta.style.top = (r.top - sr.top + $('#pdfScroll').scrollTop + (inv[1] - a.size) * scale - 4) + 'px';
  ta.style.fontSize = Math.max(16, a.size * scale) + 'px';
  ta.style.color = a.c === '#ffffff' ? '#111' : a.c;
  ta.value = a.text; ta.rows = Math.max(2, a.text.split('\n').length + 1);
  ta.placeholder = 'Text eingeben';
  ta.setAttribute('aria-label', 'Text für PDF');
  $('#pdfScroll').appendChild(ta);
  if (idx >= 0) { pg.ann.splice(idx, 1, Object.assign({}, a, {text: ''})); drawAnn(k); pg.ann.splice(idx, 1, a); }
  ta.focus({preventScroll: true});
  let done = false;
  const finish = () => {
    if (done) return; done = true;
    const v = ta.value.replace(/\s+$/, ''); ta.remove();
    if (idx >= 0) {
      if (v === a.text) { drawAnn(k); return; }
      snapshot();
      if (v) pg.ann[idx] = Object.assign({}, a, {text: v}); else pg.ann.splice(idx, 1);
    } else { if (!v) return; snapshot(); pg.ann.push(Object.assign(a, {text: v})); }
    drawAnn(k); changed();
  };
  ta.addEventListener('blur', finish);
  ta.addEventListener('keydown', e => { if (e.key === 'Escape') { ta.value = a.text; ta.blur(); } if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) ta.blur(); });
}
function basePtToView(r, W, H, x, y) { return r === 90 ? [H - y, x] : r === 180 ? [W - x, H - y] : r === 270 ? [y, W - x] : [x, y]; }

/* Bild einfügen */
$('#imgIn').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || !P) return;
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Bild nicht lesbar')); i.src = URL.createObjectURL(f); });
    const max = 1600, s = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
    const png = /png|gif|webp|svg/.test(f.type);
    const data = c.toDataURL(png ? 'image/png' : 'image/jpeg', 0.9);
    const k = currentPage(), pg = P.pages[k], b = P.vp[pg.s + ':' + pg.i];
    const w = Math.min(b.w * 0.5, c.width), h = w * c.height / c.width;
    snapshot();
    pg.ann.push({t: 'img', data, x: (b.w - w) / 2, y: (b.h - h) / 2, w, h, angle: (360 - pg.rot) % 360});
    P.sel = {k, i: pg.ann.length - 1}; setTool('move'); P.sel = {k, i: pg.ann.length - 1};
    drawAnn(k); changed();
    toast('Bild eingefügt. Ziehen zum Verschieben, blauen Punkt ziehen für die Größe.', 4000);
  } catch (err) { toast(err.message); }
};
function currentPage() {
  const sc = $('#pdfScroll'), mid = sc.getBoundingClientRect().top + sc.clientHeight / 2;
  let best = 0, bd = 1e9;
  document.querySelectorAll('.page').forEach(el => { const r = el.getBoundingClientRect(); const d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = +el.dataset.k; } });
  return best;
}

/* Zoom */
function setZoom(z, anchor) {
  if (!P) return;
  const sc = $('#pdfScroll'); z = Math.max(0.2, Math.min(5, z));
  const ratio = z / P.zoom;
  const ax = anchor ? anchor[0] : sc.clientWidth / 2, ay = anchor ? anchor[1] : sc.clientHeight / 2;
  const cx = sc.scrollLeft + ax, cy = sc.scrollTop + ay;
  P.zoom = z; $('#zoomLbl').textContent = Math.round(z * 100) + '%';
  document.querySelectorAll('.page').forEach(el => {
    const pg = P.pages[+el.dataset.k], [w, h] = viewSize(P.vp[pg.s + ':' + pg.i], pg.rot);
    el.style.width = w * z + 'px'; el.style.height = h * z + 'px'; el._rz = null;
  });
  sc.scrollLeft = cx * ratio - ax; sc.scrollTop = cy * ratio - ay;
  clearTimeout(setZoom.t);
  setZoom.t = setTimeout(() => document.querySelectorAll('.page').forEach(el => { const r = el.getBoundingClientRect(), sr = sc.getBoundingClientRect(); if (r.bottom > sr.top - 1200 && r.top < sr.bottom + 1200) renderCanvas(el); }), 120);
}
$('#zIn').onclick = () => setZoom(P.zoom * 1.25);
$('#zOut').onclick = () => setZoom(P.zoom / 1.25);
$('#zoomLbl').onclick = () => layoutPages(true);
// Pinch-Zoom mit zwei Fingern
{
  const sc = $('#pdfScroll'); let pinch = null;
  const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
  sc.addEventListener('touchstart', e => {
    if (e.touches.length === 2 && P) {
      if (drag) { drag = null; P.pages.forEach((_, k) => drawAnn(k)); }
      const r = sc.getBoundingClientRect();
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2, my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      pinch = {d: dist(e.touches), z: P.zoom, ax: mx - r.left, ay: my - r.top, s: 1, lx: mx, ly: my, zooming: false};
      if (drag === null) drag = {multi: true, pid: -1};
    }
  }, {passive: true});
  sc.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return;
    e.preventDefault();
    const s = Math.max(0.2 / pinch.z, Math.min(5 / pinch.z, dist(e.touches) / pinch.d));
    if (!pinch.zooming && Math.abs(s - 1) < 0.08) {
      // Zwei-Finger-Scrollen, auch während ein Zeichenwerkzeug aktiv ist
      const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2, my = (e.touches[0].clientY + e.touches[1].clientY) / 2;
      sc.scrollLeft -= mx - pinch.lx; sc.scrollTop -= my - pinch.ly; pinch.lx = mx; pinch.ly = my;
      return;
    }
    if (!pinch.zooming) { pinch.zooming = true; const r = sc.getBoundingClientRect(); pinch.ax = pinch.lx - r.left; pinch.ay = pinch.ly - r.top; pinch.d = dist(e.touches) / s * 1; }
    pinch.s = s;
    const pg = $('#pages'); pg.style.transformOrigin = (sc.scrollLeft + pinch.ax) + 'px ' + (sc.scrollTop + pinch.ay) + 'px';
    pg.style.transform = `scale(${pinch.s})`;
  }, {passive: false});
  const endPinch = e => {
    if (!pinch || e.touches.length >= 2) return;
    const p = pinch; pinch = null; drag = null;
    $('#pages').style.transform = '';
    if (p.zooming && Math.abs(p.s - 1) > 0.02) setZoom(p.z * p.s, [p.ax, p.ay]);
  };
  sc.addEventListener('touchend', endPinch); sc.addEventListener('touchcancel', endPinch);
  // Trackpad / Strg+Mausrad
  sc.addEventListener('wheel', e => { if (!e.ctrlKey || !P) return; e.preventDefault(); const r = sc.getBoundingClientRect(); setZoom(P.zoom * Math.exp(-e.deltaY / 200), [e.clientX - r.left, e.clientY - r.top]); }, {passive: false});
  // Safari-Gesten auf dem Mac
  sc.addEventListener('gesturestart', e => e.preventDefault());
}
document.addEventListener('keydown', e => {
  if (!P || $('#pdfView').classList.contains('hidden') || /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  const m = e.metaKey || e.ctrlKey;
  if (m && e.key.toLowerCase() === 'p') { e.preventDefault(); doPrint(); }
  else if (m && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  else if ((e.key === 'Backspace' || e.key === 'Delete') && P.sel) { e.preventDefault(); snapshot(); P.pages[P.sel.k].ann.splice(P.sel.i, 1); const k = P.sel.k; P.sel = null; drawAnn(k); changed(); }
  else if (m && (e.key === '+' || e.key === '=')) { e.preventDefault(); setZoom(P.zoom * 1.25); }
  else if (m && e.key === '-') { e.preventDefault(); setZoom(P.zoom / 1.25); }
});

/* Seitenverwaltung */
function pagesSheet() {
  const b = sheet('Seiten', `<div class="grp"><button id="pgBlank">${ic('plus')}Leere Seite anhängen</button><button id="pgMerge">${ic('merge')}Dokumente anhängen (PDF, Bild, Text, Word)</button></div><div class="thumbs" id="thumbs"></div>`, () => { if (P && P.pagesChanged) { P.pagesChanged = false; layoutPages(false); } });
  b.querySelector('#pgBlank').onclick = async () => {
    const last = P.pages[P.pages.length - 1], lb = last ? P.vp[last.s + ':' + last.i] : {w: 595.28, h: 841.89};
    snapshot(); P.pages.push({s: -1, i: P.pages.length + Date.now(), w: lb.w, h: lb.h, rot: 0, ann: []}); P.pagesChanged = true; changed(); renderThumbs();
  };
  b.querySelector('#pgMerge').onclick = () => $('#mergeIn').click();
  renderThumbs();
}
async function renderThumbs() {
  const box = $('#thumbs'); if (!box) return;
  for (const pg of P.pages) await baseVp(pg);
  box.innerHTML = P.pages.map((pg, k) => `<div class="thumb" data-k="${k}"><div class="tc"><canvas></canvas></div><small>Seite ${k + 1}</small><div class="tb">
    <button class="ib" data-a="left" aria-label="Seite ${k + 1} nach vorn"${k ? '' : ' disabled'}>${ic('left')}</button>
    <button class="ib" data-a="rot" aria-label="Seite ${k + 1} drehen">${ic('rotate')}</button>
    <button class="ib" data-a="dup" aria-label="Seite ${k + 1} duplizieren">${ic('dup')}</button>
    <button class="ib" data-a="del" aria-label="Seite ${k + 1} löschen"${P.pages.length > 1 ? '' : ' disabled'}>${ic('trash')}</button>
    <button class="ib" data-a="right" aria-label="Seite ${k + 1} nach hinten"${k < P.pages.length - 1 ? '' : ' disabled'}>${ic('right')}</button></div></div>`).join('');
  box.onclick = e => {
    const bt = e.target.closest('[data-a]'); if (!bt) return;
    const k = +bt.closest('.thumb').dataset.k, a = bt.dataset.a, ps = P.pages;
    snapshot();
    if (a === 'left') [ps[k - 1], ps[k]] = [ps[k], ps[k - 1]];
    if (a === 'right') [ps[k + 1], ps[k]] = [ps[k], ps[k + 1]];
    if (a === 'rot') ps[k].rot = (ps[k].rot + 90) % 360;
    if (a === 'dup') ps.splice(k + 1, 0, JSON.parse(JSON.stringify(ps[k])));
    if (a === 'del') ps.splice(k, 1);
    P.pagesChanged = true; changed(); renderThumbs();
  };
  const cvs = box.querySelectorAll('canvas');
  for (let k = 0; k < P.pages.length; k++) {
    const pg = P.pages[k], b = P.vp[pg.s + ':' + pg.i], cv = cvs[k]; if (!cv) break;
    const [w, h] = viewSize(b, pg.rot), sc = Math.min(130 / w, 150 / h) * Math.min(2, devicePixelRatio || 1);
    cv.width = w * sc; cv.height = h * sc; const ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    if (pg.s >= 0) {
      try { const page = b.page; await page.render({canvasContext: ctx, viewport: page.getViewport({scale: sc, rotation: (page.rotate + pg.rot) % 360}), annotationMode: pdfjsLib.AnnotationMode.ENABLE}).promise; } catch (e) {}
    }
    if (!$('#thumbs')) return;
  }
}
$('#mergeIn').onchange = e => { const fs = [...e.target.files]; e.target.value = ''; mergePdfs(fs); };
async function mergePdfs(files) {
  if (!P || !files.length) return;
  busy(true, 'Wird angehängt…');
  try {
    snapshot();
    for (const f of files) {
      const bytes = new Uint8Array(await fileToPdfBytes(f));
      const doc = await loadPdfJs(bytes);
      const s = P.src.length; P.src.push(doc); P.srcBytes.push(bytes);
      await dbPutBin(P.id + '/' + s, bytes.buffer.slice(0));
      P.pages.push(...await pagesOf(s));
    }
    changed(); await layoutPages(false); renderThumbs();
    toast(files.length === 1 ? 'Dokument angehängt' : files.length + ' Dokumente angehängt');
  } catch (err) { toast('Anhängen fehlgeschlagen: ' + err.message, 5000); }
  finally { busy(false); }
}

/* Mehr-Menü */
$('#pdfMore').onclick = () => {
  const b = sheet('PDF', `<div class="grp">
    <button data-m="pages">${ic('pages')}Seiten verwalten</button>
    <button data-m="print">${ic('printer')}Drucken</button>
    <button data-m="append">${ic('merge')}Dokumente anhängen</button>
    <button data-m="form">${ic('form')}Formular ausfüllen</button>
    <button data-m="extract">${ic('doc')}Text extrahieren</button>
    <button data-m="rename">${ic('pencil')}Umbenennen</button>
    <button data-m="clear">${ic('eraser')}Alle Anmerkungen entfernen</button></div>
    <p class="note">Tipp: Mit „Abdecken“ einen Bereich weiß überdecken und mit „Text“ neu beschriften, so lässt sich vorhandener Text ersetzen.</p>`);
  b.onclick = async e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    if (m === 'pages') pagesSheet();
    if (m === 'print') { closeSheet(); doPrint(); }
    if (m === 'append') { closeSheet(); $('#mergeIn').click(); }
    if (m === 'form') formSheet();
    if (m === 'extract') extractText();
    if (m === 'rename') { closeSheet(); const n = await ask('Umbenennen', 'Dateiname', P.name); if (n) { P.name = /\.pdf$/i.test(n) ? n : n + '.pdf'; $('#pdfTitle').textContent = P.name; savePdfState(true); } }
    if (m === 'clear') { closeSheet(); if (await confirmBox('Anmerkungen entfernen?', 'Alle Zeichnungen, Texte und Bilder auf allen Seiten werden entfernt. Rückgängig ist möglich.', 'Entfernen')) { snapshot(); P.pages.forEach(p => p.ann = []); P.pages.forEach((_, k) => drawAnn(k)); changed(); } }
  };
};
async function extractText() {
  closeSheet();
  busy(true, 'Text wird gelesen…');
  let out = [];
  try {
    for (let k = 0; k < P.pages.length; k++) {
      const pg = P.pages[k]; let s = '';
      if (pg.s >= 0) {
        const tc = await P.vp[pg.s + ':' + pg.i].page.getTextContent();
        for (const it of tc.items) { s += it.str; if (it.hasEOL) s += '\n'; }
      }
      const notes = pg.ann.filter(a => a.t === 'text').map(a => a.text).join('\n');
      out.push(`--- Seite ${k + 1} ---\n` + s.trim() + (notes ? '\n' + notes : ''));
    }
  } finally { busy(false); }
  const text = out.join('\n\n');
  const empty = !text.replace(/--- Seite \d+ ---/g, '').trim();
  const b = sheet('Text extrahieren', `${empty ? '<p>Kein Text gefunden. Die PDF besteht vermutlich aus gescannten Bildern.</p>' : ''}<pre class="extract"></pre><div class="acts"><button class="btn g" id="exCopy">${ic('copy')}Kopieren</button><button class="btn p" id="exOpen">Als Textdokument öffnen</button></div>`);
  b.querySelector('pre').textContent = text;
  b.querySelector('#exCopy').onclick = async () => { try { await navigator.clipboard.writeText(text); toast('Kopiert'); } catch (e) { toast('Kopieren nicht möglich'); } };
  b.querySelector('#exOpen').onclick = async () => { const nm = baseName(P.name) + ' (Text).txt'; closeSheet(); await savePdfState(true); teardownPdf(); openText({id: uid(), name: nm, text}); };
}
function fieldType(f) {
  const L = PDFLib;
  return f instanceof L.PDFTextField ? 'PDFTextField' : f instanceof L.PDFCheckBox ? 'PDFCheckBox' : f instanceof L.PDFDropdown ? 'PDFDropdown' : f instanceof L.PDFOptionList ? 'PDFOptionList' : f instanceof L.PDFRadioGroup ? 'PDFRadioGroup' : 'other';
}
async function formSheet() {
  if (P.src.length === 0) return;
  busy(true, 'Formular wird gelesen…');
  let fields = [];
  try {
    const doc = await PDFLib.PDFDocument.load(P.srcBytes[0], {ignoreEncryption: true});
    const form = doc.getForm();
    for (const f of form.getFields()) {
      const n = f.getName(), ty = fieldType(f);
      let v = null, opts = null;
      try {
        if (ty === 'PDFTextField') v = f.getText() || '';
        else if (ty === 'PDFCheckBox') v = f.isChecked();
        else if (ty === 'PDFDropdown' || ty === 'PDFOptionList') { v = (f.getSelected() || [])[0] || ''; opts = f.getOptions(); }
        else if (ty === 'PDFRadioGroup') { v = f.getSelected() || ''; opts = f.getOptions(); }
        else continue;
      } catch (e) { continue; }
      fields.push({n, ty, v: n in P.form ? P.form[n] : v, opts, ro: f.isReadOnly()});
    }
  } catch (e) { console.warn(e); }
  finally { busy(false); }
  if (!fields.length) { sheet('Formular', '<p>Diese PDF enthält keine ausfüllbaren Formularfelder.</p><p class="note">Mit dem Werkzeug „Text“ kannst du trotzdem überall hineinschreiben.</p>'); return; }
  const b = sheet('Formular ausfüllen', `<p class="note">Die Werte werden beim Sichern in die PDF eingesetzt.</p><form id="ff">${fields.map((f, j) => {
    const lab = `<span>${esc(f.n)}</span>`;
    if (f.ty === 'PDFCheckBox') return `<label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" data-j="${j}" ${f.v ? 'checked' : ''} ${f.ro ? 'disabled' : ''} style="width:24px;height:24px;accent-color:var(--acc)">${esc(f.n)}</label>`;
    if (f.opts) return `<label class="field">${lab}<select data-j="${j}" ${f.ro ? 'disabled' : ''}><option value=""></option>${f.opts.map(o => `<option ${o === f.v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>`;
    return `<label class="field">${lab}<input type="text" data-j="${j}" value="${esc(f.v)}" ${f.ro ? 'disabled' : ''}></label>`;
  }).join('')}<div class="acts"><button class="btn p">Übernehmen</button></div></form>`);
  b.querySelector('#ff').onsubmit = e => {
    e.preventDefault();
    b.querySelectorAll('[data-j]').forEach(i => { const f = fields[+i.dataset.j]; const v = i.type === 'checkbox' ? i.checked : i.value; if (v !== f.v || f.n in P.form) P.form[f.n] = v; });
    P.dirty = true; savePdfState(); closeSheet(); toast('Formularwerte übernommen');
  };
}

/* PDF erzeugen */
const WIN_EXTRA = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const winAnsi = s => [...s].map(ch => { const c = ch.charCodeAt(0); return (c >= 32 && c < 127) || (c >= 160 && c < 256) || WIN_EXTRA.includes(ch) ? ch : ch === '\t' ? '    ' : '?'; }).join('');
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return PDFLib.rgb((n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); }
async function buildPdf(S = P) {
  const {PDFDocument, StandardFonts, degrees} = PDFLib;
  const libs = [];
  for (const b of S.srcBytes) {
    const d = await PDFDocument.load(b, {ignoreEncryption: true, updateMetadata: false});
    if (d.isEncrypted) throw new Error('Diese PDF ist verschlüsselt und kann nur angesehen, nicht gespeichert werden.');
    libs.push(d);
  }
  const formTouched = Object.keys(S.form).length > 0;
  const n0 = S.src[0] ? S.src[0].numPages : 0;
  const inPlace = libs.length && S.pages.length === n0 && S.pages.every((p, k) => p.s === 0 && p.i === k);
  if (formTouched && libs[0]) {
    const form = libs[0].getForm();
    for (const [n, v] of Object.entries(S.form)) {
      try {
        const f = form.getField(n), ty = fieldType(f);
        if (ty === 'PDFTextField') f.setText(String(v));
        else if (ty === 'PDFCheckBox') v ? f.check() : f.uncheck();
        else if (ty === 'PDFDropdown' || ty === 'PDFOptionList') v ? f.select(v) : f.clear();
        else if (ty === 'PDFRadioGroup') v ? f.select(v) : f.clear();
      } catch (e) { console.warn('Feld', n, e); }
    }
    try { const font = await libs[0].embedFont(StandardFonts.Helvetica); form.updateFieldAppearances(font); } catch (e) {}
    if (!inPlace) { try { form.flatten(); } catch (e) { console.warn(e); } }
  }
  let out, outPages = [];
  if (inPlace) { out = libs[0]; outPages = out.getPages(); }
  else {
    out = await PDFDocument.create();
    for (const pg of S.pages) {
      if (pg.s < 0) outPages.push(out.addPage([pg.w, pg.h]));
      else { const [cp] = await out.copyPages(libs[pg.s], [pg.i]); outPages.push(out.addPage(cp)); }
    }
  }
  let font = null;
  const imgCache = new Map();
  for (let k = 0; k < S.pages.length; k++) {
    const pg = S.pages[k], page = outPages[k], b = await baseVp(pg, S);
    if (pg.rot) page.setRotation(degrees((b.rotate + pg.rot) % 360));
    for (const a of pg.ann) {
      if (a.t === 'pen' || a.t === 'marker') {
        const d = 'M' + a.pts.map(([x, y]) => { const [px, py] = b.toPdf(x, y); return px.toFixed(2) + ' ' + (-py).toFixed(2); }).join(' L') + (a.pts.length === 1 ? ' l0.1 0' : '');
        page.drawSvgPath(d, {x: 0, y: 0, borderColor: hexRgb(a.c), borderWidth: a.w, borderOpacity: a.t === 'marker' ? 0.4 : 1, borderLineCap: PDFLib.LineCapStyle.Round, ...(a.t === 'marker' ? {blendMode: PDFLib.BlendMode.Multiply} : {})});
      } else if (a.t === 'rect' || a.t === 'cover') {
        const cs = [[a.x, a.y], [a.x + a.w, a.y], [a.x + a.w, a.y + a.h], [a.x, a.y + a.h]].map(([x, y]) => b.toPdf(x, y));
        const d = 'M' + cs.map(([x, y]) => x.toFixed(2) + ' ' + (-y).toFixed(2)).join(' L') + ' Z';
        if (a.t === 'rect') page.drawSvgPath(d, {x: 0, y: 0, borderColor: hexRgb(a.c), borderWidth: a.lw});
        else page.drawSvgPath(d, {x: 0, y: 0, color: hexRgb(a.c)});
      } else if (a.t === 'text') {
        font = font || await out.embedFont(StandardFonts.Helvetica);
        const ang = (a.angle || 0) * Math.PI / 180, lh = a.size * 1.25;
        a.text.split('\n').forEach((line, i) => {
          const bx = a.x - Math.sin(ang) * i * lh, by = a.y + Math.cos(ang) * i * lh;
          const [px, py] = b.toPdf(bx, by);
          page.drawText(winAnsi(line), {x: px, y: py, size: a.size, font, color: hexRgb(a.c), rotate: degrees((b.rotate - (a.angle || 0) + 720) % 360)});
        });
      } else if (a.t === 'img') {
        let im = imgCache.get(a.data);
        if (!im) { const bytes = Uint8Array.from(atob(a.data.split(',')[1]), c => c.charCodeAt(0)); im = a.data.startsWith('data:image/png') ? await out.embedPng(bytes) : await out.embedJpg(bytes); imgCache.set(a.data, im); }
        // Bildmittelpunkt und Drehung
        const cx = a.x + a.w / 2, cy = a.y + a.h / 2, ang = (a.angle || 0) * Math.PI / 180;
        const rotDeg = (b.rotate - (a.angle || 0) + 720) % 360, r = rotDeg * Math.PI / 180;
        const [pcx, pcy] = b.toPdf(cx, cy);
        // linke untere Ecke so wählen, dass das gedrehte Bild um den Mittelpunkt liegt
        const ox = pcx - (a.w / 2 * Math.cos(r) - a.h / 2 * Math.sin(r)), oy = pcy - (a.w / 2 * Math.sin(r) + a.h / 2 * Math.cos(r));
        page.drawImage(im, {x: ox, y: oy, width: a.w, height: a.h, rotate: degrees(rotDeg)});
        void ang;
      }
    }
  }
  return out.save();
}
$('#pdfSave').onclick = () => { if (P) pdfFormatSheet(); };
let pdfSaveT;
async function savePdfState(now, withBin) {
  if (!P) return;
  clearTimeout(pdfSaveT);
  const doIt = async () => {
    if (!P) return;
    const doc = {id: P.id, kind: 'pdf', type: 'pdf', name: P.name, updated: Date.now(), nsrc: P.srcBytes.length, size: P.srcBytes.reduce((s, b) => s + b.length, 0), pages: P.pages, form: P.form, sample: P.sample};
    if (withBin) for (let k = 0; k < P.srcBytes.length; k++) await dbPutBin(P.id + '/' + k, P.srcBytes[k].buffer.slice(P.srcBytes[k].byteOffset, P.srcBytes[k].byteOffset + P.srcBytes[k].byteLength));
    await dbPutDoc(doc);
  };
  if (now) return doIt();
  pdfSaveT = setTimeout(doIt, 800);
}

/* =====================================================================
   Text
   ===================================================================== */
let T = null;
const ed = $('#ed');
const textPrefs = Object.assign({size: 15, wrap: true}, prefs.text || {});
function kindOf(name) {
  const e = extOf(name);
  if (e === 'md' || e === 'markdown') return 'md';
  if (e === 'json') return 'json';
  if (e === 'csv' || e === 'tsv') return 'csv';
  if (e === 'html' || e === 'htm') return 'html';
  return 'txt';
}
function openText(d) {
  if (P) teardownPdf();
  T = {id: d.id, name: d.name, kind: kindOf(d.name), mode: 'edit', sample: d.sample};
  ed.value = d.text || '';
  show('textView');
  $('#textTitle').textContent = d.name;
  applyTextPrefs();
  buildTextUi();
  setMode('edit');
  updStats();
  saveTextState(true);
  if (!d.text) setTimeout(() => ed.focus(), 100);
}
function applyTextPrefs() {
  ed.style.fontSize = textPrefs.size + 'px';
  ed.classList.toggle('nowrap', !textPrefs.wrap);
  ed.classList.toggle('prose', T && (T.kind === 'txt' || T.kind === 'md') && textPrefs.prose);
}
function buildTextUi() {
  const k = T.kind;
  const tabs = [['edit', 'Text']];
  if (k === 'md' || k === 'html') tabs.push(['preview', 'Vorschau']);
  if (k === 'csv') tabs.push(['table', 'Tabelle']);
  $('#textTabs').innerHTML = (tabs.length > 1 ? tabs.map(([m, l]) => `<button class="tab" data-mode="${m}">${l}</button>`).join('') : '') + `<span class="status" id="tStatus"></span>`;
  $('#textTabs').onclick = e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); };
  $('#textTools').innerHTML = `<button class="ib" id="tUndo" aria-label="Rückgängig">${ic('undo')}</button><button class="ib" id="tRedo" aria-label="Wiederholen">${ic('redo')}</button><span class="sep"></span>
    <button class="ib" id="tFind" aria-label="Suchen und Ersetzen">${ic('search')}</button>
    <button class="ib" id="tSmaller" aria-label="Schrift kleiner">${ic('aMinus')}</button><button class="ib" id="tBigger" aria-label="Schrift größer">${ic('aPlus')}</button>
    <button class="ib ${textPrefs.wrap ? 'on' : ''}" id="tWrap" aria-label="Zeilenumbruch">${ic('wrap')}</button>
    ${k === 'json' ? `<span class="sep"></span><button class="ib" id="tFmt" aria-label="JSON formatieren">${ic('json')} Formatieren</button><button class="ib" id="tMin">Kompakt</button>` : ''}
    ${k === 'csv' ? `<span class="sep"></span><button class="ib" id="tAddRow">${ic('plus')} Zeile</button><button class="ib" id="tAddCol">${ic('plus')} Spalte</button>` : ''}
    ${k === 'md' ? `<span class="sep"></span><button class="ib" data-md="**" aria-label="Fett"><b>B</b></button><button class="ib" data-md="_" aria-label="Kursiv"><i>I</i></button><button class="ib" data-md="# " aria-label="Überschrift">H</button><button class="ib" data-md="- " aria-label="Liste">•</button><button class="ib" data-md="- [ ] " aria-label="Aufgabe">☐</button>` : ''}
    <span class="statsline" id="tStats"></span>`;
  $('#tUndo').onclick = () => { ed.focus(); document.execCommand('undo'); };
  $('#tRedo').onclick = () => { ed.focus(); document.execCommand('redo'); };
  $('#tFind').onclick = toggleFind;
  $('#tSmaller').onclick = () => { textPrefs.size = Math.max(10, textPrefs.size - 1); persistText(); };
  $('#tBigger').onclick = () => { textPrefs.size = Math.min(32, textPrefs.size + 1); persistText(); };
  $('#tWrap').onclick = () => { textPrefs.wrap = !textPrefs.wrap; $('#tWrap').classList.toggle('on', textPrefs.wrap); persistText(); };
  if (k === 'json') {
    $('#tFmt').onclick = () => jsonFmt(2); $('#tMin').onclick = () => jsonFmt(0);
  }
  if (k === 'csv') {
    $('#tAddRow').onclick = () => { const t = csvParse(ed.value); t.push(new Array(Math.max(1, ...t.map(r => r.length))).fill('')); setCsv(t); };
    $('#tAddCol').onclick = () => { const t = csvParse(ed.value); if (!t.length) t.push([]); t.forEach(r => r.push('')); setCsv(t); };
  }
  $('#textTools').querySelectorAll('[data-md]').forEach(b => b.onclick = () => mdWrap(b.dataset.md));
}
function persistText() { prefs.text = textPrefs; savePrefs(); applyTextPrefs(); }
function setMode(m) {
  if (T.mode === 'table' && m !== 'table') document.activeElement?.blur();
  T.mode = m;
  document.querySelectorAll('#textTabs [data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  ed.classList.toggle('hidden', m !== 'edit');
  $('#preview').classList.toggle('hidden', m !== 'preview');
  $('#tableWrap').classList.toggle('hidden', m !== 'table');
  if (m === 'preview') renderPreview();
  if (m === 'table') renderTable();
}
function setText(v) {
  // über execCommand, damit Rückgängig funktioniert
  if (T.mode !== 'edit') { ed.value = v; onTextInput(); return; }
  ed.focus(); ed.select();
  if (document.activeElement !== ed || !document.execCommand('insertText', false, v)) ed.value = v;
  onTextInput();
}
function onTextInput() { updStats(); saveTextState(); if (T.kind === 'json') validateJson(); }
ed.addEventListener('input', onTextInput);
ed.addEventListener('keydown', e => {
  if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); document.execCommand('insertText', false, T && T.kind === 'json' ? '  ' : '\t'); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); toggleFind(true); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') { e.preventDefault(); $('#textSave').click(); }
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'p') { e.preventDefault(); doPrint(); }
});
function updStats() {
  const v = ed.value, words = (v.match(/\S+/g) || []).length, lines = v ? v.split('\n').length : 0;
  const s = $('#tStats'); if (s) s.textContent = `${words.toLocaleString('de-DE')} Wörter · ${v.length.toLocaleString('de-DE')} Zeichen · ${lines.toLocaleString('de-DE')} Zeilen`;
}
let jsonT;
function validateJson() {
  clearTimeout(jsonT);
  jsonT = setTimeout(() => {
    const st = $('#tStatus'); if (!st) return;
    if (!ed.value.trim()) { st.textContent = ''; return; }
    try { JSON.parse(ed.value); st.textContent = 'Gültiges JSON'; st.classList.remove('bad'); }
    catch (e) { st.textContent = 'Fehler: ' + e.message.replace(/^JSON\.parse: /, ''); st.classList.add('bad'); }
  }, 300);
}
function jsonFmt(n) {
  try { setText(JSON.stringify(JSON.parse(ed.value), null, n)); toast(n ? 'Formatiert' : 'Kompakt'); }
  catch (e) { toast('Ungültiges JSON: ' + e.message, 4000); }
}
function mdWrap(tok) {
  setMode('edit');
  const s = ed.selectionStart, e = ed.selectionEnd, v = ed.value, sel = v.slice(s, e);
  ed.focus();
  if (tok.endsWith(' ')) {
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    ed.setSelectionRange(ls, ls); document.execCommand('insertText', false, tok);
    ed.setSelectionRange(s + tok.length, e + tok.length);
  } else {
    document.execCommand('insertText', false, tok + (sel || 'Text') + tok);
    ed.setSelectionRange(s + tok.length, s + tok.length + (sel || 'Text').length);
  }
  onTextInput();
}
function renderPreview() {
  const box = $('#preview'); box.innerHTML = '';
  const host = document.createElement('div'); box.appendChild(host);
  const root = host.attachShadow({mode: 'open'});
  let html = T.kind === 'md' ? marked.parse(ed.value, {gfm: true, breaks: false}) : ed.value;
  const clean = window.DOMPurify ? DOMPurify.sanitize(html, {FORBID_TAGS: ['style', 'form', 'button', 'select', 'textarea'], FORBID_ATTR: ['style', 'color', 'bgcolor'], ALLOWED_URI_REGEXP: /^(?:https?:|mailto:|#|data:image\/)/i}) : esc(html);
  root.innerHTML = `<style>:host{display:block}.prev{line-height:1.6;max-width:760px;margin:0 auto;overflow-wrap:break-word;color:inherit;font:17px/1.6 -apple-system,BlinkMacSystemFont,sans-serif}h1,h2,h3{line-height:1.2}h1{font-size:30px}h2{font-size:23px}code{background:rgba(127,127,127,.15);padding:1px 4px;border-radius:4px;font-size:.9em}pre{background:rgba(127,127,127,.12);padding:12px;border-radius:8px;overflow:auto}pre code{background:none;padding:0}table{border-collapse:collapse;display:block;overflow:auto}td,th{border:1px solid rgba(127,127,127,.4);padding:6px 10px}blockquote{margin:0;padding-left:14px;border-left:3px solid #e5372b;opacity:.85}img{max-width:100%}a{color:#e5372b}</style><div class="prev">${clean}</div>`;
}

/* CSV */
function csvDelim(text) {
  if (T && extOf(T.name) === 'tsv') return '\t';
  const first = text.split('\n').slice(0, 5).join('\n');
  const c = d => first.split(d).length - 1;
  const best = [',', ';', '\t'].sort((a, b) => c(b) - c(a))[0];
  return c(best) ? best : ',';
}
function csvParse(text) {
  const d = csvDelim(text), rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"' && f === '') q = true;
    else if (ch === d) { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f !== '' || row.length) { row.push(f); rows.push(row); }
  return rows;
}
function csvStringify(rows, d) {
  return rows.map(r => r.map(v => (v.includes(d) || /["\n\r]/.test(v)) ? '"' + v.replace(/"/g, '""') + '"' : v).join(d)).join('\n');
}
function setCsv(rows) { const d = csvDelim(ed.value || ','); setText(csvStringify(rows, d)); if (T.mode === 'table') renderTable(); }
function renderTable() {
  const rows = csvParse(ed.value), cols = Math.max(1, ...rows.map(r => r.length));
  const lim = Math.min(rows.length, 3000);
  const colName = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  let h = `<table><thead><tr><th></th>${Array.from({length: cols}, (_, i) => `<th>${colName(i)}</th>`).join('')}</tr></thead><tbody>`;
  for (let r = 0; r < lim; r++) {
    h += `<tr><td class="rn">${r + 1}</td>`;
    for (let c = 0; c < cols; c++) h += `<td><input data-r="${r}" data-c="${c}" value="${esc(rows[r][c] ?? '')}" aria-label="Zeile ${r + 1}, Spalte ${colName(c)}"></td>`;
    h += '</tr>';
  }
  h += '</tbody></table>';
  if (rows.length > lim) h += `<p class="note" style="padding:0 12px">Es werden die ersten ${lim} von ${rows.length} Zeilen angezeigt. Alle Zeilen lassen sich im Reiter „Text“ bearbeiten.</p>`;
  if (!rows.length) h += `<p class="note" style="padding:0 12px">Leere Tabelle. Mit „+ Zeile“ beginnen.</p>`;
  $('#tableWrap').innerHTML = h;
}
$('#tableWrap').addEventListener('change', e => {
  const i = e.target.closest('input[data-r]'); if (!i) return;
  const rows = csvParse(ed.value), r = +i.dataset.r, c = +i.dataset.c;
  while (rows.length <= r) rows.push([]);
  while (rows[r].length <= c) rows[r].push('');
  rows[r][c] = i.value;
  const d = csvDelim(ed.value || ',');
  ed.value = csvStringify(rows, d); onTextInput();
});
$('#tableWrap').addEventListener('keydown', e => {
  const i = e.target.closest('input[data-r]'); if (!i || e.key !== 'Enter') return;
  e.preventDefault(); const n = $(`#tableWrap input[data-r="${+i.dataset.r + 1}"][data-c="${i.dataset.c}"]`); if (n) n.focus(); else i.blur();
});

/* Suchen & Ersetzen */
function toggleFind(force) {
  const fb = $('#findbar'), on = force === true ? true : fb.classList.contains('hidden');
  fb.classList.toggle('hidden', !on);
  if (on) { setMode('edit'); const sel = ed.value.slice(ed.selectionStart, ed.selectionEnd); if (sel && !sel.includes('\n')) $('#fFind').value = sel; $('#fFind').focus(); countFind(); }
}
function findAll() { const q = $('#fFind').value; if (!q) return []; const v = ed.value.toLowerCase(), ql = q.toLowerCase(), out = []; let i = v.indexOf(ql); while (i >= 0 && out.length < 100000) { out.push(i); i = v.indexOf(ql, i + ql.length); } return out; }
function countFind(cur) { const n = findAll().length; $('#findCount').textContent = $('#fFind').value ? (cur != null ? `${cur} / ${n}` : `${n} Treffer`) : ''; }
function findStep(dir) {
  const hits = findAll(), q = $('#fFind').value; if (!hits.length) { countFind(); return; }
  const pos = dir > 0 ? ed.selectionEnd : ed.selectionStart;
  let j = dir > 0 ? hits.findIndex(h => h >= pos) : hits.map(h => h < pos).lastIndexOf(true);
  if (j < 0) j = dir > 0 ? 0 : hits.length - 1;
  ed.focus(); ed.setSelectionRange(hits[j], hits[j] + q.length);
  const before = ed.value.slice(0, hits[j]).split('\n').length;
  const lh = parseFloat(getComputedStyle(ed).lineHeight) || 22; ed.scrollTop = Math.max(0, (before - 4) * lh);
  countFind(j + 1);
}
$('#fFind').addEventListener('input', () => countFind());
$('#fFind').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); findStep(e.shiftKey ? -1 : 1); } });
$('#fNext').onclick = () => findStep(1);
$('#fPrev').onclick = () => findStep(-1);
$('#fOne').onclick = () => {
  const q = $('#fFind').value; if (!q) return;
  if (ed.value.slice(ed.selectionStart, ed.selectionEnd).toLowerCase() === q.toLowerCase()) { ed.focus(); document.execCommand('insertText', false, $('#fRep').value); onTextInput(); }
  findStep(1);
};
$('#fAll').onclick = () => {
  const q = $('#fFind').value; if (!q) return;
  const n = findAll().length; if (!n) { toast('Keine Treffer'); return; }
  const re = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
  setText(ed.value.replace(re, () => $('#fRep').value)); countFind(); toast(n + ' ersetzt');
};

/* Speichern */
let textSaveT;
function saveTextState(now) {
  if (!T) return;
  clearTimeout(textSaveT);
  const t = T, txt = ed.value;
  const doIt = () => dbPutDoc({id: t.id, kind: 'text', type: extOf(t.name) || 'txt', name: t.name, text: txt, size: new Blob([txt]).size, updated: Date.now(), sample: t.sample});
  if (now) doIt(); else textSaveT = setTimeout(doIt, 700);
}
$('#textSave').onclick = () => { if (T) textFormatSheet(); };
$('#textMore').onclick = () => {
  const b = sheet('Dokument', `<div class="grp">
    <button data-m="rename">${ic('pencil')}Umbenennen / Format ändern</button>
    <button data-m="find">${ic('search')}Suchen und Ersetzen</button>
    <button data-m="print">${ic('printer')}Drucken</button>
    <button data-m="merge">${ic('merge')}Mit anderen Dokumenten zusammenfügen</button>
    ${T.kind === 'txt' || T.kind === 'md' ? `<button data-m="prose">${ic('text')}${textPrefs.prose ? 'Festbreitenschrift' : 'Fließtextschrift'}</button>` : ''}
    <button data-m="copy">${ic('copy')}Alles kopieren</button>
    <button data-m="sort">${ic('table')}Zeilen sortieren</button>
    <button data-m="trim">${ic('eraser')}Leerzeichen am Zeilenende entfernen</button></div>`);
  b.onclick = async e => {
    const m = e.target.closest('[data-m]')?.dataset.m; if (!m) return;
    closeSheet();
    if (m === 'rename') {
      const n = await ask('Umbenennen', 'Dateiname mit Endung', T.name);
      if (n && n.trim()) { T.name = n.trim().includes('.') ? n.trim() : n.trim() + '.txt'; T.kind = kindOf(T.name); $('#textTitle').textContent = T.name; buildTextUi(); setMode('edit'); applyTextPrefs(); updStats(); saveTextState(true); }
    }
    if (m === 'find') toggleFind(true);
    if (m === 'print') doPrint();
    if (m === 'merge') { saveTextState(true); M = {items: [{name: T.name, id: T.id, type: extOf(T.name)}], mode: 'text', name: baseName(T.name) + ' (zusammengefügt)'}; setTimeout(mergeSheet, 300); }
    if (m === 'prose') { textPrefs.prose = !textPrefs.prose; persistText(); }
    if (m === 'copy') { try { await navigator.clipboard.writeText(ed.value); toast('Kopiert'); } catch (er) { ed.focus(); ed.select(); toast('Text markiert, jetzt kopieren'); } }
    if (m === 'sort') setText(ed.value.split('\n').sort((a, b2) => a.localeCompare(b2, 'de')).join('\n'));
    if (m === 'trim') setText(ed.value.replace(/[ \t]+$/gm, ''));
  };
};
async function textToPdf(text, kind) {
  const md = kind === 'md';
  const {PDFDocument, StandardFonts, rgb} = PDFLib;
  const doc = await PDFDocument.create();
  const mono = !md && kind !== 'txt';
  const fR = await doc.embedFont(mono ? StandardFonts.Courier : StandardFonts.Helvetica);
  const fB = await doc.embedFont(mono ? StandardFonts.CourierBold : StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 56, maxW = W - 2 * M;
  let page = doc.addPage([W, H]), y = H - M;
  const newPage = () => { page = doc.addPage([W, H]); y = H - M; };
  const wrap = (line, font, size) => {
    if (!line) return [''];
    const words = line.split(/(\s+)/), out = []; let cur = '';
    for (const w of words) {
      const t = cur + w;
      if (font.widthOfTextAtSize(t, size) <= maxW) { cur = t; continue; }
      if (cur.trim()) out.push(cur.trimEnd());
      cur = w.trimStart();
      while (font.widthOfTextAtSize(cur, size) > maxW) { let n = cur.length; while (n > 1 && font.widthOfTextAtSize(cur.slice(0, n), size) > maxW) n--; out.push(cur.slice(0, n)); cur = cur.slice(n); }
    }
    out.push(cur); return out;
  };
  for (let raw of text.replace(/\r/g, '').split('\n')) {
    let size = mono ? 10 : 11, font = fR, gap = 0, prefix = '';
    if (md) {
      const h = raw.match(/^(#{1,6})\s+(.*)/);
      if (h) { size = [22, 17, 14, 12, 11, 11][h[1].length - 1]; font = fB; raw = h[2]; gap = size * 0.6; }
      const li = raw.match(/^(\s*)[-*+]\s+(\[[ xX]\]\s+)?(.*)/);
      if (li && !h) { prefix = li[2] ? (/x/i.test(li[2]) ? '[x] ' : '[ ] ') : '•  '; raw = li[1] + prefix + li[3]; }
      raw = raw.replace(/\*\*(.+?)\*\*/g, '$1').replace(/(^|\W)[_*](.+?)[_*](?=\W|$)/g, '$1$2').replace(/`([^`]+)`/g, '$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)');
      if (/^\s*\|[\s:|-]+\|\s*$/.test(raw)) continue;
      if (/^\s*\|.*\|\s*$/.test(raw)) raw = raw.trim().slice(1, -1).split('|').map(c => c.trim()).join('    ');
      raw = raw.replace(/^>\s?/, '    ');
      if (/^(-{3,}|\*{3,})$/.test(raw.trim())) { y -= 8; if (y < M) newPage(); page.drawLine({start: {x: M, y}, end: {x: W - M, y}, thickness: .6, color: rgb(.7, .7, .7)}); y -= 10; continue; }
    }
    const lh = size * 1.4;
    y -= gap;
    for (const l of wrap(winAnsi(raw), font, size)) {
      if (y - lh < M) newPage();
      y -= lh;
      page.drawText(l, {x: M, y, size, font, color: rgb(.07, .07, .08)});
    }
  }
  const n = doc.getPageCount();
  doc.getPages().forEach((p, i) => p.drawText(`${i + 1} / ${n}`, {x: W / 2 - 12, y: 28, size: 9, font: fR, color: rgb(.55, .55, .58)}));
  return doc.save();
}


/* =====================================================================
   Formate: ZIP, DOCX, RTF, HTML, Bilder
   ===================================================================== */
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function makeZip(files, type = 'application/zip') {
  const enc = new TextEncoder(), parts = [], central = []; let off = 0;
  for (const f of files) {
    const nm = enc.encode(f.name), d = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(d);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(12, 0x21, true);
    h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, d);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(14, 0x21, true);
    c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    central.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + d.length;
  }
  const cs = central.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cs, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...central, new Uint8Array(e.buffer)], {type});
}
const xesc = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
// Inline-Markdown in Abschnitte {t, b, i, m}
function mdRuns(s) {
  const out = [], re = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\s][^*]*\*|_[^_\s][^_]*_|\[[^\]]+\]\([^)]+\))/g; let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({t: s.slice(last, m.index)});
    const x = m[0];
    if (x.startsWith('**') || x.startsWith('__')) out.push({t: x.slice(2, -2), b: 1});
    else if (x.startsWith('`')) out.push({t: x.slice(1, -1), m: 1});
    else if (x.startsWith('[')) { const mm = x.match(/\[([^\]]+)\]\(([^)]+)\)/); out.push({t: mm[1] + ' (' + mm[2] + ')'}); }
    else out.push({t: x.slice(1, -1), i: 1});
    last = re.lastIndex;
  }
  if (last < s.length) out.push({t: s.slice(last)});
  return out;
}
// Dokument in Blöcke: {p:runs, sz, b, ind, mono} | {table:rows} | {br:1}
function textBlocks(text, kind) {
  const lines = text.replace(/\r/g, '').split('\n'), B = [];
  if (kind === 'csv') { B.push({table: csvParse(text)}); return B; }
  if (kind !== 'md') { const mono = kind !== 'txt'; for (const l of lines) B.push({p: [{t: l}], mono}); return B; }
  for (let i = 0; i < lines.length; i++) {
    let l = lines[i];
    if (/^```/.test(l)) { i++; while (i < lines.length && !/^```/.test(lines[i])) B.push({p: [{t: lines[i++]}], mono: 1}); continue; }
    if (/^\s*\|.*\|\s*$/.test(l)) {
      const rows = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) { if (!/^\s*\|[\s:|-]+\|\s*$/.test(lines[i])) rows.push(lines[i].trim().slice(1, -1).split('|').map(c => c.trim())); i++; }
      i--; B.push({table: rows}); continue;
    }
    const h = l.match(/^(#{1,6})\s+(.*)/);
    if (h) { B.push({p: mdRuns(h[2]), sz: [36, 30, 26, 24, 22, 22][h[1].length - 1], b: 1, h: h[1].length}); continue; }
    if (/^(-{3,}|\*{3,})\s*$/.test(l)) { B.push({p: [{t: ''}]}); continue; }
    const li = l.match(/^(\s*)[-*+]\s+(\[[ xX]\]\s+)?(.*)/);
    if (li) { B.push({p: [{t: li[2] ? (/x/i.test(li[2]) ? '☒ ' : '☐ ') : '•  '}, ...mdRuns(li[3])], ind: 1 + Math.floor(li[1].length / 2)}); continue; }
    const ol = l.match(/^(\s*)(\d+[.)])\s+(.*)/);
    if (ol) { B.push({p: [{t: ol[2] + ' '}, ...mdRuns(ol[3])], ind: 1}); continue; }
    if (/^>\s?/.test(l)) { B.push({p: mdRuns(l.replace(/^>\s?/, '')).map(r => ({...r, i: 1})), ind: 1}); continue; }
    if (!l.trim()) continue;
    B.push({p: mdRuns(l)});
  }
  return B;
}
function blocksToDocx(B) {
  const run = (r, blk) => `<w:r><w:rPr>${r.m || blk.mono ? '<w:rFonts w:ascii="Courier New" w:hAnsi="Courier New" w:cs="Courier New"/>' : ''}${r.b || blk.b ? '<w:b/>' : ''}${r.i ? '<w:i/>' : ''}${blk.sz ? `<w:sz w:val="${blk.sz}"/>` : blk.mono ? '<w:sz w:val="20"/>' : ''}</w:rPr><w:t xml:space="preserve">${xesc(r.t)}</w:t></w:r>`;
  const para = blk => `<w:p><w:pPr><w:spacing w:before="${blk.h ? 240 : 0}" w:after="${blk.mono ? 0 : 120}"/>${blk.ind ? `<w:ind w:left="${360 * blk.ind}"/>` : ''}</w:pPr>${blk.p.map(r => run(r, blk)).join('')}</w:p>`;
  const bd = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`).join('');
  const table = rows => {
    const n = Math.max(1, ...rows.map(r => r.length)), w = Math.floor(9638 / n);
    return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${bd}</w:tblBorders></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${w}"/>`.repeat(n)}</w:tblGrid>${rows.map((r, ri) => `<w:tr>${Array.from({length: n}, (_, c) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/></w:tcPr>${para({p: [{t: r[c] ?? ''}], b: ri === 0})}</w:tc>`).join('')}</w:tr>`).join('')}</w:tbl><w:p/>`;
  };
  const body = B.map(b => b.br ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : b.table ? table(b.table) : para(b)).join('');
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:lang w:val="de-DE"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`;
  return makeZip([
    {name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>'},
    {name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'},
    {name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'},
    {name: 'word/document.xml', data: doc},
    {name: 'word/styles.xml', data: styles}
  ], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}
function blocksToRtf(B) {
  const e = s => s.replace(/[\\{}]/g, m => '\\' + m).replace(/\t/g, '\\tab ').replace(/[^\x00-\x7f]/g, c => { const n = c.charCodeAt(0); return '\\u' + (n > 32767 ? n - 65536 : n) + '?'; });
  const run = (r, blk) => `{${r.b || blk.b ? '\\b ' : ''}${r.i ? '\\i ' : ''}${r.m || blk.mono ? '\\f1 ' : ''}${blk.sz ? '\\fs' + blk.sz + ' ' : ''}${e(r.t)}}`;
  const body = B.map(b => b.br ? '\\page' : b.table ? b.table.map(r => r.map(c => e(c)).join('\\tab ')).join('\\par\n') + '\\par' : `\\pard${b.ind ? '\\li' + 360 * b.ind : ''}\\sa${b.mono ? 0 : 120} ${b.p.map(r => run(r, b)).join('')}\\par`).join('\n');
  return '{\\rtf1\\ansi\\ansicpg1252\\deff0{\\fonttbl{\\f0\\fswiss Helvetica;}{\\f1\\fmodern Courier New;}}\\f0\\fs22\n' + body + '\n}';
}
function htmlDoc(title, body) {
  return `<!DOCTYPE html>\n<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{font:17px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;max-width:800px;margin:40px auto;padding:0 20px;color:#111}pre{background:#f4f4f6;padding:12px;overflow:auto;white-space:pre-wrap}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:6px 10px}img{max-width:100%}hr{border:0;border-top:1px solid #ccc;margin:32px 0}</style></head><body>\n${body}\n</body></html>\n`;
}
function textToHtmlBody(text, kind) {
  if (kind === 'md') return DOMPurify.sanitize(marked.parse(text));
  if (kind === 'html') return DOMPurify.sanitize(text);
  if (kind === 'csv') { const r = csvParse(text); return `<table>${r.map((row, i) => `<tr>${row.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table>`; }
  return `<pre>${esc(text)}</pre>`;
}
function csvToJson(text) {
  const r = csvParse(text); if (!r.length) return '[]';
  const hd = r[0].map((h, i) => h || 'Spalte' + (i + 1));
  return JSON.stringify(r.slice(1).map(row => Object.fromEntries(hd.map((h, i) => [h, row[i] ?? '']))), null, 2);
}
function jsonToCsv(text) {
  let d = JSON.parse(text); if (!Array.isArray(d)) d = [d];
  const hd = [...new Set(d.flatMap(o => o && typeof o === 'object' ? Object.keys(o) : ['Wert']))];
  const val = v => v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
  return csvStringify([hd, ...d.map(o => hd.map(h => val(o && typeof o === 'object' ? o[h] : o)))], ';');
}
// PDF-Seiten als Bilder
async function renderPdfImages(bytes, idxs, mime = 'image/png', scale = 2, onProg) {
  const doc = await pdfjsLib.getDocument({data: bytes.slice(), isEvalSupported: false}).promise, out = [];
  try {
    const list = idxs || Array.from({length: doc.numPages}, (_, i) => i);
    for (let j = 0; j < list.length; j++) {
      onProg && onProg(j + 1, list.length);
      const page = await doc.getPage(list[j] + 1);
      let vp = page.getViewport({scale});
      const max = 16e6; if (vp.width * vp.height > max) vp = page.getViewport({scale: scale * Math.sqrt(max / (vp.width * vp.height))});
      const c = document.createElement('canvas'); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
      const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({canvasContext: ctx, viewport: vp, annotationMode: pdfjsLib.AnnotationMode.ENABLE}).promise;
      out.push(await new Promise(r => c.toBlob(r, mime, 0.92)));
      c.width = c.height = 0;
    }
  } finally { doc.destroy(); }
  return out;
}
async function pdfBytesText(bytes) {
  const doc = await pdfjsLib.getDocument({data: bytes.slice(), isEvalSupported: false}).promise, pages = [];
  try {
    for (let i = 1; i <= doc.numPages; i++) {
      const tc = await (await doc.getPage(i)).getTextContent(); let s = '';
      for (const it of tc.items) { s += it.str; if (it.hasEOL) s += '\n'; }
      pages.push(s.trim());
    }
  } finally { doc.destroy(); }
  return pages;
}
function parseRange(str, n) {
  str = (str || '').trim(); if (!str) return Array.from({length: n}, (_, i) => i);
  const out = new Set();
  for (const part of str.split(/[,;\s]+/)) {
    const m = part.match(/^(\d+)(?:-(\d*))?$/); if (!m) continue;
    const a = +m[1], b = m[2] === undefined ? a : m[2] === '' ? n : +m[2];
    for (let i = Math.max(1, Math.min(a, b)); i <= Math.min(n, Math.max(a, b)); i++) out.add(i - 1);
  }
  return [...out].sort((x, y) => x - y);
}
const u8 = async blob => new Uint8Array(await blob.arrayBuffer());

/* Sichern als … (PDF) */
function pdfFormatSheet() {
  const opts = [
    ['pdf', 'file', 'PDF (.pdf) mit allen Änderungen'],
    ['pdfclean', 'file', 'PDF ohne Anmerkungen (nur Seitenänderungen)'],
    ['png1', 'image', 'Aktuelle Seite als Bild (.png)'],
    ['jpg1', 'image', 'Aktuelle Seite als Bild (.jpg)'],
    ['pngzip', 'image', 'Alle Seiten als Bilder (.zip mit PNG)'],
    ['jpgzip', 'image', 'Alle Seiten als Bilder (.zip mit JPG)'],
    ['docx', 'doc', 'Word (.docx), Text der Seiten'],
    ['txt', 'doc', 'Text (.txt)'],
    ['md', 'doc', 'Markdown (.md)'],
    ['html', 'doc', 'Webseite (.html), Seiten als Bilder'],
    ['rtf', 'doc', 'Rich Text (.rtf)']
  ];
  const b = sheet('Sichern als', `<div class="grp">${opts.map(([x, i, l]) => `<button data-x="${x}">${ic(i)}${l}</button>`).join('')}</div><p class="note">Word, Text, Markdown und RTF enthalten nur den erkannten Text. Gescannte Seiten ohne Text bleiben leer.</p>`);
  b.onclick = async ev => {
    const x = ev.target.closest('[data-x]')?.dataset.x; if (!x) return;
    closeSheet(); busy(true, 'Wird erstellt…');
    const nm = baseName(P.name);
    try {
      const bytes = await buildPdf(x === 'pdfclean' ? {...P, pages: P.pages.map(p => ({...p, ann: []}))} : P);
      let blob, name;
      if (x === 'pdf' || x === 'pdfclean') { blob = new Blob([bytes], {type: 'application/pdf'}); name = x === 'pdf' ? P.name : nm + ' (ohne Anmerkungen).pdf'; }
      else if (x === 'png1' || x === 'jpg1') {
        const k = currentPage(), mime = x === 'png1' ? 'image/png' : 'image/jpeg';
        [blob] = await renderPdfImages(bytes, [k], mime, 2.5); name = `${nm} Seite ${k + 1}.${x === 'png1' ? 'png' : 'jpg'}`;
      } else if (x === 'pngzip' || x === 'jpgzip') {
        const e = x === 'pngzip' ? 'png' : 'jpg';
        const imgs = await renderPdfImages(bytes, null, e === 'png' ? 'image/png' : 'image/jpeg', 2, (i, n) => busy(true, `Seite ${i} von ${n}…`));
        const files = []; for (let i = 0; i < imgs.length; i++) files.push({name: `${nm} Seite ${String(i + 1).padStart(3, '0')}.${e}`, data: await u8(imgs[i])});
        blob = makeZip(files); name = nm + ' (Bilder).zip';
      } else if (x === 'html') {
        const imgs = await renderPdfImages(bytes, null, 'image/jpeg', 1.6, (i, n) => busy(true, `Seite ${i} von ${n}…`));
        const urls = await Promise.all(imgs.map(b2 => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b2); })));
        blob = new Blob([htmlDoc(nm, urls.map((u, i) => `<p><img src="${u}" alt="Seite ${i + 1}"></p>`).join('\n'))], {type: 'text/html;charset=utf-8'}); name = nm + '.html';
      } else {
        const pages = await pdfBytesText(bytes);
        if (x === 'txt') { blob = new Blob([pages.join('\n\n\f')], {type: 'text/plain;charset=utf-8'}); name = nm + '.txt'; }
        else if (x === 'md') { blob = new Blob([`# ${nm}\n\n` + pages.map((p, i) => `## Seite ${i + 1}\n\n${p}`).join('\n\n')], {type: 'text/markdown;charset=utf-8'}); name = nm + '.md'; }
        else {
          const B = [];
          pages.forEach((p, i) => { if (i) B.push({br: 1}); for (const l of p.split('\n')) B.push({p: [{t: l}]}); });
          if (x === 'docx') { blob = blocksToDocx(B); name = nm + '.docx'; }
          else { blob = new Blob([blocksToRtf(B)], {type: 'application/rtf'}); name = nm + '.rtf'; }
        }
      }
      busy(false); exportSheet(blob, name);
    } catch (err) { console.error(err); busy(false); toast(err.message || 'Erstellen fehlgeschlagen', 5000); }
  };
}

/* Sichern als … (Text) */
function textFormatSheet() {
  const k = T.kind, e = extOf(T.name) || 'txt', nm = baseName(T.name);
  const opts = [[e, 'doc', `Original (.${e})`]];
  if (e !== 'txt') opts.push(['txt', 'doc', 'Reiner Text (.txt)']);
  if (k !== 'md') opts.push(['md', 'doc', 'Markdown (.md)']);
  if (k !== 'html') opts.push(['html', 'doc', 'Webseite (.html)']);
  opts.push(['pdf', 'file', 'PDF (.pdf)'], ['docx', 'doc', 'Word (.docx)'], ['rtf', 'doc', 'Rich Text (.rtf)']);
  if (k === 'csv') { if (e !== 'csv') opts.push(['csv', 'table', 'CSV (.csv)']); opts.push(['json', 'json', 'JSON (.json)']); }
  if (k === 'json') opts.push(['csv', 'table', 'CSV (.csv), aus einer Liste von Objekten']);
  const b = sheet('Sichern als', `<div class="grp">${opts.map(([x, i, l]) => `<button data-x="${x}">${ic(i)}${l}</button>`).join('')}</div>`);
  b.onclick = async ev => {
    const x = ev.target.closest('[data-x]')?.dataset.x; if (!x) return;
    closeSheet();
    const text = ed.value; let blob, name = nm + '.' + x;
    try {
      busy(true, 'Wird erstellt…');
      if (x === e) { blob = new Blob([text], {type: (MIME[x] || 'text/plain') + ';charset=utf-8'}); name = T.name; }
      else if (x === 'pdf') blob = new Blob([await textToPdf(text, k)], {type: 'application/pdf'});
      else if (x === 'docx') blob = blocksToDocx(textBlocks(text, k));
      else if (x === 'rtf') blob = new Blob([blocksToRtf(textBlocks(text, k))], {type: 'application/rtf'});
      else if (x === 'html') blob = new Blob([htmlDoc(nm, textToHtmlBody(text, k))], {type: 'text/html;charset=utf-8'});
      else if (x === 'md') blob = new Blob([k === 'csv' ? csvToMd(text) : k === 'json' || k === 'txt' && /\.(js|ts|css|xml|yaml|yml|py|sql|sh)$/i.test(T.name) ? '```\n' + text + '\n```\n' : text], {type: 'text/markdown;charset=utf-8'});
      else if (x === 'json') blob = new Blob([csvToJson(text)], {type: 'application/json'});
      else if (x === 'csv') blob = new Blob([k === 'json' ? jsonToCsv(text) : text], {type: 'text/csv;charset=utf-8'});
      else if (x === 'txt') blob = new Blob([k === 'html' ? (new DOMParser().parseFromString(text, 'text/html').body.innerText || new DOMParser().parseFromString(text, 'text/html').body.textContent) : text], {type: 'text/plain;charset=utf-8'});
      busy(false); exportSheet(blob, name);
    } catch (err) { busy(false); toast('Umwandeln fehlgeschlagen: ' + err.message, 5000); }
  };
}
function csvToMd(text) {
  const r = csvParse(text); if (!r.length) return '';
  const n = Math.max(...r.map(x => x.length)), row = x => '| ' + Array.from({length: n}, (_, i) => (x[i] ?? '').replace(/\|/g, '\\|')).join(' | ') + ' |';
  return [row(r[0]), '|' + ' --- |'.repeat(n), ...r.slice(1).map(row)].join('\n') + '\n';
}

/* =====================================================================
   Drucken
   ===================================================================== */
const printArea = $('#printArea');
function doPrint() {
  if (inArtifact) {
    const b = sheet('Drucken', `<p>In dieser Ansicht kann die Seite den Druckdialog nicht öffnen.</p><p>So geht es trotzdem: als PDF sichern und im Teilen-Menü bzw. in der Dateien-App auf „Drucken“ tippen. Als eigene Web-App (Safari, „Zum Home-Bildschirm“) druckt die App direkt über AirPrint.</p><div class="acts"><button class="btn p" id="prPdf">${ic('file')}Als PDF sichern</button></div>`);
    b.querySelector('#prPdf').onclick = async () => {
      closeSheet(); busy(true, 'PDF wird erstellt…');
      try {
        const blob = P ? new Blob([await buildPdf()], {type: 'application/pdf'}) : new Blob([await textToPdf(ed.value, T.kind)], {type: 'application/pdf'});
        busy(false); exportSheet(blob, baseName(P ? P.name : T.name) + '.pdf');
      } catch (e) { busy(false); toast(e.message, 5000); }
    };
    return;
  }
  if (P) {
    const b = sheet('Drucken', `<form id="prF"><label class="field"><span>Seiten (leer = alle ${P.pages.length}, z. B. 1-3, 5)</span><input type="text" id="prR" inputmode="numeric" placeholder="Alle Seiten"></label>
      <label class="field" style="display:flex;gap:10px;align-items:center"><input type="checkbox" id="prA" checked style="width:24px;height:24px;accent-color:var(--acc)">Mit Anmerkungen und Formularwerten</label>
      <div class="acts"><button class="btn p">${ic('printer')}Drucken</button></div></form>`);
    b.querySelector('#prF').onsubmit = async e => {
      e.preventDefault();
      const idxs = parseRange(b.querySelector('#prR').value, P.pages.length), withAnn = b.querySelector('#prA').checked;
      if (!idxs.length) { toast('Ungültiger Seitenbereich'); return; }
      closeSheet(); busy(true, 'Druck wird vorbereitet…');
      try {
        const bytes = await buildPdf(withAnn ? P : {...P, form: {}, pages: P.pages.map(p => ({...p, ann: []}))});
        const imgs = await renderPdfImages(bytes, idxs, 'image/jpeg', 2.2, (i, n) => busy(true, `Seite ${i} von ${n} wird vorbereitet…`));
        await printImages(imgs);
      } catch (err) { console.error(err); toast('Drucken fehlgeschlagen: ' + err.message, 5000); }
      finally { busy(false); }
    };
  } else if (T) {
    const k = T.kind;
    printArea.innerHTML = '';
    const d = document.createElement('div'); d.className = 'ptext';
    if (k === 'md' || k === 'html' || k === 'csv') d.innerHTML = textToHtmlBody(ed.value, k);
    else { const pre = document.createElement('pre'); pre.textContent = ed.value; d.appendChild(pre); }
    printArea.appendChild(d);
    printNow();
  }
}
async function printImages(blobs) {
  printArea.innerHTML = '';
  const urls = blobs.map(b => URL.createObjectURL(b));
  printArea.innerHTML = urls.map(u => `<div class="pp"><img src="${u}" alt=""></div>`).join('');
  await Promise.all([...printArea.querySelectorAll('img')].map(i => i.decode().catch(() => {})));
  busy(false);
  printNow(() => urls.forEach(u => URL.revokeObjectURL(u)));
}
function printNow(cleanup) {
  const done = () => { removeEventListener('afterprint', done); setTimeout(() => { printArea.innerHTML = ''; cleanup && cleanup(); }, 500); };
  addEventListener('afterprint', done);
  setTimeout(() => { try { window.print(); } catch (e) { toast('Drucken wird hier nicht unterstützt. Als PDF sichern und aus der Dateien-App drucken.', 5000); } }, 60);
}

/* =====================================================================
   Zusammenfügen mehrerer Dokumente
   ===================================================================== */
let M = null; // {items:[{name, file?, id?, type}], mode, name}
async function fileToPdfBytes(f) {
  const ext = extOf(f.name);
  if (ext === 'pdf' || f.type === 'application/pdf') return new Uint8Array(await f.arrayBuffer());
  if (/^image\//.test(f.type) || /^(png|jpe?g|gif|webp|heic|heif|bmp)$/.test(ext)) return imageToPdf(f);
  if (ext === 'docx') return textToPdf(await docxToMd(f), 'md');
  const buf = new Uint8Array(await f.arrayBuffer());
  if (looksBinary(buf) && !TEXT_EXT.has(ext)) throw new Error(f.name + ': Format wird nicht unterstützt');
  let text = decodeText(buf); if (ext === 'rtf') text = rtfToText(text);
  return textToPdf(text, kindOf(f.name));
}
async function docxToMd(f) {
  if (!window.mammoth) await loadScript('lib/mammoth.browser.min.js');
  const r = await mammoth.convertToMarkdown({arrayBuffer: await f.arrayBuffer()});
  return r.value.replace(/\\([.\-()!#_*\[\]])/g, '$1').replace(/__(.+?)__/g, '**$1**');
}
async function imageToPdf(f) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(f.name + ': Bild nicht lesbar')); i.src = URL.createObjectURL(f); });
  const s = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * s); c.height = Math.round(img.naturalHeight * s);
  const ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src);
  const jpg = await u8(await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9)));
  const doc = await PDFLib.PDFDocument.create(), im = await doc.embedJpg(jpg);
  const land = c.width > c.height, W = land ? 841.89 : 595.28, H = land ? 595.28 : 841.89, m = 28;
  const sc = Math.min((W - 2 * m) / c.width, (H - 2 * m) / c.height), w = c.width * sc, h = c.height * sc;
  doc.addPage([W, H]).drawImage(im, {x: (W - w) / 2, y: (H - h) / 2, width: w, height: h});
  return doc.save();
}
async function fileToText(f) {
  const ext = extOf(f.name);
  if (ext === 'pdf') return (await pdfBytesText(new Uint8Array(await f.arrayBuffer()))).join('\n\n');
  if (ext === 'docx') return docxToMd(f);
  if (/^image\//.test(f.type)) return '_(Bild „' + f.name + '“ ausgelassen)_';
  const buf = new Uint8Array(await f.arrayBuffer()); let t = decodeText(buf); if (ext === 'rtf') t = rtfToText(t);
  return kindOf(f.name) === 'csv' ? csvToMd(t) : kindOf(f.name) === 'md' || kindOf(f.name) === 'txt' && ext === 'txt' ? t : '```\n' + t + '\n```';
}
async function loadState(id) {
  const d = await dbGetDoc(id); if (!d) throw new Error('Dokument nicht gefunden');
  if (d.kind !== 'pdf') return {kind: 'text', name: d.name, text: d.text || ''};
  const srcBytes = []; for (let k = 0; k < d.nsrc; k++) srcBytes.push(new Uint8Array(await dbGetBin(id + '/' + k)));
  const src = []; for (const b of srcBytes) src.push(await loadPdfJs(b));
  return {kind: 'pdf', name: d.name, srcBytes, src, pages: d.pages, form: d.form || {}, vp: {}};
}
function mergeSheet() {
  if (!M) M = {items: [], mode: 'pdf', name: 'Zusammengefügt'};
  const typeOf = it => it.type || extOf(it.name);
  const b = sheet('Dokumente zusammenfügen', `
    <div class="grp"><button id="mFiles">${ic('plus')}Dateien hinzufügen (PDF, Bild, Text, Word)</button><button id="mRecent">${ic('pages')}Aus „Zuletzt geöffnet“ hinzufügen</button></div>
    <div class="list" id="mList" style="margin-bottom:14px">${M.items.length ? M.items.map((it, i) => `<div class="row" data-i="${i}"><span class="badge ${badgeClass(typeOf(it))}" style="width:34px;height:42px">${esc(typeOf(it).slice(0, 4))}</span><span style="flex:1"><div class="t">${i + 1}. ${esc(it.name)}</div><div class="s">${it.id ? 'Mit deinen Änderungen' : 'Datei'}</div></span>
      <button class="ib" data-a="up" aria-label="Nach oben"${i ? '' : ' disabled'}>${ic('up')}</button><button class="ib" data-a="down" aria-label="Nach unten"${i < M.items.length - 1 ? '' : ' disabled'}>${ic('downArrow')}</button><button class="ib" data-a="rm" aria-label="Entfernen">${ic('x')}</button></div>`).join('') : '<div class="empty">Noch keine Dokumente ausgewählt. Füge mindestens zwei hinzu.</div>'}</div>
    <label class="field"><span>Ergebnis</span><select id="mMode"><option value="pdf"${M.mode === 'pdf' ? ' selected' : ''}>Ein PDF-Dokument</option><option value="text"${M.mode === 'text' ? ' selected' : ''}>Ein Textdokument (Markdown)</option></select></label>
    <label class="field"><span>Name</span><input type="text" id="mName" value="${esc(M.name)}"></label>
    <div class="acts"><button class="btn g" id="mClear">Leeren</button><button class="btn p" id="mGo"${M.items.length ? '' : ' disabled'}>${ic('merge')}Zusammenfügen</button></div>`);
  const keep = () => { M.mode = b.querySelector('#mMode').value; M.name = b.querySelector('#mName').value; };
  b.querySelector('#mMode').onchange = keep; b.querySelector('#mName').oninput = keep;
  b.querySelector('#mFiles').onclick = () => { keep(); $('#mergeAnyIn').click(); };
  b.querySelector('#mRecent').onclick = () => { keep(); recentPicker(); };
  b.querySelector('#mClear').onclick = () => { M.items = []; mergeSheet(); };
  b.querySelector('#mList').onclick = e => {
    const bt = e.target.closest('[data-a]'); if (!bt) return; keep();
    const i = +bt.closest('[data-i]').dataset.i, it = M.items;
    if (bt.dataset.a === 'up') [it[i - 1], it[i]] = [it[i], it[i - 1]];
    if (bt.dataset.a === 'down') [it[i + 1], it[i]] = [it[i], it[i + 1]];
    if (bt.dataset.a === 'rm') it.splice(i, 1);
    mergeSheet();
  };
  b.querySelector('#mGo').onclick = () => { keep(); runMerge(); };
}
$('#mergeAnyIn').onchange = e => {
  const fs = [...e.target.files]; e.target.value = '';
  if (!M) M = {items: [], mode: 'pdf', name: 'Zusammengefügt'};
  for (const f of fs) M.items.push({name: f.name, file: f});
  mergeSheet();
};
async function recentPicker() {
  const docs = (await dbAllDocs()).sort((a, b) => b.updated - a.updated);
  const b = sheet('Aus „Zuletzt geöffnet“', `<div class="grp">${docs.map(d => `<label><input type="checkbox" value="${esc(d.id)}" style="width:22px;height:22px;accent-color:var(--acc)"><span class="badge ${badgeClass(d.type)}" style="width:30px;height:38px;font-size:9px">${esc((d.type || '').slice(0, 4))}</span><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(d.name)}</span></label>`).join('') || '<div class="empty">Keine Dokumente</div>'}</div><div class="acts"><button class="btn g" id="rpBack">Zurück</button><button class="btn p" id="rpAdd">Hinzufügen</button></div>`, () => {});
  b.querySelector('#rpBack').onclick = mergeSheet;
  b.querySelector('#rpAdd').onclick = () => {
    for (const cb of b.querySelectorAll('input:checked')) { const d = docs.find(x => x.id === cb.value); if (d) M.items.push({name: d.name, id: d.id, type: d.type}); }
    mergeSheet();
  };
}
async function runMerge() {
  if (!M.items.length) return;
  const name = (M.name || 'Zusammengefügt').trim();
  closeSheet(); busy(true, 'Wird zusammengefügt…');
  try {
    if (M.mode === 'text') {
      const parts = [];
      for (let j = 0; j < M.items.length; j++) {
        const it = M.items[j]; busy(true, `Dokument ${j + 1} von ${M.items.length}…`);
        let t;
        if (it.id) {
          const st = await loadState(it.id);
          if (st.kind === 'pdf') { const bytes = await buildPdf(st); st.src.forEach(d => d.destroy()); t = (await pdfBytesText(bytes)).join('\n\n'); }
          else { const k = kindOf(st.name); t = k === 'csv' ? csvToMd(st.text) : k === 'md' || k === 'txt' ? st.text : '```\n' + st.text + '\n```'; }
        } else t = await fileToText(it.file);
        parts.push(`# ${baseName(it.name)}\n\n${t.trim()}`);
      }
      M = null; busy(false);
      if (P) { await savePdfState(true); teardownPdf(); }
      openText({id: uid(), name: /\.(md|txt)$/i.test(name) ? name : name + '.md', text: parts.join('\n\n---\n\n') + '\n'});
      toast('Zusammengefügt');
      return;
    }
    const sources = [], pages = []; let blankN = 0;
    const addBytes = async bytes => {
      const s = sources.length; sources.push(bytes);
      const d = await pdfjsLib.getDocument({data: bytes.slice(), isEvalSupported: false}).promise; const n = d.numPages; d.destroy();
      for (let i = 0; i < n; i++) pages.push({s, i, rot: 0, ann: []});
    };
    for (let j = 0; j < M.items.length; j++) {
      const it = M.items[j]; busy(true, `Dokument ${j + 1} von ${M.items.length}…`);
      if (it.id) {
        const st = await loadState(it.id);
        if (st.kind === 'text') await addBytes(new Uint8Array(await textToPdf(st.text, kindOf(st.name))));
        else if (Object.keys(st.form).length) { await addBytes(new Uint8Array(await buildPdf(st))); st.src.forEach(d => d.destroy()); }
        else {
          const off = sources.length; sources.push(...st.srcBytes);
          pages.push(...st.pages.map(p => p.s < 0 ? {...p, i: 'b' + Date.now() + '_' + (blankN++)} : {...p, s: p.s + off}));
          st.src.forEach(d => d.destroy());
        }
      } else await addBytes(new Uint8Array(await fileToPdfBytes(it.file)));
    }
    M = null;
    if (T) { saveTextState(true); T = null; }
    await openPdf({id: uid(), name: /\.pdf$/i.test(name) ? name : name + '.pdf', sources, pages, fresh: true});
    toast(`${pages.length} Seiten zusammengefügt. Über „Sichern“ exportieren.`, 4000);
  } catch (err) { console.error(err); toast('Zusammenfügen fehlgeschlagen: ' + (err.message || err), 6000); }
  finally { busy(false); }
}

/* =====================================================================
   Beispiele beim ersten Start
   ===================================================================== */
async function seedSamples() {
  let seeded = false; try { seeded = localStorage.getItem('dok.seeded') === '1'; } catch (e) {}
  if (seeded) return;
  const all = await dbAllDocs(); if (all.length) { try { localStorage.setItem('dok.seeded', '1'); } catch (e) {} return; }
  try {
    const {PDFDocument, StandardFonts, rgb} = PDFLib;
    const doc = await PDFDocument.create();
    const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
    const red = rgb(.9, .22, .17), ink = rgb(.1, .1, .12), mute = rgb(.45, .45, .5);
    let p = doc.addPage([595.28, 841.89]);
    p.drawRectangle({x: 0, y: 760, width: 595.28, height: 82, color: red});
    p.drawText('Willkommen', {x: 56, y: 790, size: 30, font: fb, color: rgb(1, 1, 1)});
    const lines = [
      ['So bearbeitest du diese PDF', fb, 16],
      ['1. Unten ein Werkzeug wählen: Stift, Marker, Text, Rahmen, Abdecken oder Bild.', f, 12],
      ['2. Mit dem Finger oder Apple Pencil auf die Seite schreiben.', f, 12],
      ['3. Mit „Verschieben“ Anmerkungen bewegen; der blaue Punkt ändert die Größe.', f, 12],
      ['4. Über das Seiten-Symbol Seiten drehen, sortieren, löschen oder PDFs anhängen.', f, 12],
      ['5. Oben auf „Sichern“ tippen und „In Dateien sichern“ wählen.', f, 12],
      ['', f, 12],
      ['Probier es hier aus: Unterschrift', fb, 14]
    ];
    let y = 700;
    for (const [t, fo, s] of lines) { p.drawText(t, {x: 56, y, size: s, font: fo, color: ink}); y -= s * 2; }
    p.drawLine({start: {x: 56, y: 470}, end: {x: 330, y: 470}, thickness: 1, color: mute});
    p.drawText('Ort, Datum, Unterschrift', {x: 56, y: 455, size: 10, font: f, color: mute});
    p.drawText('Diese Zeile kannst du mit „Abdecken“ und „Text“ überschreiben.', {x: 56, y: 400, size: 12, font: f, color: ink});
    p = doc.addPage([595.28, 841.89]);
    p.drawText('Formular-Beispiel', {x: 56, y: 770, size: 22, font: fb, color: ink});
    const form = doc.getForm();
    p.drawText('Name', {x: 56, y: 722, size: 11, font: f, color: mute});
    const tf = form.createTextField('Name'); tf.addToPage(p, {x: 56, y: 690, width: 300, height: 26});
    p.drawText('E-Mail', {x: 56, y: 662, size: 11, font: f, color: mute});
    const te = form.createTextField('E-Mail'); te.addToPage(p, {x: 56, y: 630, width: 300, height: 26});
    const cb = form.createCheckBox('Newsletter'); cb.addToPage(p, {x: 56, y: 590, width: 18, height: 18});
    p.drawText('Newsletter abonnieren', {x: 84, y: 594, size: 12, font: f, color: ink});
    p.drawText('Über „…“ oben und „Formular ausfüllen“ die Felder befüllen.', {x: 56, y: 540, size: 12, font: f, color: ink});
    const bytes = await doc.save();
    const id = 'sample-pdf';
    await dbPutBin(id + '/0', bytes.buffer.slice(0));
    await dbPutDoc({id, kind: 'pdf', type: 'pdf', name: 'Willkommen.pdf', updated: Date.now() - 1000, nsrc: 1, size: bytes.length, pages: [{s: 0, i: 0, rot: 0, ann: [{t: 'marker', c: '#ffd60a', w: 20, pts: [[54, 137], [292, 137]]}]}, {s: 0, i: 1, rot: 0, ann: []}], form: {}, sample: true});
    await dbPutDoc({id: 'sample-md', kind: 'text', type: 'md', name: 'Notizen.md', sample: true, updated: Date.now() - 2000, size: 300,
      text: '# Einkauf und Termine\n\nTextdateien bearbeitest du hier direkt. Oben zwischen **Text** und **Vorschau** wechseln.\n\n## Diese Woche\n\n- [x] Steuerunterlagen als PDF sichern\n- [ ] Mietvertrag unterschreiben\n- [ ] Präsentation korrigieren\n\n## Formate\n\n| Endung | Bearbeitung |\n|---|---|\n| .md | Text und Vorschau |\n| .csv | Tabelle |\n| .json | Prüfen und Formatieren |\n\n> Über „Sichern“ lässt sich jedes Dokument auch als PDF exportieren.\n'});
    await dbPutDoc({id: 'sample-csv', kind: 'text', type: 'csv', name: 'Ausgaben.csv', sample: true, updated: Date.now() - 3000, size: 120,
      text: 'Datum;Posten;Betrag\n02.12.2026;Bahnticket;39,90\n05.12.2026;Bücher;24,50\n09.12.2026;Druckerpapier;6,99\n12.12.2026;Geschenk;45,00'});
    try { localStorage.setItem('dok.seeded', '1'); } catch (e) {}
  } catch (e) { console.warn('Beispiele', e); }
}

/* Start */
(async () => {
  if (!window.pdfjsLib || !window.PDFLib) { toast('Bibliotheken konnten nicht geladen werden. Bitte neu laden.', 8000); }
  await seedSamples();
  renderRecent();
})();
addEventListener('pagehide', () => { if (P) savePdfState(true); if (T) saveTextState(true); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (P) savePdfState(true); if (T) saveTextState(true); } });
}
