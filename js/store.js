/* Giosie – Datenspeicher & Rechnung (läuft komplett auf dem Gerät, nichts geht ins Internet) */
"use strict";

const STORE_KEY = "giosie-data";
const SAFETY_KEY = "giosie-vor-import";
const CURRENCIES = ["GEL", "USD", "CNY", "EUR"];
const CUR_SIGN = { GEL: "₾", USD: "$", CNY: "¥", EUR: "€" };

/* Die vier Arten von Einträgen. Gespeichert wird nur der Schlüssel (einkauf …),
 * die Beschriftung kommt immer aus tr(), damit beide Sprachen dieselben Daten zeigen. */
const TYPES = {
  einkauf: {
    title: "Einkäufe", one: "Einkauf", newTitle: "Neuer Einkauf", editTitle: "Einkauf bearbeiten",
    descLabel: "Maschine / Beschreibung", descPh: "z. B. Bagger, 2 Stück, Lieferant", defCur: "USD",
    help: "Einkaufswert der Maschinen in China.",
  },
  ausgabe: {
    title: "Sonstige Ausgaben", one: "Ausgabe", newTitle: "Neue Ausgabe", editTitle: "Ausgabe bearbeiten",
    descLabel: "Art der Ausgabe", descPh: "z. B. Zoll, Transport, Lager", defCur: "GEL",
    help: "Alle weiteren Kosten. Die Art schreibst du selbst.",
  },
  verkauf: {
    title: "Verkäufe", one: "Verkauf", newTitle: "Neuer Verkauf", editTitle: "Verkauf bearbeiten",
    descLabel: "Maschine / Kunde", descPh: "z. B. Bagger an Firma XY", defCur: "GEL",
    help: "Verkäufe in Georgien.",
  },
  investition: {
    title: "Investitionen", one: "Investition", newTitle: "Neue Investition", editTitle: "Investition bearbeiten",
    descLabel: "Wofür?", descPh: "z. B. Anzahlung nächste Bestellung", defCur: "GEL",
    help: "Geld, das du für die nächste Bestellung zur Seite legst oder investierst.",
  },
};
const TYPE_KEYS = Object.keys(TYPES);

/* Vorschläge für die Art der Ausgabe (frei änderbar) */
const EXPENSE_SUGGESTIONS = ["Zoll", "Transport", "Lager", "Versicherung", "Miete", "Löhne", "Bankgebühren", "Steuern"];

function emptyData() {
  return {
    app: "Giosie", schema: 2,
    // {id, type, date, text, amount, cur, rate, gel, note, by, created, updated, deleted?, _dirty?}
    //  id: eindeutiger Text (auch über zwei Handys hinweg), updated: Zeitpunkt der letzten Änderung,
    //  deleted: gelöscht (bleibt für den Abgleich als Markierung erhalten), _dirty: noch nicht abgeglichen
    entries: [],
    settings: { rates: {}, cur: {} },   // zuletzt benutzte Kurse und Währungen
    meta: {},      // lastBackup …
  };
}

function round2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

/** Eindeutige Kennung, z. B. "lq3k9z-4f8a2c" – zwei Handys erzeugen nie dieselbe */
function newId() {
  let r = "";
  try {
    const a = new Uint8Array(6); crypto.getRandomValues(a);
    r = Array.from(a, b => b.toString(16).padStart(2, "0")).join("");
  } catch (e) { r = Math.random().toString(16).slice(2, 14); }
  return Date.now().toString(36) + "-" + r;
}

/** Einen Eintrag prüfen und vereinheitlichen (aus Speicher, Sicherung oder vom Abgleich) */
function normalizeEntry(e) {
  if (!e || !TYPES[e.type]) return null;
  const cur = CURRENCIES.includes(e.cur) ? e.cur : "GEL";
  const amount = Number(e.amount) || 0;
  const rate = cur === "GEL" ? 1 : (Number(e.rate) || 0);
  const created = typeof e.created === "string" ? e.created : "";
  let id = e.id;
  // Version 1.0 hatte Zahlen als Kennung → eindeutigen Text daraus machen (auf jedem Gerät gleich)
  if (typeof id === "number") id = "v1-" + id + "-" + ((Date.parse(created) || 0).toString(36));
  if (typeof id !== "string" || !id) return null;
  const out = {
    id, type: e.type, date: /^\d{4}-\d{2}-\d{2}$/.test(e.date) ? e.date : todayISO(),
    text: String(e.text || ""), amount, cur, rate, gel: round2(amount * rate),
    note: String(e.note || ""), by: String(e.by || ""), created,
    updated: Number(e.updated) || Date.parse(created) || 0,
  };
  if (e.deleted) out.deleted = true;
  if (e._dirty) out._dirty = true;
  return out;
}

