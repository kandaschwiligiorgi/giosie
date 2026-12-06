/* Giosie – Sprachen: Deutsch (Original) und Georgisch
 *
 * Gespeicherte Daten sind sprachneutral (einkauf, ausgabe …), übersetzt wird nur die Anzeige.
 *   tr("Deutscher Text", {x: 1})  → Text in der gewählten Sprache, {x} wird ersetzt
 * Neuer Text? Unten ins Wörterbuch eintragen:  "Deutsch": "ქართული"
 */
"use strict";

const LANG_KEY = "giosie-lang";
const LOCALES = { de: "de-DE", ka: "ka-GE" };

let LANG = (function () {
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (s && LOCALES[s]) return s;
  } catch (e) { /* kein Speicher */ }
  const l = String((navigator.languages && navigator.languages[0]) || navigator.language || "de").toLowerCase();
  return l.startsWith("ka") ? "ka" : "de";
})();
let LOCALE = LOCALES[LANG];

function setLang(l) {
  if (!LOCALES[l]) return;
  LANG = l; LOCALE = LOCALES[l];
  try { localStorage.setItem(LANG_KEY, l); } catch (e) { /* egal */ }
}

function fill(s, v) {
  return v ? s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : s;
}
function tr(s, v) {
  if (LANG === "ka") {
    const k = I18N[s];
    if (k) return fill(k, v);
    if (typeof console !== "undefined") console.warn("[i18n] fehlt:", s);
  }
  return fill(s, v);
}

/** Feste Texte in index.html (data-t / data-ta) */
function applyStatic() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-t]").forEach(el => { el.textContent = tr(el.dataset.t); });
  document.querySelectorAll("[data-ta]").forEach(el => { el.setAttribute("aria-label", tr(el.dataset.ta)); });
}

