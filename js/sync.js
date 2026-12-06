/* Giosie – Abgleich mit dem Partner über eine Google-Tabelle
 *
 * Jedes Handy schickt seine neuen/geänderten Einträge an das Google-Script (siehe
 * Google-Script-fuer-Abgleich.txt) und bekommt alle Einträge zurück. Bei Änderungen am selben
 * Eintrag gewinnt die neueste. Gelöschte Einträge bleiben als Markierung, damit das Löschen
 * auch beim Partner ankommt. Ohne Internet wird später automatisch nachgeholt.
 */
"use strict";

const SYNC_KEY = "giosie-sync";      // eigener Speicher: der Code gehört nicht in Sicherungsdateien
const SYNC_EVERY_MS = 60000;

function loadSync() {
  try { const s = JSON.parse(storageGet(SYNC_KEY)); return s && typeof s === "object" ? s : {}; } catch (e) { return {}; }
}
let SYNC = loadSync();              // {url, key, name, lastSync, lastError}
function saveSync() { storageSet(SYNC_KEY, JSON.stringify(SYNC)); }
function syncOn() { return !!(SYNC.url && SYNC.key); }
function myName() { return String(SYNC.name || "").trim(); }

const syncState = { busy: false, again: false, status: "idle", timer: null };

function validScriptUrl(u) {
  return /^https:\/\/script\.google\.com\/(a\/[^/\s]+\/)?macros\/s\/[\w-]+\/exec\/?$/.test(String(u || "").trim());
}
function randomKey() {
  const a = new Uint8Array(24);
  crypto.getRandomValues(a);
  return Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
}

/** Verbindungscode = Adresse + Passwort in einem Text, z. B. für WhatsApp */
function makeCode(url, key) {
  return "GIOSIE1:" + btoa(JSON.stringify({ u: url, k: key })).replace(/=+$/, "");
}
function parseCode(code) {
  const raw = String(code || "");
  // Erst so, wie eingefügt (z. B. die ganze Einladung, Code in der letzten Zeile);
  // dann ohne Leerzeichen/Umbrüche, falls der Code beim Kopieren umgebrochen wurde.
  for (const s of [raw, raw.replace(/\s/g, "")]) {
    const m = s.match(/GIOSIE1:([A-Za-z0-9+/_-]+)/);
    if (!m) continue;
    try {
      let b = m[1].replace(/-/g, "+").replace(/_/g, "/");
      while (b.length % 4) b += "=";
      const o = JSON.parse(atob(b));
      if (validScriptUrl(o.u) && typeof o.k === "string" && o.k.length >= 20) return { url: o.u.trim(), key: o.k };
    } catch (e) { /* kaputter Code – nächster Versuch */ }
  }
  return null;
}

function syncError(code) { const e = new Error(code); e.code = code; return e; }

async function callScript(url, key, changes) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  let text;
  try {
    // text/plain: so braucht Google keine Vorab-Anfrage (CORS)
    const res = await fetch(url, {
      method: "POST", body: JSON.stringify({ key, changes }), redirect: "follow", cache: "no-store",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, signal: ctrl.signal,
    });
    text = await res.text();
  } catch (e) {
    throw syncError(navigator.onLine === false ? "offline" : "network");
  } finally {
    clearTimeout(timer);
  }
  let data;
  try { data = JSON.parse(text); } catch (e) { throw syncError("format"); }
  if (!data || !data.ok) throw syncError(data && data.error === "auth" ? "auth" : "format");
  if (!Array.isArray(data.entries)) throw syncError("format");
  return data;
}

function stripLocal(e) { const c = { ...e }; delete c._dirty; return c; }

/** Einträge vom Partner übernehmen; gibt true zurück, wenn sich etwas geändert hat */
function mergeRemote(list) {
  const byId = new Map(DB.entries.map(e => [e.id, e]));
  let changed = false;
  (list || []).forEach(x => {
    const r = normalizeEntry(x);
    if (!r) return;
    delete r._dirty;
    const l = byId.get(r.id);
    if (!l) { DB.entries.push(r); byId.set(r.id, r); changed = true; }
    else if (r.updated > l.updated) {
      Object.keys(l).forEach(k => delete l[k]);
      Object.assign(l, r);
      changed = true;
    }
  });
  return changed;
}