function normalize(d) {
  const out = emptyData();
  if (!d || typeof d !== "object") return out;
  if (d.settings && typeof d.settings === "object") {
    out.settings.rates = Object.assign({}, d.settings.rates || {});
    out.settings.cur = Object.assign({}, d.settings.cur || {});
  }
  if (d.meta && typeof d.meta === "object") out.meta = Object.assign({}, d.meta);
  const seen = new Set();
  (Array.isArray(d.entries) ? d.entries : []).forEach(x => {
    const e = normalizeEntry(x);
    if (!e || seen.has(e.id)) return;
    seen.add(e.id);
    out.entries.push(e);
  });
  return out;
}

/** Nur die nicht gelöschten Einträge */
function alive() { return DB.entries.filter(e => !e.deleted); }

let memoryFallback = null;
function storageGet(key) {
  try { return localStorage.getItem(key); } catch (e) { return memoryFallback && memoryFallback[key] || null; }
}
function storageSet(key, value) {
  try { localStorage.setItem(key, value); return true; }
  catch (e) { memoryFallback = memoryFallback || {}; memoryFallback[key] = value; return false; }
}
function storageRemove(key) {
  try { localStorage.removeItem(key); } catch (e) { if (memoryFallback) delete memoryFallback[key]; }
}

function loadData() {
  try { const raw = storageGet(STORE_KEY); if (raw) return normalize(JSON.parse(raw)); } catch (e) { /* defekt */ }
  return emptyData();
}

let DB = loadData();

function saveData() {
  const ok = storageSet(STORE_KEY, JSON.stringify(DB));
  if (!ok) toast(tr("Achtung: Speichern fehlgeschlagen – bitte sofort eine Sicherung erstellen."), "error");
  return ok;
}

