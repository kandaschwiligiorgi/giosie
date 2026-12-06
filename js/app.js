/* Giosie – Oberfläche */
"use strict";

const APP_VERSION = "1.4.0";
// syncMode: "" | "code" | "setup" (gewählter Weg beim Verbinden), syncErr: Fehler beim Verbinden (bleibt stehen)
const ui = { page: "uebersicht", period: "all", edit: {}, form: {}, syncMode: "", syncErr: "", syncVal: { code: "", url: "" } };
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const RATE_EXAMPLE = { USD: "2,70", CNY: "0,37", EUR: "2,90" };

let toastTimer = null;
function toast(msg, kind) {
  const el = $("#toast");
  el.textContent = msg;
  el.className = "toast" + (kind === "error" ? " error" : "");
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, kind === "error" ? 4000 : 2200);
}

function fmtRate(n) { return new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 4 }).format(Number(n) || 0); }
function countLabel(n) { return n === 1 ? tr("1 Eintrag") : tr("{n} Einträge", { n }); }
function daysSince(iso) { return iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 86400000) : Infinity; }
function fmtTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const z = n => String(n).padStart(2, "0");
  return (toISO(d) === todayISO() ? "" : fmtDate(toISO(d)) + " ") + z(d.getHours()) + ":" + z(d.getMinutes());
}

// ======================================================================
// Seiten
// ======================================================================
let pendingRender = false;
function render() {
  pendingRender = false;
  applyStatic();
  document.querySelectorAll("#tabbar button").forEach(b => b.classList.toggle("on", b.dataset.page === ui.page));
  document.querySelectorAll(".lang-switch button").forEach(b => b.classList.toggle("on", b.dataset.lang === LANG));
  let h, title;
  if (TYPES[ui.page]) { h = renderType(ui.page); title = tr(TYPES[ui.page].title); }
  else if (ui.page === "daten") { h = renderData(); title = tr("Einstellungen"); }
  else { ui.page = "uebersicht"; h = renderOverview(); title = "Giosie"; }
  $("#pageTitle").textContent = title;
  $("#main").innerHTML = h;
  if (TYPES[ui.page]) updateConversion();
  updateSyncBadge();
}

/** Tippt gerade jemand? Dann die Seite nicht unter den Fingern neu aufbauen. */
function isTyping() {
  const a = document.activeElement;
  return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && $("#main").contains(a);
}
/** Neue Einträge vom Partner sind angekommen */
function afterRemoteChange() {
  const t = ui.page && TYPES[ui.page] && ui.edit[ui.page];
  if (t && !DB.entries.some(e => e.id === t && !e.deleted)) { ui.edit[ui.page] = null; ui.form[ui.page] = null; }
  if (isTyping()) pendingRender = true; else render();
}
document.addEventListener("focusout", () => {
  setTimeout(() => { if (pendingRender && !isTyping()) render(); }, 300);
});

/** Wolken-Symbol oben: zeigt den Stand des Abgleichs, Antippen gleicht sofort ab */
function updateSyncBadge() {
  const b = $("#syncBtn");
  if (!b) return;
  b.hidden = !syncOn();
  const st = syncState.status === "idle" ? (SYNC.lastError ? "offline" : "ok") : syncState.status;
  b.className = "icon-btn sync-btn " + st;
  const label = { busy: tr("Abgleich läuft …"), ok: tr("Abgeglichen"), offline: tr("Nicht abgeglichen (offline)"), error: tr("Abgleich-Fehler") }[st];
  b.setAttribute("aria-label", label);
  b.title = label;
}

// ======================================================================
// Als App speichern (Android: Knopf „Installieren“, iPhone: Hinweis auf Safari-Teilen-Menü)
// ======================================================================
const INSTALL_OFF_KEY = "giosie-install-hinweis-aus";
let installEvt = null;
const isStandalone = () => (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
window.addEventListener("beforeinstallprompt", e => {
  e.preventDefault();          // statt der kleinen Chrome-Leiste zeigt Giosie einen eigenen Knopf
  installEvt = e;
  if (ui.page === "uebersicht" && !isTyping()) render();
});
window.addEventListener("appinstalled", () => { installEvt = null; if (!isTyping()) render(); });

function installCard() {
  if (isStandalone() || storageGet(INSTALL_OFF_KEY)) return "";
  if (!installEvt && !isIOS()) return "";
  return `<section class="card install-card">
    <button type="button" class="install-off" data-act="install-off" aria-label="${esc(tr("Ausblenden"))}">✕</button>
    <b>📲 ${tr("Giosie als App speichern")}</b>
    <p class="small">${tr("Dann startest du Giosie wie jede andere App über ein eigenes Symbol – auch ohne Internet.")}</p>
    ${installEvt ? `<button type="button" class="btn primary block" data-act="install">${tr("Jetzt installieren")}</button>`
      : `<p class="small"><b>${tr("Unten in Safari auf Teilen tippen (Quadrat mit Pfeil) → „Zum Home-Bildschirm“ → „Hinzufügen“.")}</b></p>`}
  </section>`;
}
async function installApp() {
  const e = installEvt;
  if (!e) return;
  installEvt = null;           // jede Anfrage lässt sich nur einmal benutzen
  try {
    e.prompt();
    const c = await e.userChoice;
    if (c && c.outcome === "accepted") toast(tr("Giosie wird installiert …"));
  } catch (err) { /* Browser hat abgelehnt – über das Menü geht es trotzdem */ }
  render();
}

// ======================================================================
// Updates: neue Version bei GitHub finden und sofort laden
// (Die App vom Home-Bildschirm hat keinen „Neu laden“-Knopf – deshalb dieser.)
// ======================================================================
const UPDATE_EVERY_MS = 5 * 60 * 1000;
const upd = { latest: "", state: "", checking: false, lastCheck: 0 };   // state: "" | "latest" | "new" | "offline"

async function checkForUpdate(manual) {
  if (upd.checking) return;
  upd.checking = true; upd.lastCheck = Date.now();
  if (manual) render();
  try {
    // Zahl am Ende umgeht jeden Zwischenspeicher (Handy, Service Worker, GitHub)
    const res = await fetch("js/app.js?update-check=" + Date.now(), { cache: "no-store" });
    if (!res.ok) throw new Error("http " + res.status);
    const m = (await res.text()).match(/const APP_VERSION = "([^"]+)"/);
    if (!m) throw new Error("format");
    upd.latest = m[1];
    upd.state = m[1] !== APP_VERSION ? "new" : "latest";
  } catch (e) {
    if (manual) upd.state = "offline";
  }
  upd.checking = false;
  if (manual || upd.state === "new") { if (isTyping()) pendingRender = true; else render(); }
}