function setSyncStatus(s) {
  syncState.status = s;
  if (typeof updateSyncBadge === "function") updateSyncBadge();
}

function syncErrorText(code) {
  if (code === "auth") return tr("Der Verbindungscode passt nicht zu diesem Google-Script.");
  if (code === "format") return tr("Das Google-Script antwortet nicht richtig. Bei der Bereitstellung muss „Zugriff: Jeder“ eingestellt sein.");
  if (code === "url") return tr("Die Adresse muss mit https://script.google.com/macros/s/ beginnen und auf /exec enden.");
  if (code === "code") return tr("Der Verbindungscode ist unvollständig. Bitte den ganzen Code kopieren (beginnt mit GIOSIE1:).");
  return tr("Keine Verbindung zum Internet. Die Einträge werden später abgeglichen.");
}

/** Abgleich durchführen. manual = true: Ergebnis als Meldung anzeigen */
async function runSync(manual) {
  if (!syncOn()) return;
  if (syncState.busy) { syncState.again = true; return; }
  syncState.busy = true;
  setSyncStatus("busy");
  try {
    let rounds = 0;
    do {
      syncState.again = false;
      const dirty = DB.entries.filter(e => e._dirty);
      const sent = new Map(dirty.map(e => [e.id, e.updated]));
      const data = await callScript(SYNC.url, SYNC.key, dirty.map(stripLocal));
      // Was während des Abgleichs nicht erneut geändert wurde, ist jetzt beim Partner
      DB.entries.forEach(e => { if (e._dirty && sent.get(e.id) === e.updated) delete e._dirty; });
      const changed = mergeRemote(data.entries);
      saveData();
      SYNC.lastSync = new Date().toISOString();
      SYNC.lastError = "";
      saveSync();
      if (changed && typeof afterRemoteChange === "function") afterRemoteChange();
    } while (syncState.again && ++rounds < 3);
    setSyncStatus("ok");
    if (manual) toast(tr("Abgleich erfolgreich."));
  } catch (e) {
    SYNC.lastError = e.code || "network";
    saveSync();
    setSyncStatus(e.code === "auth" || e.code === "format" ? "error" : "offline");
    if (manual) toast(syncErrorText(e.code), "error");
  } finally {
    syncState.busy = false;
  }
}

/** Kurz warten, damit mehrere schnelle Änderungen zusammen verschickt werden */
function scheduleSync(ms) {
  if (!syncOn()) return;
  clearTimeout(syncState.timer);
  syncState.timer = setTimeout(() => runSync(false), ms || 800);
}

/** Verbinden: eigene Einträge hochladen, die des Partners holen. Wirft Fehler mit .code */
async function connectWith(url, key) {
  const data = await callScript(url, key, DB.entries.map(stripLocal));
  SYNC.url = url; SYNC.key = key;
  SYNC.lastSync = new Date().toISOString(); SYNC.lastError = "";
  saveSync();
  DB.entries.forEach(e => { delete e._dirty; });
  mergeRemote(data.entries);
  saveData();
  setSyncStatus("ok");
}
function connectNew(url) {
  url = String(url || "").trim();
  if (!validScriptUrl(url)) return Promise.reject(syncError("url"));
  return connectWith(url.replace(/\/$/, ""), randomKey());
}
function connectCode(code) {
  const c = parseCode(code);
  if (!c) return Promise.reject(syncError("code"));
  return connectWith(c.url, c.key);
}
function disconnectSync() {
  SYNC = { name: SYNC.name || "" };
  saveSync();
  setSyncStatus("idle");
}

// Automatisch abgleichen: beim Start, beim Zurückkehren in die App, jede Minute und wenn das Netz wieder da ist
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") runSync(false); });
window.addEventListener("online", () => runSync(false));
setInterval(() => { if (document.visibilityState === "visible") runSync(false); }, SYNC_EVERY_MS);