// ---------------- Datum & Zahlen ----------------
function toISO(d) {
  const z = n => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
function todayISO() { return toISO(new Date()); }
function fmtDate(iso) {
  if (!iso) return "";
  const [y, m, d] = String(iso).slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

/** "1.234,56" oder "1234.56" oder "1 234,5" → Zahl (NaN bei Unsinn).
 *  money = true: "12.000" ist zwölftausend (deutsche Schreibweise). Bei Kursen bleibt "0.375" ein Dezimalpunkt. */
function parseNum(s, money) {
  let t = String(s == null ? "" : s).trim().replace(/[\s\u00a0'₾$€¥]/g, "");
  if (!t) return NaN;
  const c = t.lastIndexOf(","), p = t.lastIndexOf(".");
  if (c >= 0 && p >= 0) {
    t = c > p ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  } else if (c >= 0) {
    t = (t.match(/,/g).length > 1) ? t.replace(/,/g, "") : t.replace(",", ".");
  } else if ((t.match(/\./g) || []).length > 1 || (money && /^-?\d{1,3}\.\d{3}$/.test(t))) {
    t = t.replace(/\./g, "");
  }
  if (!/^-?\d*\.?\d+$/.test(t)) return NaN;
  return Number(t);
}

function fmtNum(n, digits = 2) {
  return new Intl.NumberFormat(LOCALE, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Number(n) || 0);
}
function fmtGEL(n) { return fmtNum(n) + " ₾"; }
function fmtCur(n, cur) { return fmtNum(n) + " " + (cur === "GEL" ? "₾" : cur); }
/** Zahl fürs Eingabefeld (Komma, keine Tausenderpunkte) */
function inputNum(n) {
  if (n === null || n === undefined || n === "" || isNaN(n)) return "";
  return String(Math.round(Number(n) * 10000) / 10000).replace(".", ",");
}

// ---------------- Rechnung ----------------
function yearsInData() {
  const ys = new Set(alive().map(e => e.date.slice(0, 4)));
  return [...ys].sort().reverse();
}
function inPeriod(e, period) { return !period || period === "all" || e.date.slice(0, 4) === period; }
function entriesOf(type, period) {
  return alive().filter(e => e.type === type && inPeriod(e, period))
    .sort((a, b) => (b.date.localeCompare(a.date)) || (b.created.localeCompare(a.created)));
}

/** Kernrechnung:
 *  Gewinn    = Verkäufe − Einkäufe − Sonstige Ausgaben
 *  Verbleibt = Gewinn − Investitionen für die nächste Bestellung */
function summary(period) {
  const s = { einkauf: 0, ausgabe: 0, verkauf: 0, investition: 0, count: {} };
  TYPE_KEYS.forEach(k => { s.count[k] = 0; });
  alive().forEach(e => {
    if (!inPeriod(e, period)) return;
    s[e.type] += e.gel;
    s.count[e.type]++;
  });
  TYPE_KEYS.forEach(k => { s[k] = round2(s[k]); });
  s.gewinn = round2(s.verkauf - s.einkauf - s.ausgabe);
  s.verbleibt = round2(s.gewinn - s.investition);
  return s;
}

/** Sonstige Ausgaben nach Art zusammengefasst (Groß/Klein egal) */
function expensesByKind(period) {
  const map = new Map();
  entriesOf("ausgabe", period).forEach(e => {
    const key = e.text.trim().toLowerCase() || "—";
    const g = map.get(key) || { name: e.text.trim() || "—", sum: 0, n: 0 };
    g.sum += e.gel; g.n++;
    map.set(key, g);
  });
  return [...map.values()].map(g => ({ ...g, sum: round2(g.sum) })).sort((a, b) => b.sum - a.sum);
}

/** Bisher benutzte Ausgaben-Arten (neueste zuerst) + Vorschläge, ohne Doppelte */
function expenseKinds() {
  const seen = new Set(), out = [];
  const add = t => { const k = t.trim().toLowerCase(); if (k && !seen.has(k)) { seen.add(k); out.push(t.trim()); } };
  entriesOf("ausgabe").forEach(e => add(e.text));
  EXPENSE_SUGGESTIONS.forEach(t => add(tr(t)));
  return out.slice(0, 12);
}

// ---------------- Sicherung ----------------
function backupJSON() {
  const entries = alive().map(e => { const c = { ...e }; delete c._dirty; return c; });
  return JSON.stringify({ ...DB, entries, exported_at: new Date().toISOString() }, null, 2);
}

function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
/** Tabelle für Excel: Semikolon und Dezimalkomma (deutsches/georgisches Excel) */
function buildCSV() {
  const num = n => String(round2(n).toFixed(2)).replace(".", ",");
  const rate = n => String(Math.round(Number(n) * 10000) / 10000).replace(".", ",");
  const rows = [[tr("Datum"), tr("Art"), tr("Beschreibung"), tr("Betrag"), tr("Währung"), tr("Kurs"), tr("Betrag in GEL"), tr("Notiz")]];
  rows[0].push(tr("Eingetragen von"));
  alive().sort((a, b) => a.date.localeCompare(b.date) || a.created.localeCompare(b.created)).forEach(e => {
    rows.push([fmtDate(e.date), tr(TYPES[e.type].one), e.text, num(e.amount), e.cur, rate(e.rate), num(e.gel), e.note, e.by]);
  });
  const s = summary("all");
  rows.push([]);
  rows.push([tr("Zusammenfassung (alle Jahre, in GEL)")]);
  rows.push([tr("Verkäufe"), num(s.verkauf)]);
  rows.push([tr("Einkäufe"), num(-s.einkauf)]);
  rows.push([tr("Sonstige Ausgaben"), num(-s.ausgabe)]);
  rows.push([tr(s.gewinn < 0 ? "Verlust" : "Gewinn"), num(s.gewinn)]);
  rows.push([tr("Investitionen für die nächste Bestellung"), num(-s.investition)]);
  rows.push([tr("Verbleibt"), num(s.verbleibt)]);
  return "\ufeff" + rows.map(r => r.map(csvCell).join(";")).join("\r\n");
}

/** Sicherungsdatei prüfen. Gibt die Daten zurück oder wirft einen Fehler mit Text. */
function parseBackup(text) {
  let d;
  try { d = JSON.parse(text); } catch (e) { throw new Error(tr("Die Datei ist keine gültige Sicherung.")); }
  if (!d || d.app !== "Giosie" || !Array.isArray(d.entries)) throw new Error(tr("Das ist keine Giosie-Sicherung."));
  return normalize(d);
}

function saveSafetyCopy() {
  storageSet(SAFETY_KEY, JSON.stringify({ saved_at: new Date().toISOString(), data: DB }));
}
function getSafetyCopy() {
  try { const raw = storageGet(SAFETY_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