async function updateNow(btn) {
  if (btn) { btn.disabled = true; btn.textContent = tr("Update wird geladen …"); }
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) await Promise.race([reg.update(), new Promise(r => setTimeout(r, 4000))]);
  } catch (e) { /* egal – Neuladen holt die Dateien trotzdem frisch aus dem Netz */ }
  location.reload();
}

function updateBanner() {
  if (upd.state !== "new") return "";
  return `<section class="card update-banner">
    <b>✨ ${tr("Neue Version {v} ist da.", { v: esc(upd.latest) })}</b>
    <p class="small">${tr("Deine Einträge bleiben beim Aktualisieren erhalten.")}</p>
    <button type="button" class="btn primary block" data-act="update-now">⬇️ ${tr("Jetzt aktualisieren")}</button></section>`;
}

function renderUpdateCard() {
  const info = upd.checking ? ["", tr("Suche nach Updates …")]
    : upd.state === "new" ? ["good", "✨ " + tr("Neue Version {v} ist da.", { v: esc(upd.latest) })]
    : upd.state === "latest" ? ["good", "✓ " + tr("Du hast die neueste Version.")]
    : upd.state === "offline" ? ["bad", "⚠ " + tr("Keine Internetverbindung. Bitte später nochmal versuchen.")]
    : null;
  return `<section class="card"><h2>🔄 ${tr("Updates")}</h2>
    <p class="small">${tr("Installierte Version: {v}", { v: APP_VERSION })}</p>
    ${info ? `<p class="sync-state ${info[0]}">${info[1]}</p>` : ""}
    ${upd.state === "new"
      ? `<button type="button" class="btn primary block" data-act="update-now">⬇️ ${tr("Jetzt aktualisieren")}</button>`
      : `<button type="button" class="btn block" data-act="update-check"${upd.checking ? " disabled" : ""}>🔄 ${tr("Nach Updates suchen")}</button>`}
    <p class="small">${tr("Nach dem Hochladen bei GitHub dauert es 1–2 Minuten, bis die neue Version gefunden wird. Deine Einträge bleiben beim Aktualisieren erhalten.")}</p>
  </section>`;
}

// Von selbst nachsehen: kurz nach dem Start und wenn man in die App zurückkehrt (höchstens alle 5 Minuten)
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && navigator.onLine !== false && Date.now() - upd.lastCheck > UPDATE_EVERY_MS) checkForUpdate(false);
});

/** Jahresauswahl – erst sichtbar, wenn es Einträge aus mehr als einem Jahr gibt */
function periodChips() {
  const years = yearsInData();
  if (years.length < 2) { ui.period = "all"; return ""; }
  if (ui.period !== "all" && !years.includes(ui.period)) ui.period = "all";
  const chip = (v, label) => `<button type="button" class="chip${ui.period === v ? " on" : ""}" data-act="period" data-v="${v}">${esc(label)}</button>`;
  return `<div class="chips period">${chip("all", tr("Alle Jahre"))}${years.map(y => chip(y, y)).join("")}</div>`;
}
const periodSuffix = () => (ui.period === "all" ? "" : " · " + ui.period);