// ======================================================================
// Wörterbuch  —  "Deutsch": "ქართული"
// ======================================================================
const I18N = {
  // Leiste unten & oben
  "Übersicht": "მიმოხილვა",
  "Einkauf": "შესყიდვა",
  "Ausgaben": "ხარჯები",
  "Verkauf": "გაყიდვა",
  "Investition": "ინვესტიცია",
  "Sprache": "ენა",
  "Einstellungen": "პარამეტრები",

  // Arten von Einträgen
  "Einkäufe": "შესყიდვები",
  "Neuer Einkauf": "ახალი შესყიდვა",
  "Einkauf bearbeiten": "შესყიდვის რედაქტირება",
  "Maschine / Beschreibung": "დანადგარი / აღწერა",
  "z. B. Bagger, 2 Stück, Lieferant": "მაგ. ექსკავატორი, 2 ცალი, მომწოდებელი",
  "Einkaufswert der Maschinen in China.": "დანადგარების შესყიდვის ღირებულება ჩინეთში.",
  "Sonstige Ausgaben": "სხვა ხარჯები",
  "Ausgabe": "ხარჯი",
  "Neue Ausgabe": "ახალი ხარჯი",
  "Ausgabe bearbeiten": "ხარჯის რედაქტირება",
  "Art der Ausgabe": "ხარჯის სახე",
  "z. B. Zoll, Transport, Lager": "მაგ. საბაჟო, ტრანსპორტირება, საწყობი",
  "Alle weiteren Kosten. Die Art schreibst du selbst.": "ყველა დამატებითი ხარჯი. ხარჯის სახე თავად ჩაწერეთ.",
  "Verkäufe": "გაყიდვები",
  "Neuer Verkauf": "ახალი გაყიდვა",
  "Verkauf bearbeiten": "გაყიდვის რედაქტირება",
  "Maschine / Kunde": "დანადგარი / მყიდველი",
  "z. B. Bagger an Firma XY": "მაგ. ექსკავატორი, კომპანია XY",
  "Verkäufe in Georgien.": "გაყიდვები საქართველოში.",
  "Investitionen": "ინვესტიციები",
  "Neue Investition": "ახალი ინვესტიცია",
  "Investition bearbeiten": "ინვესტიციის რედაქტირება",
  "Wofür?": "რისთვის?",
  "z. B. Anzahlung nächste Bestellung": "მაგ. შემდეგი შეკვეთის წინასწარი გადახდა",
  "Geld, das du für die nächste Bestellung zur Seite legst oder investierst.": "თანხა, რომელსაც შემდეგი შეკვეთისთვის გადადებთ ან აბანდებთ.",

  // Vorschläge für die Art der Ausgabe
  "Zoll": "საბაჟო",
  "Transport": "ტრანსპორტირება",
  "Lager": "საწყობი",
  "Versicherung": "დაზღვევა",
  "Miete": "ქირა",
  "Löhne": "ხელფასები",
  "Bankgebühren": "ბანკის საკომისიო",
  "Steuern": "გადასახადები",

  // Übersicht
  "1 Eintrag": "1 ჩანაწერი",
  "{n} Einträge": "{n} ჩანაწერი",
  "Alle Jahre": "ყველა წელი",
  "Willkommen bei Giosie": "კეთილი იყოს თქვენი მობრძანება Giosie-ში",
  "So einfach geht es:": "ასე მარტივია:",
  "Unter <b>Einkauf</b> trägst du ein, was die Maschinen in China kosten (z. B. in USD mit Kurs).":
    "განყოფილებაში <b>შესყიდვა</b> ჩაწერეთ, რა ღირს დანადგარები ჩინეთში (მაგ. აშშ დოლარში, კურსით).",
  "Unter <b>Ausgaben</b> trägst du alle weiteren Kosten ein, z. B. Zoll, Transport oder Lager.":
    "განყოფილებაში <b>ხარჯები</b> ჩაწერეთ ყველა დამატებითი ხარჯი, მაგ. საბაჟო, ტრანსპორტირება ან საწყობი.",
  "Unter <b>Verkauf</b> trägst du ein, was du in Georgien verkauft hast.":
    "განყოფილებაში <b>გაყიდვა</b> ჩაწერეთ, რა გაყიდეთ საქართველოში.",
  "Hier in der <b>Übersicht</b> siehst du deinen Gewinn. Unter <b>Investition</b> legst du Geld für die nächste Bestellung zurück.":
    "აქ, <b>მიმოხილვაში</b>, ხედავთ თქვენს მოგებას. განყოფილებაში <b>ინვესტიცია</b> გადადეთ თანხა შემდეგი შეკვეთისთვის.",
  "Gemeinsam mit deinem Partner: oben rechts auf das Zahnrad tippen → <b>Mit dem Partner teilen</b>.":
    "პარტნიორთან ერთად: ზემოთ მარჯვნივ შეეხეთ კბილანას → <b>პარტნიორთან გაზიარება</b>.",
  "Alle Beträge werden in Lari (₾) umgerechnet.": "ყველა თანხა გადაიანგარიშება ლარში (₾).",
  "Gewinn": "მოგება",
  "Verlust": "ზარალი",
  "Verkäufe − Einkäufe − Sonstige Ausgaben": "გაყიდვები − შესყიდვები − სხვა ხარჯები",
  "Rechnung": "გაანგარიშება",
  "Investitionen für die nächste Bestellung": "ინვესტიციები შემდეგი შეკვეთისთვის",
  "Verbleibt": "რჩება",
  "Achtung: Die Investitionen sind höher als der Gewinn.": "ყურადღება: ინვესტიციები მოგებაზე მეტია.",
  "Neuer Eintrag": "ახალი ჩანაწერი",
  "Ausgaben nach Art": "ხარჯები სახეების მიხედვით",
  "Sicherung empfohlen": "რეკომენდებულია სარეზერვო ასლი",
  "Letzte Sicherung vor {n} Tagen.": "ბოლო სარეზერვო ასლი {n} დღის წინ.",
  "Du hast noch keine Sicherung gespeichert.": "სარეზერვო ასლი ჯერ არ შეგინახავთ.",
  "Sicherung speichern": "სარეზერვო ასლის შენახვა",

  // Eingabe
  "gesamt": "სულ",
  "Datum": "თარიღი",
  "Betrag": "თანხა",
  "Währung": "ვალუტა",
  "Kurs": "კურსი",
  "Kurs: 1 {cur} = ? Lari": "კურსი: 1 {cur} = ? ლარი",
  "z. B. {x}": "მაგ. {x}",
  "Den Tageskurs findest du z. B. bei der Nationalbank Georgiens (nbg.gov.ge).":
    "დღის კურსს ნახავთ, მაგ., საქართველოს ეროვნული ბანკის საიტზე (nbg.gov.ge).",
  "Notiz (freiwillig)": "შენიშვნა (არასავალდებულო)",
  "Speichern": "შენახვა",
  "Abbrechen": "გაუქმება",
  "Löschen": "წაშლა",
  "Einträge": "ჩანაწერები",
  "Noch keine Einträge.": "ჩანაწერები ჯერ არ არის.",
  "Zum Ändern oder Löschen einen Eintrag antippen.": "შესაცვლელად ან წასაშლელად შეეხეთ ჩანაწერს.",
  "Betrag nicht erkannt": "თანხა არასწორადაა შეყვანილი",
  "Bitte den Kurs eingeben": "გთხოვთ, შეიყვანოთ კურსი",
  "Bitte ein Datum wählen.": "გთხოვთ, აირჩიოთ თარიღი.",
  "Bitte „{f}“ ausfüllen.": "გთხოვთ, შეავსოთ „{f}“.",
  "Bitte einen Betrag größer als 0 eingeben.": "გთხოვთ, შეიყვანოთ 0-ზე მეტი თანხა.",
  "Bitte den Kurs eingeben (1 {cur} = ? Lari).": "გთხოვთ, შეიყვანოთ კურსი (1 {cur} = ? ლარი).",
  "Änderung gespeichert.": "ცვლილება შენახულია.",
  "Gespeichert.": "შენახულია.",
  "Diesen Eintrag wirklich löschen?": "ნამდვილად გსურთ ამ ჩანაწერის წაშლა?",
  "Gelöscht.": "წაშლილია.",

  // Sicherung & Einstellungen
  "Deine Daten sind nur auf diesem Gerät gespeichert. Speichere regelmäßig eine Sicherung, z. B. in iCloud Drive.":
    "თქვენი მონაცემები მხოლოდ ამ მოწყობილობაზე ინახება. რეგულარულად შეინახეთ სარეზერვო ასლი, მაგ. iCloud Drive-ში.",
  "Letzte Sicherung: {d}": "ბოლო სარეზერვო ასლი: {d}",
  "Noch keine Sicherung gespeichert.": "სარეზერვო ასლი ჯერ არ არის შენახული.",
  "Sicherung speichern (JSON)": "სარეზერვო ასლის შენახვა (JSON)",
  "Tipp fürs iPhone: im Teilen-Menü „In Dateien sichern“ wählen.":
    "რჩევა iPhone-ისთვის: გაზიარების მენიუში აირჩიეთ „Save to Files“ / „In Dateien sichern“.",
  "Tabelle für Excel": "ცხრილი Excel-ისთვის",
  "Alle Einträge als Tabelle (CSV), z. B. für den Buchhalter. Öffnet sich in Excel oder Numbers.":
    "ყველა ჩანაწერი ცხრილის სახით (CSV), მაგ. ბუღალტრისთვის. იხსნება Excel-ში ან Numbers-ში.",
  "Als Tabelle exportieren (CSV)": "ცხრილად ექსპორტი (CSV)",
  "Sicherung laden": "სარეზერვო ასლის ჩატვირთვა",
  "Ersetzt alle Daten auf diesem Gerät durch die Sicherung. Der jetzige Stand wird vorher zwischengespeichert.":
    "ამ მოწყობილობაზე არსებული ყველა მონაცემი შეიცვლება სარეზერვო ასლით. მიმდინარე მდგომარეობა მანამდე დროებით შეინახება.",
  "Sicherung auswählen": "სარეზერვო ასლის არჩევა",
  "Vorherigen Stand zurückholen": "წინა მდგომარეობის აღდგენა",
  "Zwischengespeichert am {d}": "დროებით შენახულია: {d}",
  "Alle Daten löschen": "ყველა მონაცემის წაშლა",
  "Löscht alle Einträge auf diesem Gerät. Vorher am besten eine Sicherung speichern.":
    "შლის ყველა ჩანაწერს ამ მოწყობილობაზე. მანამდე სჯობს სარეზერვო ასლის შენახვა.",
  "Alle Einträge löschen": "ყველა ჩანაწერის წაშლა",
  "Version {v}": "ვერსია {v}",
  "Sicherung erstellt.": "სარეზერვო ასლი შეიქმნა.",
  "Tabelle erstellt.": "ცხრილი შეიქმნა.",
  "Sicherung mit {n} Einträgen laden? Die jetzigen Daten auf diesem Gerät werden ersetzt.":
    "ჩაიტვირთოს სარეზერვო ასლი ({n} ჩანაწერი)? ამ მოწყობილობაზე არსებული მონაცემები შეიცვლება.",
  "Sicherung vom {d}": "სარეზერვო ასლის თარიღი: {d}",
  "Sicherung geladen.": "სარეზერვო ასლი ჩაიტვირთა.",
  "Die Datei konnte nicht gelesen werden.": "ფაილის წაკითხვა ვერ მოხერხდა.",
  "Den zwischengespeicherten Stand vom {d} zurückholen? Die jetzigen Daten werden ersetzt.":
    "აღდგეს {d}-ის დროებით შენახული მდგომარეობა? მიმდინარე მონაცემები შეიცვლება.",
  "Vorheriger Stand wiederhergestellt.": "წინა მდგომარეობა აღდგენილია.",
  "Wirklich ALLE {n} Einträge löschen?": "ნამდვილად გსურთ ყველა ({n}) ჩანაწერის წაშლა?",
  "Alle Einträge gelöscht. Über „Vorherigen Stand zurückholen“ kannst du sie wiederherstellen.":
    "ყველა ჩანაწერი წაიშალა. მათ აღდგენას შეძლებთ ღილაკით „წინა მდგომარეობის აღდგენა“.",
  "Achtung: Speichern fehlgeschlagen – bitte sofort eine Sicherung erstellen.":
    "ყურადღება: შენახვა ვერ მოხერხდა – გთხოვთ, დაუყოვნებლივ შექმნათ სარეზერვო ასლი.",

  // Mit dem Partner teilen (Abgleich)
  "Mit dem Partner teilen": "პარტნიორთან გაზიარება",
  "Du und dein Partner seht dieselben Einträge, jeder auf seinem iPhone. Die Daten liegen in einer gemeinsamen Google-Tabelle.":
    "თქვენ და თქვენი პარტნიორი ხედავთ ერთსა და იმავე ჩანაწერებს, თითოეული საკუთარ iPhone-ზე. მონაცემები ინახება საერთო Google-ის ცხრილში.",
  "Dein Name (steht bei deinen Einträgen)": "თქვენი სახელი (გამოჩნდება თქვენს ჩანაწერებთან)",
  "z. B. Gio": "მაგ. გიო",
  "Name gespeichert.": "სახელი შენახულია.",
  "Verbindungscode (von deinem Partner)": "დაკავშირების კოდი (პარტნიორისგან)",
  "Verbinden": "დაკავშირება",
  "Verbinde …": "უკავშირდება …",
  "Erste Einrichtung mit Google-Tabelle (nur einmal)": "პირველადი გამართვა Google-ის ცხრილით (მხოლოდ ერთხელ)",
  "Nur nötig, wenn noch niemand einen Verbindungscode hat. Wie es geht, steht in der Anleitung unter „Mit dem Partner teilen“.":
    "საჭიროა მხოლოდ მაშინ, თუ დაკავშირების კოდი ჯერ არავის აქვს. როგორ კეთდება, წერია ინსტრუქციაში, განყოფილებაში „Mit dem Partner teilen“.",
  "Adresse der Web-App (endet auf /exec)": "ვებ-აპლიკაციის მისამართი (ბოლოვდება /exec-ით)",
  "Einrichten und verbinden": "გამართვა და დაკავშირება",
  "Bitte den Verbindungscode einfügen.": "გთხოვთ, ჩასვათ დაკავშირების კოდი.",
  "Bitte die Adresse der Web-App einfügen.": "გთხოვთ, ჩასვათ ვებ-აპლიკაციის მისამართი.",
  "Verbunden! Ab jetzt werden die Einträge abgeglichen.": "დაკავშირებულია! ამიერიდან ჩანაწერები სინქრონიზდება.",
  "Verbunden – Einträge werden automatisch abgeglichen.": "დაკავშირებულია – ჩანაწერები ავტომატურად სინქრონიზდება.",
  "Zuletzt abgeglichen: {t}": "ბოლო სინქრონიზაცია: {t}",
  "Jetzt abgleichen": "ახლავე სინქრონიზაცია",
  "Partner einladen": "პარტნიორის მოწვევა",
  "Schick deinem Partner diesen Code, z. B. per WhatsApp. Er fügt ihn in seiner Giosie-App unter Einstellungen → „Verbindungscode“ ein. Behandle den Code wie ein Passwort.":
    "გაუგზავნეთ ეს კოდი პარტნიორს, მაგ. WhatsApp-ით. ის ჩასვამს მას თავის Giosie-ში: პარამეტრები → „დაკავშირების კოდი“. კოდს მოეპყარით, როგორც პაროლს.",
  "Code teilen oder kopieren": "კოდის გაზიარება ან კოპირება",
  "Code kopiert.": "კოდი დაკოპირდა.",
  "Code markiert – jetzt kopieren.": "კოდი მონიშნულია – ახლა დააკოპირეთ.",
  "Verbindung trennen": "კავშირის გაწყვეტა",
  "Verbindung zum Partner trennen? Deine Einträge bleiben auf diesem Gerät, werden aber nicht mehr abgeglichen.":
    "გაწყდეს კავშირი პარტნიორთან? თქვენი ჩანაწერები დარჩება ამ მოწყობილობაზე, მაგრამ აღარ მოხდება მათი სინქრონიზაცია.",
  "Verbindung getrennt.": "კავშირი გაწყვეტილია.",
  "Abgleich läuft …": "მიმდინარეობს სინქრონიზაცია …",
  "Abgeglichen": "სინქრონიზებულია",
  "Nicht abgeglichen (offline)": "არ არის სინქრონიზებული (ინტერნეტის გარეშე)",
  "Abgleich-Fehler": "სინქრონიზაციის შეცდომა",
  "Abgleich erfolgreich.": "სინქრონიზაცია წარმატებით დასრულდა.",
  "Der Eintrag wird auch bei deinem Partner gelöscht.": "ჩანაწერი თქვენს პარტნიორთანაც წაიშლება.",
  "Die gemeinsamen Daten liegen zusätzlich in deiner Google-Tabelle. Eine eigene Sicherung schadet trotzdem nicht.":
    "საერთო მონაცემები დამატებით ინახება Google-ის ცხრილში. საკუთარი სარეზერვო ასლი მაინც არ აწყენს.",
  "Solange du mit dem Partner verbunden bist, kann keine Sicherung geladen werden. Sonst würden seine Einträge überschrieben. Dazu zuerst die Verbindung trennen.":
    "სანამ პარტნიორთან დაკავშირებული ხართ, სარეზერვო ასლის ჩატვირთვა შეუძლებელია, რადგან ეს მის ჩანაწერებს გადააწერდა. ამისთვის ჯერ გაწყვიტეთ კავშირი.",
  "Der Verbindungscode passt nicht zu diesem Google-Script.": "დაკავშირების კოდი არ შეესაბამება ამ Google-ის სკრიპტს.",
  "Das Google-Script antwortet nicht richtig. Bei der Bereitstellung muss „Zugriff: Jeder“ eingestellt sein.":
    "Google-ის სკრიპტი სწორად არ პასუხობს. განთავსებისას არჩეული უნდა იყოს „წვდომა: ყველას“ („Anyone“).",
  "Die Adresse muss mit https://script.google.com/macros/s/ beginnen und auf /exec enden.":
    "მისამართი უნდა იწყებოდეს https://script.google.com/macros/s/-ით და ბოლოვდებოდეს /exec-ით.",
  "Der Verbindungscode ist unvollständig. Bitte den ganzen Code kopieren (beginnt mit GIOSIE1:).":
    "დაკავშირების კოდი არასრულია. გთხოვთ, დააკოპიროთ მთლიანი კოდი (იწყება GIOSIE1:-ით).",
  "Keine Verbindung zum Internet. Die Einträge werden später abgeglichen.":
    "ინტერნეტთან კავშირი არ არის. ჩანაწერები მოგვიანებით სინქრონიზდება.",
  "Keine Verbindung zum Google-Script. Bitte Internet prüfen und ob bei der Bereitstellung „Zugriff: Jeder“ eingestellt ist.":
    "Google-ის სკრიპტთან კავშირი ვერ დამყარდა. შეამოწმეთ ინტერნეტი და არის თუ არა განთავსებისას არჩეული „წვდომა: ყველას“ („Anyone“).",
  "Dieses Google-Script ist schon mit einem anderen Gerät verbunden. Nimm dessen Verbindungscode.":
    "ეს Google-ის სკრიპტი უკვე დაკავშირებულია სხვა მოწყობილობასთან. გამოიყენეთ იმ მოწყობილობის დაკავშირების კოდი.",

  // Tabelle (CSV) & Sicherungsdatei
  "Eingetragen von": "ვინ შეიყვანა",
  "Art": "ტიპი",
  "Beschreibung": "აღწერა",
  "Betrag in GEL": "თანხა ლარში (GEL)",
  "Notiz": "შენიშვნა",
  "Zusammenfassung (alle Jahre, in GEL)": "შეჯამება (ყველა წელი, ლარში)",
  "Die Datei ist keine gültige Sicherung.": "ფაილი არ არის სწორი სარეზერვო ასლი.",
  "Das ist keine Giosie-Sicherung.": "ეს არ არის Giosie-ს სარეზერვო ასლი.",
};
