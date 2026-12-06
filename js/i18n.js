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
  "Tipp: Am iPhone im Teilen-Menü „In Dateien sichern“ wählen. Am Android-Handy landet die Datei im Ordner „Downloads“.":
    "რჩევა: iPhone-ზე გაზიარების მენიუში აირჩიეთ „Save to Files“. Android-ზე ფაილი შეინახება საქაღალდეში „Downloads“ („ჩამოტვირთვები“).",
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
  "Du und dein Partner seht dieselben Einträge, jeder auf seinem Handy (iPhone oder Android). Die Daten liegen in einer gemeinsamen Google-Tabelle.":
    "თქვენ და თქვენი პარტნიორი ხედავთ ერთსა და იმავე ჩანაწერებს, თითოეული საკუთარ ტელეფონზე (iPhone ან Android). მონაცემები ინახება საერთო Google-ის ცხრილში.",
  "Dein Name (steht bei deinen Einträgen)": "თქვენი სახელი (გამოჩნდება თქვენს ჩანაწერებთან)",
  "z. B. Gio": "მაგ. გიო",
  "Name gespeichert.": "სახელი შენახულია.",
  "Wie möchtest du dich verbinden?": "როგორ გსურთ დაკავშირება?",
  "Ich habe einen Code": "მაქვს კოდი",
  "Dein Partner hat dir einen Code oder eine Einladung geschickt.": "პარტნიორმა გამოგიგზავნათ კოდი ან მოწვევა.",
  "Erste Einrichtung (Google-Adresse)": "პირველადი გამართვა (Google-ის მისამართი)",
  "Du hast die Google-Tabelle selbst angelegt. Nur einmal nötig.": "Google-ის ცხრილი თქვენ თავად შექმენით. საჭიროა მხოლოდ ერთხელ.",
  "Den Code bekommst du von deinem Partner, z. B. per WhatsApp. Er beginnt mit GIOSIE1:. Du kannst auch die ganze Nachricht einfügen.":
    "კოდს პარტნიორისგან მიიღებთ, მაგ. WhatsApp-ით. ის იწყება GIOSIE1:-ით. შეგიძლიათ მთელი შეტყობინების ჩასმაც.",
  "Verbindungscode": "დაკავშირების კოდი",
  "Nur für den, der die Google-Tabelle angelegt hat (Anleitung, Abschnitt 4). Hier kommt die Adresse der Web-App hinein, die Google beim Bereitstellen anzeigt – kein Code.":
    "მხოლოდ მისთვის, ვინც Google-ის ცხრილი შექმნა (ინსტრუქცია, ნაწილი 4). აქ ჩაისმება ვებ-აპლიკაციის მისამართი, რომელსაც Google განთავსებისას აჩვენებს – არა კოდი.",
  "Das ist ein Verbindungscode, keine Adresse. Bitte oben „Ich habe einen Code“ wählen und ihn dort einfügen.":
    "ეს დაკავშირების კოდია და არა მისამართი. გთხოვთ, ზემოთ აირჩიოთ „მაქვს კოდი“ და იქ ჩასვათ.",
  "Das ist die Adresse der Web-App, kein Code. Bitte oben „Erste Einrichtung“ wählen und sie dort einfügen.":
    "ეს ვებ-აპლიკაციის მისამართია და არა კოდი. გთხოვთ, ზემოთ აირჩიოთ „პირველადი გამართვა“ და იქ ჩასვათ.",
  "Verbinden": "დაკავშირება",
  "Verbinde …": "უკავშირდება …",
  "Adresse der Web-App (endet auf /exec)": "ვებ-აპლიკაციის მისამართი (ბოლოვდება /exec-ით)",
  "Einrichten und verbinden": "გამართვა და დაკავშირება",
  "Bitte den Verbindungscode einfügen.": "გთხოვთ, ჩასვათ დაკავშირების კოდი.",
  "Bitte die Adresse der Web-App einfügen.": "გთხოვთ, ჩასვათ ვებ-აპლიკაციის მისამართი.",
  "Verbunden! Ab jetzt werden die Einträge abgeglichen.": "დაკავშირებულია! ამიერიდან ჩანაწერები სინქრონიზდება.",
  "Verbunden – Einträge werden automatisch abgeglichen.": "დაკავშირებულია – ჩანაწერები ავტომატურად სინქრონიზდება.",
  "Zuletzt abgeglichen: {t}": "ბოლო სინქრონიზაცია: {t}",
  "Jetzt abgleichen": "ახლავე სინქრონიზაცია",
  "Partner einladen": "პარტნიორის მოწვევა",
  "Schick deinem Partner eine Einladung, z. B. per WhatsApp. Darin stehen der Link zur App, eine kurze Anleitung auf Deutsch und Georgisch und der Verbindungscode.":
    "გაუგზავნეთ პარტნიორს მოწვევა, მაგ. WhatsApp-ით. მასში არის აპის ბმული, მოკლე ინსტრუქცია გერმანულად და ქართულად და დაკავშირების კოდი.",
  "Der Code ist wie ein Passwort: nur an deinen Partner schicken.": "კოდი პაროლივითაა: გაუგზავნეთ მხოლოდ თქვენს პარტნიორს.",
  "Einladung an Partner senden": "მოწვევის გაგზავნა პარტნიორისთვის",
  "Einladung kopiert – jetzt z. B. in WhatsApp einfügen.": "მოწვევა დაკოპირდა – ახლა ჩასვით, მაგ. WhatsApp-ში.",
  "Nur den Verbindungscode anzeigen": "მხოლოდ დაკავშირების კოდის ჩვენება",
  "Code teilen oder kopieren": "კოდის გაზიარება ან კოპირება",
  "Code kopiert.": "კოდი დაკოპირდა.",
  "Text markiert – jetzt kopieren.": "ტექსტი მონიშნულია – ახლა დააკოპირეთ.",

  // Nachrichten an andere (werden immer zweisprachig verschickt)
  "Einladung zu Giosie – unserer gemeinsamen App für Einnahmen und Ausgaben.":
    "მოწვევა Giosie-ში – ჩვენს საერთო აპში შემოსავლებისა და ხარჯებისთვის.",
  "1) Diesen Link in Safari (iPhone) oder Chrome (Android) öffnen:":
    "1) გახსენით ეს ბმული Safari-ში (iPhone) ან Chrome-ში (Android):",
  "Dann als App speichern – iPhone: Teilen → „Zum Home-Bildschirm“. Android: ⋮ → „App installieren“ oder „Zum Startbildschirm hinzufügen“.":
    "შემდეგ შეინახეთ აპად – iPhone: Share (გაზიარება) → „Add to Home Screen“. Android: ⋮ → „Install app“ ან „Add to Home screen“ (აპის დაყენება / მთავარ ეკრანზე დამატება).",
  "2) Giosie über das neue Icon öffnen. Oben rechts ⚙ antippen → „Ich habe einen Code“ → diese ganze Nachricht einfügen → „Verbinden“.":
    "2) გახსენით Giosie ახალი ხატულით. ზედა მარჯვენა კუთხეში დააჭირეთ ⚙ → „მაქვს კოდი“ → ჩასვით მთელი ეს შეტყობინება → „დაკავშირება“.",
  "Sprache oben rechts: DE / ქა": "ენა ზედა მარჯვენა კუთხეში: DE / ქა",

  // App weitergeben
  "App weitergeben": "აპის გაზიარება",
  "Schick den Link zu Giosie, z. B. an Freunde oder Kollegen. Sie bekommen nur die leere App – deine Zahlen werden nicht mitgeschickt.":
    "გაუგზავნეთ Giosie-ს ბმული, მაგ. მეგობრებს ან კოლეგებს. ისინი მიიღებენ მხოლოდ ცარიელ აპს – თქვენი ციფრები არ იგზავნება.",
  "App mit Freunden teilen": "აპის გაზიარება მეგობრებთან",
  "Giosie – Einnahmen und Ausgaben für den Maschinen-Import. Kostenlos, ohne Konto. Den Link in Safari (iPhone) oder Chrome (Android) öffnen und als App speichern:":
    "Giosie – შემოსავლები და ხარჯები დანადგარების იმპორტისთვის. უფასოდ, ანგარიშის გარეშე. გახსენით ბმული Safari-ში (iPhone) ან Chrome-ში (Android) და შეინახეთ აპად:",

  // Updates
  "Updates": "განახლებები",
  "Installierte Version: {v}": "დაყენებული ვერსია: {v}",
  "Nach Updates suchen": "განახლების შემოწმება",
  "Suche nach Updates …": "მიმდინარეობს შემოწმება …",
  "Du hast die neueste Version.": "თქვენ გაქვთ უახლესი ვერსია.",
  "Neue Version {v} ist da.": "ხელმისაწვდომია ახალი ვერსია {v}.",
  "Jetzt aktualisieren": "ახლავე განახლება",
  "Update wird geladen …": "განახლება იტვირთება …",
  "Keine Internetverbindung. Bitte später nochmal versuchen.": "ინტერნეტთან კავშირი არ არის. გთხოვთ, სცადოთ მოგვიანებით.",
  "Deine Einträge bleiben beim Aktualisieren erhalten.": "განახლებისას თქვენი ჩანაწერები შენარჩუნდება.",
  "Nach dem Hochladen bei GitHub dauert es 1–2 Minuten, bis die neue Version gefunden wird. Deine Einträge bleiben beim Aktualisieren erhalten.":
    "GitHub-ზე ატვირთვის შემდეგ ახალი ვერსიის გამოჩენას 1–2 წუთი სჭირდება. განახლებისას თქვენი ჩანაწერები შენარჩუნდება.",

  // Als App speichern
  "Giosie als App speichern": "შეინახეთ Giosie აპად",
  "Dann startest du Giosie wie jede andere App über ein eigenes Symbol – auch ohne Internet.":
    "შემდეგ Giosie-ს გახსნით, როგორც ნებისმიერ სხვა აპს, საკუთარი ხატულით – ინტერნეტის გარეშეც.",
  "Jetzt installieren": "ახლავე დაყენება",
  "Unten in Safari auf Teilen tippen (Quadrat mit Pfeil) → „Zum Home-Bildschirm“ → „Hinzufügen“.":
    "Safari-ში ქვემოთ დააჭირეთ Share-ს (კვადრატი ისრით) → „Add to Home Screen“ → „Add“.",
  "Ausblenden": "დამალვა",
  "Giosie wird installiert …": "Giosie ყენდება …",
  "Link kopiert – jetzt z. B. in WhatsApp einfügen.": "ბმული დაკოპირდა – ახლა ჩასვით, მაგ. WhatsApp-ში.",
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