function renderOverview() {
  const s = summary(ui.period);
  const neg = s.gewinn < 0;
  let h = updateBanner() + installCard() + periodChips();

  if (!alive().length) {
    h += `<section class="card welcome"><h2>${tr("Willkommen bei Giosie")}</h2>
      <p>${tr("So einfach geht es:")}</p>
      <ol>
        <li>${tr("Unter <b>Einkauf</b> trägst du ein, was die Maschinen in China kosten (z. B. in USD mit Kurs).")}</li>
        <li>${tr("Unter <b>Ausgaben</b> trägst du alle weiteren Kosten ein, z. B. Zoll, Transport oder Lager.")}</li>
        <li>${tr("Unter <b>Verkauf</b> trägst du ein, was du in Georgien verkauft hast.")}</li>
        <li>${tr("Hier in der <b>Übersicht</b> siehst du deinen Gewinn. Unter <b>Investition</b> legst du Geld für die nächste Bestellung zurück.")}</li>
        ${syncOn() ? "" : `<li>${tr("Gemeinsam mit deinem Partner: oben rechts auf das Zahnrad tippen → <b>Mit dem Partner teilen</b>.")}</li>`}
      </ol>
      <p class="small">${tr("Alle Beträge werden in Lari (₾) umgerechnet.")}</p></section>`;
  }

  h += `<section class="card hero ${neg ? "neg" : "pos"}">
    <div class="hero-label">${tr(neg ? "Verlust" : "Gewinn")}${periodSuffix()}</div>
    <div class="hero-value">${fmtGEL(s.gewinn)}</div>
    <div class="hero-sub">${tr("Verkäufe − Einkäufe − Sonstige Ausgaben")}</div>
  </section>`;

  const row = (type, sign, label) => `<button type="button" class="calc-row" data-act="nav" data-page="${type}">
      <span class="c-label"><span class="c-sign">${sign}</span><span class="c-txt">${tr(label)}<small>${countLabel(s.count[type])}</small></span></span>
      <span class="c-val">${fmtGEL(s[type])}</span></button>`;
  h += `<section class="card"><h2>${tr("Rechnung")}${periodSuffix()}</h2><div class="calc">
    ${row("verkauf", "+", "Verkäufe")}
    ${row("einkauf", "−", "Einkäufe")}
    ${row("ausgabe", "−", "Sonstige Ausgaben")}
    <div class="calc-row total ${neg ? "neg" : "pos"}"><span class="c-label"><span class="c-sign">=</span><span class="c-txt">${tr(neg ? "Verlust" : "Gewinn")}</span></span><span class="c-val">${fmtGEL(s.gewinn)}</span></div>
    ${row("investition", "−", "Investitionen für die nächste Bestellung")}
    <div class="calc-row total ${s.verbleibt < 0 ? "neg" : "pos"}"><span class="c-label"><span class="c-sign">=</span><span class="c-txt">${tr("Verbleibt")}</span></span><span class="c-val">${fmtGEL(s.verbleibt)}</span></div>
  </div>
  ${s.investition > 0 && s.verbleibt < 0 ? `<p class="hint warn">${tr("Achtung: Die Investitionen sind höher als der Gewinn.")}</p>` : ""}
  </section>`;

  h += `<section class="card"><h2>${tr("Neuer Eintrag")}</h2><div class="quick">
    ${TYPE_KEYS.map(k => `<button type="button" class="btn" data-act="nav" data-page="${k}">+ ${tr(TYPES[k].one)}</button>`).join("")}
  </div></section>`;

  const kinds = expensesByKind(ui.period);
  if (kinds.length) {
    h += `<section class="card"><h2>${tr("Ausgaben nach Art")}${periodSuffix()}</h2><ul class="kinds">
      ${kinds.map(k => `<li><span>${esc(k.name)} <small>${countLabel(k.n)}</small></span><b>${fmtGEL(k.sum)}</b></li>`).join("")}
    </ul></section>`;
  }

  if (alive().length && !syncOn() && daysSince(DB.meta.lastBackup) > 14) {
    h += `<section class="card backup-hint"><b>${tr("Sicherung empfohlen")}</b>
      <p class="small">${DB.meta.lastBackup ? tr("Letzte Sicherung vor {n} Tagen.", { n: daysSince(DB.meta.lastBackup) }) : tr("Du hast noch keine Sicherung gespeichert.")}</p>
      <button type="button" class="btn primary block" data-act="backup-json">💾 ${tr("Sicherung speichern")}</button></section>`;
  }
  return h;
}

// ---------------- Einkauf / Ausgabe / Verkauf / Investition ----------------
function blankForm(type) {
  const cur = DB.settings.cur[type] || TYPES[type].defCur;
  return { date: todayISO(), text: "", amount: "", cur, rate: cur === "GEL" ? "" : inputNum(DB.settings.rates[cur]), note: "" };
}
function getForm(type) { return ui.form[type] || (ui.form[type] = blankForm(type)); }
function readForm(form) {
  const v = n => (form.elements[n] ? form.elements[n].value : "");
  return { date: v("date"), text: v("text"), amount: v("amount"), cur: v("cur") || "GEL", rate: v("rate"), note: v("note") };
}

function renderType(type) {
  const T = TYPES[type];
  const list = entriesOf(type, ui.period);
  const total = round2(list.reduce((a, e) => a + e.gel, 0));
  const editing = ui.edit[type] || null;
  const f = getForm(type);
  let h = periodChips();

  h += `<section class="card total-card">
    <div><div class="small">${tr(T.title)} · ${tr("gesamt")}${periodSuffix()}</div><div class="total">${fmtGEL(total)}</div></div>
    <div class="small">${countLabel(list.length)}</div></section>`;

  const chips = type === "ausgabe"
    ? `<div class="chips kinds-chips">${expenseKinds().map(k => `<button type="button" class="chip" data-act="kind" data-v="${esc(k)}">${esc(k)}</button>`).join("")}</div>`
    : "";

  h += `<section class="card form-card${editing ? " editing" : ""}" id="formCard">
    <h2>${tr(editing ? T.editTitle : T.newTitle)}</h2>
    <p class="small">${tr(T.help)}</p>
    <form id="entryForm" data-type="${type}" autocomplete="off" novalidate>
      <label class="field"><span>${tr("Datum")}</span><input type="date" name="date" value="${esc(f.date)}"></label>
      <label class="field"><span>${tr(T.descLabel)}</span><input type="text" name="text" value="${esc(f.text)}" placeholder="${esc(tr(T.descPh))}" maxlength="120" enterkeyhint="next"></label>
      ${chips}
      <div class="row2">
        <label class="field grow"><span>${tr("Betrag")}</span><input type="text" name="amount" inputmode="decimal" value="${esc(f.amount)}" placeholder="0,00" enterkeyhint="done"></label>
        <label class="field cur"><span>${tr("Währung")}</span><select name="cur">
          ${CURRENCIES.map(c => `<option value="${c}"${c === f.cur ? " selected" : ""}>${c} ${CUR_SIGN[c]}</option>`).join("")}
        </select></label>
      </div>
      <div class="rate-box" id="rateBox"${f.cur === "GEL" ? " hidden" : ""}>
        <label class="field"><span id="rateLabel">${tr("Kurs: 1 {cur} = ? Lari", { cur: f.cur })}</span>
          <input type="text" name="rate" inputmode="decimal" value="${esc(f.rate)}" placeholder="${esc(tr("z. B. {x}", { x: RATE_EXAMPLE[f.cur] || "1,00" }))}"></label>
        <p class="small">${tr("Den Tageskurs findest du z. B. bei der Nationalbank Georgiens (nbg.gov.ge).")}</p>
      </div>
      <div class="conv" id="conv" aria-live="polite"></div>
      <label class="field"><span>${tr("Notiz (freiwillig)")}</span><input type="text" name="note" value="${esc(f.note)}" maxlength="200"></label>
      <div class="btns">
        <button type="submit" class="btn primary">${tr("Speichern")}</button>
        ${editing ? `<button type="button" class="btn" data-act="cancel-edit">${tr("Abbrechen")}</button>
          <button type="button" class="btn danger" data-act="delete" data-id="${editing}">${tr("Löschen")}</button>` : ""}
      </div>
    </form></section>`;

  h += `<section class="card"><h2>${tr("Einträge")}${periodSuffix()}</h2>`;
  if (!list.length) h += `<p class="empty">${tr("Noch keine Einträge.")}</p>`;
  else {
    h += `<p class="small">${tr("Zum Ändern oder Löschen einen Eintrag antippen.")}</p><ul class="list">${list.map(e => `<li>
      <button type="button" class="entry${e.id === editing ? " on" : ""}" data-act="edit" data-id="${esc(e.id)}">
        <span class="e-main"><span class="e-text">${esc(e.text) || "—"}</span>
          <span class="e-sub">${fmtDate(e.date)}${e.by ? " · 👤 " + esc(e.by) : ""}${e.note ? " · " + esc(e.note) : ""}</span></span>
        <span class="e-amt"><span class="e-gel">${fmtGEL(e.gel)}</span>
          ${e.cur !== "GEL" ? `<span class="e-orig">${fmtCur(e.amount, e.cur)} · ${tr("Kurs")} ${fmtRate(e.rate)}</span>` : ""}</span>
      </button></li>`).join("")}</ul>`;
  }
  h += `</section>`;
  return h;
}

/** Zeigt live, was eingegeben wurde, umgerechnet in Lari */
function updateConversion() {
  const form = $("#entryForm"), out = $("#conv");
  if (!form || !out) return;
  const f = readForm(form);
  const amount = parseNum(f.amount, true);
  const rate = f.cur === "GEL" ? 1 : parseNum(f.rate);
  out.className = "conv";
  if (!f.amount.trim()) { out.textContent = ""; return; }
  if (!(amount > 0)) { out.textContent = tr("Betrag nicht erkannt"); out.className = "conv bad"; return; }
  if (f.cur !== "GEL" && !(rate > 0)) { out.textContent = tr("Bitte den Kurs eingeben"); out.className = "conv bad"; return; }
  out.textContent = (f.cur === "GEL" ? "" : fmtCur(amount, f.cur) + " × " + fmtRate(rate) + " ") + "= " + fmtGEL(amount * rate);
}

function submitEntry(form) {
  const type = form.dataset.type, T = TYPES[type];
  const f = readForm(form);
  const amount = parseNum(f.amount, true);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) { toast(tr("Bitte ein Datum wählen."), "error"); form.elements.date.focus(); return; }
  if (!f.text.trim()) { toast(tr("Bitte „{f}“ ausfüllen.", { f: tr(T.descLabel) }), "error"); form.elements.text.focus(); return; }
  if (!(amount > 0)) { toast(tr("Bitte einen Betrag größer als 0 eingeben."), "error"); form.elements.amount.focus(); return; }
  let rate = 1;
  if (f.cur !== "GEL") {
    rate = parseNum(f.rate);
    if (!(rate > 0)) { toast(tr("Bitte den Kurs eingeben (1 {cur} = ? Lari).", { cur: f.cur }), "error"); form.elements.rate.focus(); return; }
  }
  const data = {
    type, date: f.date, text: f.text.trim(), amount: round2(amount), cur: f.cur,
    rate: Math.round(rate * 1e6) / 1e6, gel: round2(round2(amount) * rate), note: f.note.trim(),
  };
  const id = ui.edit[type];
  const existing = id && DB.entries.find(x => x.id === id && !x.deleted);
  const stamp = { updated: Date.now(), _dirty: true };
  if (existing) Object.assign(existing, data, stamp, existing.by ? {} : { by: myName() });
  else DB.entries.push({ id: newId(), ...data, by: myName(), created: new Date().toISOString(), ...stamp });
  DB.settings.cur[type] = f.cur;
  if (f.cur !== "GEL") DB.settings.rates[f.cur] = data.rate;
  saveData();
  scheduleSync();
  ui.edit[type] = null;
  ui.form[type] = Object.assign(blankForm(type), { date: f.date });
  if (ui.period !== "all" && f.date.slice(0, 4) !== ui.period) ui.period = f.date.slice(0, 4);
  toast(tr(existing ? "Änderung gespeichert." : "Gespeichert."));
  render();
}

function startEdit(type, id) {
  const e = DB.entries.find(x => x.id === id && !x.deleted);
  if (!e) return;
  ui.edit[type] = id;
  ui.form[type] = { date: e.date, text: e.text, amount: inputNum(e.amount), cur: e.cur, rate: e.cur === "GEL" ? "" : inputNum(e.rate), note: e.note };
  render();
  const card = $("#formCard");
  if (card) card.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteEntry(id) {
  const e = DB.entries.find(x => x.id === id && !x.deleted);
  if (!e) return;
  const warn = syncOn() ? "\n\n" + tr("Der Eintrag wird auch bei deinem Partner gelöscht.") : "";
  if (!confirm(tr("Diesen Eintrag wirklich löschen?") + "\n\n" + e.text + " · " + fmtGEL(e.gel) + warn)) return;
  // nicht einfach entfernen: die Markierung „gelöscht“ muss auch beim Partner ankommen
  Object.assign(e, { deleted: true, updated: Date.now(), _dirty: true });
  saveData();
  scheduleSync();
  ui.edit[e.type] = null; ui.form[e.type] = null;
  toast(tr("Gelöscht."));
  render();
}

// ---------------- Sicherung & Einstellungen ----------------
function renderSyncCard() {
  const nameField = `<label class="field"><span>${tr("Dein Name (steht bei deinen Einträgen)")}</span>
      <input type="text" id="syncName" value="${esc(SYNC.name || "")}" placeholder="${esc(tr("z. B. Gio"))}" maxlength="40" autocomplete="off"></label>`;
  if (!syncOn()) {
    const m = ui.syncMode;
    const msg = ui.syncErr ? `<p class="sync-state bad sync-msg" role="alert">⚠ ${esc(connectErrorText(m, ui.syncErr))}</p>` : "";
    const choice = (mode, icon, label, sub) => `<button type="button" class="btn block choice${m === mode ? " on" : ""}" data-act="sync-mode" data-m="${mode}" aria-pressed="${m === mode}">
        <span class="choice-icon">${icon}</span><span><b>${tr(label)}</b><small>${tr(sub)}</small></span></button>`;
    let form = "";
    if (m === "code") {
      form = `<div class="sync-form">
        <p class="small">${tr("Den Code bekommst du von deinem Partner, z. B. per WhatsApp. Er beginnt mit GIOSIE1:. Du kannst auch die ganze Nachricht einfügen.")}</p>
        <label class="field"><span>${tr("Verbindungscode")}</span>
          <textarea id="syncCode" rows="3" placeholder="GIOSIE1:…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false">${esc(ui.syncVal.code)}</textarea></label>
        <button type="button" class="btn primary block" data-act="sync-join">🔗 ${tr("Verbinden")}</button>${msg}</div>`;
    } else if (m === "setup") {
      form = `<div class="sync-form">
        <p class="small">${tr("Nur für den, der die Google-Tabelle angelegt hat (Anleitung, Abschnitt 4). Hier kommt die Adresse der Web-App hinein, die Google beim Bereitstellen anzeigt – kein Code.")}</p>
        <label class="field"><span>${tr("Adresse der Web-App (endet auf /exec)")}</span>
          <input type="url" id="syncUrl" value="${esc(ui.syncVal.url)}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>
        <button type="button" class="btn primary block" data-act="sync-setup">🛠 ${tr("Einrichten und verbinden")}</button>${msg}</div>`;
    }
    return `<section class="card sync-card"><h2>🤝 ${tr("Mit dem Partner teilen")}</h2>
      <p class="small">${tr("Du und dein Partner seht dieselben Einträge, jeder auf seinem Handy (iPhone oder Android). Die Daten liegen in einer gemeinsamen Google-Tabelle.")}</p>
      ${nameField}
      <p class="choice-q">${tr("Wie möchtest du dich verbinden?")}</p>
      ${choice("code", "🔑", "Ich habe einen Code", "Dein Partner hat dir einen Code oder eine Einladung geschickt.")}
      ${choice("setup", "🛠", "Erste Einrichtung (Google-Adresse)", "Du hast die Google-Tabelle selbst angelegt. Nur einmal nötig.")}
      ${form}</section>`;
  }
  const err = SYNC.lastError && syncState.status !== "ok" && syncState.status !== "busy";
  return `<section class="card sync-card"><h2>🤝 ${tr("Mit dem Partner teilen")}</h2>
      <p class="sync-state ${err ? "bad" : "good"}">${err ? "⚠ " + esc(syncErrorText(SYNC.lastError)) : "✓ " + tr("Verbunden – Einträge werden automatisch abgeglichen.")}</p>
      <p class="small">${SYNC.lastSync ? tr("Zuletzt abgeglichen: {t}", { t: fmtTime(SYNC.lastSync) }) : ""}</p>
      <button type="button" class="btn block" data-act="sync-now">🔄 ${tr("Jetzt abgleichen")}</button>
      ${nameField}
      <h3>${tr("Partner einladen")}</h3>
      <p class="small">${tr("Schick deinem Partner eine Einladung, z. B. per WhatsApp. Darin stehen der Link zur App, eine kurze Anleitung auf Deutsch und Georgisch und der Verbindungscode.")}</p>
      <p class="small"><b>${tr("Der Code ist wie ein Passwort: nur an deinen Partner schicken.")}</b></p>
      <button type="button" class="btn primary block" data-act="sync-invite">📤 ${tr("Einladung an Partner senden")}</button>
      <details class="sync-setup"><summary>${tr("Nur den Verbindungscode anzeigen")}</summary>
        <textarea id="syncCodeOut" class="code-out" rows="3" readonly>${esc(makeCode(SYNC.url, SYNC.key))}</textarea>
        <button type="button" class="btn block" data-act="sync-share">📋 ${tr("Code teilen oder kopieren")}</button>
      </details>
      <button type="button" class="btn danger block" data-act="sync-off" style="margin-top:14px">${tr("Verbindung trennen")}</button>
    </section>`;
}

/** Fehlermeldung beim Verbinden – bleibt im Kasten stehen, bis man es erneut versucht */
function connectErrorText(kind, code) {
  if (code === "empty") return tr(kind === "setup" ? "Bitte die Adresse der Web-App einfügen." : "Bitte den Verbindungscode einfügen.");
  if (code === "is-code") return tr("Das ist ein Verbindungscode, keine Adresse. Bitte oben „Ich habe einen Code“ wählen und ihn dort einfügen.");
  if (code === "is-url") return tr("Das ist die Adresse der Web-App, kein Code. Bitte oben „Erste Einrichtung“ wählen und sie dort einfügen.");
  // Schon eingerichtet: dann braucht dieses Gerät den Code des ersten Geräts
  if (kind === "setup" && code === "auth") return tr("Dieses Google-Script ist schon mit einem anderen Gerät verbunden. Nimm dessen Verbindungscode.");
  // Ist die Web-App nicht für „Jeder“ freigegeben, leitet Google auf die Anmeldeseite um → sieht aus wie kein Netz
  if (code === "network") return tr("Keine Verbindung zum Google-Script. Bitte Internet prüfen und ob bei der Bereitstellung „Zugriff: Jeder“ eingestellt ist.");
  return syncErrorText(code);
}

function renderData() {
  const safety = getSafetyCopy();
  const last = DB.meta.lastBackup;
  const shared = syncOn();
  return `${renderSyncCard()}
    <section class="card"><h2>📲 ${tr("App weitergeben")}</h2>
      <p class="small">${tr("Schick den Link zu Giosie, z. B. an Freunde oder Kollegen. Sie bekommen nur die leere App – deine Zahlen werden nicht mitgeschickt.")}</p>
      <button type="button" class="btn primary block" data-act="share-app">📤 ${tr("App mit Freunden teilen")}</button></section>

    ${renderUpdateCard()}

    <section class="card"><h2>${tr("Sprache")}</h2>
      <div class="chips">
        <button type="button" class="chip${LANG === "de" ? " on" : ""}" data-act="lang" data-lang="de" lang="de">Deutsch</button>
        <button type="button" class="chip${LANG === "ka" ? " on" : ""}" data-act="lang" data-lang="ka" lang="ka">ქართული</button>
      </div></section>

    <section class="card"><h2>${tr("Sicherung speichern")}</h2>
      <p class="small">${shared ? tr("Die gemeinsamen Daten liegen zusätzlich in deiner Google-Tabelle. Eine eigene Sicherung schadet trotzdem nicht.")
        : tr("Deine Daten sind nur auf diesem Gerät gespeichert. Speichere regelmäßig eine Sicherung, z. B. in iCloud Drive.")}</p>
      <p class="small"><b>${last ? tr("Letzte Sicherung: {d}", { d: fmtDate(last.slice(0, 10)) }) : tr("Noch keine Sicherung gespeichert.")}</b></p>
      <button type="button" class="btn primary block" data-act="backup-json">💾 ${tr("Sicherung speichern (JSON)")}</button>
      <p class="small">${tr("Tipp: Am iPhone im Teilen-Menü „In Dateien sichern“ wählen. Am Android-Handy landet die Datei im Ordner „Downloads“.")}</p></section>

    <section class="card"><h2>${tr("Tabelle für Excel")}</h2>
      <p class="small">${tr("Alle Einträge als Tabelle (CSV), z. B. für den Buchhalter. Öffnet sich in Excel oder Numbers.")}</p>
      <button type="button" class="btn block" data-act="export-csv">📊 ${tr("Als Tabelle exportieren (CSV)")}</button></section>

    <section class="card"><h2>${tr("Sicherung laden")}</h2>
      ${shared ? `<p class="small">${tr("Solange du mit dem Partner verbunden bist, kann keine Sicherung geladen werden. Sonst würden seine Einträge überschrieben. Dazu zuerst die Verbindung trennen.")}</p>` : `
      <p class="small">${tr("Ersetzt alle Daten auf diesem Gerät durch die Sicherung. Der jetzige Stand wird vorher zwischengespeichert.")}</p>
      <input type="file" id="importFile" accept=".json,application/json" hidden>
      <button type="button" class="btn block" data-act="pick-file">📥 ${tr("Sicherung auswählen")}</button>
      ${safety ? `<button type="button" class="btn block" data-act="undo-import" style="margin-top:10px">↩︎ ${tr("Vorherigen Stand zurückholen")}</button>
        <p class="small">${tr("Zwischengespeichert am {d}", { d: fmtDate(String(safety.saved_at).slice(0, 10)) })}</p>` : ""}`}
    </section>

    ${shared ? "" : `<section class="card"><h2>${tr("Alle Daten löschen")}</h2>
      <p class="small">${tr("Löscht alle Einträge auf diesem Gerät. Vorher am besten eine Sicherung speichern.")}</p>
      <button type="button" class="btn danger block" data-act="wipe">🗑 ${tr("Alle Einträge löschen")}</button></section>`}

    <p class="footer small">Giosie · ${tr("Version {v}", { v: APP_VERSION })} · ${countLabel(alive().length)}</p>`;
}

/** Adresse dieser App (ohne index.html), z. B. https://name.github.io/giosie/ */
function appUrl() { return location.origin + location.pathname.replace(/index\.html$/, ""); }

/** Ein Text in beiden Sprachen (Deutsch, darunter Georgisch) – für Nachrichten an andere */
function both(s, v) { return fill(s, v) + "\n" + fill(I18N[s] || s, v); }

/**
 * Text teilen (iPhone: Teilen-Menü, z. B. WhatsApp) oder am PC in die Zwischenablage kopieren.
 * Geht beides nicht, erscheint der Text markiert unter dem Knopf (anchor) zum Selbst-Kopieren.
 */
async function shareText(data, copiedMsg, anchor) {
  const touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  if (touch && navigator.share) {
    try { await navigator.share(data); return; } catch (e) { if (e && e.name === "AbortError") return; }
  }
  const text = data.url ? data.text + "\n" + data.url : data.text;
  try { await navigator.clipboard.writeText(text); toast(copiedMsg); }
  catch (e) { showCopyBox(text, anchor); }
}
function showCopyBox(text, anchor) {
  let box = $("#copyBox");
  if (!box) {
    box = document.createElement("textarea");
    box.id = "copyBox"; box.className = "code-out"; box.rows = 7; box.readOnly = true;
    if (anchor) anchor.insertAdjacentElement("afterend", box); else $("#main").prepend(box);
  }
  box.value = text;
  box.focus(); box.select();
  toast(tr("Text markiert – jetzt kopieren."));
}

/** „App mit Freunden teilen“: nur der Link zur App, keine Daten */
function shareApp(anchor) {
  const text = both("Giosie – Einnahmen und Ausgaben für den Maschinen-Import. Kostenlos, ohne Konto. Den Link in Safari (iPhone) oder Chrome (Android) öffnen und als App speichern:");
  shareText({ title: "Giosie", text, url: appUrl() }, tr("Link kopiert – jetzt z. B. in WhatsApp einfügen."), anchor);
}

/** Einladung für den Partner: App-Link, Anleitung auf Deutsch und Georgisch, Code ganz am Ende */
function inviteText() {
  return [
    both("Einladung zu Giosie – unserer gemeinsamen App für Einnahmen und Ausgaben."),
    "",
    both("1) Diesen Link in Safari (iPhone) oder Chrome (Android) öffnen:"),
    appUrl(),
    both("Dann als App speichern – iPhone: Teilen → „Zum Home-Bildschirm“. Android: ⋮ → „App installieren“ oder „Zum Startbildschirm hinzufügen“."),
    "",
    both("2) Giosie über das neue Icon öffnen. Oben rechts ⚙ antippen → „Ich habe einen Code“ → diese ganze Nachricht einfügen → „Verbinden“."),
    "",
    both("Sprache oben rechts: DE / ქა"),
    "",
    makeCode(SYNC.url, SYNC.key),
  ].join("\n");
}

async function syncConnect(kind, btn) {
  const input = kind === "setup" ? $("#syncUrl") : $("#syncCode");
  const value = input ? input.value : "";
  ui.syncVal[kind === "setup" ? "url" : "code"] = value;
  const nameEl = $("#syncName");
  if (nameEl) { SYNC.name = nameEl.value.trim(); saveSync(); }
  ui.syncErr = "";
  // Häufige Verwechslung: Code ins Adressfeld oder Adresse ins Codefeld
  if (!String(value).trim()) ui.syncErr = "empty";
  else if (kind === "setup" && /GIOSIE1:/.test(value)) ui.syncErr = "is-code";
  else if (kind !== "setup" && !/GIOSIE1:/.test(value) && /script\.google\.com/.test(value)) ui.syncErr = "is-url";
  if (!ui.syncErr) {
    if (btn) { btn.disabled = true; btn.textContent = tr("Verbinde …"); }
    try {
      await (kind === "setup" ? connectNew(value) : connectCode(value));
      ui.syncMode = ""; ui.syncVal = { code: "", url: "" };
      toast(tr("Verbunden! Ab jetzt werden die Einträge abgeglichen."));
    } catch (e) {
      ui.syncErr = e.code || "network";
    }
  }
  render();
  const m = document.querySelector(".sync-msg");
  if (m && m.scrollIntoView) m.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function syncDisconnect() {
  if (!confirm(tr("Verbindung zum Partner trennen? Deine Einträge bleiben auf diesem Gerät, werden aber nicht mehr abgeglichen."))) return;
  disconnectSync();
  toast(tr("Verbindung getrennt."));
  render();
}

/** iPhone: Teilen-Menü (In Dateien sichern). PC: normaler Download. */
async function shareOrDownload(filename, content, mime) {
  const blob = new Blob([content], { type: mime });
  const touch = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  if (touch) {
    try {
      const file = new File([blob], filename, { type: mime });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return true;
      }
    } catch (e) {
      if (e && e.name === "AbortError") return false;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return true;
}

async function backupNow() {
  const ok = await shareOrDownload(`giosie_sicherung_${todayISO()}.json`, backupJSON(), "application/json");
  if (!ok) return;
  DB.meta.lastBackup = new Date().toISOString();
  saveData();
  toast(tr("Sicherung erstellt."));
  render();
}

async function exportCSV() {
  if (!alive().length) { toast(tr("Noch keine Einträge."), "error"); return; }
  const ok = await shareOrDownload(`giosie_tabelle_${todayISO()}.csv`, buildCSV(), "text/csv;charset=utf-8");
  if (ok) toast(tr("Tabelle erstellt."));
}

function importFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    let data;
    try { data = parseBackup(String(reader.result)); }
    catch (e) { toast(e.message, "error"); return; }
    const when = data.exported_at || (data.meta && data.meta.lastBackup) || "";
    const msg = tr("Sicherung mit {n} Einträgen laden? Die jetzigen Daten auf diesem Gerät werden ersetzt.", { n: data.entries.length })
      + (when ? "\n\n" + tr("Sicherung vom {d}", { d: fmtDate(String(when).slice(0, 10)) }) : "");
    if (!confirm(msg)) return;
    saveSafetyCopy();
    DB = data;
    saveData();
    ui.edit = {}; ui.form = {}; ui.period = "all";
    toast(tr("Sicherung geladen."));
    render();
  };
  reader.onerror = () => toast(tr("Die Datei konnte nicht gelesen werden."), "error");
  reader.readAsText(file);
}

function undoImport() {
  const safety = getSafetyCopy();
  if (!safety) return;
  if (!confirm(tr("Den zwischengespeicherten Stand vom {d} zurückholen? Die jetzigen Daten werden ersetzt.", { d: fmtDate(String(safety.saved_at).slice(0, 10)) }))) return;
  DB = normalize(safety.data);
  saveData();
  storageRemove(SAFETY_KEY);
  ui.edit = {}; ui.form = {}; ui.period = "all";
  toast(tr("Vorheriger Stand wiederhergestellt."));
  render();
}

function wipeAll() {
  if (syncOn()) return;
  if (!alive().length) { toast(tr("Noch keine Einträge.")); return; }
  if (!confirm(tr("Wirklich ALLE {n} Einträge löschen?", { n: alive().length }))) return;
  saveSafetyCopy();
  DB.entries = [];
  saveData();
  ui.edit = {}; ui.form = {}; ui.period = "all";
  toast(tr("Alle Einträge gelöscht. Über „Vorherigen Stand zurückholen“ kannst du sie wiederherstellen."));
  render();
}

// ======================================================================
// Ereignisse
// ======================================================================
document.addEventListener("click", ev => {
  const el = ev.target.closest("[data-act]");
  if (!el) return;
  const act = el.dataset.act;
  if (act === "nav") {
    if (el.dataset.page !== ui.page) ui.syncErr = "";
    ui.page = el.dataset.page;
    render();
    window.scrollTo(0, 0);
  } else if (act === "lang") {
    setLang(el.dataset.lang);
    render();
  } else if (act === "period") {
    ui.period = el.dataset.v;
    render();
  } else if (act === "kind") {
    const input = document.querySelector("#entryForm [name=text]");
    if (input) { input.value = el.dataset.v; ui.form.ausgabe = readForm($("#entryForm")); }
  } else if (act === "edit") {
    startEdit(ui.page, el.dataset.id);
  } else if (act === "cancel-edit") {
    ui.edit[ui.page] = null; ui.form[ui.page] = null;
    render();
  } else if (act === "delete") {
    deleteEntry(el.dataset.id);
  } else if (act === "sync-now") {
    runSync(true).then(() => { if (ui.page === "daten" && !isTyping()) render(); });
  } else if (act === "sync-mode") {
    // Eingaben im anderen Feld merken, Fehlermeldung zurücksetzen
    const c = $("#syncCode"), u = $("#syncUrl");
    if (c) ui.syncVal.code = c.value;
    if (u) ui.syncVal.url = u.value;
    ui.syncMode = ui.syncMode === el.dataset.m ? "" : el.dataset.m;
    ui.syncErr = "";
    render();
    const f = ui.syncMode && $(ui.syncMode === "code" ? "#syncCode" : "#syncUrl");
    if (f && f.scrollIntoView) f.scrollIntoView({ block: "center", behavior: "smooth" });
  } else if (act === "sync-join") {
    syncConnect("join", el);
  } else if (act === "sync-setup") {
    syncConnect("setup", el);
  } else if (act === "sync-share") {
    shareText({ text: makeCode(SYNC.url, SYNC.key) }, tr("Code kopiert."), el);
  } else if (act === "sync-invite") {
    shareText({ text: inviteText() }, tr("Einladung kopiert – jetzt z. B. in WhatsApp einfügen."), el);
  } else if (act === "share-app") {
    shareApp(el);
  } else if (act === "update-check") {
    checkForUpdate(true);
  } else if (act === "update-now") {
    updateNow(el);
  } else if (act === "install") {
    installApp();
  } else if (act === "install-off") {
    storageSet(INSTALL_OFF_KEY, "1");
    render();
  } else if (act === "sync-off") {
    syncDisconnect();
  } else if (act === "backup-json") {
    backupNow();
  } else if (act === "export-csv") {
    exportCSV();
  } else if (act === "pick-file") {
    $("#importFile").click();
  } else if (act === "undo-import") {
    undoImport();
  } else if (act === "wipe") {
    wipeAll();
  }
});

document.addEventListener("input", ev => {
  const form = ev.target.closest && ev.target.closest("#entryForm");
  if (!form) return;
  ui.form[form.dataset.type] = readForm(form);
  updateConversion();
});

document.addEventListener("change", ev => {
  if (ev.target.id === "importFile") {
    const file = ev.target.files && ev.target.files[0];
    if (file) importFile(file);
    ev.target.value = "";
    return;
  }
  if (ev.target.id === "syncName") {
    SYNC.name = ev.target.value.trim();
    saveSync();
    toast(tr("Name gespeichert."));
    return;
  }
  const form = ev.target.closest && ev.target.closest("#entryForm");
  if (!form) return;
  if (ev.target.name === "cur") {
    const cur = ev.target.value;
    form.elements.rate.value = cur === "GEL" ? "" : inputNum(DB.settings.rates[cur]);
    form.elements.rate.placeholder = tr("z. B. {x}", { x: RATE_EXAMPLE[cur] || "1,00" });
    $("#rateBox").hidden = cur === "GEL";
    $("#rateLabel").textContent = tr("Kurs: 1 {cur} = ? Lari", { cur });
  }
  ui.form[form.dataset.type] = readForm(form);
  updateConversion();
});

document.addEventListener("submit", ev => {
  if (ev.target.id !== "entryForm") return;
  ev.preventDefault();
  submitEntry(ev.target);
});

// ======================================================================
// Start
// ======================================================================
render();
runSync(false);
setTimeout(() => { if (navigator.onLine !== false) checkForUpdate(false); }, 4000);
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(() => {});
}
