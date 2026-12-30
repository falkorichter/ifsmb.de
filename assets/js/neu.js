// "➕ new" forms: one pop-up per resource type, built from the schemas in TYPEN with the building blocks of
// assets/js/formular.js (chip fields with autocomplete, dialog, YAML). Loaded on the first click on a ➕ link
// (_includes/neu-buttons.html). Each link carries data-neu = { typ, label, hinweis, werte } – werte is the connection
// to the current page (author, team, tags, projects …). Without JS the link opens GitHub with the full template.
// The form writes the new file (front matter + Markdown, or plain YAML), shows it live, keeps a draft in
// localStorage and creates it through GitHub's "new file" editor (→ pull request).
// NeuFormular.datei(typ, werte) builds a file without DOM – used by the tests (_scripts/test_formulare.rb).
//
// The ✏️ button (_includes/edit-buttons.html) opens the same form for an existing page: NeuFormular.edit(link)
// loads the unprocessed source from /source/<path> (_plugins/source_files.rb), fills the fields and writes back only
// what was changed – every other line (unknown fields, comments, galleries, formatting) stays byte for byte.
// GitHub's edit page can't be prefilled, so saving copies the file and opens the editor to paste it.
// NeuFormular.editedFile(type, source, changes, path) does the same without DOM (tests).
var NeuFormular = (function () {
  "use strict";
  var F = typeof Formular !== "undefined" ? Formular : require("./formular.js");
  // UI strings (assets/js/i18n.js, keys form.* / github.* in _data/i18n/*.yml) with the German text as fallback.
  // Not yet translated: field labels/hints of the schemas below, photo slots, conflict boxes, most status lines.
  var t = F.t;
  var TYPE_KEYS = { beitrag: "post", termin: "event", projekt: "project", "projekt-vergangen": "past_project", geraet: "device",
    herausforderung: "challenge", team: "team_profile", presse: "press_release", partner: "partner", pressebericht: "press_report" };
  function typeName(typ, schema) { return TYPE_KEYS[typ] ? t("form.types." + TYPE_KEYS[typ], null, schema.titel) : schema.titel; }
  var esc = F.esc;

  // ---------- field factories ----------
  // Field: { typ, name, label, pflicht, platzhalter, hilfe, standard (value or function), folgt(w) (derived value until
  // the field is edited), mehr (under "Weitere Felder"), optionen, quelle, einzeln, liste (datalist from the index),
  // ausgabe(v, w) (value written to the file), intern (not written to the front matter) }.
  // An array of fields is one row.
  function feld(typ, name, label, extra) { return Object.assign({ typ: typ, name: name, label: label }, extra); }
  function text(name, label, x) { return feld("text", name, label, x); }
  function adresse(name, label, x) { return feld("adresse", name, label, Object.assign({ platzhalter: "https://…" }, x)); }
  function datum(name, label, x) { return feld("datum", name, label, x); }
  function zeit(name, label, x) { return feld("zeit", name, label, x); }
  function zahl(name, label, x) { return feld("zahl", name, label, Object.assign({ ausgabe: function (v) { return v === "" ? "" : Number(v); } }, x)); }
  function haken(name, label, x) { return feld("haken", name, label, x); }
  function auswahl(name, label, optionen, x) { return feld("auswahl", name, label, Object.assign({ optionen: optionen, standard: optionen[0][0] }, x)); }
  function chips(name, label, quelle, x) { return feld("chips", name, label, Object.assign({ quelle: quelle }, x)); }
  function titel(platzhalter, x) { return text("title", "Titel", Object.assign({ pflicht: true, platzhalter: platzhalter, klasse: "form-feld-titel" }, x)); }
  function inhalt(platzhalter, x) { return feld("langtext", "text", "Text (Markdown)", Object.assign({ intern: true, markdown: true, zeilen: 10, platzhalter: platzhalter }, x)); }

  // ---------- HTML/Liquid check for the HTML field of overview pages (#154) ----------
  // A small sanity check, not a full parser: Liquid blocks ({% if %} … {% endif %}) and output ({{ … }}) must be closed,
  // HTML elements must be closed in the right order. Elements HTML lets you leave open (p, li, td …) are fine.
  // → German message for the status line, or null.
  var LIQUID_BLOCKS = ["if", "unless", "case", "for", "capture", "comment", "raw", "tablerow"];
  var VOID_ELEMENTS = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i;
  var OPTIONAL_END = /^(p|li|dt|dd|option|optgroup|tr|td|th|thead|tbody|tfoot|colgroup|rb|rt|rp)$/i;
  function lineAt(src, i) { return src.slice(0, i).split("\n").length; }
  function blank(s) { return s.replace(/[^\n]/g, " "); } // same length and line breaks – positions stay right
  function checkHtml(src) {
    src = String(src || "");
    var stack = [], m, re = /\{%-?\s*(end)?(\w+)[\s\S]*?-?%\}/g, skip = null;
    // unclosed {% … %} / {{ … }}
    for (var i = 0; (i = src.indexOf("{%", i)) >= 0; i += 2) if (src.indexOf("%}", i) < 0) return "Liquid-Tag „{%“ in Zeile " + lineAt(src, i) + " wird nicht mit „%}“ geschlossen.";
    for (i = 0; (i = src.indexOf("{{", i)) >= 0; i += 2) {
      var end = src.indexOf("}}", i), next = src.indexOf("{{", i + 2);
      if (end < 0 || (next >= 0 && next < end)) return "Liquid-Ausgabe „{{“ in Zeile " + lineAt(src, i) + " wird nicht mit „}}“ geschlossen.";
    }
    while ((m = re.exec(src))) {
      var name = m[2], isEnd = !!m[1];
      if (skip) { if (isEnd && name === skip) { skip = null; stack.pop(); } continue; }
      if (!isEnd && LIQUID_BLOCKS.indexOf(name) >= 0) {
        stack.push({ name: name, line: lineAt(src, m.index) });
        if (name === "comment" || name === "raw") skip = name;
      } else if (isEnd && LIQUID_BLOCKS.indexOf(name) >= 0) {
        var top = stack.pop();
        if (!top) return "„{% end" + name + " %}“ in Zeile " + lineAt(src, m.index) + " hat keinen Anfang.";
        if (top.name !== name) return "„{% end" + name + " %}“ in Zeile " + lineAt(src, m.index) + " passt nicht – offen ist „{% " + top.name + " %}“ aus Zeile " + top.line + ".";
      }
    }
    if (stack.length) { var last = stack[stack.length - 1]; return "„{% " + last.name + " %}“ aus Zeile " + last.line + " wird nicht mit „{% end" + last.name + " %}“ geschlossen."; }
    // HTML: Liquid, comments and script/style contents blanked out, then the tags in order
    var html = src.replace(/\{%-?\s*comment[\s\S]*?endcomment\s*-?%\}|\{%[\s\S]*?%\}|\{\{[\s\S]*?\}\}|<!--[\s\S]*?-->/g, blank)
      .replace(/(<(script|style)\b[^>]*>)([\s\S]*?)(<\/\2\s*>)/gi, function (all, a, tag, body, b) { return a + blank(body) + b; });
    var tags = [], t = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/g;
    while ((m = t.exec(html))) {
      var tag = m[2].toLowerCase(), line = lineAt(html, m.index);
      if (!m[1]) {
        if (VOID_ELEMENTS.test(tag) || /\/\s*$/.test(m[3])) continue;
        if (OPTIONAL_END.test(tag) && tags.length && tags[tags.length - 1].tag === tag) tags.pop(); // <li>…<li>
        tags.push({ tag: tag, line: line });
        continue;
      }
      if (VOID_ELEMENTS.test(tag)) continue;
      var at = -1;
      for (var k = tags.length - 1; k >= 0; k--) { if (tags[k].tag === tag) { at = k; break; } if (!OPTIONAL_END.test(tags[k].tag)) break; }
      if (at < 0) {
        var openTop = tags[tags.length - 1];
        return "„</" + tag + ">“ in Zeile " + line + " passt nicht" + (openTop ? " – offen ist „<" + openTop.tag + ">“ aus Zeile " + openTop.line : " – dazu gibt es kein „<" + tag + ">“") + ".";
      }
      tags.length = at;
    }
    var left = tags.filter(function (x) { return !OPTIONAL_END.test(x.tag); }).pop(); // the innermost one
    return left ? "„<" + left.tag + ">“ aus Zeile " + left.line + " wird nicht geschlossen." : null;
  }

  // fields that many types share
  var stichworte = function (x) { return chips("tags", "🏷️ Stichworte", "stichworte", Object.assign({ platzhalter: "Stichwort suchen oder neu …" }, x)); };
  // external links with title and kind (links: [{ title, url, category }]) – title and kind are read from the page
  var externeLinks = function () {
    return feld("links", "links", "🌍 Externe Links (mit Titel und Art)", { hilfe: "Adresse einfügen und ➕ – Titel und Art liest das Formular von der Seite, wenn sie es verrät; sonst selbst eintragen. Erscheint unten bei „Verbindungen“ in der passenden Gruppe." });
  };
  // same_as (schema.org sameAs): the same partner, device or person on another instance – for links in both
  // directions (_plugins/same_as.rb, issue #299)
  var gleicheSache = function () {
    return chips("same_as", "🪞 Dieselbe Sache auf einer anderen Instanz", "urls", { mehr: true, platzhalter: "https://… einfügen und Enter",
      hilfe: "Dieselbe Sache auf einer anderen Instanz (z. B. https://35services.ifsmb.de/…) – für Links in beide Richtungen. Nur vollständige https-Adressen, nicht diese Website." });
  };
  var verlinkt = function () { return chips("linked", "🔗 Verknüpft (Termine, Beiträge, Geräte, Seiten …)", "seiten", { platzhalter: "Seite suchen oder /adresse/ …" }); };
  var leute = function (name, label, x) { return chips(name, label, "personen", Object.assign({ platzhalter: "Name aus dem Team …" }, x)); };
  var partner = function (name, label, x) { return chips(name, label, "partner", Object.assign({ platzhalter: "Partner suchen …" }, x)); };
  var projekte = function (name, label, x) { return chips(name, label, "projekte", Object.assign({ platzhalter: "Projekt suchen …" }, x)); };
  var persoenlich = function (hilfe, x) { return haken("personal", "Persönlich", Object.assign({ hilfe: hilfe }, x)); };
  var verschluesselt = function () { return haken("encrypted", "🔒 Inhalt mit Passwort verschlüsseln (Ende-zu-Ende im Browser)"); };
  // only matters for encrypted pages: hides „🔗 Zugangslink“, links with the password don't open the page
  var keinZugangslink = function () {
    return haken("no_access_link", t("crypto.no_access_link", null, "🔗 Keinen Zugangslink erlauben (Passwort nie per URL)"),
      { hilfe: t("crypto.no_access_link_help", null, "nur bei verschlüsselten Seiten: kein Knopf „🔗 Zugangslink“, Links mit Passwort öffnen die Seite nicht") });
  };
  // Site-specific values (title, url, host, contact_name) from _includes/formular-config.html – none are hard-coded here.
  // Without a page (Node tests) there is no config: empty object, callers fall back.
  function siteCfg() { try { return F.cfg().site || {}; } catch (e) { return {}; } }
  function siteHost() { return siteCfg().host || (typeof location !== "undefined" ? location.host : ""); }
  // look of the page: the list of _data/themes.yml ([id, name], via formular-config.html); "" = the site's default.
  // In Node (tests) read _data/themes.yml directly – it only has `- id:` / `name:` lines.
  function themeList() {
    try { var c = F.cfg(); if (c.themes) return c.themes; } catch (e) { /* no page */ }
    if (typeof require === "undefined") return [];
    try {
      var out = [], cur = null;
      require("fs").readFileSync(require("path").join(__dirname, "../../_data/themes.yml"), "utf8").split("\n").forEach(function (l) {
        var id = l.match(/^- id:\s*(\S+)/), name = l.match(/^\s+name:\s*"?(.*?)"?\s*$/);
        if (id) out.push(cur = [id[1], id[1]]); else if (name && cur) cur[1] = name[1];
      });
      return out;
    } catch (e) { return []; }
  }
  var THEMES = [["", "Wie die ganze Website"]].concat(themeList());
  var themeField = function () { return auswahl("theme", "🎨 Theme (Aussehen)", THEMES, { mehr: true, hilfe: "Besucher*innen können unten auf der Seite trotzdem selbst wählen" }); };
  // short link /s/<code>/ (_plugins/short_links.rb); empty = no short link
  var kurzlink = function () { return text("short_link", "🔗 Kurzlink /s/…", { mehr: true, platzhalter: "z. B. ktg – leer = kein Kurzlink", hilfe: "Die Seite ist zusätzlich unter /s/<code>/ erreichbar. Nur Buchstaben, Ziffern, - und _; jeder Code nur einmal." }); };
  // follow-up ("Wiedervorlage", #425): one date to look at the entry again – listed on /wiedervorlage/; when editing an
  // entry that has one, the form asks first: another follow-up or done? (baueWiedervorlageFrage)
  var wiedervorlage = function () {
    return datum("follow_up", "📅 Wiedervorlage", { mehr: true, hilfe: "Ein Datum, an dem du dir das wieder ansehen willst – erscheint auf /wiedervorlage/. Leer = keine Wiedervorlage." });
  };
  // addresses this page had before its file was renamed – they redirect here (_plugins/alte_adressen.rb). A type with this
  // field can be renamed in the ✏️ form (direct.showRename)
  var oldUrls = function () {
    return chips("old_urls", "🔀 Alte Adressen (leiten hierher weiter)", "ownUrls", { mehr: true, platzhalter: "/projects/alter-name/",
      hilfe: "Adressen vor einer Umbenennung – „🔀 Adresse ändern“ trägt sie von selbst ein." });
  };
  var socialBild = function () { return text("social_media_preview_image", "Social-Media-Vorschaubild (1200×630 px)", { mehr: true, platzhalter: "/assets/images/og-….jpg – leer = erstes Bild oder Standard" }); };

  // ---------- values ----------
  function jetzt(stunde) {
    var d = new Date();
    return F.heute() + "T" + (stunde == null ? F.zwei(d.getHours()) + ":" + F.zwei(d.getMinutes()) : F.zwei(stunde) + ":00");
  }
  function lokal(d) { return d.getFullYear() + "-" + F.zwei(d.getMonth() + 1) + "-" + F.zwei(d.getDate()) + "T" + F.zwei(d.getHours()) + ":" + F.zwei(d.getMinutes()); }
  function plusStunden(v, h) { var d = new Date(v); if (!v || isNaN(d)) return ""; d.setHours(d.getHours() + h); return lokal(d); }
  // "2026-11-13T14:05" → "2026-11-13 14:05:00 +0100" (UTC offset of that day)
  function mitZone(v) {
    if (!v) return "";
    var off = -new Date(v).getTimezoneOffset();
    return v.replace("T", " ").slice(0, 16) + ":00 " + (off >= 0 ? "+" : "-") + F.zwei(Math.floor(Math.abs(off) / 60)) + F.zwei(Math.abs(off) % 60);
  }
  function ohneT(v) { return v ? v.replace("T", " ").slice(0, 16) : ""; }
  function tag(v) { return String(v || "").slice(0, 10); }
  // one value as a plain scalar, several as a list (author, location_partner – single-value fields in .pages.yml)
  function einerOderListe(v) { return v && v.length === 1 ? v[0] : v; }
  // free text into a list (owner_name is `list: true` in .pages.yml)
  function alsEintrag(v) { return v ? [v] : ""; }
  // "a, b" / "[a, b]" / '"Name"' / array (prefills from _includes/neu-button.html) → array
  function alsListe(v) {
    if (Array.isArray(v)) return v.map(String);
    return String(v == null ? "" : v).replace(/^\s*\[|\]\s*$/g, "").split(",")
      .map(function (s) { return s.trim().replace(/^["']|["']$/g, ""); }).filter(Boolean);
  }

  // ---------- schemas ----------
  var STATUS_PROJEKT = [["aktuell", "🛠️ Aktuell"], ["idee", "💡 Idee"], ["anfrage", "📨 Anfrage"], ["abgeschlossen", "✅ Abgeschlossen (Archiv)"]];
  function projektFelder() {
    return [
      titel("Name des Projekts"),
      text("summary", "Kurzbeschreibung (Projektkarte)", { platzhalter: "Ein bis zwei Sätze, worum es geht" }),
      [auswahl("status", "Status", STATUS_PROJEKT), datum("start", "Start", { pflicht: true, standard: F.heute, hilfe: "wird zum Sortieren genutzt" }),
        text("period", "Zeitraum", { platzhalter: "z. B. Herbst 2026", folgt: function (w) { return w.status === "abgeschlossen" || !w.start ? "" : "seit " + w.start.slice(0, 4); } })],
      [text("location", "Ort", { platzhalter: "z. B. Kurt-Tucholsky-Grundschule, Moabit – keine Wohnadressen" }),
        text("event_tag", "Eigenes Stichwort (event_tag)", { folgt: function (w) { return F.slugify(w.title); }, hilfe: "Beiträge und Termine mit diesem Stichwort erscheinen auf der Projektseite – nie ein allgemeines wie 35services" })],
      leute("team", "👥 Beteiligte"),
      partner("partners", "🤝 Partner"),
      projekte("part_of", "🧩 Teil von", { hilfe: "Nur für Teilprojekte – erscheinen dann nicht in den Übersichten" }),
      projekte("related", "↔️ Verwandte Projekte", { mehr: true }),
      verlinkt(),
        externeLinks(),
      // New projects default to private (personal: true); institute projects untick it.
      persoenlich("Privates Projekt aus dem Team: nur im Teamprofil, nicht in den Listen des Instituts – neue Projekte sind standardmäßig privat", { standard: true }),
      verschluesselt(),
      keinZugangslink(),
      inhalt("Ziel, Stand, was gebraucht wird …"),
      text("image", "Titelbild", { mehr: true, platzhalter: "/assets/images/projekte/<name>/01.jpg – ohne Metadaten" }),
      socialBild(),
      kurzlink(),
      oldUrls(),
      wiedervorlage(),
      themeField()
    ];
  }
  var TYPEN = {
    beitrag: {
      titel: "Beitrag", ordner: "_posts",
      datei: function (w) { return tag(w.date) + "-" + F.slugify(w.title, "titel-des-beitrags") + ".md"; },
      felder: [
        titel("Titel des Beitrags"),
        [zeit("date", "Datum & Uhrzeit", { pflicht: true, standard: function () { return jetzt(); }, ausgabe: mitZone }),
          persoenlich("Persönliches Update: nicht unter Neuigkeiten, sondern im Teamprofil")],
        leute("author", "✍️ Autor*in", { pflicht: true, standard: ["falko-richter"], ausgabe: einerOderListe }),
        stichworte({ hilfe: "Das event_tag eines Projekts zeigt den Beitrag auf der Projektseite" }),
        verlinkt(),
        externeLinks(),
        verschluesselt(),
        keinZugangslink(),
        inhalt("Text in Markdown. Fotos als Galerie: ![Was zu sehen ist](/assets/images/news/<dateiname>/01.jpg) und darunter {: .gallery}"),
        adresse("original_url", "Original-Adresse", { mehr: true, hilfe: "nur bei übernommenen Beiträgen" }),
        text("original_site", "Original-Website", { mehr: true, platzhalter: "z. B. 35services.de" }),
        socialBild(),
        kurzlink(),
        oldUrls(),
        wiedervorlage(),
        themeField()
      ]
    },
    termin: {
      titel: "Termin", ordner: "_events",
      datei: function (w) { return tag(w.start) + "-" + F.slugify(w.title, "name-des-termins") + ".md"; },
      felder: [
        titel("Name des Termins"),
        [zeit("start", "Beginn", { pflicht: true, standard: function () { return jetzt(16); }, ausgabe: ohneT }),
          zeit("end", "Ende", { folgt: function (w) { return plusStunden(w.start, 2); }, ausgabe: ohneT }),
          haken("all_day", "Ganztägig")],
        [text("location", "Ort", { platzhalter: "Ort, Straße (keine Wohnadressen)" }), adresse("location_url", "Link zum Ort")],
        text("summary", "Kurzbeschreibung (Terminliste & iCal)"),
        leute("team", "👥 Dabei", { hilfe: "nur wer wirklich da ist/war" }),
        projekte("projects", "🔧 Projekte"),
        stichworte(),
        partner("partners", "🤝 Partner"),
        verlinkt(),
        externeLinks(),
        [persoenlich("Privater Termin aus dem Team (braucht „Dabei“): nur im Teamprofil"),
          haken("project_only", "Nur auf der Projektseite", { hilfe: "interner Termin: vorher nicht im Kalender, danach normal" })],
        verschluesselt(),
        keinZugangslink(),
        inhalt("Was passiert, wer kann kommen, was mitbringen …"),
        text("date_label", "Text statt Datum", { mehr: true, platzhalter: "z. B. „Januar 2027 – genauer Termin folgt“" }),
        socialBild(),
        kurzlink(),
        wiedervorlage(),
        themeField()
      ]
    },
    projekt: {
      titel: "Projekt", ordner: "_projects",
      datei: function (w) { return F.slugify(w.title, "name-des-projekts") + ".md"; },
      felder: projektFelder()
    },
    "projekt-vergangen": {
      titel: "Vergangenes Projekt", ordner: "_projects",
      datei: function (w) { return F.slugify(w.title, "name-des-projekts") + ".md"; },
      felder: projektFelder(),
      standard: {
        status: "abgeschlossen", start: "",
        text: "**Worum ging es?**\n\nFür wen war das Projekt, was war das Ziel?\n\n**Was wir gemacht haben:**\n\n- Erster Schritt\n- Zweiter Schritt\n\n**Was daraus geworden ist:**\n\nErgebnis, was wir gelernt haben, wie es weitergeht."
      }
    },
    geraet: {
      titel: "Gerät", ordner: "_equipment",
      datei: function (w) { return F.slugify(w.title, "hersteller-modell") + ".md"; },
      felder: [
        titel("Hersteller Modell"),
        [text("category", "Kategorie", { liste: "kategorien", platzhalter: "z. B. 3D-Drucker" }),
          auswahl("status", "Status", [["", "Im Einsatz"], ["in-aussicht", "🔭 In Aussicht"], ["im-test", "🧪 Im Test"], ["in-reparatur", "🔧 In Reparatur"]])],
        text("summary", "Kurzbeschreibung", { platzhalter: "Was das Gerät kann und wofür wir es nutzen" }),
        leute("owner_team", "🔑 Gehört (Team)"),
        partner("owner_partner", "🔑 Gehört (Partner)"),
        text("owner_name", "🔑 Gehört (andere)", { platzhalter: "freier Name", ausgabe: alsEintrag }),
        [text("location", "Standort", { platzhalter: "z. B. KTG, Raum 101" }),
          partner("location_partner", "📍 Steht bei Partner", { einzeln: true, ausgabe: einerOderListe })],
        stichworte({ hilfe: "Gerät, Gerätetyp, Besitzer*in, z. B. bambu-lab-a1-mini, 3d-drucker" }),
        verlinkt(),
        externeLinks(),
        verschluesselt(),
        keinZugangslink(),
        inhalt("Was das Gerät kann, Erfahrungen, Tipps …"),
        text("image", "Foto", { mehr: true, platzhalter: "eigenes Foto ohne Metadaten – keine Hersteller- oder Shopfotos" }),
        text("image_alt", "Beschreibung des Fotos", { mehr: true }),
        haken("image_is_illustration", "Foto ist eine eigene SVG-Illustration", { mehr: true }),
        gleicheSache(),
        socialBild(),
        kurzlink(),
        oldUrls(),
        wiedervorlage(),
        themeField()
      ],
      pruefe: function (w) {
        if (!(w.owner_team || []).length && !(w.owner_partner || []).length && !w.owner_name) return "Wem gehört das Gerät? Bitte mindestens eine Besitzer*in eintragen – das Institut besitzt selbst nichts.";
      }
    },
    herausforderung: {
      titel: "Herausforderung", ordner: "_challenges",
      datei: function (w) { return F.slugify(w.title, "kurzer-name") + ".md"; },
      felder: [
        titel("Was ist die Herausforderung? (kurz, gern als Frage)"),
        text("summary", "Kurz (ein Satz für die Karte)"),
        [auswahl("kind", "Art", [["frage", "❓ Frage"], ["aufgabe", "📋 Aufgabe"], ["problem", "⚠️ Problem"]]),
          auswahl("status", "Status", [["offen", "Offen"], ["in-arbeit", "In Arbeit"], ["geloest", "Gelöst"]]),
          datum("since", "Seit", { standard: F.heute })],
        [haken("important", "Wichtig", { hilfe: "allein 📌 einplanen, mit dringend 🔥 sofort" }),
          haken("urgent", "Dringend", { hilfe: "allein 🤝 abgeben, keins von beiden 💤 später" })],
        leute("team", "👥 Zuständig"),
        projekte("projects", "🔧 Projekte"),
        stichworte(),
        verlinkt(),
        externeLinks(),
        persoenlich("Aus einem privaten Projekt im Team"),
        verschluesselt(),
        keinZugangslink(),
        inhalt("Was ist das Problem, was wurde schon probiert, was wird gebraucht?"),
        datum("solved_on", "Gelöst am", { mehr: true }),
        feld("langtext", "solution", "Lösung (Markdown)", { mehr: true, markdown: true, zeilen: 4 }),
        socialBild(),
        kurzlink(),
        oldUrls(),
        wiedervorlage(),
        themeField()
      ]
    },
    team: {
      titel: "Teamprofil", ordner: "_team",
      datei: function (w) { return F.slugify(w.title, "vorname-nachname") + ".md"; },
      felder: [
        text("title", "Name", { pflicht: true, platzhalter: "Vorname Nachname", klasse: "form-feld-titel", hilfe: "Der Dateiname wird das Team-Kürzel für team, author, owner_team" }),
        [text("role", "Rolle", { platzhalter: "z. B. hilft in der KTG-AG" }), zahl("order", "Reihenfolge", { standard: "50", hilfe: "kleiner = weiter vorne" })],
        verlinkt(),
        externeLinks(),
        haken("not_in_team", "Nicht auf /team/ auflisten (nur eigene Seite zum Verlinken)"),
        verschluesselt(),
        keinZugangslink(),
        inhalt("Was die Person macht und womit sie im Makespace hilft – keine Wohnadresse, keine privaten E-Mail-Adressen"),
        text("photo", "Foto", { mehr: true, platzhalter: "/assets/images/team/<kürzel>-480w.jpg – nur mit Erlaubnis" }),
        text("photo_credit", "Bildnachweis", { mehr: true, hilfe: "Pflicht bei Fremdfotos (Presse, Agentur)" }),
        gleicheSache(),
        socialBild(),
        kurzlink(),
        wiedervorlage(),
        themeField()
      ]
    },
    presse: {
      titel: "Pressemitteilung", ordner: "_press",
      datei: function (w) { return tag(w.date) + "-" + F.slugify(w.title, "titel-der-mitteilung") + ".md"; },
      felder: [
        titel("Überschrift der Pressemitteilung"),
        [text("subtitle", "Unterzeile"), datum("date", "Datum", { pflicht: true, standard: F.heute })],
        stichworte(),
        verlinkt(),
        externeLinks(),
        verschluesselt(),
        keinZugangslink(),
        inhalt("**Berlin, Datum** – Erster Absatz mit dem Wichtigsten: wer, was, wann, wo, warum."),
        text("contact_name", "Pressekontakt", { mehr: true, hilfe: "leer = Pressekontakt aus _data/press.yml" }),
        socialBild(),
        kurzlink(),
        wiedervorlage(),
        themeField()
      ]
    },
    partner: {
      titel: "Partner", ordner: "_data/partner", format: "yaml",
      datei: function (w) { return F.slugify(w.name, "name-des-partners") + ".yml"; },
      felder: [
        text("name", "Name", { pflicht: true, klasse: "form-feld-titel", hilfe: "genau so, wie andere Seiten ihn unter partners: nennen" }),
        adresse("url", "Website", { pflicht: true }),
        text("description", "Beschreibung", { platzhalter: "Wer der Partner ist und wie wir zusammenarbeiten" }),
        adresse("instagram", "Instagram", { mehr: true }),
        text("logo", "Logo", { logo: true, platzhalter: "/assets/images/partner/<name>.png" }),
        haken("logo_dark", "Logo hat helle Elemente (dunkler Hintergrund)"),
        text("page", "Eigene Partnerseite", { mehr: true, platzhalter: "/partners/<name>/", hilfe: "Nur unsere eigene Unterseite (partners/<name>/index.md) – die Website des Partners gehört oben in „Website“." }),
        gleicheSache(),
        wiedervorlage()
      ]
    },
    // Pages outside the collections, edit only (_plugins/source_files.rb sets page.edit_form, #154).
    // Markdown pages (partners/<name>/index.md, angebot/, spenden/ …): title, lead, links, text.
    seite: {
      titel: "Seite", ordner: "",
      datei: function (w) { return F.slugify(w.title, "name-der-seite") + ".md"; },
      felder: [
        titel("Titel der Seite"),
        text("lead", "Unterzeile", { platzhalter: "Ein Satz unter dem Titel" }),
        verlinkt(),
        externeLinks(),
        verschluesselt(),
        keinZugangslink(),
        inhalt("Text der Seite in Markdown"),
        socialBild(),
        kurzlink(),
        wiedervorlage(),
        themeField()
      ]
    },
    // HTML overview pages (team/, partner/, projekte/ …): only the front matter – the HTML with its lists stays as it
    // is and is not shown in the form.
    uebersicht: {
      titel: "Übersichtsseite", ordner: "",
      datei: function (w) { return F.slugify(w.title, "name-der-seite") + ".html"; },
      felder: [
        titel("Titel der Seite"),
        text("lead", "Unterzeile", { platzhalter: "Ein Satz unter dem Titel" }),
        feld("langtext", "text", "🧑‍💻 HTML der Seite", { intern: true, mehr: true, code: true, zeilen: 18, klasse: "form-field-code",
          hilfe: "Für Mutige: Listen und Karten entstehen aus Liquid ({% for %} …). Vor dem Speichern wird geprüft, ob alle HTML-Tags und Liquid-Blöcke geschlossen sind." }),
        socialBild(),
        kurzlink(),
        wiedervorlage(),
        themeField()
      ],
      // only check the HTML when it was changed – a title change must never be blocked by the checker
      pruefe: function (w) { return aktiv && aktiv.edit && w.text === aktiv.edit.w0.text ? null : checkHtml(w.text); }
    },
    pressebericht: {
      titel: "Wir in der Presse", ordner: "_data/press_report", format: "yaml",
      datei: function (w) { return (w.date ? w.date + "-" : "") + F.slugify(w.medium, "medium") + ".yml"; },
      felder: [
        text("title", "Überschrift des Berichts", { pflicht: true, klasse: "form-feld-titel" }),
        [text("medium", "Medium", { pflicht: true, platzhalter: "Zeitung, Website oder Kanal" }), datum("date", "Erschienen am", { standard: F.heute })],
        adresse("url", "Link zum Bericht", { pflicht: true, hilfe: "ohne Tracking-Parameter (?si=, utm_ …)" }),
        chips("occasion", "🔗 Anlass (eigene Seite)", "seiten", { einzeln: true, ausgabe: einerOderListe, platzhalter: "Termin oder Beitrag suchen …" }),
        text("note", "Hinweis", { platzhalter: "erscheint in Klammern hinter dem Eintrag" }),
        wiedervorlage()
      ]
    }
  };

  // ---------- state ----------
  var STORE = "ifsmb-neu:";
  var EDIT_HASH = /^#(bearbeiten|edit)$/; // <page>#bearbeiten opens the edit form directly (_includes/edit-buttons.html)
  var d = null, form, links, mehrBox, vorschau, socialBox, socialImg, socialTitel, socialBeschr, dateiInput, ordnerEl, status, hinweisEl, vorlageLink;
  var aktiv = null; // { typ, schema, w (values), beruehrt (edited by hand), schluessel, gesendet, felder, edit, path }
  var stepsEl, discardBtn, submitBtn, githubBtn, fotosBtn, fotosEl, filesBtn, filesEl, recycleBox, renameEl;

  function alleFelder(schema) {
    return schema.felder.reduce(function (a, z) { return a.concat(z); }, []).concat([{ name: "datei", intern: true, folgt: schema.datei }]);
  }
  // Values of a new form: field defaults, then the type's defaults, then the prefill from the page (vorgabe).
  function anfangswerte(schema, vorgabe) {
    var felder = alleFelder(schema), w = {};
    felder.forEach(function (f) {
      var s = typeof f.standard === "function" ? f.standard() : f.standard;
      w[f.name] = f.typ === "chips" ? alsListe(s) : f.typ === "links" ? [] : f.typ === "haken" ? !!s : s == null ? "" : String(s);
    });
    Object.assign(w, schema.standard);
    Object.keys(vorgabe || {}).forEach(function (k) {
      var v = vorgabe[k], f = felder.filter(function (x) { return x.name === k; })[0];
      if (!f || v == null || v === "" || f.typ === "links") return;
      w[k] = f.typ === "chips" ? alsListe(v) : f.typ === "haken" ? v === true || v === "true" : String(v);
    });
    return w;
  }
  // Derived fields (file name, event_tag, end …) follow the others until edited by hand. Returns the changed names.
  function folgeWerte(felder, w, beruehrt) {
    return felder.filter(function (f) {
      if (!f.folgt || beruehrt[f.name]) return false;
      var v = f.folgt(w);
      if (v === w[f.name]) return false;
      w[f.name] = v;
      return true;
    }).map(function (f) { return f.name; });
  }
  function speichereEntwurf() {
    // encrypted text added or removed: photos are only kept for pages without (direct.savePhotos)
    if (aktiv.photosFor !== undefined && aktiv.photosFor !== !!aktiv.w.encrypted) direct.savePhotos(aktiv);
    try {
      var wDraft = aktiv.w, c = aktiv.crypto;
      if (c && hasCrypto(aktiv)) {
        // never the secret plain text: only its encrypted block, inside the public text like in the file. Without a
        // password there is no block yet – then the draft only has the public text.
        var block = aktiv.w.encrypted ? c.encryptedBlock || c.initialEncryptedBlock || "" : "";
        wDraft = Object.assign({}, aktiv.w, { encrypted: !!block, text: c.unreadable ? block : block ? composeBody(c.parts, aktiv.w.text, block) : publicText(aktiv) });
        delete wDraft.secret;
      }
      localStorage.setItem(aktiv.schluessel, JSON.stringify({ w: wDraft, beruehrt: aktiv.beruehrt, source: aktiv.edit && aktiv.edit.source, pr: aktiv.prBase || null, rename: aktiv.rename || null, savedAt: Date.now() }));
    } catch (e) { /* storage blocked */ }
  }
  function ladeEntwurf() {
    try { return JSON.parse(localStorage.getItem(aktiv.schluessel) || "null"); } catch (e) { return null; }
  }
  function draftValues(loaded, w) { return Object.assign(JSON.parse(JSON.stringify(loaded.w0)), w); }
  function loescheEntwurf() {
    try { localStorage.removeItem(aktiv.schluessel); } catch (e) { /* storage blocked */ }
    if (window.PhotoDrafts) window.PhotoDrafts.remove(aktiv.schluessel);
  }

  // ---------- client-side encryption in the form (assets/js/crypto-page.js) ----------
  function withCrypto() {
    if (typeof window !== "undefined" && window.CryptoPage) return Promise.resolve(window.CryptoPage);
    if (typeof window !== "undefined" && window.ladeSkripte) {
      return window.ladeSkripte(["crypto-page.js"]).then(function () { return window.CryptoPage; });
    }
    if (typeof require === "function") return Promise.resolve(require("./crypto-page.js"));
    return Promise.reject(new Error("CryptoPage nicht verfügbar."));
  }
  function parseEncryptedBlock(text) {
    var m = String(text || "").trim().match(/^<script\s+type=["']application\/json["']\s+class=["']encrypted-data["']\s*>\s*([\s\S]*?)\s*<\/script>$/i);
    if (!m) return null;
    try {
      var p = JSON.parse(m[1]);
      return p && p.kdf && p.kdf.salt && p.iv && p.data ? p : null;
    } catch (e) { return null; }
  }
  // ---------- public and encrypted text side by side ----------
  // The body is <public text> <script class="encrypted-data">…</script> <public text> (_includes/encrypted.html). In a file
  // (w0, drafts) "text" is this whole body. In the open form it is taken apart (initCryptoState): w.text is the public
  // text, w.secret the text inside the block. Public text below the block (hand-written files) is shown at the end of the
  // public text; it stays below the block until the public text is edited.
  // There is no checkbox: a page is encrypted (w.encrypted) as long as there is secret text, see syncEncrypted.
  var ENCRYPTED_RE = /<script\s+type=["']application\/json["']\s+class=["']encrypted-data["']\s*>[\s\S]*?<\/script>/i;
  var ENCRYPTED_MARK = /class=["']encrypted-data["']/gi;
  var BODY_FIELDS = ["text", "secret"];
  function extraBodyFields() {
    return [feld("langtext", "secret", t("crypto.secret_label", null, "Verschlüsselter Text (Markdown)"), { markdown: true, zeilen: 6,
      platzhalter: t("crypto.secret_placeholder", null, "Nur mit Passwort lesbar – mitsamt den Fotos und Dateien, die hier stehen") })];
  }
  function trimText(s) { return String(s || "").replace(/^(?:[ \t]*\n)+/, "").replace(/\s+$/, ""); }
  // text around the one encrypted block → { before, block, after (exact), text (all public text, for the field) };
  // null without a block or with several
  function splitBody(text) {
    text = String(text || "");
    var m = text.match(ENCRYPTED_RE);
    if (!m || (text.match(ENCRYPTED_MARK) || []).length !== 1) return null;
    var before = text.slice(0, m.index), after = text.slice(m.index + m[0].length);
    return { before: before, block: m[0], after: after, text: [before, after].map(trimText).filter(Boolean).join("\n\n") };
  }
  // the same for the values of a file, plus the block's payload – null if the form can't safely take the body apart
  function encryptedParts(w0) {
    var parts = w0.encrypted === true || parseEncryptedBlock(w0.text) ? splitBody(w0.text) : null;
    if (parts) parts.payload = parseEncryptedBlock(parts.block);
    return parts && parts.payload ? parts : null;
  }
  // Fallback: an encrypted page with several blocks or one we can't read. Its body stays locked and is saved byte for byte.
  function hasUnreadableBody(w0) {
    return w0.encrypted === true && /class=["']encrypted-data["']/i.test(w0.text) && !encryptedParts(w0);
  }
  // Body from the public text and the encrypted block. Public text that was not changed keeps its exact bytes (and place).
  function composeBody(parts, text, block) {
    var v = trimText(text);
    if (parts && v === parts.text) return parts.before + block + parts.after;
    return (v ? v + "\n\n" : "") + block + "\n";
  }
  // everything people without the password will read
  function publicText(state) {
    return state.w.text || "";
  }
  function linksTo(text, url) {
    return new RegExp("\\]\\(\\s*<?" + url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?=[\\s)>#?])").test(String(text || ""));
  }
  function hasCrypto(state) { return state.felder.some(function (f) { return f.name === "encrypted"; }); }
  function isLocked(state) { var c = state.crypto; return !!(c && c.wasEncrypted && !c.unlocked); }
  // the form has both editors (not for types without encryption, nor for a body it can't take apart)
  function hasBothEditors(state) { return !!(state.crypto && !state.crypto.unreadable && hasCrypto(state)); }
  function syncEncrypted(state) {
    if (state.crypto && hasCrypto(state)) state.w.encrypted = state.crypto.unreadable || isLocked(state) || !!trimText(state.w.secret);
  }
  // state.w comes from the file or a draft (text = the whole body) and is taken apart here
  function initCryptoState(state, isEdit) {
    var w0 = isEdit && state.edit ? state.edit.w0 : null, on = hasCrypto(state);
    var parts = on && w0 ? encryptedParts(w0) : null, unreadable = !!(on && w0 && hasUnreadableBody(w0));
    var now = on && !unreadable ? encryptedParts(state.w) : null;
    // a page that is only encrypted in this form so far, reopened from the draft: the draft has the block, not the text
    var drafted = parts ? null : now, source = parts || drafted;
    var payload = source ? source.payload : null, block = unreadable ? w0.text : source ? source.block : null;
    state.crypto = {
      wasEncrypted: !!source || unreadable,
      unlocked: !source && !unreadable,
      unreadable: unreadable,
      drafted: !!drafted,
      moved: false, // public text of a published page was moved into the encrypted part
      parts: parts || null,
      initialPayload: payload,
      attachments: (payload && payload.attachments) || [], // complete once unlocked (some names are encrypted)
      initialEncryptedBlock: block,
      initialPlaintext: null,
      initialPassword: "",
      password: "",
      encryptedBlock: block,
      encryptedForText: null,
      encryptedForPw: null,
      encryptedForAtts: null,
      lastKey: null,
      lastPayload: payload,
      migratedPublicImages: [],
      onUnlock: null,
      promise: null,
      error: ""
    };
    if (on) {
      state.w.secret = "";
      // (an encrypted page whose draft has no block any more: the encrypted part is back, with the public text of the page)
      if (now || parts) state.w.text = (now || parts).text;
      else if (unreadable) state.w.text = "";
      syncEncrypted(state);
      // which editors are open: the encrypted one only where there is something in it, the public one unless all is encrypted
      if (!state.open) state.open = { text: !(state.w.encrypted && !publicText(state)), secret: false };
      if (state.w.encrypted) state.open.secret = true;
    }
    // title images already moved into the encrypted text (migratePublicImagesToEncrypted) before the draft was saved
    if (drafted && w0) ["image", "photo", "logo"].forEach(function (n) {
      if (/^\/assets\/images\//.test(w0[n] || "") && !state.w[n]) state.crypto.migratedPublicImages.push(w0[n]);
    });
  }
  // the same encrypted block again (discard, new base with the same block): no need to ask for the password twice
  function keepUnlocked(state, prev) {
    var c = state.crypto;
    if (!prev || !prev.unlocked || !prev.wasEncrypted || prev.initialEncryptedBlock !== c.initialEncryptedBlock) return false;
    ["unlocked", "initialPassword", "initialPlaintext", "attachments", "lastKey", "lastPayload", "migratedPublicImages"].forEach(function (k) { c[k] = prev[k]; });
    c.password = c.initialPassword;
    c.lastPayload = c.initialPayload;
    state.w.secret = c.initialPlaintext;
    return true;
  }
  function mimeForPath(p) {
    if (/\.png$/i.test(p)) return "image/png";
    if (/\.webp$/i.test(p)) return "image/webp";
    if (/\.gif$/i.test(p)) return "image/gif";
    if (/\.svg$/i.test(p)) return "image/svg+xml";
    if (/\.pdf$/i.test(p)) return "application/pdf";
    if (/\.3mf$/i.test(p)) return "model/3mf";
    if (/\.stl$/i.test(p)) return "model/stl";
    if (/\.gcode$/i.test(p)) return "application/octet-stream";
    if (/\.(mp4|m4v)$/i.test(p)) return "video/mp4";
    if (/\.webm$/i.test(p)) return "video/webm";
    if (/\.mp3$/i.test(p)) return "audio/mpeg";
    if (/\.m4a$/i.test(p)) return "audio/mp4";
    return /\.jpe?g$/i.test(p) ? "image/jpeg" : "application/octet-stream";
  }
  // Where an encrypted file is stored. The name of the file could tell what is inside, so it gets a random one (the real
  // one is in the encrypted list, crypto-page.js); photos called NN.jpg keep theirs – it says nothing and nextNumber counts on it.
  var NUMBERED_PHOTO = /\/\d+\.jpe?g$/i;
  function blobFor(state, url) {
    if (NUMBERED_PHOTO.test(url)) return url + ".blob";
    var known = state.blobNames = state.blobNames || {};
    if (!known[url]) known[url] = url.replace(/[^\/]*$/, "") + neueUuid().replace(/-/g, "").slice(0, 16) + ".blob";
    return known[url];
  }
  function setAttachments(state, list) {
    state.crypto.attachments = list || [];
    state.blobNames = state.blobNames || {};
    state.crypto.attachments.forEach(function (a) { if (a.name && a.blob) state.blobNames[a.name] = a.blob; });
  }
  // Links and embeds in a text that point to an encrypted file: by its address, or (hand-written) just by its file name
  function targetsOf(text, name) {
    var re = /\]\(([^)\s]+)\)/g, m, out = [], file = name.split("/").pop();
    while ((m = re.exec(String(text || "")))) {
      if ((m[1] === name || m[1].replace(/^\.\//, "") === file) && out.indexOf(m[1]) < 0) out.push(m[1]);
    }
    return out;
  }
  // The encrypted files of an unlocked page, for the list under the form (same shape as direct.existingFiles).
  // used: false → deleted with the pull request. A file no text pointed to in the first place is never deleted by itself,
  // only with ✕ (state.dropped).
  function encryptedFiles(state) {
    var c = state && state.crypto;
    if (!c || aktiv !== state || !c.wasEncrypted || !c.unlocked || !c.initialPayload) return [];
    var slug = direct.folder().replace(/\/$/, "").split("/").pop();
    var own = [direct.folder(), direct.fileFolder(), "assets/attachments/" + slug + "/"];
    return c.attachments.filter(function (a) { return a.name; }).map(function (a) {
      var blob = String(a.blob || a.name + ".blob"), before = targetsOf(c.initialPlaintext, a.name);
      var line = before.length ? c.initialPlaintext.split("\n").filter(function (l) { return l.indexOf("](" + before[0] + ")") >= 0; })[0] : "";
      if (line && withoutFile(line, before[0]).trim()) line = (line.match(new RegExp("!?\\[[^\\]]*\\]\\(" + before[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\)")) || [""])[0];
      return { url: a.name, name: a.name.split("/").pop(), kind: /\.(jpe?g|png|webp|gif)$/i.test(a.name) ? "photo" : "file", encrypted: true, blob: blob,
        own: own.some(function (dir) { return dir && blob.indexOf("/" + dir) === 0; }), linked: before.length > 0, line: line.trim(),
        used: targetsOf(publicText(state) + "\n" + (state.w.secret || ""), a.name).length > 0 || (!before.length && !(state.dropped || {})[a.name]) };
    });
  }
  function droppedNames(state) {
    return encryptedFiles(state).filter(function (f) { return f.own && !f.used; }).map(function (f) { return f.url; });
  }
  // Collects local images (/assets/images/...) referenced in the secret text (plus used photos in state.photos)
  // that need to be listed as .blob attachments in the encrypted payload. What the public text shows or links to is
  // public anyway and stays a normal file.
  function collectEncryptedAttachments(state) {
    if (!state || !state.w || !state.w.encrypted) return [];
    var initialAtts = state.crypto ? state.crypto.attachments : [];
    var alreadyInInitial = {};
    initialAtts.forEach(function (a) { if (a && a.name) alreadyInInitial[a.name] = true; });
    var found = [], seen = {}, pub = publicText(state);
    // files without a viewer (G-code) are plain links – only those of this page: a link to a file elsewhere stays a link
    function ownFile(url) {
      return (state.files || []).some(function (f) { return direct.fileUrl(f) === url; }) || (aktiv === state && url.indexOf("/" + direct.fileFolder()) === 0);
    }
    function addPath(url) {
      if (!url || seen[url] || alreadyInInitial[url] || linksTo(pub, url)) return;
      seen[url] = true;
      found.push({ name: url, blob: blobFor(state, url), mime: mimeForPath(url), hidden: !NUMBERED_PHOTO.test(url) });
    }
    // photos and 📎 attachments (/assets/dateien/: 3D models, audio, video, G-code)
    var md = String(state.w.secret || ""), re = /(!?)\[[^\]]*\]\((\/assets\/(?:images\/[^\s)"'\]]+\.(?:jpe?g|png|webp|gif)|dateien\/[^\s)"'\]]+))\)/gi, m;
    while ((m = re.exec(md))) if (m[1] || ownFile(m[2])) addPath(m[2]);
    (state.photos || []).forEach(function (p) {
      var u = "/" + p.folder + p.name;
      if (md.indexOf("](" + u + ")") >= 0) addPath(u);
    });
    return found;
  }
  // When everything on a page is encrypted, public front-matter image fields (image, photo, logo)
  // would leak unencrypted photos in the public front matter. Move any local image into the
  // encrypted Markdown gallery and clear those public front-matter image fields.
  // social_media_preview_image (-social.jpg) is intentionally kept unencrypted (with a warning in the UI)
  // so social media / messenger link previews still work.
  function migratePublicImagesToEncrypted(state) {
    if (!state || !state.w || !state.w.encrypted || !state.crypto) return;
    if (state.crypto.wasEncrypted && !state.crypto.unlocked) return;
    if (trimText(publicText(state))) return; // a page with public text shows its title image on purpose
    var t = String(state.w.secret || "").replace(/\s+$/, "");
    function ensureInGallery(imgUrl, altText) {
      if (!imgUrl || !/^\/assets\/images\//.test(imgUrl) || /\/og-preview\.jpg$/.test(imgUrl) || /-social\.jpg$/i.test(imgUrl)) return;
      if (t.indexOf("](" + imgUrl + ")") >= 0) return;
      var line = "![" + String(altText || state.w.title || "Bild").replace(/[\[\]]/g, "") + "](" + imgUrl + ")";
      t = /\n\{: \.gallery[^}]*\}$/.test(t) && /\)\n\{: \.gallery[^}]*\}$/.test(t)
        ? t.replace(/\n(\{: \.gallery[^}]*\})$/, "\n" + line + "\n$1")
        : t + (t ? "\n\n" : "") + line + "\n{: .gallery}";
    }
    (state.photos || []).forEach(function (p) {
      var u = "/" + p.folder + p.name;
      if (state.w.image === u || state.w.photo === u || state.w.logo === u) {
        ensureInGallery(u, p.alt);
      }
    });
    ["image", "photo", "logo"].forEach(function (field) {
      var val = state.w[field];
      if (!val) return;
      if (field === "image") ensureInGallery(val, state.w.image_alt || state.w.title);
      if (/^\/assets\/images\//.test(val) && state.crypto.migratedPublicImages.indexOf(val) < 0) {
        state.crypto.migratedPublicImages.push(val);
      }
      state.w[field] = "";
      var inp = form && form.elements[field];
      if (inp) inp.value = "";
    });
    if ("image_alt" in state.w && state.w.image_alt) {
      state.w.image_alt = "";
      var altInp = form && form.elements.image_alt;
      if (altInp) altInp.value = "";
    }
    var newMd = t ? t + "\n" : "";
    if (newMd.replace(/\s+$/, "") !== String(state.w.secret || "").replace(/\s+$/, "")) state.w.secret = newMd.replace(/\s+$/, "");
  }
  // the body as it is saved: the encrypted block with the public text around it, or everything as plain Markdown
  function effectiveTextForSave(state) {
    if (!state || !state.crypto) return state ? state.w.text : "";
    var c = state.crypto;
    if (c.unreadable) return c.initialEncryptedBlock;
    return state.w.encrypted ? composeBody(c.parts, state.w.text, blockForSave(state)) : publicText(state);
  }
  function blockForSave(state) {
    var c = state.crypto;
    if (c.wasEncrypted && !c.unlocked) return c.initialEncryptedBlock;
    var extraAtts = collectEncryptedAttachments(state);
    if (c.wasEncrypted && c.unlocked && !extraAtts.length && !droppedNames(state).length && state.w.secret === c.initialPlaintext && c.password === c.initialPassword) {
      return c.initialEncryptedBlock;
    }
    if (c.encryptedBlock) return c.encryptedBlock;
    if (c.initialEncryptedBlock) return c.initialEncryptedBlock;
    return '<script type="application/json" class="encrypted-data">\n  /* 🔒 Bitte Passwort eingeben, um den Inhalt zu verschlüsseln */\n</script>';
  }
  function scheduleCryptoEncrypt(state) {
    if (!state || !state.crypto || !state.w.encrypted) return Promise.resolve();
    var c = state.crypto;
    if (c.wasEncrypted && !c.unlocked) return Promise.resolve(c.initialEncryptedBlock);
    if (!c.password) {
      c.encryptedBlock = null;
      c.encryptedForText = null;
      c.encryptedForPw = null;
      c.encryptedForAtts = null;
      return Promise.resolve(null);
    }
    var extraAtts = collectEncryptedAttachments(state);
    var drop = droppedNames(state), attsKey = JSON.stringify([extraAtts, drop]);
    if (c.wasEncrypted && !extraAtts.length && !drop.length && state.w.secret === c.initialPlaintext && c.password === c.initialPassword) {
      c.encryptedBlock = c.initialEncryptedBlock;
      c.encryptedForText = state.w.secret;
      c.encryptedForPw = c.password;
      c.encryptedForAtts = attsKey;
      c.lastPayload = c.initialPayload;
      if (aktiv === state && vorschau) zeigeVorschau();
      return Promise.resolve(c.encryptedBlock);
    }
    if (c.encryptedBlock && c.encryptedForText === state.w.secret && c.encryptedForPw === c.password && c.encryptedForAtts === attsKey && c.lastKey) {
      return Promise.resolve(c.encryptedBlock);
    }
    var textToEnc = state.w.secret, pwToEnc = c.password;
    var keepKdf = !!(c.wasEncrypted && pwToEnc === c.initialPassword);
    var p = withCrypto().then(function (CP) {
      return CP.encryptMarkdownPayload(textToEnc, pwToEnc, c.initialPayload, keepKdf, c.attachments.concat(extraAtts), drop);
    }).then(function (res) {
      if (state.w.secret === textToEnc && c.password === pwToEnc) {
        c.encryptedBlock = res.block;
        c.encryptedForText = textToEnc;
        c.encryptedForPw = pwToEnc;
        c.encryptedForAtts = attsKey;
        c.lastKey = res.key;
        c.lastPayload = res.payload;
        if (aktiv === state && vorschau) {
          zeigeVorschau();
          if (ladeEntwurf()) speichereEntwurf(); // the draft still has the block from before this change
        }
      }
      return res.block;
    });
    c.promise = p;
    return p;
  }
  function unlockCryptoForEdit(state, password, silent) {
    if (!state || !state.crypto || !state.crypto.initialPayload || !password) {
      return Promise.reject(new Error("Bitte Passwort eingeben."));
    }
    var c = state.crypto;
    return withCrypto().then(function (CP) {
      return CP.openPayload(c.initialPayload, password).then(function (opened) {
        var plain = opened.markdown;
        // the form moved on meanwhile (other page, or a new base from a PR – rebase() unlocks that one itself), or it is
        // unlocked already (a second, late unlock must not reset text typed since)
        if (aktiv !== state || state.crypto !== c || c.unlocked) return plain;
        var norm = String(plain || "").replace(/^\n+/, "").replace(/\s+$/, "");
        c.unlocked = true;
        c.error = "";
        c.password = password;
        state.w.secret = norm;
        setAttachments(state, c.drafted ? [] : opened.attachments);
        if (c.drafted) {
          // only a draft, no saved block to keep: carry on as "newly encrypted", with everything encrypted (and uploaded) anew
          Object.assign(c, { drafted: false, wasEncrypted: false, initialPayload: null, initialEncryptedBlock: null, encryptedBlock: null, lastPayload: null });
        } else {
          c.initialPassword = password;
          c.initialPlaintext = norm;
          c.encryptedBlock = c.initialEncryptedBlock;
          c.encryptedForText = norm;
          c.encryptedForPw = password;
          CP.setUnlockedPassword(state.w.uuid || state.url, password, false);
        }
        if (c.onUnlock) { c.onUnlock(); c.onUnlock = null; } // text typed before the form moved onto this base (rebase)
        migratePublicImagesToEncrypted(state);
        syncEncrypted(state);
        scheduleCryptoEncrypt(state);
        if (typeof document !== "undefined") {
          var pageContainer = document.querySelector(".encrypted-container");
          if (pageContainer && typeof pageContainer._cryptoTryUnlock === "function") {
            pageContainer._cryptoTryUnlock(password, false).catch(function () {});
          }
        }
        baueFelder();
        zeigeVorschau();
        if (filesEl) direct.showFiles(); // the encrypted files can be listed now
        return norm;
      });
    }).catch(function (err) {
      if (aktiv === state && !silent) {
        c.error = "Falsches Passwort – der Inhalt konnte nicht entschlüsselt werden.";
        var errEl = d && d.querySelector("[data-crypto-err]");
        if (errEl) { errEl.textContent = c.error; errEl.hidden = false; }
      }
      throw err;
    });
  }

  // ---------- file ----------
  // random v4 UUID for the "read" marker (assets/js/gelesen.js); crypto.randomUUID needs a secure context
  function neueUuid() {
    var c = typeof crypto !== "undefined" ? crypto : null;
    if (c && c.randomUUID) return c.randomUUID();
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (z) {
      var r = Math.random() * 16 | 0;
      return (z === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }
  function dateiText(schema, w) {
    var paare = alleFelder(schema).filter(function (f) { return !f.intern; }).map(function (f) {
      return [f.name, f.ausgabe ? f.ausgabe(w[f.name], w) : w[f.name]];
    });
    // pages get a uuid (kept in the draft, so it stays the same while editing); _data/*.yml entries don't
    if (schema.format !== "yaml") {
      if (!w.uuid) w.uuid = neueUuid();
      paare.push(["uuid", w.uuid]);
    }
    return schema.format === "yaml" ? F.yaml(paare) + "\n" : F.frontMatter(paare, w.text);
  }
  function dateiInhalt() {
    var wOut = aktiv.crypto ? Object.assign({}, aktiv.w, { text: effectiveTextForSave(aktiv) }) : aktiv.w;
    return aktiv.edit ? editedText(aktiv.schema, aktiv.edit, wOut) : dateiText(aktiv.schema, wOut);
  }

  // ---------- editing an existing file ----------
  function sameValue(a, b) { return JSON.stringify(a) === JSON.stringify(b); }
  // value from the file → value of the form field (undefined: the form can't show it)
  function toFieldValue(f, v) {
    if (f.typ === "chips") return Array.isArray(v) ? v.map(String) : F.leer(v) ? [] : [String(v)];
    if (f.typ === "haken") return v === true || v === "true";
    // a one-entry list of text is what alsEintrag writes (owner_name) – show it as that text
    if (Array.isArray(v) && v.length === 1 && typeof v[0] === "string" && !f.optionen) v = v[0];
    if (Array.isArray(v) || typeof v === "boolean") return undefined;
    v = String(v);
    if (f.typ === "zeit") { var m = v.match(/^(\d{4}-\d{2}-\d{2})(?:[ T](\d{2}:\d{2}))?/); return m ? m[1] + "T" + (m[2] || "00:00") : v; }
    if (f.typ === "datum") return v.slice(0, 10);
    if (f.typ === "langtext" || f.typ === "text" || f.typ === "adresse") return v.replace(/\n$/, "");
    return v;
  }
  // Reads a source file for a type. → { source, file (blocks + rest), w0 (values as loaded), rawFields ({ name: true }
  // for fields the form can't show, e.g. lists of objects) } or null if the file has no front matter.
  // Pure YAML files (_data/partner/<name>.yml, schema.format "yaml") are read like front matter without a body –
  // needed e.g. after the first save of a new partner, when the form carries on in that pull request.
  function readSource(schema, source, path) {
    var yaml = schema.format === "yaml";
    var file = F.splitFile(yaml ? "---\n" + String(source).replace(/\r\n/g, "\n").replace(/\n*$/, "\n") + "---\n" : source);
    if (!file) return null;
    var fields = alleFelder(schema), w = anfangswerte(schema), rawFields = {};
    fields.forEach(function (f) { if (f.typ) w[f.name] = f.typ === "chips" || f.typ === "links" ? [] : f.typ === "haken" ? false : ""; });
    file.blocks.forEach(function (block) {
      if (block.key === "uuid") { w.uuid = F.yamlValue(block.raw); return; }
      var f = block.key && fields.filter(function (x) { return x.name === block.key && x.typ && !x.intern; })[0];
      if (!f) return;
      var v = f.typ === "links" ? F.yamlLinks(block.raw) : F.yamlValue(block.raw);
      var value = v === undefined ? undefined : f.typ === "links" ? v : toFieldValue(f, v);
      if (value === undefined) rawFields[f.name] = true; else w[f.name] = value;
    });
    w.text = file.rest.replace(/^\n+/, "").replace(/\s+$/, "");
    w.datei = path ? path.split("/").pop() : "";
    return { source: source, file: file, w0: JSON.parse(JSON.stringify(w)), rawFields: rawFields, yaml: yaml };
  }
  // The file with the changed fields: unchanged blocks stay as they were, changed ones are written anew (or removed
  // when emptied), new fields go to the end of the front matter. The body only changes when the text was edited.
  function editedText(schema, edit, w) {
    var fields = alleFelder(schema).filter(function (f) { return f.typ && !f.intern; }), seen = {};
    function yamlLine(f) { return F.yaml([[f.name, f.ausgabe ? f.ausgabe(w[f.name], w) : w[f.name]]]); }
    var blocks = [];
    edit.file.blocks.forEach(function (block) {
      var f = block.key && fields.filter(function (x) { return x.name === block.key; })[0];
      if (f) seen[f.name] = true;
      if (!f || edit.rawFields[f.name] || sameValue(w[f.name], edit.w0[f.name])) { blocks.push(block.raw); return; }
      var line = yamlLine(f), trailingBlank = (block.raw.match(/(\n\s*)*$/) || [""])[0];
      // keep a trailing comment of a one-line value ("status: offen   # offen, in-arbeit oder geloest")
      var first = block.raw.split("\n")[0], withoutComment = first.replace(/\s+#[^"'\n]*$/, "");
      if (line && line.indexOf("\n") < 0 && withoutComment !== first && sameValue(F.yamlValue(withoutComment), F.yamlValue(first))) {
        line += first.slice(withoutComment.length);
      }
      if (line) blocks.push(line + trailingBlank); else if (trailingBlank.length > 1) blocks.push(trailingBlank.slice(1));
    });
    fields.forEach(function (f) {
      if (seen[f.name] || sameValue(w[f.name], edit.w0[f.name])) return;
      var line = yamlLine(f);
      if (!line) return;
      var i = blocks.length; // before a trailing uuid
      var original = edit.file.blocks;
      if (original.length && original[original.length - 1].key === "uuid") i = blocks.length - 1;
      blocks.splice(i, 0, line);
    });
    // pages without a uuid get one on saving (kept in w, so it stays the same while editing); _data/*.yml entries,
    // overview pages (`search: false`) and redirects don't – same rule as _scripts/uuids_ergaenzen.rb
    var keinUuid = edit.file.blocks.some(function (b) {
      var v = b.key && F.yamlValue(b.raw);
      return b.key === "uuid" || (b.key === "search" && v === false) || (b.key === "layout" && v === "weiterleitung");
    });
    if (schema.format !== "yaml" && schema !== TYPEN.uebersicht && !keinUuid) {
      if (!w.uuid) w.uuid = neueUuid();
      blocks.push("uuid: " + w.uuid);
    }
    // a changed body keeps the file's own spacing after "---" (Markdown: an empty line, index.html: none) and the
    // indentation of its first line – only line breaks around it are dropped, like readSource does
    var body = String(w.text).replace(/^\n+/, "").replace(/\s+$/, ""), gap = (edit.file.rest.match(/^\n*/)[0] || "") || "\n\n";
    if (!/\S/.test(edit.file.rest)) gap = "\n\n";
    var rest = w.text === edit.w0.text ? edit.file.rest : body ? gap + body + "\n" : "\n";
    if (edit.yaml) return blocks.join("\n").replace(/\n*$/, "\n"); // pure YAML: no "---", no body
    return F.joinFile(blocks, rest);
  }
  // Without DOM: the file after changing some values (tests). → { content, rawFields, values }
  function editedFile(type, source, changes, path) {
    var schema = TYPEN[type], edit = readSource(schema, source, path);
    if (!edit) return null;
    var w = Object.assign(JSON.parse(JSON.stringify(edit.w0)), changes || {});
    return { content: editedText(schema, edit, w), rawFields: Object.keys(edit.rawFields), values: edit.w0 };
  }
  // Lines of after that are not in before (longest common subsequence) → array of booleans
  function changedLines(before, after) {
    var a = before.split("\n"), n = after.split("\n"), L = [];
    for (var i = a.length; i >= 0; i--) { L[i] = []; for (var j = n.length; j >= 0; j--) L[i][j] = i === a.length || j === n.length ? 0 : a[i] === n[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); }
    var r = n.map(function () { return true; }), x = 0, y = 0;
    while (x < a.length && y < n.length) {
      if (a[x] === n[y]) { r[y] = false; x++; y++; } else if (L[x + 1][y] >= L[x][y + 1]) x++; else y++;
    }
    return r;
  }
  // Without DOM: the file a form of this type would create from these values (as if typed in by hand).
  function datei(typ, werte) {
    var schema = TYPEN[typ], w = anfangswerte(schema), beruehrt = {};
    Object.keys(werte || {}).forEach(function (k) { w[k] = werte[k]; beruehrt[k] = werte[k] !== ""; });
    folgeWerte(alleFelder(schema), w, beruehrt);
    return { ordner: schema.ordner, datei: w.datei, inhalt: dateiText(schema, w), format: schema.format || "markdown", werte: w };
  }

  // ---------- dialog ----------
  // "📷 Add photos" → icon and label in separate elements: on a phone the bar shows only the icon (the label stays for screen readers)
  function iconLabel(text) {
    var i = text.indexOf(" ");
    return i < 0 ? esc(text) : esc(text.slice(0, i)) + ' <span class="form-bar-label">' + esc(text.slice(i + 1)) + "</span>";
  }
  function toggleMore(open) {
    d.querySelector(".form-more").classList.toggle("is-open", open);
    d.querySelector("[data-more]").setAttribute("aria-expanded", String(open));
  }
  function baueDialog() {
    d = F.dialog({ id: "neu-dialog", klasse: "neu-dialog", kopf: '<a class="neu-vorlage small" data-vorlage target="_blank" rel="noopener"></a>' });
    // Working in a pull request: images that are only in the PR (not on the site yet) can't load from the site – an
    // image in the form (file list, social card) that fails is fetched from the PR's branch through the GitHub API
    // and shown as a blob: URL (error events don't bubble, hence capture).
    d.addEventListener("error", function (e) { if (e.target && e.target.tagName === "IMG") direct.imageFromPull(e.target); }, true);
    d.insertAdjacentHTML("beforeend",
      '<form class="neu-form" autocomplete="off">'
      + '<div class="neu-spalten"><div class="neu-links"><p class="neu-hinweis muted small"></p><div class="neu-felder"></div>'
      + '<details class="neu-mehr"><summary>' + esc(t("form.more_fields", null, "Weitere Felder")) + '</summary><div class="neu-felder"></div></details></div>'
      + '<aside class="neu-rechts"><label class="form-feld"><span></span><span class="neu-pfad"><code></code><input name="datei" type="text" required spellcheck="false"></span></label><div class="form-rename small" data-rename-box hidden></div>'
      + '<pre class="neu-vorschau" aria-label="' + esc(t("form.file_preview", null, "Vorschau der Datei")) + '"></pre>'
      + '<details class="neu-social" open><summary>' + esc(t("form.social_preview", null, "Social-Media-Vorschau (WhatsApp, Signal, X …)")) + '</summary>'
      + '<div class="neu-social-karte"><img class="neu-social-bild" src="/assets/images/og-preview.jpg" alt="" loading="lazy">'
      + '<div class="neu-social-text"><span class="neu-social-domain">' + esc(siteHost()) + '</span><strong class="neu-social-titel"></strong><span class="neu-social-beschr"></span></div></div></details>'
      + '<div class="form-photos" aria-label="' + esc(t("form.new_photos", null, "Neue Fotos")) + '"></div>'
      + '<div class="form-files" aria-label="' + esc(t("form.new_files", null, "Neue Dateien")) + '"></div>'
      + '<ol class="neu-schritte small"></ol></aside></div>'
      // .form-more: on a phone a menu behind "⋯", on wide screens its buttons sit in the bar as before (CSS)
      + '<div class="form-fuss"><button type="button" class="btn btn-small btn-ghost form-more-btn" data-more aria-expanded="false" aria-controls="form-more" aria-label="' + esc(t("form.more_actions", null, "Weitere Aktionen")) + '">⋯</button>'
      + '<div class="form-more" id="form-more"><button type="button" class="btn btn-small btn-ghost" data-verwerfen></button>'
      + '<button type="button" class="btn btn-small btn-ghost" data-github>' + esc(t("github.connect", null, "🔑 GitHub verbinden")) + '</button>'
      + '<label class="form-recycle small" hidden><input type="checkbox" data-recycle> ' + esc(t("form.recycle", null, "♻️ PR")) + ' <span class="muted" data-recycle-target></span></label></div>'
      + '<button type="button" class="btn btn-small btn-ghost" data-photos hidden>' + iconLabel(t("form.add_photos", null, "📷 Fotos hinzufügen")) + '</button>'
      + '<button type="button" class="btn btn-small btn-ghost" data-files hidden title="' + esc(t("form.add_files_title", null, "STL, 3MF, G-Code, MP4 oder MP3 an der Cursor-Position einfügen")) + '">' + iconLabel(t("form.add_files", null, "📎 Datei")) + '</button>'
      + '<span class="muted small" data-status aria-live="polite"></span>'
      + '<button type="submit" class="btn" data-submit></button></div></form>');
    form = d.querySelector("form");
    links = d.querySelector(".neu-links > .neu-felder");
    mehrBox = d.querySelector(".neu-mehr");
    vorschau = d.querySelector(".neu-vorschau");
    socialBox = d.querySelector(".neu-social");
    socialImg = d.querySelector(".neu-social-bild");
    socialTitel = d.querySelector(".neu-social-titel");
    socialBeschr = d.querySelector(".neu-social-beschr");
    dateiInput = form.elements.datei;
    ordnerEl = d.querySelector(".neu-pfad code");
    status = d.querySelector("[data-status]");
    hinweisEl = d.querySelector(".neu-hinweis");
    vorlageLink = d.querySelector(".neu-vorlage");
    stepsEl = d.querySelector(".neu-schritte");
    discardBtn = d.querySelector("[data-verwerfen]");
    submitBtn = d.querySelector("[data-submit]");
    githubBtn = d.querySelector("[data-github]");
    fotosBtn = d.querySelector("[data-photos]");
    fotosEl = d.querySelector(".form-photos");
    filesBtn = d.querySelector("[data-files]");
    recycleBox = d.querySelector(".form-recycle");
    recycleBox.querySelector("[data-recycle]").addEventListener("change", function (e) {
      try { localStorage.setItem(RECYCLE_KEY, e.target.checked ? "1" : "0"); } catch (x) { /* storage blocked */ }
      direct.update();
    });
    recycleBox.addEventListener("change", function (e) {
      if (!e.target.matches("[data-recycle-select]") || !aktiv) return;
      aktiv.recycleCandidate = (aktiv.recycleCandidates || []).filter(function (pr) { return String(pr.number) === e.target.value; })[0] || aktiv.recycleCandidate;
      direct.update();
    });
    filesEl = d.querySelector(".form-files");
    d.addEventListener("click", function (e) {
      var open = d.querySelector(".form-more").classList.contains("is-open");
      if (e.target.closest("[data-more]")) toggleMore(!open);
      else if (open && !e.target.closest(".form-recycle")) toggleMore(false); // a choice in the menu or a tap outside
    });
    // Escape closes the menu first, not the whole form
    d.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !d.querySelector(".form-more").classList.contains("is-open")) return;
      e.preventDefault(); toggleMore(false); d.querySelector("[data-more]").focus();
    });
    githubBtn.addEventListener("click", function () { direct.connectDialog(); });
    fotosBtn.addEventListener("click", function () { direct.addPhotos(); });
    filesBtn.addEventListener("click", function () { direct.addFiles(); });
    filesEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-file-remove]"); if (b) direct.removeFile(+b.getAttribute("data-file-remove"));
      var mv = e.target.closest("[data-file-move]"); if (mv) direct.moveFile(+mv.getAttribute("data-file-index"), mv.getAttribute("data-file-move"));
      var x = e.target.closest("[data-existing-remove]"); if (x) direct.removeExisting(+x.getAttribute("data-existing-remove"));
      var u = e.target.closest("[data-existing-undo]"); if (u) direct.undoRemoveExisting(+u.getAttribute("data-existing-undo"));
    });
    renameEl = d.querySelector("[data-rename-box]");
    renameEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-rename]"); if (b) direct.renameAction(b.getAttribute("data-rename"));
    });
    renameEl.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.matches("[data-rename-name]")) direct.renameAction("apply"); });
    fotosEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-photo-remove]"); if (b) { direct.removePhoto(+b.getAttribute("data-photo-remove")); return; }
      var t = e.target.closest("[data-toggle]"); if (t) direct.toggle(+t.closest("[data-photo]").getAttribute("data-photo"), t.getAttribute("data-toggle"));
    });
    // direct pull requests: github-api.js is small – load it with the dialog to know whether a token is there
    if (window.ladeSkripte) window.ladeSkripte(["github-api.js"]).then(function () { direct.update(); }).catch(function () {});

    form.addEventListener("input", aenderung);
    form.addEventListener("change", aenderung);
    // remember where the cursor is in the text, so "📎 Datei" puts the embed there (the file dialog takes the focus)
    ["keyup", "click", "select", "input", "focusout"].forEach(function (ev) {
      form.addEventListener(ev, function (e) {
        var ta = e.target;
        if (ta && ta.tagName === "TEXTAREA" && BODY_FIELDS.indexOf(ta.name) >= 0) {
          ta.setAttribute("data-cursor", String(ta.selectionEnd));
          if (aktiv) aktiv.lastBody = ta.name;
        }
      });
    });
    // Enter in a one-line field must not send the form
    form.addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.tagName === "INPUT" && e.target.type !== "submit") e.preventDefault(); });
    form.addEventListener("submit", function (e) { e.preventDefault(); anlegen(); });
    discardBtn.addEventListener("click", function () {
      loescheEntwurf();
      direct.clearPhotos();
      if (aktiv.edit) {
        aktiv.w = JSON.parse(JSON.stringify(aktiv.edit.w0));
        aktiv.beruehrt = allTouched();
        aktiv.followUpAnswered = false;
        aktiv.rename = null; aktiv.renameOpen = false;
        if (aktiv.crypto) {
          var before = aktiv.crypto;
          initCryptoState(aktiv, true);
          if (keepUnlocked(aktiv, before)) syncEncrypted(aktiv);
        }
      } else {
        aktiv.w = anfangswerte(aktiv.schema, aktiv.vorgabe);
        aktiv.beruehrt = {};
        if (aktiv.crypto) initCryptoState(aktiv, false);
      }
      folge(); baueFelder(); zeigeVorschau();
      status.textContent = aktiv.edit ? t("form.discarded", null, "Änderungen verworfen.") : t("form.restarted", null, "Neu angefangen.");
    });
    // a reload would lose something that is not in the draft (see direct.unsaved): the browser asks first
    window.addEventListener("beforeunload", function (e) {
      if (!d.open || !direct.unsaved()) return;
      e.preventDefault(); e.returnValue = "";
    });
    // "close" fires a moment after close(); if the dialog was opened again meanwhile, leave the new form alone
    d.addEventListener("close", function () {
      if (d.open) return;
      if (aktiv && aktiv.gesendet) loescheEntwurf();
      destroyEditors(); aktiv = null;
      if (EDIT_HASH.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search);
    });
  }

  // The page being edited, in every spelling a link to it can have – never offered as a link to itself (#128).
  function ownAddresses(url) {
    if (!url) return [];
    var path = url.replace(/^https?:\/\/[^/]+/, "").replace(/index\.html$/, ""), bare = path.replace(/\/$/, "");
    var forms = [path, bare, bare + "/", bare + "/index.html"];
    var hosts = (siteCfg().url ? [siteCfg().url.replace(/\/$/, "")] : []).concat(typeof location !== "undefined" && location.origin ? [location.origin] : []);
    return forms.concat.apply(forms, hosts.map(function (h) { return forms.map(function (x) { return h + x; }); }));
  }

  // in edit mode a required field only stays required if the file had a value (old posts without date: …)
  function isRequired(f) { return f.pflicht && !(aktiv.edit && F.leer(aktiv.edit.w0[f.name])); }
  // ---------- the two editors: 🌍 public and 🔒 encrypted, each can be folded ----------
  function baueTextTeile(f) {
    var state = aktiv, extra = extraBodyFields(), out = [baueTeil("text", "🌍 " + t("crypto.public_part", null, "Öffentlicher Text"), [baueFeld(f)])];
    var secret = baueTeil("secret", "🔒 " + t("crypto.secret_part", null, "Verschlüsselter Text"), []);
    secret.appendChild(F.el('<div class="form-crypto-box"></div>'));
    if (!isLocked(state)) { // locked: only the password field – the rest needs the password anyway
      secret.appendChild(baueFeld(extra[0]));
      // files added here always go into the encrypted text
      var addFile = F.el('<div class="form-part-actions"><button type="button" class="btn btn-small" data-secret-files title="' + esc(t("form.add_files_title", null, "STL, 3MF, G-Code, MP4 oder MP3 an der Cursor-Position einfügen")) + '">'
        + esc(t("form.add_files", null, "📎 Datei")) + '</button><small class="form-hilfe">' + esc(t("crypto.add_file_help", null, "wird verschlüsselt hochgeladen, auch der Dateiname")) + "</small></div>");
      addFile.querySelector("button").addEventListener("click", function () { if (aktiv === state) direct.addFiles("secret"); });
      secret.appendChild(addFile);
      state.felder.forEach(function (x) { if (x.name === "no_access_link") secret.appendChild(baueFeld(x)); });
      secret.appendChild(baueTeilKnoepfe());
    }
    out.push(secret);
    fuelleCryptoBox(secret);
    zeigeTeile(out);
    return out;
  }
  function baueTeil(name, titel, kinder) {
    var state = aktiv, el = F.el('<details class="form-part" data-part="' + name + '"' + (state.open[name] ? " open" : "") + "><summary><strong>" + esc(titel) + '</strong> <span class="muted small" data-part-state></span></summary></details>');
    kinder.forEach(function (k) { el.appendChild(k); });
    el.addEventListener("toggle", function () {
      if (aktiv !== state || !el.isConnected) return;
      state.open[name] = el.open;
      if (el.open) createMarkdownEditors(); // an editor can only measure its height while it is visible
    });
    return el;
  }
  function teil(name) { return form && form.querySelector('[data-part="' + name + '"]'); }
  function oeffneTeil(name) {
    var el = teil(name);
    aktiv.open[name] = true;
    if (el) el.open = true;
    return el;
  }
  // buttons under the encrypted editor: take the public text in, or remove the encrypted part
  function baueTeilKnoepfe() {
    var state = aktiv, box = F.el('<div class="form-part-actions"><button type="button" class="btn btn-small btn-ghost" data-part-move>' + esc(t("crypto.move_in", null, "🔒 Öffentlichen Text hierher verschieben")) + "</button>"
      + '<button type="button" class="btn btn-small btn-ghost" data-part-remove>' + esc(t("crypto.remove_part", null, "Verschlüsselten Teil entfernen …")) + "</button>"
      + '<div class="note small" data-part-ask hidden><p>' + esc(t("crypto.remove_ask", null, "Was soll mit dem verschlüsselten Text passieren?")) + "</p>"
      + '<button type="button" class="btn btn-small" data-part-delete>' + esc(t("crypto.remove_delete", null, "🗑️ Löschen")) + '</button> <button type="button" class="btn btn-small" data-part-publish>' + esc(t("crypto.remove_publish", null, "🌍 Für alle lesbar machen"))
      + '</button> <button type="button" class="btn btn-small btn-ghost" data-part-cancel>' + esc(t("crypto.remove_cancel", null, "Abbrechen")) + "</button></div></div>");
    var ask = box.querySelector("[data-part-ask]");
    function apply(values, open) {
      Object.assign(state.w, values);
      Object.assign(state.open, open);
      state.lastBody = null;
    }
    box.addEventListener("click", function (e) {
      if (aktiv !== state) return;
      var b = e.target.closest("button"); if (!b) return;
      if (b.hasAttribute("data-part-remove")) { ask.hidden = false; return; }
      if (b.hasAttribute("data-part-cancel")) { ask.hidden = true; return; }
      if (b.hasAttribute("data-part-move")) {
        apply({ secret: [state.w.text, state.w.secret].map(trimText).filter(Boolean).join("\n\n"), text: "" }, { text: false, secret: true });
        state.crypto.moved = true;
        syncEncrypted(state);
        migratePublicImagesToEncrypted(state);
      } else if (b.hasAttribute("data-part-delete")) apply({ secret: "" }, { text: true, secret: false });
      else if (b.hasAttribute("data-part-publish")) {
        apply({ text: [state.w.text, state.w.secret].map(trimText).filter(Boolean).join("\n\n"), secret: "" }, { text: true, secret: false });
      }
      baueFelder(); nachAenderung(); direct.showPhotos();
      var pw = state.w.encrypted && !state.crypto.password && form.querySelector("[data-crypto-pw]");
      if (pw) pw.focus();
    });
    return box;
  }
  // what the headings say, and which buttons and hints make sense right now
  function zeigeTeile(els) {
    if (!aktiv || !hasBothEditors(aktiv)) return;
    var state = aktiv, w = state.w, c = state.crypto, isPublic = !!trimText(publicText(state));
    function find(sel) {
      if (!els) return form.querySelector(sel);
      return els.map(function (el) { return el.matches(sel) ? el : el.querySelector(sel); }).filter(Boolean)[0];
    }
    function show(sel, on) { var el = find(sel); if (el) el.hidden = !on; }
    function label(name, text) { var el = find('[data-part="' + name + '"]'); if (el) el.querySelector("[data-part-state]").textContent = text; }
    label("text", trimText(w.text) ? t("crypto.state_public", null, "für alle lesbar") : t("crypto.state_empty", null, "leer"));
    label("secret", isLocked(state) ? t("crypto.state_locked", null, "gesperrt – Passwort eingeben") : w.encrypted ? t("crypto.state_secret", null, "nur mit Passwort lesbar") : t("crypto.state_optional", null, "leer – optional"));
    show("[data-part-move]", isPublic);
    show("[data-part-remove]", w.encrypted);
    if (!w.encrypted) show("[data-part-ask]", false);
    show("[data-part-removed]", c.wasEncrypted && !w.encrypted);
    show("[data-crypto-history-note]", c.moved && w.encrypted && !!state.edit);
    show("[data-crypto-social-warn]", w.encrypted && !!w.social_media_preview_image);
    show("[data-crypto-image-warn]", w.encrypted && !isPublic && !!(w.image || w.photo));
  }
  // password (or unlocking) and hints above the encrypted text
  function fuelleCryptoBox(teilEl) {
    var state = aktiv, c = state.crypto, box = teilEl.querySelector(".form-crypto-box");
    if (isLocked(state)) {
      box.innerHTML = '<label class="form-feld"><span>🔑 ' + esc(t("crypto.unlock_label", null, "Passwort eingeben, um den Text zu bearbeiten")) + '</span><span class="form-crypto-row">'
        + '<input type="password" data-crypto-unlock-pw autocomplete="current-password">'
        + '<button type="button" class="btn btn-small" data-crypto-unlock-btn>' + esc(t("crypto.unlock_button", null, "🔓 Entsperren")) + "</button></span></label>"
        + '<p class="small form-crypto-error" data-crypto-err' + (c.error ? "" : " hidden") + ">" + esc(c.error || "") + "</p>"
        + '<small class="form-hilfe">' + esc(c.drafted ? t("crypto.draft_locked", null, "Dein Entwurf ist verschlüsselt gespeichert – ohne das Passwort, das du dafür eingegeben hast, lässt er sich nicht öffnen oder speichern.")
          : t("crypto.locked_help", null, "Titel, Stichworte, Verbindungen und der öffentliche Text lassen sich auch ohne Passwort ändern – der verschlüsselte Inhalt bleibt dann unverändert.")) + "</small>";
      var unlockInput = box.querySelector("[data-crypto-unlock-pw]"), unlockBtn = box.querySelector("[data-crypto-unlock-btn]");
      var doUnlock = function () {
        var pw = unlockInput.value;
        if (!pw) { unlockInput.focus(); return; }
        unlockBtn.disabled = true;
        unlockCryptoForEdit(state, pw, false).catch(function () { unlockBtn.disabled = false; unlockInput.focus(); });
      };
      unlockBtn.addEventListener("click", doUnlock);
      unlockInput.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); doUnlock(); } });
      return;
    }
    box.innerHTML = '<p class="note small" data-crypto-history-note hidden>' + esc(t("crypto.history_note", null, "⚠️ Dieser Text war schon öffentlich: In älteren Git-Commits (und vielleicht in Archiven oder Suchmaschinen) bleibt er lesbar. Verschlüsselt ist er erst ab jetzt.")) + "</p>"
      + '<p class="note small" data-part-removed hidden>' + esc(t("crypto.removed_note", null, "🔓 Der verschlüsselte Teil wird beim Speichern entfernt. Seine Fotos und Dateien werden gelöscht – außer sie stehen jetzt im öffentlichen Text, dann werden sie öffentlich.")) + "</p>"
      + '<p class="note small" data-crypto-image-warn hidden>' + esc(t("crypto.image_warning", null, "⚠️ Das Titelbild bzw. Profilfoto ist nicht verschlüsselt, alle können es sehen.")) + "</p>"
      + '<p class="note small" data-crypto-social-warn hidden></p>'
      + '<label class="form-feld"><span>🔑 ' + esc(t("crypto.password_label", null, "Passwort für den verschlüsselten Text")) + '</span><span class="form-crypto-row">'
      + '<input type="password" data-crypto-pw autocomplete="new-password" value="' + esc(c.password || "") + '">'
      + '<button type="button" class="btn btn-small btn-ghost" data-crypto-toggle-pw title="' + esc(t("crypto.password_show", null, "Passwort anzeigen / verbergen")) + '" aria-label="' + esc(t("crypto.password_show", null, "Passwort anzeigen / verbergen")) + '">👁️</button></span></label>'
      + '<small class="form-hilfe">' + esc(t("crypto.password_help", null, "Wird im Browser verschlüsselt. Titel und die Felder oben bleiben öffentlich. Ohne das Passwort lässt sich der Text nicht wiederherstellen.")) + "</small>";
    box.querySelector("[data-crypto-social-warn]").textContent = socialWarning();
    var pwInput = box.querySelector("[data-crypto-pw]");
    pwInput.addEventListener("input", function () {
      if (aktiv !== state) return;
      state.crypto.password = pwInput.value;
      nachAenderung();
    });
    box.querySelector("[data-crypto-toggle-pw]").addEventListener("click", function () {
      pwInput.type = pwInput.type === "password" ? "text" : "password";
    });
  }
  function socialWarning() {
    var file = aktiv.w.social_media_preview_image || "";
    return t("crypto.social_warning", { file: file }, "⚠️ Das Social-Media-Vorschaubild (" + file + ") bleibt unverschlüsselt, damit Messenger eine Link-Vorschau zeigen können.");
  }

  function baueFeld(f) {
    if (aktiv.edit && aktiv.edit.rawFields[f.name]) {
      return F.el('<label class="form-feld"><span>' + esc(f.label) + '</span><input type="text" disabled value="(in der Datei als Liste/Objekt – bitte auf GitHub bearbeiten)"></label>');
    }
    var w = aktiv.w[f.name], hilfe = f.hilfe ? '<small class="form-hilfe">' + esc(f.hilfe) + "</small>" : "";
    var label = esc(f.label) + (isRequired(f) ? ' <span class="form-pflicht" aria-hidden="true">*</span>' : "");
    if (f.typ === "chips") {
      return F.chipFeld({
        label: f.label + (isRequired(f) ? " *" : ""), quelle: f.quelle, placeholder: f.platzhalter, hilfe: f.hilfe, einzeln: f.einzeln,
        werte: function () { return aktiv.w[f.name]; },
        ausser: f.quelle === "seiten" ? function () { return ownAddresses(aktiv.url); } : null,
        setze: function (a) { aktiv.w[f.name] = a; nachAenderung(); }
      });
    }
    if (f.typ === "links") return baueLinksFeld(f);
    if (f.logo) return baueLogoFeld(f);
    if (f.typ === "haken") {
      return F.el('<label class="form-check"><input type="checkbox" name="' + f.name + '"' + (w ? " checked" : "") + "><span>" + label + "</span>" + hilfe + "</label>");
    }
    var attr = ' name="' + f.name + '"' + (isRequired(f) ? " required" : "") + (f.platzhalter ? ' placeholder="' + esc(f.platzhalter) + '"' : "");
    var eingabe;
    if (f.typ === "auswahl") {
      eingabe = "<select" + attr + ">" + f.optionen.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === w ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("") + "</select>";
    } else if (f.typ === "langtext") {
      eingabe = "<textarea" + attr + ' rows="' + (f.zeilen || 8) + '"' + (f.code ? ' spellcheck="false" autocapitalize="off" wrap="off"' : "") + ">" + esc(w) + "</textarea>";
    } else {
      var typ = { text: "text", adresse: "url", datum: "date", zeit: "datetime-local", zahl: "number" }[f.typ];
      eingabe = '<input type="' + typ + '"' + attr + (f.liste ? ' list="neu-liste-' + f.liste + '"' : "") + ' value="' + esc(w) + '">';
    }
    return F.el('<label class="form-feld' + (f.klasse ? " " + f.klasse : "") + '"><span>' + label + "</span>" + eingabe + hilfe + "</label>");
  }

  // Logo (partners, #574): the path as text, "🏷️ Logo hochladen" (PNG/JPG/WebP through the photo editor's logo mode
  // → transparent PNG; SVG checked and taken as it is) and a preview on a light and a dark tile – a click on a tile
  // sets logo_dark. The file goes into assets/images/partner/ with the pull request (direct.addLogo).
  function baueLogoFeld(f) {
    var box = F.el('<div class="form-feld form-logo"><label><span>' + esc(f.label) + '</span>'
      + '<input type="text" name="' + f.name + '" placeholder="' + esc(f.platzhalter || "") + '" value="' + esc(aktiv.w[f.name]) + '"></label>'
      + '<div class="form-logo-knoepfe"><button type="button" class="btn btn-small" data-logo-upload>' + esc(t("form.logo_upload", null, "🏷️ Logo hochladen")) + "</button>"
      + '<button type="button" class="btn btn-small btn-ghost" data-logo-remove hidden>' + esc(t("form.logo_remove", null, "✕ Kein Logo")) + "</button></div>"
      + '<div class="form-logo-vorschau" data-logo-preview hidden>'
      + '<button type="button" class="logo-tile" data-logo-dark="false" title="' + esc(t("form.logo_light", null, "Heller Hintergrund")) + '"><img alt=""></button>'
      + '<button type="button" class="logo-tile logo-tile-dark" data-logo-dark="true" title="' + esc(t("form.logo_dark", null, "Dunkler Hintergrund (logo_dark)")) + '"><img alt=""></button></div>'
      + '<small class="form-hilfe">' + esc(t("form.logo_help", null, "PNG, JPG, WebP oder SVG. Fotos werden zugeschnitten und als PNG mit Transparenz gespeichert. Hintergrund für die Partnerkarte antippen.")) + "</small></div>");
    box.querySelector("[data-logo-upload]").addEventListener("click", function () { direct.addLogo(); });
    box.querySelector("[data-logo-remove]").addEventListener("click", function () { direct.setLogo(null, ""); });
    box.querySelectorAll("[data-logo-dark]").forEach(function (b) {
      b.addEventListener("click", function () {
        var dark = b.getAttribute("data-logo-dark") === "true";
        aktiv.w.logo_dark = dark; aktiv.beruehrt.logo_dark = true;
        if (form.elements.logo_dark) form.elements.logo_dark.checked = dark;
        nachAenderung();
      });
    });
    return box;
  }
  function zeigeLogo() {
    var box = form && form.querySelector("[data-logo-preview]");
    if (!box || !aktiv) return;
    var v = aktiv.w.logo, src = v && aktiv.logo && v === direct.logoUrl(aktiv.logo) ? aktiv.logo.preview : v;
    box.hidden = !src;
    form.querySelector("[data-logo-remove]").hidden = !v;
    if (!src) return;
    box.querySelectorAll("img").forEach(function (img) { if (img.getAttribute("src") !== src) img.src = src; });
    box.querySelectorAll("[data-logo-dark]").forEach(function (b) {
      b.setAttribute("aria-pressed", String((b.getAttribute("data-logo-dark") === "true") === !!aktiv.w.logo_dark));
    });
  }

  // External links: list of rows (address, title, kind) + "➕ Link". Adding a link reads title and kind from the
  // page (F.linkMetadata: Microdata, JSON-LD, og:title) as suggestions – a page that can't be read (CORS) or tells
  // nothing leaves both for the editor. Inputs have no name: the form's input handler ignores them.
  function baueLinksFeld(f) {
    var box = F.el('<div class="form-feld form-links"><span>' + esc(f.label) + '</span><ul class="form-links-liste"></ul>'
      + '<div class="form-links-neu"><input type="url" placeholder="https://… (Adresse einfügen)" aria-label="Adresse eines externen Links">'
      + '<button type="button" class="btn btn-small">➕ Link</button></div>'
      + (f.hilfe ? '<small class="form-hilfe">' + esc(f.hilfe) + "</small>" : "") + "</div>");
    var liste = box.querySelector(".form-links-liste"), input = box.querySelector(".form-links-neu input");
    function werte() { if (!Array.isArray(aktiv.w[f.name])) aktiv.w[f.name] = []; return aktiv.w[f.name]; }
    function speichern() { aktiv.w[f.name] = werte().slice(); nachAenderung(); }
    function zeile(o) {
      var li = F.el('<li class="form-links-eintrag"><div class="form-links-adresse"><a target="_blank" rel="noopener"></a>'
        + '<button type="button" class="form-links-weg" aria-label="Link entfernen" title="Link entfernen">✕</button></div>'
        + '<div class="form-reihe"><label class="form-feld"><span>Titel</span><input type="text" data-k="title" placeholder="Wie heißt die Seite?"></label>'
        + '<label class="form-feld"><span>Art</span><select data-k="category">'
        + F.LINK_KINDS.map(function (k) { return '<option value="' + esc(k[0]) + '">' + esc(k[1]) + "</option>"; }).join("")
        + "</select></label></div><small class=\"form-hilfe\" data-status></small></li>");
      var a = li.querySelector("a");
      a.href = o.url; a.textContent = o.url;
      li.querySelector('[data-k="title"]').value = o.title || "";
      li.querySelector('[data-k="category"]').value = o.category || "";
      function aendern(e) {
        var k = e.target.getAttribute("data-k");
        if (!k) return;
        if (e.target.value) o[k] = e.target.value; else delete o[k];
        speichern();
      }
      li.addEventListener("input", aendern);
      li.addEventListener("change", aendern);
      li.querySelector(".form-links-weg").addEventListener("click", function () {
        var i = werte().indexOf(o);
        if (i >= 0) werte().splice(i, 1);
        speichern(); zeichne();
      });
      return li;
    }
    function zeichne() { liste.innerHTML = ""; werte().forEach(function (o) { liste.appendChild(zeile(o)); }); }
    function hinzufuegen() {
      var u = input.value.trim();
      if (!/^https?:\/\/[^\s\/]+\.[^\s]+$/.test(u)) {
        input.setCustomValidity("Bitte eine vollständige Adresse mit https:// eingeben."); input.reportValidity(); return;
      }
      input.value = "";
      var o = { url: u };
      werte().push(o); speichern(); zeichne();
      var status = function () { var li = liste.children[werte().indexOf(o)]; return li && li.querySelector("[data-status]"); };
      if (status()) status().textContent = "⏳ Lese Titel und Art von der Seite …";
      F.linkMetadata(u).then(function (m) {
        if (werte().indexOf(o) < 0) return; // removed meanwhile
        if (!m || (!m.title && !m.category)) {
          zeichne();
          if (status()) status().textContent = "Die Seite verrät nichts (oder lässt sich nicht lesen) – bitte Titel und Art eintragen.";
          var li = liste.children[werte().indexOf(o)];
          if (li) li.querySelector('[data-k="title"]').focus();
          return;
        }
        if (!o.title && m.title) o.title = m.title;
        if (!o.category && m.category) o.category = m.category;
        speichern(); zeichne();
        if (status()) status().textContent = "✓ Von der Seite gelesen – bei Bedarf anpassen." + (o.category ? "" : " Art bitte wählen.");
      });
    }
    box.querySelector(".form-links-neu button").addEventListener("click", hinzufuegen);
    input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); hinzufuegen(); } });
    input.addEventListener("input", function () { input.setCustomValidity(""); });
    zeichne();
    return box;
  }

  // ---------- follow-up ("Wiedervorlage", #425) ----------
  // Editing an entry with follow_up: a box on top asks "another follow-up or done?". Done empties the field (the line
  // leaves the file), the buttons set a date counted from today. A follow-up that is due (today or earlier) must be
  // answered before saving (fehlt), one in the future may stay as it is.
  function followUpQuestion() {
    return !!(aktiv && aktiv.edit && aktiv.edit.w0.follow_up && !aktiv.edit.rawFields.follow_up &&
      aktiv.felder.some(function (f) { return f.name === "follow_up"; }));
  }
  function isoDay(d) { return d.getFullYear() + "-" + F.zwei(d.getMonth() + 1) + "-" + F.zwei(d.getDate()); }
  function daysUntil(iso) { return Math.round((new Date(iso + "T12:00:00") - new Date(F.heute() + "T12:00:00")) / 864e5); }
  // w = one week, m = one month, q = three months – counted from today, not from the old date
  function followUpFrom(step) {
    var d = new Date(F.heute() + "T12:00:00");
    if (step === "w") d.setDate(d.getDate() + 7); else d.setMonth(d.getMonth() + (step === "q" ? 3 : 1));
    return isoDay(d);
  }
  function followUpDate(iso) {
    var lang = (typeof document !== "undefined" && document.documentElement.lang) || "de";
    var d = new Date(iso + "T12:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString(lang, { day: "numeric", month: "long", year: "numeric" });
  }
  function followUpWhen(n) {
    if (n < -1) return t("form.follow_up.overdue", { n: -n }, "seit " + -n + " Tagen überfällig");
    if (n === -1) return t("form.follow_up.overdue_one", null, "seit gestern überfällig");
    if (n === 0) return t("form.follow_up.today", null, "heute fällig");
    if (n === 1) return t("form.follow_up.tomorrow", null, "morgen fällig");
    return t("form.follow_up.in_days", { n: n }, "in " + n + " Tagen fällig");
  }
  function followUpDue() {
    return followUpQuestion() && daysUntil(aktiv.edit.w0.follow_up) <= 0 && !aktiv.followUpAnswered && aktiv.w.follow_up === aktiv.edit.w0.follow_up;
  }
  function baueWiedervorlageFrage() {
    var old = aktiv.edit.w0.follow_up, n = daysUntil(old);
    var knopf = function (k, key, de, extra) {
      return '<button type="button" class="btn btn-small' + (extra || "") + '" data-follow-up-choice="' + k + '">' + esc(t(key, null, de)) + "</button>";
    };
    var box = F.el('<div class="form-follow-up' + (n <= 0 ? " form-follow-up-due" : "") + '" data-follow-up>'
      + '<p class="form-follow-up-head"><strong>' + esc(t("form.follow_up.title", { date: followUpDate(old) }, "📅 Wiedervorlage: " + followUpDate(old))) + "</strong> · "
      + "<span>" + esc(followUpWhen(n)) + "</span></p>"
      + "<p>" + esc(t("form.follow_up.question", null, "Soll es eine weitere Wiedervorlage geben – oder hat es sich erledigt?")) + "</p>"
      + '<div class="form-follow-up-choices">'
      + knopf("done", "form.follow_up.done", "✅ Erledigt")
      + knopf("w", "form.follow_up.plus_week", "+1 Woche", " btn-ghost") + knopf("m", "form.follow_up.plus_month", "+1 Monat", " btn-ghost")
      + knopf("q", "form.follow_up.plus_quarter", "+3 Monate", " btn-ghost")
      + '<label class="form-feld"><span>' + esc(t("form.follow_up.new_date", null, "Neues Datum")) + '</span><input type="date" name="follow_up"></label>'
      + '</div><small class="form-hilfe" data-follow-up-status role="status"></small></div>');
    var input = box.querySelector("input"), statusEl = box.querySelector("[data-follow-up-status]");
    input.value = aktiv.w.follow_up || "";
    function zeige() {
      var v = aktiv.w.follow_up, changed = aktiv.followUpAnswered || v !== old;
      statusEl.textContent = !changed ? "" : v
        ? t("form.follow_up.chosen_date", { date: followUpDate(v) }, "Nächste Wiedervorlage: " + followUpDate(v))
        : t("form.follow_up.chosen_done", null, "Erledigt – die Wiedervorlage wird beim Speichern entfernt.");
      Array.prototype.forEach.call(box.querySelectorAll("[data-follow-up-choice]"), function (b) {
        var k = b.getAttribute("data-follow-up-choice");
        b.setAttribute("aria-pressed", String(changed && (k === "done" ? !v : v === followUpFrom(k))));
      });
    }
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-follow-up-choice]");
      if (!b) return;
      var k = b.getAttribute("data-follow-up-choice");
      input.value = k === "done" ? "" : followUpFrom(k);
      aktiv.followUpAnswered = true;
      input.dispatchEvent(new Event("input", { bubbles: true })); // → aenderung() writes aktiv.w.follow_up
      zeige();
    });
    // the form's own input handler (aenderung) runs after this one – show the state once it has written the value
    input.addEventListener("input", function () { aktiv.followUpAnswered = true; setTimeout(zeige, 0); });
    zeige();
    return box;
  }

  function baueUnlesbar() {
    return F.el('<div class="note small" data-crypto-mixed><p>' + esc(t("crypto.mixed_warning", null, "⚠️ Der verschlüsselte Teil dieser Seite lässt sich nicht sicher lesen (mehrere Blöcke oder beschädigte Daten). Der ganze Text bleibt beim Speichern unverändert. Titel, Stichworte und Verbindungen lassen sich ändern.")) + "</p><p>"
      + esc(t("crypto.mixed_text", null, "🔒 Den Text dieser Seite bitte direkt in der Datei auf GitHub ändern – den verschlüsselten Block dabei nicht anfassen.")) + "</p></div>");
  }
  function baueFelder() {
    destroyEditors();
    var mehrFelder = mehrBox.querySelector(".neu-felder");
    links.innerHTML = ""; mehrFelder.innerHTML = "";
    var frage = followUpQuestion();
    aktiv.schema.felder.forEach(function (zeile) {
      var liste = [].concat(zeile).filter(function (f) {
        // encryption and its options belong to the encrypted editor
        return !(frage && f.name === "follow_up") && !(hasCrypto(aktiv) && /^(encrypted|no_access_link)$/.test(f.name));
      });
      if (!liste.length) return;
      var ziel = liste[0].mehr ? mehrFelder : links;
      if (hasCrypto(aktiv) && liste[0].name === "text") {
        (aktiv.crypto.unreadable ? [baueUnlesbar()] : baueTextTeile(liste[0])).forEach(function (el) { ziel.appendChild(el); });
        return;
      }
      var els = liste.map(baueFeld);
      if (els.length === 1) { ziel.appendChild(els[0]); return; }
      var reihe = F.el('<div class="form-reihe"></div>');
      els.forEach(function (x) { reihe.appendChild(x); });
      ziel.appendChild(reihe);
    });
    if (frage) links.insertBefore(baueWiedervorlageFrage(), links.firstChild);
    mehrBox.hidden = !mehrFelder.children.length;
    mehrBox.open = aktiv.felder.some(function (f) { return f.mehr && !(frage && f.name === "follow_up") && !F.leer(aktiv.w[f.name]); });
    dateiInput.value = aktiv.rename ? aktiv.rename.path.split("/").pop() : aktiv.w.datei;
    direct.showRename();
    aktiv.felder.forEach(function (f) { if (f.liste) fuelleListe(f.liste); });
    createMarkdownEditors();
    zeigeLogo();
  }
  function fuelleListe(key) {
    F.ladeIndex().then(function (I) {
      if (document.getElementById("neu-liste-" + key)) return;
      d.insertAdjacentHTML("beforeend", '<datalist id="neu-liste-' + key + '">' + (I[key] || []).map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist>");
    });
  }

  // ---------- markdown editor ----------
  // Fields with markdown: true get OverType (assets/js/third-party/overtype/, MIT, copied unchanged – no external files,
  // see DEPENDENCIES.md), loaded on first use. Its textarea keeps the field's name, so input, preview and draft work as
  // before; if the script can't load, the plain textarea stays. The toolbar can be switched off (🛠️) – off by default
  // on phones, the choice is remembered in this browser.
  var editors = [], TOOLBAR_KEY = "ifsmb-md-toolbar";
  var NAV = typeof navigator !== "undefined" ? navigator : {};
  var IS_MAC = /Mac|iPhone|iPad/.test(NAV.platform || NAV.userAgent || "");
  // shortcut hints shown to visitors (German UI text)
  var MOD = IS_MAC ? "⌘" : "Strg+", SHIFT_MOD = IS_MAC ? "⇧⌘" : "Strg+Umschalt+";
  var LABELS = {
    toolbar: "Formatierung",
    viewModes: { normal: "Bearbeiten", plain: "Nur Text", preview: "Vorschau" },
    buttons: { bold: "Fett", italic: "Kursiv", strikethrough: "Durchgestrichen (" + SHIFT_MOD + "X)", code: "Code", link: "Link einfügen",
      h1: "Überschrift 1", h2: "Überschrift 2", h3: "Überschrift 3", h4: "Überschrift 4", h5: "Überschrift 5", h6: "Überschrift 6",
      bulletList: "Liste", orderedList: "Nummerierte Liste", taskList: "Aufgabenliste", outdent: "Ausrücken", indent: "Einrücken",
      quote: "Zitat", upload: "Datei hochladen", viewMode: "Ansicht", underline: "Unterstrichen (" + MOD + "U)" }
  };
  // Shortcuts on top of OverType's own (⌘B, ⌘I, ⌘K, ⌘E, ⌥⌘1–3, ⇧⌘7/8/9, ⇧⌘.): ⇧⌘X strikethrough (~~ ~~),
  // ⌘U underline. Markdown has no underline – <u>…</u> is HTML that kramdown passes through. Ctrl instead of ⌘ off Mac.
  var STROKE = 'stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"';
  function toggleUnderline(ta) {
    var OPEN = "<u>", CLOSE = "</u>", value = ta.value, from = ta.selectionStart, to = ta.selectionEnd;
    var selected = value.slice(from, to), replacement, start;
    if (selected.length >= OPEN.length + CLOSE.length && selected.indexOf(OPEN) === 0 && selected.slice(-CLOSE.length) === CLOSE) {
      replacement = selected.slice(OPEN.length, -CLOSE.length); start = from;            // tags selected too → remove
    } else if (value.slice(from - OPEN.length, from) === OPEN && value.slice(to, to + CLOSE.length) === CLOSE) {
      ta.setSelectionRange(from - OPEN.length, to + CLOSE.length);                       // tags around → remove
      replacement = selected; start = from - OPEN.length;
    } else {
      replacement = OPEN + selected + CLOSE; start = from + OPEN.length;                  // wrap
    }
    var innerLength = replacement === selected || replacement.indexOf(OPEN) !== 0 ? replacement.length : selected.length;
    ta.focus();
    // insertText keeps undo (⌘Z) working; fallback for browsers without it
    if (!(document.execCommand && document.execCommand("insertText", false, replacement))) {
      ta.setRangeText(replacement);
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }
    ta.setSelectionRange(start, start + innerLength);
  }
  function toolbarButtons() {
    var T = window.toolbarButtons, buttons = (window.defaultToolbarButtons || []).slice();
    if (!T || !buttons.length) return null; // OverType without exports: keep its default toolbar
    var underline = {
      name: "underline", actionId: "toggleUnderline", title: "Unterstrichen (" + MOD + "U)",
      icon: '<svg viewBox="0 0 18 18"><path ' + STROKE + ' d="M5,3v5a4,4,0,0,0,8,0V3"></path><line ' + STROKE + ' x1="4" x2="14" y1="15.5" y2="15.5"></line></svg>',
      action: function (o) { toggleUnderline(o.editor.textarea); }
    };
    var attach = {
      name: "attach", actionId: "insertAttachment", title: t("form.add_files_title", null, "STL, 3MF, G-Code, MP4 oder MP3 an der Cursor-Position einfügen"),
      icon: '<svg viewBox="0 0 18 18"><path ' + STROKE + ' d="M12.5,8.5l-4.6,4.6a2.6,2.6,0,0,1-3.7-3.7l5.3-5.3a1.8,1.8,0,0,1,2.5,2.5L6.9,11.7a0.9,0.9,0,0,1-1.3-1.3L10.2,5.8"></path></svg>',
      action: function (o) {
        var ta = o.editor.textarea;
        if (BODY_FIELDS.indexOf(ta.name) < 0) return;
        ta.setAttribute("data-cursor", String(ta.selectionEnd));
        direct.addFiles(ta.name);
      }
    };
    var internal = {
      name: "internalLink", actionId: "insertInternalLink", title: t("form.internal_link.button", null, "Seite dieser Website verlinken (mit Suche)"),
      icon: '<svg viewBox="0 0 18 18"><path ' + STROKE + ' d="M2.5,8.5L9,3l6.5,5.5M4.5,7.5V15h4"></path><circle ' + STROKE + ' cx="12" cy="12" r="2.3"></circle><line ' + STROKE + ' x1="13.8" x2="16" y1="13.8" y2="16"></line></svg>',
      action: function (o) { openLinkSearch(o.editor.textarea); }
    };
    var i = buttons.indexOf(T.italic);
    buttons.splice(i < 0 ? 2 : i + 1, 0, T.strikethrough, underline);
    if (T.link) { var li = buttons.indexOf(T.link); buttons.splice(li < 0 ? buttons.length : li + 1, 0, internal, attach); }
    else buttons.push(internal, attach);
    return buttons;
  }
  // ---------- link inside the site: search, pick, done ----------
  // Addresses of everything the form already connects this entry with: its fields and the links in the text
  function connectedUrls(state) {
    var out = [], all = F.resources(), add = function (u) { if (u && out.indexOf(u) < 0) out.push(u); };
    state.felder.forEach(function (f) {
      if (f.typ !== "chips" || f.name === "same_as") return;
      [].concat(state.w[f.name] || []).forEach(function (v) { add(f.quelle === "seiten" ? v : F.QUELLEN[f.quelle].beschreibe(v).url); });
    });
    var tags = [].concat(state.w.tags || [], state.w.event_tag || []);
    F.I("projekte").forEach(function (p) { if (p.tag && tags.indexOf(p.tag) >= 0) add(p.url); });
    BODY_FIELDS.forEach(function (n) {
      String(state.w[n] || "").replace(/\]\((?:\{\{\s*['"]([^'"]+)['"]\s*\|\s*relative_url\s*\}\}|(\/[^)\s#?]*))/g, function (_, liquid, path) { add(liquid || path); return ""; });
    });
    return out.filter(function (u) { return all.some(function (x) { return x.wert === u; }); });
  }
  // Connections are public, so a link in the encrypted text is never added. /network/ connects everything anyway.
  function addLinked(state, url) {
    var f = state.felder.filter(function (x) { return x.name === "linked"; })[0];
    if (!f || url === "/network/" || ownAddresses(state.url).indexOf(url) >= 0 || (state.edit && state.edit.rawFields.linked)) return false;
    if (connectedUrls(Object.assign({}, state, { w: Object.assign({}, state.w, { text: "", secret: "" }) })).indexOf(url) >= 0) return false;
    state.w.linked = (state.w.linked || []).concat([url]);
    state.beruehrt.linked = true;
    form.querySelectorAll(".form-chips-feld").forEach(function (x) { x.aktualisiere(); });
    nachAenderung();
    return true;
  }
  function openLinkSearch(ta) {
    var state = aktiv, name = ta.name, range = window.MarkdownBlocks.linkRange(ta.value, ta.selectionStart, ta.selectionEnd), picked = null;
    var box = F.dialog({ id: "internal-link", klasse: "internal-link", titel: t("form.internal_link.title", null, "🔗 Seite dieser Website verlinken") });
    var connected = [];
    var source = {
      leer: true, pagefind: true,
      treffer: function (nq) {
        return F.resources().filter(function (x) { return (nq || connected.indexOf(x.wert) >= 0) && F.passt(nq, x.name, x.wert); }).map(function (x) {
          return connected.indexOf(x.wert) < 0 ? x : Object.assign({}, x, { first: true, typ: "🔗 " + x.typ });
        });
      },
      beschreibe: function (v) { return { name: v }; }
    };
    var field = F.chipFeld({
      label: range.label ? t("form.internal_link.label_selected", { text: range.label }, "Wohin soll „" + range.label + "“ führen?") : t("form.internal_link.label", null, "Welche Seite?"),
      hilfe: t("form.internal_link.help", null, "🔗 = mit diesem Eintrag schon verbunden (steht oben). Leeres Suchfeld zeigt nur diese."),
      quelle: source, einzeln: true, werte: function () { return []; },
      setze: function (v) { picked = v[0]; },
      gewaehlt: function () { setTimeout(function () { box.close(); }, 0); }
    });
    var body = F.el('<div class="internal-link-body"></div>'), input = field.querySelector("input");
    body.appendChild(field);
    box.appendChild(body);
    box.addEventListener("close", function () {
      box.remove();
      if (aktiv !== state) return;
      if (!picked) { ta.focus(); return; }
      var hit = F.resources().filter(function (x) { return x.wert === picked; })[0];
      // Liquid only works in the public text: the encrypted one is rendered in the browser, front matter isn't processed
      var target = name === "text" ? "{{ '" + picked + "' | relative_url }}" : picked;
      window.MarkdownBlocks.applyEdit(ta, window.MarkdownBlocks.link(ta.value, range.from, range.to, target, hit ? hit.name : picked));
      var added = name !== "secret" && addLinked(state, picked);
      status.textContent = "🔗 " + (added ? t("form.internal_link.added_linked", null, "Link eingefügt und bei „Verknüpft“ eingetragen.") : t("form.internal_link.added", null, "Link eingefügt."));
    });
    F.ladeIndex().then(function () {
      if (!box.open) return;
      connected = connectedUrls(state);
      input.dispatchEvent(new Event("input"));
    });
    input.value = range.label;
    box.showModal();
    input.focus();
    input.select(); // the term is a suggestion: typing replaces it
  }
  function onEditorKeydown(e, editor) {
    if (!(IS_MAC ? e.metaKey : e.ctrlKey) || e.altKey) return;
    var key = (e.key || "").toLowerCase();
    if (key === "u" && !e.shiftKey) { e.preventDefault(); editor.performAction("toggleUnderline", e); }
    else if (key === "x" && e.shiftKey) { e.preventDefault(); editor.performAction("toggleStrikethrough", e); }
  }
  // toolbarVisible() reads the remembered choice (default: off on phones), toolbarVisible(bool) stores it
  function toolbarVisible(visible) {
    if (visible != null) { try { localStorage.setItem(TOOLBAR_KEY, visible ? "1" : "0"); } catch (e) { /* storage blocked */ } return visible; }
    try { var stored = localStorage.getItem(TOOLBAR_KEY); if (stored != null) return stored === "1"; } catch (e) { /* storage blocked */ }
    return !(window.matchMedia && window.matchMedia("(max-width: 640px)").matches);
  }
  function destroyEditors() {
    editors.forEach(function (e) { try { e.destroy(); } catch (x) { /* already gone */ } });
    editors = [];
  }
  function createMarkdownEditors() {
    var state = aktiv, fields = aktiv.felder.concat(extraBodyFields()).filter(function (f) { return f.markdown && form.elements[f.name]; });
    if (!fields.length || !window.ladeSkripte) return;
    window.ladeSkripte(["markdown-blocks.js", "third-party/overtype/overtype.min.js"]).then(function () {
      if (aktiv !== state || !window.OverType) return; // dialog closed or reopened meanwhile
      fields.forEach(function (f) {
        var ta = form.elements[f.name], fold = ta && ta.closest("details");
        if (!ta || (fold && !fold.open)) return; // created when its part is opened
        var ed = editors.filter(function (e) { return e.textarea === ta; })[0];
        if (ed) ed.setValue(state.w[f.name] || ""); // folded meanwhile: measure again
        else createEditor(f, state);
      });
    }).catch(function () { /* plain textarea stays */ });
  }
  function createEditor(f, state) {
    var ta = form.elements[f.name];
    if (!ta || ta.tagName !== "TEXTAREA") return;
    var oldField = ta.closest(".form-feld"), visible = toolbarVisible();
    // a <div> instead of the <label>: clicks on the toolbar must not jump into the text
    var field = F.el('<div class="form-feld form-md' + (visible ? "" : " toolbar-hidden") + '"><div class="form-md-head"><span>'
      + esc(f.label) + '</span><button type="button" class="btn btn-ghost btn-small form-md-toggle" aria-pressed="' + visible
      + '" title="Werkzeugleiste ein- oder ausblenden">🛠️ <span class="form-md-toggle-text">Werkzeugleiste</span></button></div>'
      + '<div class="form-md-editor"></div>' + (f.hilfe ? '<small class="form-hilfe">' + esc(f.hilfe) + "</small>" : "") + "</div>");
    oldField.replaceWith(field);
    var editor = new window.OverType(field.querySelector(".form-md-editor"), {
      value: aktiv.w[f.name] || "",
      toolbar: true, toolbarButtons: toolbarButtons() || undefined, labels: LABELS, placeholder: f.platzhalter || "",
      onKeydown: onEditorKeydown,
      fontFamily: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace", fontSize: "14px", lineHeight: 1.6,
      autoResize: true, minHeight: Math.max(6, (f.zeilen || 8) * 1.6) + "em", maxHeight: "60vh",
      spellcheck: true,
      textareaProps: { name: f.name, "aria-label": f.label },
      onChange: function (value) {
        if (aktiv !== state || value === aktiv.w[f.name]) return;
        aktiv.w[f.name] = value;
        nachAenderung();
      }
    })[0];
    editors.push(editor);
    // "➕ Baustein": collapsible block, table, contents … (assets/js/markdown-blocks.js)
    window.MarkdownBlocks.build(field.querySelector(".form-md-head"), function () { return editor.textarea; }, {
      name: f.name, encrypted: f.name === "secret",
      insertVideo: direct.canAttach() ? function (address, again) { return direct.addVideo(address, f.name, again); } : null
    });
    var toggle = field.querySelector(".form-md-toggle");
    toggle.addEventListener("click", function () {
      var show = toggle.getAttribute("aria-pressed") !== "true";
      toolbarVisible(show);
      toggle.setAttribute("aria-pressed", String(show));
      field.classList.toggle("toolbar-hidden", !show);
    });
  }

  // update derived fields and their inputs (except the one being typed in)
  function folge(ausser) {
    folgeWerte(aktiv.felder, aktiv.w, aktiv.beruehrt).forEach(function (n) {
      var input = form && form.elements[n];
      if (input && input !== ausser) input.value = aktiv.w[n];
    });
  }
  function aenderung(e) {
    var t = e.target, n = t.name;
    if (!n || !(n in aktiv.w)) return;
    var v = t.type === "checkbox" ? t.checked : t.value;
    if (v === aktiv.w[n]) return;
    aktiv.w[n] = v;
    aktiv.beruehrt[n] = v !== ""; // emptied → follows again
    folge(t);
    nachAenderung();
  }
  function nachAenderung() {
    folge();
    syncEncrypted(aktiv);
    if (aktiv.w.encrypted && !isLocked(aktiv)) scheduleCryptoEncrypt(aktiv);
    zeigeTeile();
    var media = aktiv.w.encrypted + "/" + !trimText(publicText(aktiv)); // where photos can go depends on it
    if (aktiv.mediaKey !== undefined && aktiv.mediaKey !== media && fotosEl) direct.showPhotos();
    aktiv.mediaKey = media;
    zeigeVorschau();
    speichereEntwurf();
    aktiv.gesendet = false;
    status.textContent = "";
    if (filesEl) direct.showFiles(); // existing attachments: removed from the text → "wird gelöscht"
    zeigeLogo();
  }
  function erstesMarkdownBild(md) {
    var m = String(md || "").match(/!\[[^\]]*\]\(([^)\s]+)\)/);
    return m && !/\.svg$/i.test(m[1]) ? m[1] : "";
  }
  function ersteTextzeile(md) {
    return String(md || "").replace(/!\[[^\]]*\]\([^)]*\)|\{:[^}]*\}/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[#*_>`~]/g, "").split("\n").map(function (z) { return z.trim(); }).filter(Boolean)[0] || "";
  }
  function zeigeVorschau() {
    var text = dateiInhalt();
    if (aktiv.edit) {
      var marked = changedLines(aktiv.edit.source.replace(/\r\n/g, "\n"), text), count = marked.filter(Boolean).length;
      vorschau.innerHTML = text.split("\n").map(function (line, i) { return marked[i] ? '<mark class="changed-line">' + esc(line || " ") + "</mark>" : esc(line); }).join("\n");
      // a change that only deletes lines marks nothing in the new text – compare the whole text
      // a new logo file under the same name changes no line of the YAML, but is a change (#574)
      var changed = count > 0 || text !== aktiv.edit.source.replace(/\r\n/g, "\n") || !!direct.pendingLogo() || !!aktiv.rename;
      submitBtn.disabled = !changed;
      submitBtn.title = changed ? "" : t("form.unchanged_short", null, "Noch nichts geändert");
    } else vorschau.textContent = text;
    if (!socialBox) return;
    var w = aktiv.w, istSeite = aktiv.schema.format !== "yaml";
    socialBox.hidden = !istSeite;
    if (!istSeite) return;
    var bild = w.social_media_preview_image || (!w.encrypted && ((!w.image_is_illustration && !/\.svg$/i.test(w.image || "") && w.image) || w.photo || erstesMarkdownBild(publicText(aktiv)))) || "/assets/images/og-preview.jpg";
    bild = direct.previewFor(bild); // photos not uploaded yet: show the local preview
    if (socialImg.getAttribute("src") !== bild) socialImg.src = bild;
    socialTitel.textContent = w.title || aktiv.schema.titel;
    var codeText = aktiv.felder.some(function (f) { return f.name === "text" && f.code; }); // HTML is no description
    socialBeschr.textContent = (w.summary || w.subtitle || w.role || w.lead || (codeText ? "" : ersteTextzeile(publicText(aktiv))) || siteCfg().title || "").slice(0, 160);
  }

  function fehlt() {
    var leer = aktiv.felder.filter(function (f) { return isRequired(f) && f.typ === "chips" && !aktiv.w[f.name].length; })[0];
    if (leer) return t("form.fill_in", { field: leer.label.replace(/^\W+\s*/, "") }, "Bitte „" + leer.label.replace(/^\W+\s*/, "") + "“ ausfüllen.");
    if (aktiv.w.encrypted && aktiv.crypto && (!aktiv.crypto.wasEncrypted || aktiv.crypto.unlocked) && !aktiv.crypto.password) {
      if (form) oeffneTeil("secret");
      var pwField = form && form.querySelector("[data-crypto-pw]");
      if (pwField) pwField.focus();
      return "Bitte ein Passwort für die Verschlüsselung eingeben.";
    }
    if (aktiv.crypto && aktiv.crypto.drafted) return t("crypto.unlock_draft", null, "Bitte zuerst den verschlüsselten Entwurf mit dem Passwort entsperren (oder verwerfen).");
    if (hasBothEditors(aktiv) && aktiv.w.encrypted && /class=["']encrypted-data["']/i.test(publicText(aktiv))) {
      return t("crypto.public_has_block", null, "Im öffentlichen Text steht ein verschlüsselter Block – bitte entfernen, es darf nur einen geben.");
    }
    if (followUpDue()) {
      var fu = form && form.querySelector("[data-follow-up]");
      if (fu && fu.scrollIntoView) fu.scrollIntoView({ block: "nearest" });
      return t("form.follow_up.answer_first", null, "Die Wiedervorlage ist fällig: bitte ein neues Datum wählen oder „Erledigt“.");
    }
    return aktiv.schema.pruefe && aktiv.schema.pruefe(aktiv.w);
  }
  function anlegen() {
    var fehler = fehlt();
    if (fehler) { status.textContent = "⚠️ " + fehler; return; }
    var state = aktiv;
    function doSubmit() {
      if (aktiv !== state) return;
      if (direct.active()) { direct.submit(); return; }
      if (aktiv.edit) {
        var newText = dateiInhalt();
        if (newText === aktiv.edit.source) { status.textContent = t("form.unchanged", null, "Noch nichts geändert."); return; }
        F.kopierenUndOeffnen(newText, F.githubEdit(aktiv.path), status, function () { getSelection().selectAllChildren(vorschau); });
        var copiedMsg = t("form.copied_github", null, "Kopiert – GitHub ist in einem neuen Tab offen.");
        setTimeout(function () { if (status.textContent === copiedMsg) status.textContent = t("form.copied_paste", null, "Kopiert – im GitHub-Editor alles markieren (⌘A / Strg+A) und einfügen (⌘V / Strg+V)."); }, 50);
        aktiv.gesendet = true;
        return;
      }
      var s = aktiv.schema, inhaltText = dateiInhalt(), datei = aktiv.w.datei.trim();
      var url = F.githubNeu(s.ordner, datei, inhaltText), zuLang = url.length > 8000;
      if (zuLang) url = F.githubNeu(s.ordner, datei);
      F.kopierenUndOeffnen(inhaltText, url, status, function () { getSelection().selectAllChildren(vorschau); });
      if (zuLang) status.textContent = t("form.too_long", null, "Die Datei ist zu lang für die Adresse – sie ist kopiert, bitte im GitHub-Editor einfügen.");
      aktiv.gesendet = true;
    }
    var needsAsyncCrypto = state.w.encrypted && state.crypto && (!state.crypto.wasEncrypted || state.crypto.unlocked) && (!state.crypto.encryptedBlock || state.crypto.encryptedForText !== state.w.secret || state.crypto.encryptedForPw !== state.crypto.password);
    if (!needsAsyncCrypto) {
      doSubmit();
      return;
    }
    submitBtn.disabled = true;
    scheduleCryptoEncrypt(state).then(function () {
      submitBtn.disabled = false;
      doSubmit();
    }, function (err) {
      submitBtn.disabled = false;
      status.textContent = "⚠️ " + ((err && err.message) || "Fehler beim Verschlüsseln.");
    });
  }


  // ---------- direct pull requests (prototype, assets/js/github-api.js + photo-editor.js) ----------
  // With a GitHub token the submit button creates the pull request itself: the file (new or only the changed lines,
  // like before) plus new photos in one commit on a new branch. Without a token everything stays as it was
  // (copy → GitHub's editor). Photos need the token, because they can't be pasted into GitHub's editor.
  // attachments ("📎 Datei"): 3D models, G-code (as a link), videos, audio – embedded where the cursor is, listed under the post
  // (_plugins/galerie.rb); videos bigger than 1080p or not MP4 are shrunk in the browser (video-verkleinern.js)
  var FILE_ACCEPT = ".stl,.3mf,.gcode,.mp4,.m4v,.mov,.webm,.mp3,.m4a";
  var FILE_RE = /\.(stl|3mf|gcode|mp4|m4v|mov|webm|mp3|m4a)$/i, VIDEO_RE = /\.(mp4|m4v|mov|webm)$/i;
  var MAX_FILE_BYTES = 60 * 1024 * 1024;
  // a video the browser could not convert goes up as it is – up to just under GitHub's limit of 100 MB per file
  var MAX_ORIGINAL_BYTES = 95 * 1024 * 1024;
  // "♻️ PR recycling": the choice is remembered in this browser (only the checkbox, not the pull request)
  var RECYCLE_KEY = "ifsmb-pr-recycling";
  // the pull request this browser last saved into from a form – offered first for "♻️" (number only)
  var LAST_PR_KEY = "ifsmb-letzter-pr";
  var IMAGE_FOLDERS = { beitrag: "news", termin: "kalender", projekt: "projekte", "projekt-vergangen": "projekte", geraet: "ausstattung", team: "team", partner: "partner", presse: "presse", herausforderung: "herausforderungen", seite: "seiten", uebersicht: "seiten" };
  var direct = {
    active: function () { return !!(window.GitHubApi && GitHubApi.connected()); },
    // which folder new photos go into: assets/images/<area>/<slug>/ – posts without the date in front, like today
    folder: function () {
      var area = IMAGE_FOLDERS[aktiv.typ] || "news", name = String(aktiv.w.datei || "").replace(/\.(md|ya?ml)$/, "");
      if (area === "news") name = name.replace(/^\d{4}-\d{2}-\d{2}-/, "");
      // pages are all called index.md: name the folder after the page's path (partners/rfflabs/index.md → partners-rfflabs)
      if (area === "seiten") name = String(aktiv.path || name).replace(/(^|\/)index\.(md|html)$/, "").replace(/\.(md|html)$/, "").replace(/\//g, "-");
      return "assets/images/" + area + "/" + (name || "neu") + "/";
    },
    // Error from GitHubApi (err.kind, see github-api.js): message in the status line, plus the matching next step
    showError: function (err) {
      status.textContent = (err.kind === "info" ? "ℹ️ " : "⚠️ ") + err.message + " ";
      if (err.kind === "auth") {
        var b = F.el('<button type="button" class="btn btn-small">' + esc(t("github.reconnect", null, "🔑 Neu verbinden")) + "</button>");
        b.addEventListener("click", function () { GitHubApi.logout(); direct.update(); direct.connectDialog(); });
        status.appendChild(b);
      }
    },
    // Editing: is there already an open pull request that changes this file? Then offer to continue there (same branch,
    // no second PR) – otherwise two people edit the same page in parallel and the second merge conflicts.
    checkOpenPulls: function () {
      var state = aktiv;
      if (!state || !state.edit || state.prBase || !direct.active()) return;
      Promise.all([GitHubApi.openPullsForFile(state.path, true), GitHubApi.whoAmI()]).then(function (res) {
        var prs = res[0].filter(function (pr) { return pr.status !== "removed"; }), me = res[1];
        if (aktiv !== state || state.prBase || !prs.length) return;
        state.openPulls = prs;
        var box = direct.noticeBox();
        var own = prs.filter(function (pr) { return pr.sameRepo && pr.user === me.login; })[0];
        if (own) { // your own open PR: carry on there instead of starting a second one
          direct.pickUp(own, "Du hast diese Seite schon in #" + own.number + " geändert – du arbeitest dort weiter.", true);
          return;
        }
        box.innerHTML = "<strong>⚠️ Diese Seite wird gerade schon geändert:</strong><ul>" + prs.map(function (pr, i) {
          return '<li><a href="' + esc(pr.url) + '" target="_blank" rel="noopener">#' + pr.number + " " + esc(pr.title) + "</a>"
            + (pr.user ? " von @" + esc(pr.user) : "")
            + (pr.sameRepo && me.canPush ? ' <button type="button" class="btn btn-small" data-pr-continue="' + i + '">In #' + pr.number + " mitschicken</button>" : pr.sameRepo ? "" : " (aus einem Fork – dort weiterarbeiten)") + "</li>";
        }).join("") + "</ul><span>Mit „mitschicken“ landet deine Änderung im selben Pull Request – was du schon eingetragen hast, wird übernommen. Sonst entsteht ein eigener Pull Request.</span>";
        box.onclick = function (e) {
          var b = e.target.closest("[data-pr-continue]"); if (b) direct.pickUp(prs[+b.getAttribute("data-pr-continue")]);
        };
      }, function () { /* no check possible – the normal path still works */ });
    },
    // one notice box under the hint line (open PRs, PR mode, carried-over drafts)
    noticeBox: function () {
      var box = d.querySelector(".form-pr-notice");
      if (!box) { box = F.el('<div class="form-pr-notice note small" role="status"></div>'); hinweisEl.after(box); }
      box.onclick = null;
      return box;
    },
    // PR mode: show which PR the form saves into, with a way out ("own pull request instead")
    showPrMode: function (text) {
      var pr = aktiv.prBase, box = direct.noticeBox();
      box.innerHTML = "<strong>✏️ " + esc(text || "Du arbeitest in #" + pr.number + " weiter.") + '</strong> <a href="' + esc(pr.url) + '" target="_blank" rel="noopener">#' + pr.number + " ansehen ↗</a>"
        + " – Speichern ergänzt diesen Pull Request um einen Commit."
        + (aktiv.sent ? "" : ' <button type="button" class="btn btn-small btn-ghost" data-pr-leave>Stattdessen eigener Pull Request</button>');
      box.onclick = function (e) {
        if (!e.target.closest("[data-pr-leave]")) return;
        // keep the form as it is; base stays the PR's state, so on submit only MY changes are merged onto main
        aktiv.prBase = null; aktiv.path = aktiv.mainPath; aktiv.w.datei = aktiv.path.split("/").pop(); // a rename in that PR stays there
        dateiInput.value = (aktiv.rename ? aktiv.rename.path : aktiv.path).split("/").pop();
        box.remove(); direct.update(); speichereEntwurf();
        status.textContent = "Ok – es wird ein eigener Pull Request nur mit deinen Änderungen.";
      };
      direct.update();
    },
    // continue in an open PR: load the file from its branch and carry over what was already typed (merge, K07)
    pickUp: function (pr, text, quiet) {
      var state = aktiv, mine = mineSource(state), base = state.edit.source;
      if (state.pickingUp || (state.prBase && state.prBase.number === pr.number)) return; // already (being) picked up
      state.pickingUp = true;
      status.textContent = "Lade den Stand aus #" + pr.number + " …";
      Promise.all([direct.readFollowing(state.path, pr.branch, state.w.uuid), withMerge()]).then(function (res) {
        var theirs = res[0].text, moved = res[0].path !== state.path;
        if (aktiv !== state) return;
        if (theirs == null) throw new Error("Die Datei gibt es im Branch von #" + pr.number + " nicht.");
        state.prBase = { number: pr.number, url: pr.url, branch: pr.branch };
        if (moved) {
          direct.followTo(state, res[0].path);
          text = t("form.rename.moved_in_pr", { number: pr.number, path: state.path }, "In #" + pr.number + " heißt die Datei jetzt " + state.path + " – du bearbeitest sie dort.");
        }
        var r = mergeSources(base, mine, theirs, secretChanged(state));
        if (r.conflicts.length) { direct.showConflicts(r, theirs, "#" + pr.number); direct.showPrMode(text); return; }
        direct.rebase(theirs, r.build());
        direct.showPrMode(text);
        status.textContent = quiet ? "" : mine === base ? "Stand aus #" + pr.number + " geladen." : "Stand aus #" + pr.number + " geladen – deine Eingaben sind übernommen.";
      }).catch(function (err) { direct.showError(err); }).then(function () { state.pickingUp = false; });
    },
    // put the form onto a new base (the file as it is now on main or a PR branch) with values from result (the merged
    // file, where OWN_BLOCK / BASE_BLOCK say whose secret text it has, see mergeSources). Encrypted pages: if the base still
    // has the block this form has already unlocked, it stays unlocked; otherwise the form is locked again and unlocks with
    // the password it knows (typed or remembered). Secret text typed here is put back once unlocked – unless the merge or
    // a conflict choice took the other version. The public text comes from the merge like everything else.
    rebase: function (baseText, resultText) {
      var state = aktiv, prev = state.crypto, prevSecret = state.w.secret;
      var loaded = readSource(state.schema, baseText, state.path), res = readSource(state.schema, resultText, state.path);
      if (!loaded || !res) throw new Error("Die Datei hat kein Front Matter.");
      state.edit = loaded; state.beruehrt = allTouched();
      state.w = JSON.parse(JSON.stringify(res.w0));
      if (prev && hasCrypto(state)) {
        var sp = splitBody(res.w0.text), own = !!sp && sp.block === OWN_BLOCK, inBase = encryptedParts(loaded.w0);
        if (sp) {
          state.w.encrypted = true;
          var real = own ? prev.drafted && prev.initialEncryptedBlock : sp.block === BASE_BLOCK ? inBase && inBase.block : sp.block;
          if (real) state.w.text = sp.before + real + sp.after;
        }
        initCryptoState(state, true);
        var c = state.crypto;
        if (sp && !c.unreadable) state.w.text = sp.text;
        c.moved = prev.moved;
        if (inBase && !c.unreadable) {
          var restore = function () {
            if (!sp) { state.w.secret = ""; state.w.text = res.w0.text; return; } // encrypted part removed here
            if (own) { state.w.secret = prevSecret; c.password = prev.password; }
          };
          if (keepUnlocked(state, prev)) restore();
          else {
            c.onUnlock = restore;
            withCrypto().then(function (CP) {
              var known = [prev.initialPassword, prev.password, CP.getUnlockedPassword(state.w.uuid), CP.getUnlockedPassword(state.url)]
                .filter(function (x, i, a) { return x && a.indexOf(x) === i; });
              return known.reduce(function (chain, pw) {
                return chain.catch(function () { if (aktiv === state && state.crypto === c) return unlockCryptoForEdit(state, pw, true); });
              }, Promise.reject(new Error("locked")));
            }).catch(function () { /* wrong or no password: the form asks */ });
          }
        } else if (!c.unreadable && !c.drafted) { // the base is plain text, encrypted only in this form
          c.password = prev.password;
          if (own) state.w.secret = prevSecret;
        }
        syncEncrypted(state);
        if (state.w.encrypted) { state.open.secret = true; scheduleCryptoEncrypt(state); }
      }
      baueFelder(); zeigeVorschau(); speichereEntwurf();
    },
    // a draft from earlier that doesn't fit the current file any more: merge it onto the current state (K14/K15)
    restoreDraft: function (draft) {
      var state = aktiv, when = draft.savedAt ? new Date(draft.savedAt) : null;
      var label = when ? when.toLocaleString("de-DE", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "früher";
      withMerge().then(function () {
        var old = readSource(state.schema, draft.source, state.path);
        if (!old || aktiv !== state) return;
        var values = draftValues(old, draft.w), oldParts = encryptedParts(old.w0), draftParts = splitBody(values.text);
        // secret text is only taken from the draft for a page that is not encrypted yet; else the block of the page stays
        if (oldParts) {
          values.encrypted = true;
          values.text = draftParts ? composeBody(oldParts, draftParts.text, oldParts.block) : old.w0.text;
        }
        var mine = editedText(state.schema, old, values);
        if (mine === draft.source) return; // the draft had no changes
        if (draft.pr && direct.active()) { // draft belonged to an open PR: continue there
          state.edit = old;
          state.w = values;
          initCryptoState(state, true);
          baueFelder(); zeigeVorschau();
          direct.pickUp(draft.pr, "Dein Entwurf vom " + label + " gehört zu #" + draft.pr.number + " – du arbeitest dort weiter.");
          return;
        }
        var r = mergeSources(draft.source, mine, state.edit.source, false, !oldParts && draftParts ? draftParts.block : null);
        if (r.conflicts.length) { direct.showConflicts(r, state.edit.source, "der Seite"); status.textContent = "Dein Entwurf vom " + label + " ist älter als die Seite – bitte die Konflikte unten lösen."; return; }
        direct.rebase(state.edit.source, r.build());
        status.textContent = "Dein Entwurf vom " + label + " wurde auf den neuen Stand der Seite übertragen.";
      });
    },
    // Conflict box: one entry per field/passage with the choices; "Übernehmen" puts the form onto theirs + choices
    showConflicts: function (r, theirs, where) {
      var state = aktiv, box = d.querySelector(".form-conflicts");
      if (box) box.remove();
      box = F.el('<section class="form-conflicts" role="alert"></section>');
      function label(c) {
        if (c.where === "secret") return "🔒 Verschlüsselter Text";
        if (c.where === "text") return "Text";
        var f = state.felder.filter(function (x) { return x.name === c.key; })[0];
        return f ? f.label.replace(/^\W+\s*/, "") : c.key || "Feld";
      }
      function show(t) { return t === "" ? '<em class="muted">(leer / gelöscht)</em>' : "<pre>" + esc(t.replace(ENCRYPTED_RE, "🔒 (verschlüsselter Text)")) + "</pre>"; }
      box.innerHTML = "<h3>⚠️ " + r.conflicts.length + (r.conflicts.length === 1 ? " Konflikt" : " Konflikte") + " – bitte entscheiden</h3>"
        + '<p class="small">Seit du angefangen hast, hat jemand in ' + esc(where) + " dieselben Stellen geändert. Was nicht überlappt, ist schon zusammengeführt.</p>"
        + r.conflicts.map(function (c) {
          return '<fieldset class="form-conflict"><legend>' + esc(label(c)) + "</legend>"
            + '<div class="form-conflict-versions"><div><strong>Deine Version</strong>' + show(c.mine) + "</div><div><strong>Neuere Version</strong>" + show(c.theirs) + "</div></div>"
            + '<label><input type="radio" name="' + c.id + '" value="mine" checked> Meine Version</label> '
            + '<label><input type="radio" name="' + c.id + '" value="theirs"> Neuere Version</label>'
            // two versions of an encrypted block can't both stay
            + (c.where === "text" && !/class="encrypted-data"/.test(c.mine + c.theirs) ? ' <label><input type="radio" name="' + c.id + '" value="both"> Beide</label>' : "")
            + "</fieldset>";
        }).join("")
        + '<p><button type="button" class="btn" data-conflicts-apply>✅ Übernehmen</button> <span class="small muted">Danach kannst du alles im Formular noch anpassen und dann senden.</span></p>';
      links.parentNode.insertBefore(box, links);
      submitBtn.disabled = true; submitBtn.title = "Erst die Konflikte oben lösen";
      box.querySelector("[data-conflicts-apply]").addEventListener("click", function () {
        var choices = {};
        r.conflicts.forEach(function (c) { var x = box.querySelector('input[name="' + c.id + '"]:checked'); choices[c.id] = x ? x.value : "mine"; });
        try { direct.rebase(theirs, r.build(choices)); } catch (err) { direct.showError(err); return; }
        box.remove(); submitBtn.disabled = false; submitBtn.title = "";
        status.textContent = "Konflikte gelöst – bitte kurz prüfen und dann senden.";
      });
      box.scrollIntoView({ block: "nearest" });
    },
    // Where photos can be used in this form – derived from the fields the type has, so every resource gets its own
    // uses: gallery in the text, cover/device photo, profile photo, logo (partner card), social media preview.
    slots: function () {
      if (!aktiv) return [];
      var has = function (n) { return aktiv.felder.some(function (f) { return f.name === n; }) && !(aktiv.edit && aktiv.edit.rawFields[n]); };
      var s = [];
      if (!aktiv.schema.format && has("text") && aktiv.felder.some(function (f) { return f.name === "text" && f.markdown; })) {
        // the encrypted text is only offered once there is something in it (or it is still locked)
        var both = hasBothEditors(aktiv) && !!aktiv.w.encrypted;
        if (!aktiv.crypto || !aktiv.crypto.unreadable) s.push({
          id: "gallery", body: "text",
          label: both ? t("form.use_public", null, "🌍 Galerie, öffentlich") : "🖼️ Galerie im Text",
          hilfe: both ? t("form.use_public_help", null, "im öffentlichen Text, für alle sichtbar") : "mehrere Fotos, erscheinen als Galerie"
        });
        if (both) s.push({
          id: "secret", body: "secret",
          label: t("form.use_secret", null, "🔒 Galerie, verschlüsselt"),
          hilfe: t("form.use_secret_help", null, "im verschlüsselten Text, nur mit Passwort sichtbar")
        });
      }
      // a page where everything is encrypted has no public title image (migratePublicImagesToEncrypted)
      var allSecret = !!(aktiv.w && aktiv.w.encrypted && !trimText(publicText(aktiv)));
      if (aktiv.w) {
        if (has("image") && (!allSecret || aktiv.w.image)) s.push({ id: "image", label: aktiv.typ === "geraet" ? "📸 Foto des Geräts" : "📸 Titelbild", feld: "image", alt: has("image_alt") && "image_alt" });
        if (has("photo") && (!allSecret || aktiv.w.photo)) s.push({ id: "photo", label: "🙂 Profilfoto", feld: "photo" });
      }
      if (has("social_media_preview_image")) s.push({
        id: "social",
        label: (aktiv.w && aktiv.w.encrypted) ? "📣 Social-Media-Vorschau (⚠️ unverschlüsselt)" : "📣 Social-Media-Vorschau",
        feld: "social_media_preview_image",
        social: true,
        hilfe: (aktiv.w && aktiv.w.encrypted)
          ? "⚠️ wird auf 1200×630 zugeschnitten und UNVERSCHLÜSSELT gespeichert (für Link-Vorschauen)"
          : "wird auf 1200×630 zugeschnitten"
      });
      return s;
    },
    previewFor: function (v) {
      var hit = null;
      (aktiv && aktiv.photos || []).forEach(function (p) {
        if (v === direct.url(p)) hit = p.preview;
        if (v === direct.url(p, "-social") && p.social) hit = p.social.preview;
      });
      return hit || v;
    },
    url: function (p, variant) { return "/" + p.folder + p.name.replace(/\.jpg$/, (variant || "") + ".jpg"); },
    // ---------- 🏷️ logo (partners, #574) ----------
    logoUrl: function (l) { return "/" + l.path; },
    // the logo file to upload with the pull request – only if it is still the chosen one
    pendingLogo: function () { return aktiv && aktiv.logo && aktiv.w.logo === direct.logoUrl(aktiv.logo) ? aktiv.logo : null; },
    // the logo's file: assets/images/partner/<file name of the partner><.png|.svg> – a free name, unless the file is the
    // partner's own current logo (then it is replaced)
    logoPath: function (ext) {
      var folder = "assets/images/partner", name = F.slugify(String(aktiv.w.datei || "").replace(/\.ya?ml$/, "") || aktiv.w.name, "logo") + ext;
      var own = aktiv.edit && aktiv.edit.w0.logo;
      if (own === "/" + folder + "/" + name) return Promise.resolve(folder + "/" + name);
      return direct.freeFileName(folder, name).then(function (free) { return folder + "/" + free; });
    },
    setLogo: function (logo, url) {
      if (aktiv.logo && aktiv.logo !== logo) URL.revokeObjectURL(aktiv.logo.preview);
      aktiv.logo = logo;
      aktiv.w.logo = url; aktiv.beruehrt.logo = url !== "";
      if (form.elements.logo) form.elements.logo.value = url;
      nachAenderung();
    },
    addLogo: function () {
      if (!direct.active()) { direct.connectDialog(function () { direct.addLogo(); }); return; }
      var state = aktiv, input = F.el('<input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.svg" hidden>');
      document.body.appendChild(input);
      input.addEventListener("change", function () {
        var file = input.files && input.files[0];
        input.remove();
        if (!file) return;
        var svg = /\.svg$/i.test(file.name) || file.type === "image/svg+xml";
        var ready = svg ? file.text().then(function (text) {
          var problem = direct.svgProblem(text, file.size);
          if (problem) throw new Error(problem);
          var blob = new Blob([text], { type: "image/svg+xml" });
          return { full: blob, preview: URL.createObjectURL(blob) };
        }) : window.ladeSkripte(["photo-editor.js"]).then(function () {
          return window.PhotoEditor.open(file, { logo: true, title: t("form.logo_editor_title", null, "🏷️ Logo zuschneiden") });
        });
        ready.then(function (r) {
          if (!r || aktiv !== state) return;
          return direct.logoPath(svg ? ".svg" : ".png").then(function (path) {
            if (aktiv !== state) return;
            direct.setLogo({ path: path, blob: r.full, preview: r.preview }, "/" + path);
            status.textContent = t("form.logo_ready", null, "Logo vorbereitet – hochgeladen wird es mit dem Pull Request.");
          });
        }).catch(function (err) { direct.showError(err); });
      });
      input.click();
    },
    // SVG logos are published as they are: no scripts, no event handlers, nothing loaded from elsewhere (privacy
    // promise in the Impressum) – otherwise a message why, else null
    svgProblem: function (text, size) {
      if (size > 300 * 1024) return t("form.logo_svg_big", null, "Die SVG-Datei ist größer als 300 KB – bitte verkleinern oder als PNG hochladen.");
      if (!/<svg[\s>]/i.test(text)) return t("form.logo_svg_invalid", null, "Das ist keine SVG-Datei.");
      if (/<script|<foreignObject|\son[a-z]+\s*=|javascript:|(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|data:text)|url\(\s*["']?\s*(?:https?:|\/\/)|@import|<!ENTITY/i.test(text)) {
        return t("form.logo_svg_unsafe", null, "Die SVG-Datei enthält Skripte oder lädt etwas von außen – bitte als PNG hochladen.");
      }
      return null;
    },
    uses: function (p, slot) {
      if (slot.body) return linksTo(slot.body === "secret" ? aktiv.w.secret : publicText(aktiv), direct.url(p));
      // after a reload the draft still names NN-social.jpg, but the crop is gone: not in use until it is made again,
      // so one tap on the button opens the editor
      return aktiv.w[slot.feld] === direct.url(p, slot.social ? "-social" : "") && (!slot.social || !!p.social);
    },
    // a photo or file in the public text of a page with an encrypted part: goes up as it is, not as .blob
    isPublic: function (url) { return !!aktiv.w.encrypted && linksTo(publicText(aktiv), url); },
    used: function (p) { return direct.isPublic(direct.url(p)) || direct.slots().some(function (sl) { return direct.uses(p, sl); }); },
    setField: function (name, v) {
      aktiv.w[name] = v; aktiv.beruehrt[name] = v !== "";
      var input = form.elements[name];
      if (input) { input.value = v; if (mehrBox.contains(input) && v) mehrBox.open = true; }
      if (name === "social_media_preview_image" && aktiv.w.encrypted) {
        var warn = form.querySelector("[data-crypto-social-warn]");
        if (warn) warn.textContent = socialWarning();
      }
      nachAenderung();
    },
    assign: function (p, slot) {
      if (direct.uses(p, slot)) return Promise.resolve();
      if (slot.body) {
        if (slot.body === "secret" && isLocked(aktiv)) { direct.askUnlock(); return Promise.resolve(); }
        // public or encrypted, never both
        BODY_FIELDS.forEach(function (n) { if (n !== slot.body && aktiv.w[n]) replaceIn(n, withoutFile(aktiv.w[n], direct.url(p))); });
        if (p.video) { direct.insertBlock(direct.videoLine(p), slot.body); return Promise.resolve(); } // links to YouTube, never in a gallery
        var line = "![" + p.alt.replace(/[\[\]]/g, "") + "](" + direct.url(p) + ")", t = String(aktiv.w[slot.body] || "").replace(/\s+$/, "");
        // directly under a gallery at the end of the text → same gallery, otherwise a new one
        t = /\n\{: \.gallery[^}]*\}$/.test(t) && /\)\n\{: \.gallery[^}]*\}$/.test(t) ? t.replace(/\n(\{: \.gallery[^}]*\})$/, "\n" + line + "\n$1") : t + (t ? "\n\n" : "") + line + "\n{: .gallery}";
        setText(t + "\n", slot.body);
        if (aktiv.open) oeffneTeil(slot.body);
        return Promise.resolve();
      }
      var ready = slot.social && !p.social ? window.ladeSkripte(["photo-editor.js"]).then(function () {
        return window.PhotoEditor.open(new File([p.full], p.name, { type: "image/jpeg" }), { size: [1200, 630], overlay: "/assets/images/og-logo.png", title: "📣 Ausschnitt für die Social-Media-Vorschau (1200×630)" });
      }).then(function (r) { if (r) p.social = r; return r; }) : Promise.resolve(true);
      return ready.then(function (ok) {
        if (!ok) return;
        direct.setField(slot.feld, direct.url(p, slot.social ? "-social" : ""));
        if (slot.alt) direct.setField(slot.alt, p.alt);
      });
    },
    unassign: function (p, slot) {
      if (slot.body) {
        replaceIn(slot.body, withoutFile(aktiv.w[slot.body] || "", direct.url(p)));
      } else {
        direct.setField(slot.feld, "");
        if (slot.alt) direct.setField(slot.alt, "");
      }
    },
    toggle: function (i, slotId) {
      var p = aktiv.photos[i], slot = direct.slots().filter(function (x) { return x.id === slotId; })[0];
      if (!p || !slot) return;
      (direct.uses(p, slot) ? Promise.resolve(direct.unassign(p, slot)) : direct.assign(p, slot))
        .then(direct.showPhotos, function (err) { direct.showError(err); });
    },
    update: function () {
      if (!d || !aktiv) return;
      var on = direct.active();
      githubBtn.textContent = on ? "🔑 GitHub ✓" : t("github.connect", null, "🔑 GitHub verbinden");
      if (on) GitHubApi.whoAmI().then(function (me) { if (direct.active()) githubBtn.textContent = "🔑 @" + me.login; }, function () {});
      githubBtn.title = on ? t("github.connected_title", null, "Mit GitHub verbunden – Pull Requests direkt von hier") : t("github.connect_title", null, "Mit einem GitHub-Token Pull Requests direkt von hier erstellen (mit Fotos)");
      fotosBtn.hidden = !direct.slots().length;
      filesBtn.hidden = !direct.canAttach();
      if (on) {
        var rc = direct.recycleTarget();
        submitBtn.textContent = aktiv.prBase ? t("form.submit_pr_into", { number: aktiv.prBase.number }, "🚀 In #" + aktiv.prBase.number + " speichern")
          : rc ? t("form.submit_pr_recycle", { number: rc.number }, "♻️ An #" + rc.number + " anhängen") : aktiv.edit ? t("form.submit_pr_edit", null, "🚀 Änderung als Pull Request") : t("form.submit_pr_new", null, "🚀 Als Pull Request anlegen");
        stepsEl.innerHTML = "<li>" + esc(aktiv.edit ? t("form.steps_pr_edit", null, "„Als Pull Request“ legt einen neuen Branch mit der geänderten Datei und allen verwendeten Fotos an und öffnet einen Pull Request.")
          : t("form.steps_pr_new", null, "„Als Pull Request“ legt einen neuen Branch mit der neuen Datei und allen verwendeten Fotos an und öffnet einen Pull Request.")) + "</li>"
          + "<li>" + esc(t("form.steps_pr_review", null, "Jemand aus dem Team sieht ihn durch und mergt ihn – dann ist alles nach ein paar Minuten auf der Website.")) + "</li>";
      }
      direct.showPhotos();
      direct.showFiles();
      direct.showRecycling();
      direct.showRename();
    },
    // ---------- 🔀 renaming: another file name = another address (assets/js/rename.js) ----------
    // state.rename = { path (new), url (old address), newUrl, published (old address is live), before (old_urls, event_tag) }
    // until it is sent; state.path stays the file as it is on the target branch. Photos stay in their folder.
    canRename: function () { return !!(aktiv && aktiv.edit && aktiv.felder.some(function (f) { return f.name === "old_urls"; })); },
    showRename: function (error) {
      if (!renameEl) return;
      renameEl.hidden = !direct.canRename();
      if (renameEl.hidden) { renameEl.innerHTML = ""; return; }
      var state = aktiv, rn = state.rename, typed = renameEl.querySelector("[data-rename-name]");
      function button(action, text, cls) { return '<button type="button" class="btn btn-small' + (cls || "") + '" data-rename="' + action + '">' + esc(text) + "</button>"; }
      if (rn) {
        renameEl.innerHTML = "<p>" + (rn.published
          ? t("form.rename.done_html", { from: "<code>" + esc(rn.url) + "</code>", to: "<code>" + esc(rn.newUrl) + "</code>" }, "🔀 Neue Adresse: <code>" + esc(rn.newUrl) + "</code> – <code>" + esc(rn.url) + "</code> leitet dorthin weiter.")
          : t("form.rename.done_new_html", { to: "<code>" + esc(rn.newUrl) + "</code>" }, "🔀 Neue Adresse: <code>" + esc(rn.newUrl) + "</code>")) + "</p>"
          + button("undo", t("form.rename.undo", null, "↩︎ Rückgängig"), " btn-ghost");
        return;
      }
      if (!state.renameOpen) { renameEl.innerHTML = button("open", t("form.rename.button", null, "🔀 Adresse ändern"), " btn-ghost"); return; }
      var value = typed ? typed.value : (state.path.split("/").pop().replace(/\.[a-z]+$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, ""));
      renameEl.innerHTML = '<div class="note"><p>' + esc(t("form.rename.warning", null, "Die Seite bekommt eine neue Adresse. Die alte leitet weiter, und Verweise auf anderen Seiten werden im selben Pull Request angepasst.")) + "</p>"
        + "<label>" + esc(t("form.rename.label", null, "Neuer Name in der Adresse")) + ' <input type="text" data-rename-name spellcheck="false" value="' + esc(value) + '"></label>'
        + (error ? '<p role="alert">⚠️ ' + esc(error) + "</p>" : "")
        + "<p>" + button("apply", t("form.rename.apply", null, "Übernehmen")) + " " + button("cancel", t("form.rename.cancel", null, "Abbrechen"), " btn-ghost") + "</p></div>";
    },
    renameAction: function (action) {
      var state = aktiv;
      if (!state) return;
      if (action === "open") {
        if (!direct.active()) { direct.connectDialog(); return; } // needs a commit that moves the file
        state.renameOpen = true; direct.showRename();
        var input = renameEl.querySelector("[data-rename-name]"); input.focus(); input.select();
      } else if (action === "cancel") {
        state.renameOpen = false; direct.showRename();
      } else if (action === "undo") {
        var before = state.rename.before;
        state.w.old_urls = before.oldUrls;
        if (before.tag != null) state.w.event_tag = before.tag;
        state.rename = null; state.renameOpen = false;
        baueFelder(); nachAenderung();
      } else if (action === "apply") direct.applyRename(state);
    },
    applyRename: function (state) {
      var slug = F.slugify(renameEl.querySelector("[data-rename-name]").value, "");
      var apply = renameEl.querySelector('[data-rename="apply"]');
      if (!slug) { direct.showRename(t("form.rename.empty", null, "Bitte einen Namen eingeben.")); return; }
      apply.disabled = true;
      window.ladeSkripte(["rename.js"]).then(function () {
        var from = PageRename.split(state.path), path = PageRename.withSlug(state.path, slug);
        if (path === state.path) throw new Error(t("form.rename.same", null, "So heißt die Seite schon."));
        return Promise.all([GitHubApi.readFile(state.path), direct.nameTaken(state, path)]).then(function (res) {
          if (aktiv !== state) return;
          if (res[1]) throw new Error(res[1]);
          var url = PageRename.address(state.path, (state.edit.w0.date || "").slice(0, 10), state.url);
          var rn = { path: path, url: url, newUrl: PageRename.address(path, (state.w.date || "").slice(0, 10)), published: res[0] != null,
            before: { oldUrls: state.w.old_urls.slice(), tag: null } };
          state.w.old_urls = PageRename.oldUrls(state.w.old_urls, path, rn.published ? url : null, rn.newUrl);
          if (from.folder === "_projects" && state.w.event_tag === from.slug) { rn.before.tag = from.slug; state.w.event_tag = slug; }
          state.rename = rn; state.renameOpen = false;
          baueFelder(); nachAenderung();
        });
      }).catch(function (err) { if (aktiv === state) direct.showRename(err.message); });
    },
    // is there already a file with this name – on main, on the pull request's branch or in another open one? → message or null
    nameTaken: function (state, path) {
      // in a pull request that already renamed the file, its name on main is free again
      var ownOldName = state.prBase && path === state.mainPath;
      return Promise.all([ownOldName ? null : GitHubApi.readFile(path), state.prBase ? GitHubApi.readFile(path, state.prBase.branch) : null, GitHubApi.openPullsForFile(path)]).then(function (res) {
        var pr = res[2].filter(function (x) { return x.path === path && x.status !== "removed" && !(state.prBase && x.number === state.prBase.number); })[0];
        if (res[0] == null && res[1] == null && !pr) return null;
        return t("form.rename.taken", { path: path }, "Die Datei " + path + " gibt es schon – bitte einen anderen Namen wählen.") + (pr ? " (#" + pr.number + ")" : "");
      });
    },
    // the other files that mention the old name, as they are at commit head, with the new one → [{ path, text }]
    renameReferences: function (state, head) {
      var rn = state.rename, from = PageRename.split(state.path), to = PageRename.split(rn.path), project = from.folder === "_projects";
      var change = { url: [rn.url, rn.newUrl], project: project ? [from.slug, to.slug] : null,
        tag: project && state.edit.w0.event_tag === from.slug && state.w.event_tag === to.slug ? [from.slug, to.slug] : null };
      return fetch("/source/references.json", { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () {
        throw new Error(t("form.rename.no_index", null, "Die Liste der Verweise ließ sich nicht laden – bitte nochmal senden."));
      }).then(function (index) {
        var former = state.w.old_urls.concat(state.mainPath ? [PageRename.address(state.mainPath, (state.edit.w0.date || "").slice(0, 10), state.url)] : []);
        var paths = PageRename.candidates(index, change, former).filter(function (p) { return p !== state.path && p !== rn.path; }), out = [];
        function next() { // a few at a time
          var some = paths.splice(0, 6);
          if (!some.length) return out;
          return Promise.all(some.map(function (p) {
            return GitHubApi.readFile(p, head).then(function (text) {
              var changed = text == null ? null : PageRename.rewrite(p, text, change);
              if (changed !== text) out.push({ path: p, text: changed });
            });
          })).then(next);
        }
        return next();
      });
    },
    // The file at path on a branch or commit – or where it went, if it was renamed there (K33, K36). → { path, text | null }
    readFollowing: function (path, ref, uuid) {
      return GitHubApi.readFile(path, ref).then(function (text) {
        if (text != null) return { path: path, text: text };
        return GitHubApi.findRenamed(path, ref, uuid).then(function (now) {
          if (!now) return { path: path, text: null };
          return GitHubApi.readFile(now, ref).then(function (found) { return { path: found == null ? path : now, text: found }; });
        });
      });
    },
    // the form goes on with the file under its new name; a rename to exactly that name is done with it
    followTo: function (state, path) {
      state.path = path;
      if (state.rename && state.rename.path === path) state.rename = null;
    },
    // ---------- ♻️ PR recycling: add this change to your newest open pull request instead of opening another ----------
    recycleOn: function () {
      var box = recycleBox && recycleBox.querySelector("[data-recycle]");
      return !!(box && box.checked && !recycleBox.hidden);
    },
    // the pull request the form would add to (checkbox on, a candidate found, not already in a PR)
    recycleTarget: function () { return aktiv && !aktiv.prBase && direct.recycleOn() ? aktiv.recycleCandidate || null : null; },
    showRecycling: function () {
      if (!recycleBox || !aktiv) return;
      var state = aktiv, box = recycleBox.querySelector("[data-recycle]"), label = recycleBox.querySelector("[data-recycle-target]");
      if (!direct.active() || state.prBase) { recycleBox.hidden = true; return; }
      var c = state.recycleCandidate, list = state.recycleCandidates || [];
      recycleBox.hidden = !c;
      if (c) {
        // one candidate: its title; several: a choice (the one this browser last saved into is preselected)
        label.innerHTML = list.length > 1
          ? '→ <select data-recycle-select aria-label="' + esc(t("form.recycle_choose", null, "Pull Request auswählen")) + '">' + list.map(function (pr) {
            return '<option value="' + pr.number + '"' + (pr.number === c.number ? " selected" : "") + ">#" + pr.number + " " + esc(pr.title) + "</option>";
          }).join("") + '</select> <a href="' + esc(c.url) + '" target="_blank" rel="noopener" title="#' + c.number + '">↗</a>'
          : '→ <a href="' + esc(c.url) + '" target="_blank" rel="noopener">#' + c.number + "</a> " + esc(c.title);
        recycleBox.title = t("form.recycle_title", { number: c.number }, "Speichern hängt diese Änderung als weiteren Commit an deinen letzten offenen Pull Request #" + c.number + " an, statt einen neuen anzulegen.");
        try { box.checked = localStorage.getItem(RECYCLE_KEY) === "1"; } catch (x) { /* storage blocked */ }
      }
      if (state.recycleLooked) return;
      state.recycleLooked = true; // once per form; after sending the form is in the PR anyway
      GitHubApi.ownFormPulls().then(function (list) {
        if (aktiv !== state) return;
        var last = null;
        try { last = +localStorage.getItem(LAST_PR_KEY) || null; } catch (x) { /* storage blocked */ }
        state.recycleCandidates = list;
        state.recycleCandidate = list.filter(function (pr) { return pr.number === last; })[0] || list[0] || null;
        direct.update();
      }, function () { /* no candidate – the box stays hidden */ });
    },
    // just before sending: is the pull request still open? Then the form saves into it (prBase), else a new one
    applyRecycling: function (state) {
      var c = direct.recycleTarget();
      if (!c) return Promise.resolve();
      return GitHubApi.getPull(c.number).then(function (pr) {
        if (pr.state !== "open") {
          state.recycleCandidate = null; state.recycleLooked = false;
          status.textContent = "♻️ #" + c.number + " ist schon " + (pr.merged ? "gemergt" : "geschlossen") + " – es wird ein neuer Pull Request.";
          return;
        }
        // it is too easy to add to a pull request by accident: ask every time (popup), a new one is one click away
        return direct.confirmRecycle(c, state).then(function (choice) {
          if (choice === "new") return;
          if (choice !== "recycle") throw Object.assign(new Error(t("form.recycle_cancelled", null, "Nicht gesendet.")), { kind: "info" });
          state.prBase = { number: c.number, url: c.url, branch: pr.branch };
          state.recycled = true;
        });
      });
    },
    // "♻️ An #N anhängen?" – which pull request, what goes in. → Promise<"recycle" | "new" | null (closed/cancelled)>
    confirmRecycle: function (c, state) {
      var box = document.getElementById("recycle-confirm");
      if (!box) {
        box = F.dialog({ id: "recycle-confirm", klasse: "recycle-confirm", titel: t("form.recycle_confirm_title", null, "♻️ An einen offenen Pull Request anhängen?") });
        box.insertAdjacentHTML("beforeend", '<div class="recycle-confirm-body"><p data-recycle-text></p>'
          + '<p class="muted small" data-i18n="form.recycle_confirm_hint">' + esc(t("form.recycle_confirm_hint", null, "Alles in einem Pull Request wird zusammen geprüft und gemergt. Passt die Änderung nicht dazu, lieber einen eigenen anlegen.")) + "</p>"
          + '<div class="form-fuss"><button type="button" class="btn btn-small btn-ghost" data-choice="">' + esc(t("form.recycle_confirm_cancel", null, "Abbrechen")) + "</button>"
          + '<button type="button" class="btn btn-small" data-choice="new">' + esc(t("form.recycle_confirm_new", null, "🚀 Eigenen neuen Pull Request")) + "</button>"
          + '<button type="button" class="btn" data-choice="recycle" data-recycle-yes></button></div></div>');
      }
      var path = state.edit ? state.path : state.schema.ordner + "/" + String(state.w.datei || "").trim();
      var link = '<a href="' + esc(c.url) + '" target="_blank" rel="noopener">#' + c.number + " „" + esc(c.title) + "“</a>";
      box.querySelector("[data-recycle-text]").innerHTML = t("form.recycle_confirm_text_html", { link: link, path: "<code>" + esc(path) + "</code>" },
        "Diese Änderung an <code>" + esc(path) + "</code> kommt als weiterer Commit in " + link + ".");
      box.querySelector("[data-recycle-yes]").textContent = t("form.recycle_confirm_yes", { number: c.number }, "♻️ An #" + c.number + " anhängen");
      return new Promise(function (ok) {
        var choice = null;
        function pick(e) { var b = e.target.closest("[data-choice]"); if (!b) return; choice = b.getAttribute("data-choice") || null; box.close(); }
        box.addEventListener("click", pick);
        box.addEventListener("close", function done() {
          box.removeEventListener("click", pick); box.removeEventListener("close", done);
          ok(choice);
        });
        box.showModal();
        box.querySelector('[data-choice="new"]').focus(); // Enter never adds to someone's PR by accident
      });
    },
    // Media panel: one card per photo with a toggle per use.
    // Above: the uses of this form with what is in them right now (also images already in the file).
    showPhotos: function () {
      var photos = aktiv.photos || [], slots = direct.slots();
      direct.savePhotos(aktiv);
      if (!photos.length) { fotosEl.innerHTML = ""; return; }
      function thumbFor(v) {
        var p = photos.filter(function (x) { return v && (v === direct.url(x) || v === direct.url(x, "-social")); })[0];
        return p ? (v === direct.url(p, "-social") && p.social ? p.social.preview : p.preview) : v;
      }
      // boxes only for single images, to show which one is set; a text can have several galleries
      var slotHtml = slots.filter(function (sl) { return !sl.body; }).map(function (sl) {
        var image = aktiv.w[sl.feld];
        return '<li class="media-slot" data-slot="' + sl.id + '"><span class="media-slot-name">' + esc(sl.label) + "</span>"
          + (sl.hilfe ? '<small class="form-hilfe">' + esc(sl.hilfe) + "</small>" : "")
          + (image ? '<span class="media-slot-images"><img src="' + esc(thumbFor(image)) + '" alt=""></span>' : "") + "</li>";
      }).join("");
      var cards = photos.map(function (p, i) {
        var used = direct.used(p);
        return '<li class="media-photo' + (used ? "" : " media-unused") + '" data-photo="' + i + '">'
          + '<img src="' + p.preview + '" alt=""><div class="media-info small"><code>' + esc(p.name) + "</code> " + esc(p.alt)
          + (used ? (direct.isPublic(direct.url(p)) ? "<br><strong data-public-media>" + esc(t("form.file_public", null, "🌍 öffentlich – wird unverschlüsselt hochgeladen")) + "</strong>" : "") : '<br><strong>Noch nicht verwendet</strong> – wird nicht hochgeladen') + '<div class="media-uses">'
          + slots.map(function (sl) { return '<button type="button" class="media-chip" data-toggle="' + sl.id + '" aria-pressed="' + direct.uses(p, sl) + '"' + (sl.hilfe ? ' title="' + esc(sl.hilfe) + '"' : "") + ">" + esc(sl.label) + "</button>"; }).join("")
          + '</div></div><button type="button" class="btn btn-small btn-ghost" data-photo-remove="' + i + '" aria-label="Foto entfernen">✕</button></li>';
      }).join("");
      var socialWarn = (aktiv.w && aktiv.w.encrypted && aktiv.w.social_media_preview_image)
        ? '<p class="note small">' + esc(socialWarning()) + "</p>"
        : "";
      fotosEl.innerHTML = '<p class="media-title"><strong>📷 Fotos</strong> <span class="muted small">' + esc(t("form.photos_hint", null, "– Verwendung beim Foto antippen")) + "</span></p>"
        + socialWarn
        + (slotHtml ? '<ul class="media-slots">' + slotHtml + "</ul>" : "") + '<ul class="media-photos">' + cards + "</ul>";
    },
    clearPhotos: function () {
      (aktiv && aktiv.photos || []).forEach(function (p) { URL.revokeObjectURL(p.preview); if (p.social) URL.revokeObjectURL(p.social.preview); });
      if (aktiv) { aktiv.photos = []; aktiv.photosReady = null; aktiv.photosSaved = true; } if (fotosEl) fotosEl.innerHTML = "";
      if (aktiv) aktiv.files = []; if (filesEl) filesEl.innerHTML = "";
      if (aktiv && aktiv.logo) { URL.revokeObjectURL(aktiv.logo.preview); aktiv.logo = null; }
    },
    // ---------- photos in the draft (assets/js/photo-drafts.js, #129) ----------
    // Keep the prepared photos in IndexedDB until they are sent. Never for a page with encrypted text: there the draft
    // is only the text. → Promise<true if a reload brings them back>
    savePhotos: function (state) {
      var secret = !!state.w.encrypted, list = secret ? [] : state.photos.map(function (p) {
        return { folder: p.folder, name: p.name, alt: p.alt, video: p.video || null, full: p.full, thumb: p.thumb, social: p.social ? p.social.full : null };
      });
      // still loading the stored ones: don't overwrite them, loadPhotos saves when it is done
      if (state.photosReady) return state.photosReady.then(function () { return direct.savePhotos(state); });
      state.photosFor = secret;
      state.photosSaved = !state.photos.length;
      if (!window.PhotoDrafts) return Promise.resolve(false);
      var turn = state.photosTurn = (state.photosTurn || 0) + 1;
      return window.PhotoDrafts.save(state.schluessel, list).then(function (ok) {
        if (turn === state.photosTurn) state.photosSaved = !state.photos.length || (ok && !secret);
        return ok && !secret;
      });
    },
    // when a form opens: bring back the photos of the last time
    loadPhotos: function () {
      var state = aktiv;
      if (!window.ladeSkripte) return;
      var ready = state.photosReady = window.ladeSkripte(["photo-drafts.js"]).then(function () {
        window.PhotoDrafts.cleanUp();
        return window.PhotoDrafts.load(state.schluessel);
      }).catch(function () { return []; }).then(function (list) {
        if (state.photosReady !== ready) return; // discarded or sent meanwhile
        state.photosReady = null;
        if (aktiv !== state || !list.length || state.w.encrypted) return;
        state.photos = list.map(function (p) {
          return { folder: p.folder, name: p.name, alt: p.alt, video: p.video || undefined, full: p.full, thumb: p.thumb, preview: URL.createObjectURL(p.thumb || p.full),
            social: p.social ? { full: p.social, preview: URL.createObjectURL(p.social) } : undefined, restored: true };
        }).concat(state.photos);
        direct.showPhotos(); zeigeVorschau();
        // a more important message (conflicts, open pull request) stays
        if (!status.textContent || status.textContent === t("form.draft_restored", null, "Entwurf wiederhergestellt.")) {
          status.textContent = t("form.photos_restored", { n: list.length }, "Entwurf wiederhergestellt, mit " + list.length + " Foto(s).");
        }
      });
    },
    // would a reload lose something? Photos that could not be stored, files (📎) and a new logo
    unsaved: function () {
      return !!(aktiv && ((aktiv.photos.length && !aktiv.photosSaved) || (aktiv.files || []).some(direct.fileUsed) || direct.pendingLogo()));
    },
    // A draft can be days old: if someone else used the number of a restored photo since, it gets a free one – above all
    // numbers in use, so no two photos swap names. Lines and fields that were in the page already stay as they are.
    renumberRestored: function (state) {
      var folder = direct.folder(), list = state.photos.filter(function (p) { return p.restored && p.folder === folder; });
      function done() { state.photos.forEach(function (p) { delete p.restored; }); }
      if (!list.length) { done(); return Promise.resolve(); }
      return Promise.all([GitHubApi.listFolder(folder, state.prBase && state.prBase.branch), GitHubApi.namesInOpenPulls(folder)]).then(function (res) {
        if (aktiv !== state) return;
        var taken = res[0].concat(res[1]).map(function (n) { return parseInt(n, 10); }).filter(function (n) { return n > 0; });
        var next = Math.max.apply(null, [0].concat(taken, state.photos.map(function (p) { return parseInt(p.name, 10) || 0; })));
        var before = state.edit ? state.edit.source.split("\n") : [], w0 = state.edit ? state.edit.w0 : {}, changed = false;
        list.forEach(function (p) {
          if (taken.indexOf(parseInt(p.name, 10)) < 0) return;
          var from = ["", "-600w", "-social"].map(function (v) { return direct.url(p, v); });
          p.name = F.zwei(++next) + ".jpg";
          var to = ["", "-600w", "-social"].map(function (v) { return direct.url(p, v); });
          Object.keys(state.w).forEach(function (n) {
            if (typeof state.w[n] !== "string") return;
            if (BODY_FIELDS.indexOf(n) < 0 && state.w[n] === w0[n]) return;
            state.w[n] = state.w[n].split("\n").map(function (line) {
              return before.indexOf(line) >= 0 ? line : from.reduce(function (l, f, i) { return l.split(f).join(to[i]); }, line);
            }).join("\n");
          });
          changed = true;
        });
        done();
        if (changed) { baueFelder(); direct.showPhotos(); zeigeVorschau(); speichereEntwurf(); }
      });
    },
    removePhoto: function (i) {
      var p = aktiv.photos[i];
      direct.slots().forEach(function (sl) { if (direct.uses(p, sl)) direct.unassign(p, sl); });
      aktiv.photos.splice(i, 1);
      URL.revokeObjectURL(p.preview);
      direct.showPhotos();
    },
    // next free number NN in the folder: existing files on GitHub (incl. .blob) + photos added in this form
    nextNumber: function (folder) {
      return Promise.all([GitHubApi.listFolder(folder, aktiv.prBase && aktiv.prBase.branch), GitHubApi.namesInOpenPulls(folder), aktiv.photosReady]).then(function (res) {
        var taken = (aktiv.photos || []).map(function (p) { return parseInt(p.name, 10); });
        res[0].concat(res[1]).forEach(function (n) { var m = n.match(/^(\d+)(-\w+)?\.(jpe?g|png|webp)(\.blob)?$/i); if (m) taken.push(+m[1]); });
        return taken.reduce(function (a, b) { return Math.max(a, b); }, 0) + 1;
      });
    },
    addPhotos: function () {
      if (!direct.active()) { direct.connectDialog(function () { direct.addPhotos(); }); return; }
      var input = F.el('<input type="file" accept="image/*" multiple hidden>');
      document.body.appendChild(input);
      input.addEventListener("change", function () {
        var files = Array.prototype.slice.call(input.files || []), folder = direct.folder(), added = [];
        input.remove();
        if (!files.length) return;
        window.ladeSkripte(["photo-editor.js"]).then(function () {
          return files.reduce(function (p, file) {
            return p.then(function () {
              return window.PhotoEditor.open(file).then(function (r) {
                if (!r) return;
                return direct.nextNumber(folder).then(function (nr) {
                  var photo = { folder: folder, name: F.zwei(nr) + ".jpg", full: r.full, thumb: r.thumb, alt: r.alt, preview: r.preview };
                  aktiv.photos.push(photo); added.push(photo);
                  direct.savePhotos(aktiv);
                });
              }, function (err) { status.textContent = "⚠️ " + file.name + ": " + err.message; });
            });
          }, Promise.resolve());
        }).then(function () {
          if (!added.length) return;
          // with only one use there is nothing to choose; otherwise the photos wait in the panel
          var slots = direct.slots();
          var chain = slots.length === 1 ? added.reduce(function (pr, p) { return pr.then(function () { return direct.assign(p, slots[0]); }); }, Promise.resolve()) : Promise.resolve();
          return chain.then(function () {
            direct.showPhotos();
            var text = added.length + " Foto(s) vorbereitet – " + (slots.length === 1 ? "eingefügt" : "jetzt eine Verwendung wählen") + ". Hochgeladen wird mit dem Pull Request", state = aktiv;
            status.textContent = text + ".";
            return direct.savePhotos(state).then(function (ok) {
              if (aktiv === state && status.textContent === text + ".") status.textContent = text + (ok ? " (bis dahin im Entwurf auf diesem Gerät gespeichert)." : " (nicht im Entwurf gespeichert).");
            });
          });
        }).catch(function (err) { direct.showError(err); });
      });
      input.click();
    },
    // ---------- YouTube ("➕ Baustein", assets/js/youtube.js) ----------
    videoLine: function (p) { return window.YouTubeVideo.markdown(p.alt, direct.url(p), p.video); },
    // The preview image becomes a photo of the page (uploaded with the pull request, also usable as social preview), the
    // text gets a linked image. → Promise<message for the menu> ("" = inserted)
    addVideo: function (address, name, again) {
      var state = aktiv, folder = direct.folder();
      return window.ladeSkripte(["youtube.js"]).then(function () {
        var Y = window.YouTubeVideo, v = Y.parse(address);
        if (!v) return t("form.blocks.youtube_invalid", null, "Das ist keine Adresse eines YouTube-Videos.");
        if (!direct.active()) {
          direct.connectDialog(again);
          return t("form.blocks.youtube_connect", null, "Das Vorschaubild geht mit dem Pull Request hoch – dafür bitte zuerst mit GitHub verbinden.");
        }
        return Promise.all([Y.preview(v.id), Y.meta(v.id), direct.nextNumber(folder)]).then(function (r) {
          if (aktiv !== state) return "";
          if (!r[0]) return t("form.blocks.youtube_missing", null, "YouTube kennt dieses Video nicht (gelöscht oder privat?).");
          var p = { folder: folder, name: F.zwei(r[2]) + ".jpg", full: r[0].full, thumb: r[0].thumb, alt: Y.description(r[1]), preview: URL.createObjectURL(r[0].full), video: v.url };
          state.photos.push(p);
          direct.insertBlock(direct.videoLine(p), name);
          direct.showPhotos();
          status.textContent = "▶ " + t("form.blocks.youtube_added", null, "Video eingefügt – die Beschreibung in [ ] gern anpassen. Das Vorschaubild geht mit dem Pull Request hoch.");
          return "";
        });
      }).catch(function () { return t("form.blocks.youtube_failed", null, "YouTube war nicht erreichbar – bitte noch einmal versuchen (vielleicht blockiert eine Browser-Erweiterung die Anfrage)."); });
    },
    // ---------- attachments (📎) ----------
    fileFolder: function () { return direct.folder().replace(/^assets\/images\//, "assets/dateien/"); },
    fileUrl: function (f) { return "/" + f.folder + f.name; },
    fileUsed: function (f) { return BODY_FIELDS.some(function (n) { return String(aktiv.w[n] || "").indexOf(direct.fileUrl(f)) >= 0; }); },
    // "Mein Modell (v2).3MF" → "mein-modell-v2.3mf"; videos that get shrunk become .mp4
    fileName: function (name, ext) {
      var m = String(name).match(/\.([a-z0-9]+)$/i), base = String(name).replace(/\.[^.]+$/, "");
      return F.slugify(base, "datei") + "." + (ext || (m ? m[1].toLowerCase() : "bin"));
    },
    // a free name in the folder: existing files on GitHub, in open PRs and added in this form → "-2", "-3" …
    freeFileName: function (folder, name) {
      return Promise.all([GitHubApi.listFolder(folder, aktiv.prBase && aktiv.prBase.branch), GitHubApi.namesInOpenPulls(folder)]).then(function (res) {
        var taken = res[0].concat(res[1]).concat((aktiv.files || []).filter(function (f) { return f.folder === folder; }).map(function (f) { return f.name; }))
          .concat(((aktiv.crypto && aktiv.crypto.attachments) || []).map(function (a) { return String(a.name).replace("/" + folder.replace(/\/$/, "") + "/", ""); }));
        var base = name.replace(/\.[^.]+$/, ""), ext = name.slice(base.length), n = 1, out = name;
        while (taken.indexOf(out) >= 0) out = base + "-" + (++n) + ext;
        return out;
      });
    },
    // the Markdown text field (OverType's textarea or the plain one)
    textArea: function (name) {
      var ed = editors.filter(function (e) { return e.textarea && e.textarea.name === name; })[0];
      return ed ? ed.textarea : form.elements[name];
    },
    // put a block (an embed line) at the cursor as its own paragraph – at the end of the line the cursor is in;
    // without a cursor in the text (never clicked into it) at the end. name: the field (default: the text)
    insertBlock: function (line, name) {
      name = name || "text";
      if (aktiv.open) oeffneTeil(name); // a folded editor can't take the focus
      var ta = direct.textArea(name), text = String(aktiv.w[name] || "");
      var pos = ta && ta.getAttribute("data-cursor") != null ? Math.min(+ta.getAttribute("data-cursor"), text.length) : text.length;
      var eol = text.indexOf("\n", pos); pos = eol < 0 ? text.length : eol;
      var before = text.slice(0, pos), after = text.slice(pos);
      var pre = !before.trim() ? "" : /\n\n$/.test(before) ? "" : /\n$/.test(before) ? "\n" : "\n\n";
      var post = /^\n\n/.test(after) ? "" : /^\n/.test(after) ? "\n" : "\n\n";
      var end0 = pos;
      if (!after.trim()) { post = "\n"; end0 = text.length; after = ""; } // at the end: replace trailing blank lines
      var ins = pre + line + post;
      if (ta) {
        ta.focus();
        ta.setSelectionRange(pos, end0);
        // insertText keeps undo (⌘Z) working; fallback for browsers without it. It types into whatever has the focus – never
        // use it if that is another field (a secret file name would end up in the public title)
        if (!(document.activeElement === ta && document.execCommand && document.execCommand("insertText", false, ins) && ta.value.indexOf(line) >= 0)) {
          ta.value = before + ins + after;
          ta.dispatchEvent(new Event("input", { bubbles: true }));
        }
        var end = before.length + ins.length - post.length;
        ta.setSelectionRange(end, end);
        ta.setAttribute("data-cursor", String(end));
        if (aktiv.w[name] !== ta.value) { aktiv.w[name] = ta.value; nachAenderung(); }
      } else setText(before + ins + after, name);
    },
    canAttach: function () {
      return direct.slots().some(function (sl) { return sl.id === "gallery"; });
    },
    // the encrypted text is needed, but still locked: show where the password goes
    askUnlock: function () {
      oeffneTeil("secret");
      var pw = form.querySelector("[data-crypto-unlock-pw]");
      if (pw) pw.focus();
      status.textContent = "🔒 " + t("crypto.unlock_first", null, "Bitte zuerst den verschlüsselten Text mit dem Passwort entsperren.");
    },
    // field for a file added with the button in the footer: where the cursor was last, else the public text – but on a
    // page where everything is encrypted the encrypted text (null: still locked)
    defaultBody: function () {
      var last = aktiv.lastBody;
      if (last && form.elements[last]) return last;
      if (!aktiv.w.encrypted || trimText(publicText(aktiv))) return "text";
      return isLocked(aktiv) ? null : "secret";
    },
    // name: field the file goes into (toolbar of a public text; those are open without the password), default: defaultBody
    addFiles: function (name) {
      if (!direct.canAttach()) return;
      name = name || direct.defaultBody();
      if (!name || (name === "secret" && isLocked(aktiv))) { direct.askUnlock(); return; }
      if (!direct.active()) { direct.connectDialog(function () { direct.addFiles(name); }); return; }
      var input = F.el('<input type="file" accept="' + FILE_ACCEPT + '" multiple hidden>');
      document.body.appendChild(input);
      input.addEventListener("change", function () {
        var picked = Array.prototype.slice.call(input.files || []), folder = direct.fileFolder(), state = aktiv;
        input.remove();
        picked.reduce(function (chain, file) {
          return chain.then(function () { if (aktiv === state) return direct.addFile(file, folder, name); });
        }, Promise.resolve()).catch(function (err) { direct.showError(err); });
      });
      input.click();
    },
    addFile: function (file, folder, field) {
      if (!FILE_RE.test(file.name)) { status.textContent = "⚠️ " + file.name + ": " + t("form.file_type", null, "nur STL, 3MF, G-Code, MP4 (oder MOV), MP3 oder M4A"); return Promise.resolve(); }
      var ready = VIDEO_RE.test(file.name) ? direct.prepareVideo(file) : Promise.resolve(file);
      return ready.then(function (blob) {
        if (!blob) return;
        var asIs = blob === file && VIDEO_RE.test(file.name), limit = asIs ? MAX_ORIGINAL_BYTES : MAX_FILE_BYTES;
        if (blob.size > limit) {
          throw Object.assign(new Error(file.name + ": " + Math.round(blob.size / 1048576) + " MB – höchstens " + Math.round(limit / 1048576) + " MB pro Datei"
            + (asIs ? " (GitHub nimmt keine Dateien über 100 MB; das Video ließ sich im Browser nicht verkleinern – bitte kürzen oder vorher verkleinern)." : ".")), { kind: "info" });
        }
        var name = direct.fileName(file.name, blob !== file ? "mp4" : null);
        return direct.freeFileName(folder, name).then(function (free) {
          var f = { folder: folder, name: free, blob: blob, size: blob.size, original: file.name, shrunk: blob !== file, asIs: asIs ? (direct.videoFailure || "nicht verkleinert") : "" };
          aktiv.files.push(f);
          var alt = file.name.replace(/\.[^.]+$/, "").replace(/[\[\]]/g, "");
          // there is no viewer for G-code: a normal link (it is listed under "📎 Dateien" like the others)
          direct.insertBlock((/\.gcode$/i.test(free) ? "" : "!") + "[" + alt + "](" + direct.fileUrl(f) + ")", field);
          direct.showFiles();
          status.textContent = "📎 " + free + " " + t("form.file_added", null, "eingefügt – Beschreibung in [ ] gern anpassen. Hochgeladen wird mit dem Pull Request.")
            + (direct.isPublic(direct.fileUrl(f)) ? " " + t("form.file_public", null, "🌍 öffentlich – wird unverschlüsselt hochgeladen") : "")
            + (f.asIs ? " ⚠️ Video im Original (" + f.asIs + ") – evtl. mit Standort in den Metadaten." : "");
        });
      }).catch(function (err) { status.textContent = "⚠️ " + ((err && err.message) || err); });
    },
    // videos are always recorded again in the browser (takes as long as the video): at most 1080p, MP4, no metadata
    // (phones store the location in videos)
    // If anything goes wrong (browser can't open or record the video, encoder won't start …), the video goes up as it
    // is, 4K included – an upload never fails because of the conversion (direct.videoFailure says why, for the list).
    prepareVideo: function (file) {
      direct.videoFailure = "";
      return direct.convertVideo(file).catch(function (err) {
        filesBtn.disabled = submitBtn.disabled = false;
        direct.videoFailure = (err && err.message) || "Fehler beim Verkleinern";
        return file;
      });
    },
    convertVideo: function (file) {
      return window.ladeSkripte(["video-verkleinern.js"]).then(function () {
        var V = window.VideoVerkleinern;
        return V.check(file, MAX_FILE_BYTES).then(function (info) {
          if (!info.needed) return file;
          var label = "🎬 " + file.name + ": " + info.reason + " – wird als MP4 " + (function (s) { return s.width + "×" + s.height; })(V.targetSize(info.width, info.height)) + " neu aufgenommen";
          status.textContent = label + " … (Tab bitte offen lassen)";
          filesBtn.disabled = submitBtn.disabled = true;
          return V.shrink(file, {
            maxBytes: MAX_FILE_BYTES,
            onProgress: function (k) { status.textContent = label + " … " + Math.round(k * 100) + " % (Tab bitte offen lassen)"; },
            start: function (go) {
              status.textContent = label + ". ";
              var b = F.el('<button type="button" class="btn btn-small">▶ Verkleinern starten</button>');
              b.addEventListener("click", function () { b.remove(); go(); });
              status.appendChild(b);
            }
          }).then(function (blob) {
            filesBtn.disabled = submitBtn.disabled = false;
            return blob;
          }, function (err) { filesBtn.disabled = submitBtn.disabled = false; throw err; });
        });
      });
    },
    // Attachments the page already has (editing): every /assets/dateien/ file the loaded text points to.
    // own: in this page's folder – only those are deleted from the repository when their embed leaves the text
    // (files elsewhere may be used by other pages too; then only the embed goes).
    // Photos too: every image under /assets/images/ in the loaded text (kind "photo"); it counts as used while the
    // file still points to it anywhere (text or a field like image:), and deleting takes NN.jpg, -600w and -social.
    existingFiles: function () {
      if (!aktiv || !aktiv.edit || (aktiv.crypto && aktiv.crypto.unreadable)) return [];
      // locked: the files of the public text are listed, but none is deleted – the secret text may show them too
      var locked = isLocked(aktiv);
      var src = String(aktiv.edit.source || ""), text = publicText(aktiv) + "\n" + (aktiv.w.secret || ""), whole = dateiInhalt() + "\n" + (aktiv.w.secret || ""), seen = {}, out = [];
      var ownFiles = "/" + direct.fileFolder(), ownPhotos = "/" + direct.folder();
      var re = /!?\[[^\]]*\]\((\/assets\/(?:dateien\/[^)\s]+|images\/[^)\s]+\.(?:jpe?g|png|webp|gif)))\)/gi, m;
      while ((m = re.exec(src))) {
        var url = m[1], photo = /^\/assets\/images\//.test(url);
        if (seen[url]) continue;
        seen[url] = true;
        // for "↩︎ Zurückholen": the whole line if it is only this embed/link, else just the link from the sentence
        var line = src.split("\n").filter(function (l) { return l.indexOf("(" + url + ")") >= 0; })[0] || m[0];
        if (withoutFile(line, url).trim()) line = m[0];
        out.push({ url: url, name: url.split("/").pop(), kind: photo ? "photo" : "file", own: url.indexOf(photo ? ownPhotos : ownFiles) === 0,
          used: (photo ? whole : text).indexOf(url) >= 0, locked: locked, line: line.trim() });
      }
      return out.concat(encryptedFiles(aktiv).filter(function (f) { return !seen[f.url]; }));
    },
    // repository paths to delete for an existing entry: a photo with its -600w and -social versions, unless the
    // file still points to one of them (e.g. social_media_preview_image)
    deletePaths: function (f) {
      if (f.encrypted) return [f.blob.slice(1)];
      var rel = f.url.slice(1);
      if (f.kind !== "photo") return [rel];
      var whole = dateiInhalt(), base = rel.replace(/(-600w|-social)?(\.[a-z0-9]+)$/i, "$2");
      return [base, base.replace(/(\.[a-z0-9]+)$/i, "-600w$1"), base.replace(/(\.[a-z0-9]+)$/i, "-social$1")]
        .filter(function (p) { return whole.indexOf("/" + p) < 0; });
    },
    // existing own attachments whose embed is gone → deleted with the pull request
    filesToDelete: function () { return direct.existingFiles().filter(function (f) { return f.own && !f.used && !f.locked; }); },
    removeExisting: function (i) {
      var f = direct.existingFiles()[i]; if (!f) return;
      if (f.encrypted && !targetsOf(publicText(aktiv) + "\n" + aktiv.w.secret, f.url).length) { direct.drop(f, true); return; }
      changeBody(function (text) { return (f.encrypted ? targetsOf(text, f.url) : [f.url]).reduce(withoutFile, text); });
    },
    undoRemoveExisting: function (i) {
      var f = direct.existingFiles()[i]; if (!f || f.used) return;
      if (f.encrypted && !f.linked) { direct.drop(f, false); return; }
      direct.insertBlock(f.kind === "photo" && /^!\[/.test(f.line) ? f.line + "\n{: .gallery}" : f.line, f.encrypted ? "secret" : "text");
    },
    // an encrypted file no text points to: delete it / keep it
    drop: function (f, on) {
      aktiv.dropped = aktiv.dropped || {};
      if (on) aktiv.dropped[f.url] = true; else delete aktiv.dropped[f.url];
      nachAenderung(); direct.showFiles();
    },
    // short help under "📎 Fotos und Dateien": which gallery classes exist (_plugins/galerie.rb) and the rules
    galleryHelp: function () {
      var opt = function (cls, key, fb) { return "<li><code>" + esc(cls) + "</code> – " + esc(t(key, null, fb)) + "</li>"; };
      return '<details class="media-help small"><summary>' + esc(t("form.gallery_help", null, "Galerie-Optionen")) + "</summary><ul>"
        + opt("{: .gallery}", "form.gallery_help_default", "Raster mit Bildunterschrift (Alt-Text); ein einzelnes Bild wird groß")
        + opt("{: .gallery .gallery-small}", "form.gallery_help_small", "kleine Vorschaubilder ohne Unterschrift – ein Klick öffnet das Foto groß")
        + opt("{: .gallery .gallery-single}", "form.gallery_help_single", "jedes Bild in voller Breite, untereinander")
        + "</ul><p>" + esc(t("form.gallery_help_rules", null, "Bilder ohne Leerzeile untereinander, die Zeile mit {: …} direkt darunter; eine Leerzeile beginnt eine neue Galerie. Jedes Bild braucht einen Alt-Text.")) + "</p></details>";
    },
    showFiles: function () {
      var files = (aktiv && aktiv.files) || [], existing = direct.existingFiles();
      if (!files.length && !existing.length) { filesEl.innerHTML = ""; return; }
      var hasPhotos = existing.some(function (f) { return f.kind === "photo"; });
      filesEl.innerHTML = '<p class="media-title"><strong>📎 ' + esc(hasPhotos ? t("form.files_photos_title", null, "Fotos und Dateien") : t("form.files_title", null, "Dateien")) + "</strong></p>"
        + (hasPhotos ? direct.galleryHelp() : "") + "<ul class=\"media-files\">"
        + existing.map(function (f, i) {
          var label = f.used ? '<span class="muted small">' + esc(f.encrypted && !f.linked ? t("form.file_orphan", null, "steht nicht im Text") : t("form.file_existing", null, "schon auf der Seite")) + "</span>"
            : '<strong class="small">' + esc(f.own && f.locked ? t("form.file_locked", null, "nicht mehr eingebunden (Datei bleibt – zum Löschen erst den verschlüsselten Text entsperren)") : f.own ? t("form.file_will_delete", null, "🗑️ wird mit dem Pull Request gelöscht") : t("form.file_unlinked", null, "nicht mehr eingebunden (Datei bleibt, sie liegt nicht im Ordner dieser Seite)")) + "</strong>";
          return '<li class="media-file' + (f.used ? "" : " media-unused") + '" data-existing-file="' + esc(f.name) + '">'
            + (f.encrypted ? '<span title="' + esc(t("form.file_encrypted", null, "verschlüsselt")) + '">🔒</span> ' : f.kind === "photo" ? '<img class="media-file-thumb" src="' + esc(f.url) + '" alt="" loading="lazy">' : "")
            + "<code>" + esc(f.name) + "</code> " + label
            + (f.used
              ? ' <button type="button" class="btn btn-small btn-ghost" data-existing-remove="' + i + '" aria-label="' + esc(t("form.file_delete", null, "Datei entfernen")) + '" title="' + esc(t("form.file_delete", null, "Datei entfernen")) + '">✕</button>'
              : ' <button type="button" class="btn btn-small btn-ghost" data-existing-undo="' + i + '">' + esc(t("form.file_undo", null, "↩︎ Zurückholen")) + "</button>")
            + "</li>";
        }).join("")
        + files.map(function (f, i) {
          var used = direct.fileUsed(f);
          return '<li class="media-file' + (used ? "" : " media-unused") + '"><code>' + esc(f.name) + "</code> <span class=\"muted small\">"
            + (f.size / 1048576).toFixed(1).replace(".", ",") + " MB" + (f.shrunk ? " · neu aufgenommen aus " + esc(f.original) : "") + "</span>"
            + (f.asIs ? ' <span class="small" title="' + esc(f.asIs) + '">⚠️ Original, nicht verkleinert</span>' : "")
            + (hasBothEditors(aktiv) && (aktiv.w.encrypted || !used) ? ' <span class="media-uses">' + [["text", linksTo(publicText(aktiv), direct.fileUrl(f)), t("form.file_use_public", null, "🌍 Öffentlich")], ["secret", linksTo(aktiv.w.secret, direct.fileUrl(f)), t("form.file_use_secret", null, "🔒 Verschlüsselt")]].slice(0, aktiv.w.encrypted ? 2 : 1).map(function (x) {
              return '<button type="button" class="media-chip" data-file-move="' + x[0] + '" data-file-index="' + i + '" aria-pressed="' + x[1] + '">' + esc(x[2]) + "</button>";
            }).join("") + "</span>" : "")
            + (used ? "" : ' <strong class="small">Nicht mehr im Text – wird nicht hochgeladen</strong>')
            + ' <button type="button" class="btn btn-small btn-ghost" data-file-remove="' + i + '" aria-label="Datei entfernen">✕</button></li>';
        }).join("") + "</ul>";
    },
    // 🌍/🔒 on a file: move its line into the other text
    moveFile: function (i, name) {
      var f = aktiv.files[i]; if (!f) return;
      if (name === "secret" && isLocked(aktiv)) { direct.askUnlock(); return; }
      var url = direct.fileUrl(f), text = BODY_FIELDS.map(function (n) { return aktiv.w[n] || ""; }).join("\n");
      var line = (text.match(new RegExp("!?\\[[^\\]]*\\]\\(" + url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\)")) || [])[0]
        || (/\.gcode$/i.test(f.name) ? "" : "!") + "[" + f.name + "](" + url + ")";
      BODY_FIELDS.forEach(function (n) { if (n !== name && aktiv.w[n]) replaceIn(n, withoutFile(aktiv.w[n], url)); });
      if (!linksTo(aktiv.w[name], url)) direct.insertBlock(line, name);
      oeffneTeil(name);
      direct.showFiles();
    },
    removeFile: function (i) {
      var f = aktiv.files[i]; if (!f) return;
      var url = direct.fileUrl(f);
      changeBody(function (text) { return withoutFile(text, url); });
      aktiv.files.splice(i, 1);
      direct.showFiles();
    },
    imageFromPull: function (img) {
      var src = img.getAttribute("src") || "", pr = aktiv && aktiv.prBase;
      // only site paths: a blob: URL that fails too doesn't match, so there is no loop; the cache keeps it to one request
      if (!pr || !/^\/assets\/[^?#]+\.(jpe?g|png|webp|gif)$/i.test(src) || !direct.active()) return;
      var cache = direct.prImages = direct.prImages || {}, key = pr.branch + ":" + src;
      var load = cache[key] || (cache[key] = GitHubApi.readBinaryFile(src.slice(1), pr.branch).then(function (bytes) {
        if (!bytes) return null;
        return URL.createObjectURL(new Blob([bytes], { type: /\.png$/i.test(src) ? "image/png" : /\.webp$/i.test(src) ? "image/webp" : /\.gif$/i.test(src) ? "image/gif" : "image/jpeg" }));
      }).catch(function () { return null; }));
      load.then(function (url) { if (url && img.getAttribute("src") === src) img.src = url; });
    },
    // the key the page was saved with (before this change)
    savedKey: function (CP, c) {
      var kdf = c.initialPayload.kdf, bin = atob(kdf.salt), salt = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) salt[i] = bin.charCodeAt(i);
      return CP.deriveKey(c.initialPassword || c.password, salt, kdf.iterations || 600000);
    },
    // New password → new key: the encrypted files that stay are encrypted anew, otherwise nobody could open them (and the
    // page) any more. If one can't be read, nothing is sent.
    reencryptAttachments: function (state, files, newKey) {
      var c = state.crypto;
      if (!c || !c.wasEncrypted || !c.unlocked || !c.initialPayload || c.password === c.initialPassword) return Promise.resolve();
      var drop = droppedNames(state), ref = state.prBase && state.prBase.branch;
      var keep = c.attachments.filter(function (a) { return a.name && drop.indexOf(a.name) < 0; });
      if (!keep.length) return Promise.resolve();
      return withCrypto().then(function (CP) {
        return direct.savedKey(CP, c).then(function (oldKey) {
          return Promise.all(keep.map(function (a) {
            var path = String(a.blob || a.name + ".blob").replace(/^\//, "");
            return GitHubApi.readBinaryFile(path, ref).then(function (bytes) {
              if (!bytes) throw new Error("missing");
              return CP.decryptData(bytes.subarray(12), bytes.subarray(0, 12), oldKey);
            }).then(function (plain) { return CP.encryptBytesToBlob(plain, newKey); }).then(function (enc) {
              files.push({ path: path, blob: new Blob([enc], { type: "application/octet-stream" }) });
            }).catch(function () {
              throw new Error(t("crypto.reencrypt_failed", { file: a.name.split("/").pop() }, "Das neue Passwort konnte nicht gespeichert werden: " + a.name.split("/").pop() + " ließ sich nicht neu verschlüsseln. Es wurde nichts gesendet."));
            });
          }));
        });
      });
    },
    // Encryption switched off on a page that was encrypted: its attachments (<name>.blob) are decrypted again and stored
    // under their own name (photos with an NN-600w.jpg preview, like uploads), the .blob files are deleted – otherwise the
    // now plain page points to images that don't exist. Attachments the text no longer uses are only deleted.
    decryptAttachments: function (state, files, text) {
      var c = state.crypto, atts = c && c.wasEncrypted && c.unlocked && c.initialPayload && c.attachments;
      if (!atts || !atts.length || state.w.encrypted) return Promise.resolve();
      var ref = state.prBase && state.prBase.branch;
      return withCrypto().then(function (CP) {
        return direct.savedKey(CP, c).then(function (key) {
          return Promise.all(atts.map(function (att) {
            var name = String(att.name || ""), blobPath = String(att.blob || name + ".blob").replace(/^\//, "");
            if (!/^\/assets\//.test(name)) return null;
            return GitHubApi.readBinaryFile(blobPath, ref).then(function (bytes) {
              if (!bytes) return;
              files.push({ path: blobPath, delete: true });
              if (String(text).indexOf(name) < 0) return; // not used any more: only delete
              return CP.decryptData(bytes.subarray(12), bytes.subarray(0, 12), key).then(function (plain) {
                var blob = new Blob([plain], { type: att.mime || "application/octet-stream" });
                files.push({ path: name.slice(1), blob: blob });
                if (/^image\/jpeg$/.test(att.mime) && !/-(600w|social)\.jpg$/.test(name)) {
                  return direct.thumb600(blob).then(function (t) { if (t) files.push({ path: name.slice(1).replace(/\.jpg$/i, "-600w.jpg"), blob: t }); });
                }
              });
            });
          }));
        });
      });
    },
    // NN-600w.jpg preview for a decrypted photo (same size as uploads from the photo editor); null if the browser can't
    thumb600: function (blob) {
      if (typeof createImageBitmap !== "function") return Promise.resolve(null);
      return createImageBitmap(blob).then(function (img) {
        var k = Math.min(1, 600 / img.width), cv = document.createElement("canvas");
        cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, "image/jpeg", 0.85); });
      }).catch(function () { return null; });
    },
    submit: function () {
      // the photos of the draft are still loading, or may need new numbers: that first
      if (aktiv.photosReady || aktiv.photos.some(function (p) { return p.restored; })) {
        var waiting = aktiv;
        submitBtn.disabled = true;
        Promise.resolve(waiting.photosReady).then(function () { return aktiv === waiting && direct.renumberRestored(waiting); }).then(function () {
          if (aktiv !== waiting) return;
          submitBtn.disabled = false;
          direct.submit();
        }, function (err) { if (aktiv === waiting) { submitBtn.disabled = false; direct.showError(err); } });
        return;
      }
      var newText = dateiInhalt(), path, title, u;
      // sent already and nothing changed since → no second pull request with the same content
      if (aktiv.sent && aktiv.sent.text === newText && !aktiv.rename) {
        var link = '<a href="' + esc(aktiv.sent.url) + '" target="_blank" rel="noopener">#' + aktiv.sent.number + "</a>";
        status.innerHTML = "✅ " + t("form.already_saved_html", { link: link }, "Alles ist schon in " + link + " gespeichert – seitdem nichts geändert.");
        return;
      }
      if (aktiv.edit) {
        if (newText === aktiv.edit.source && !direct.pendingLogo() && !aktiv.rename) { status.textContent = t("form.unchanged", null, "Noch nichts geändert."); return; }
        path = aktiv.path;
        title = aktiv.schema.titel + (aktiv.rename ? " umbenannt: " : " geändert: ") + (aktiv.w.title || aktiv.w.name || path.split("/").pop());
      } else {
        path = aktiv.schema.ordner + "/" + aktiv.w.datei.trim();
        title = "Neu: " + aktiv.schema.titel + " „" + (aktiv.w.title || aktiv.w.name || aktiv.w.medium || aktiv.w.datei) + "“";
      }
      // only photos that are used somewhere are uploaded (no orphans in assets/)
      var slots = direct.slots(), photos = aktiv.photos.filter(direct.used), unused = aktiv.photos.length - photos.length;
      var usage = photos.map(function (p) { return { p: p, isPublic: direct.isPublic(direct.url(p)) || slots.some(function (sl) { return sl.feld && !sl.social && direct.uses(p, sl); }),
        secret: linksTo(aktiv.w.secret, direct.url(p)) && !direct.isPublic(direct.url(p)), plain: slots.some(function (sl) { return !sl.social && direct.uses(p, sl); }), social: slots.some(function (sl) { return sl.social && direct.uses(p, sl); }) }; });
      var folder = direct.folder(), files = [], parent = null, body = "", movedFrom = null, references = [];
      var attachments = (aktiv.files || []).filter(direct.fileUsed);
      var logo = direct.pendingLogo();
      var removedFiles = direct.filesToDelete();
      // photos/attachments whose embed was removed: delete them too – only if they are (still) there on the target branch
      function deleteRemoved() {
        var paths = [].concat.apply([], removedFiles.map(direct.deletePaths)), byDir = {};
        paths.forEach(function (p) { var d0 = p.slice(0, p.lastIndexOf("/")); (byDir[d0] = byDir[d0] || []).push(p); });
        return Promise.all(Object.keys(byDir).map(function (d0) {
          return GitHubApi.listFolder(d0, state.prBase && state.prBase.branch).then(function (names) {
            byDir[d0].forEach(function (p) {
              if (names.indexOf(p.slice(d0.length + 1)) >= 0 && !files.some(function (f) { return f.path === p; })) files.push({ path: p, delete: true });
            });
          });
        }));
      }
      function buildFilesAsync() {
        files = [{ path: path, text: newText }];
        if (!state.w.encrypted) {
          attachments.forEach(function (f) { files.push({ path: direct.fileUrl(f).slice(1), blob: f.blob }); });
          if (logo) files.push({ path: logo.path, blob: logo.blob });
          usage.forEach(function (u) {
            var base = direct.url(u.p).slice(1);
            if (u.plain) { files.push({ path: base, blob: u.p.full }); files.push({ path: base.replace(/\.jpg$/, "-600w.jpg"), blob: u.p.thumb }); }
            if (u.social && u.p.social) files.push({ path: base.replace(/\.jpg$/, "-social.jpg"), blob: u.p.social.full });
          });
          var decrypting = direct.decryptAttachments(state, files, newText);
          return decrypting.then(deleteRemoved);
        }
        // Page with an encrypted part: encrypt its photos as .blob files (never upload unencrypted .jpg/-600w.jpg),
        // upload social_media_preview_image (-social.jpg) unencrypted if chosen, and migrate any existing
        // unencrypted local gallery/title images referenced in the page to .blob files + delete their .jpg files.
        // What the public text shows is public: uploaded as it is, also while the encrypted part is locked.
        usage.forEach(function (u) {
          var base = direct.url(u.p).slice(1);
          if (u.social && u.p.social) files.push({ path: base.replace(/\.jpg$/, "-social.jpg"), blob: u.p.social.full });
          if (!u.isPublic) return;
          files.push({ path: base, blob: u.p.full }, { path: base.replace(/\.jpg$/, "-600w.jpg"), blob: u.p.thumb });
        });
        attachments.filter(function (f) { return direct.isPublic(direct.fileUrl(f)); }).forEach(function (f) { files.push({ path: direct.fileUrl(f).slice(1), blob: f.blob }); });
        if (state.crypto && state.crypto.wasEncrypted && !state.crypto.unlocked) return Promise.resolve();
        return scheduleCryptoEncrypt(state).then(function () {
          newText = dateiInhalt();
          files[0].text = newText;
          var key = state.crypto && state.crypto.lastKey;
          if (!key) return deleteRemoved(); // unlocked, but the encrypted text is unchanged: nothing to encrypt
          return withCrypto().then(function (CP) {
            var newPhotoUrls = {}, keptSocialRel = state.w.social_media_preview_image ? state.w.social_media_preview_image.replace(/^\//, "") : "";
            var newPhotoPromises = usage.map(function (u) {
              var fullUrl = direct.url(u.p), base = fullUrl.slice(1);
              if (!u.secret) return Promise.resolve();
              newPhotoUrls[fullUrl] = true;
              var blobPath = blobFor(state, fullUrl).slice(1);
              return u.p.full.arrayBuffer().then(function (buf) {
                return CP.encryptBytesToBlob(buf, key);
              }).then(function (encBytes) {
                files.push({ path: blobPath, blob: new Blob([encBytes], { type: "application/octet-stream" }) });
              });
            });
            // 📎 attachments: encrypted like the photos (.blob next to where the file would be), never as plain files
            var newFilePromises = attachments.filter(function (f) { return !direct.isPublic(direct.fileUrl(f)); }).map(function (f) {
              var url = direct.fileUrl(f);
              newPhotoUrls[url] = true;
              return f.blob.arrayBuffer().then(function (buf) { return CP.encryptBytesToBlob(buf, key); }).then(function (encBytes) {
                files.push({ path: blobFor(state, url).slice(1), blob: new Blob([encBytes], { type: "application/octet-stream" }) });
              });
            });
            return Promise.all(newPhotoPromises.concat(newFilePromises)).then(function () {
              var extraAtts = collectEncryptedAttachments(state).filter(function (a) { return !newPhotoUrls[a.name]; });
              var ref = state.prBase && state.prBase.branch;
              var toDeleteByDir = {};
              function markForDelete(imgUrl) {
                if (!imgUrl || !/^\/assets\/(images|dateien)\//.test(imgUrl) || /\/og-preview\.jpg$/.test(imgUrl)) return;
                var rel = imgUrl.slice(1), slash = rel.lastIndexOf("/");
                if (slash < 0) return;
                var dir = rel.slice(0, slash), fname = rel.slice(slash + 1);
                var baseName = fname.replace(/(-600w|-social)?(\.[a-zA-Z0-9]+)$/, "$2");
                var list = toDeleteByDir[dir] = toDeleteByDir[dir] || [], pub = [publicText(state), state.w.image, state.w.photo].join("\n");
                var versions = [fname, baseName, baseName.replace(/(\.[a-zA-Z0-9]+)$/, "-600w$1"), baseName.replace(/(\.[a-zA-Z0-9]+)$/, "-social$1")];
                if (versions.some(function (v) { return pub.indexOf("/" + dir + "/" + v) >= 0; })) return; // still shown in public
                versions.forEach(function (cand) {
                  if (dir + "/" + cand === keptSocialRel) return;
                  if (list.indexOf(cand) < 0) list.push(cand);
                });
              }
              ((state.crypto && state.crypto.migratedPublicImages) || []).forEach(markForDelete);
              if (state.w.social_media_preview_image) markForDelete(state.w.social_media_preview_image);
              var migratePromises = extraAtts.map(function (att) {
                var relPath = att.name.slice(1);
                markForDelete(att.name);
                return GitHubApi.readBinaryFile(relPath, ref).then(function (bytes) {
                  if (!bytes) return;
                  return CP.encryptBytesToBlob(bytes, key).then(function (encBytes) {
                    files.push({ path: att.blob.slice(1), blob: new Blob([encBytes], { type: "application/octet-stream" }) });
                  });
                });
              });
              return Promise.all(migratePromises).then(function () {
                var dirs = Object.keys(toDeleteByDir);
                if (!dirs.length) return;
                return Promise.all(dirs.map(function (dir) {
                  return GitHubApi.listFolder(dir, ref).then(function (existingNames) {
                    toDeleteByDir[dir].forEach(function (cand) {
                      if (existingNames.indexOf(cand) >= 0) {
                        files.push({ path: dir + "/" + cand, delete: true });
                      }
                    });
                  });
                }));
              });
            });
          }).then(function () { return direct.reencryptAttachments(state, files, key); }).then(deleteRemoved);
        });
      }
      if (unused) status.textContent = unused + " Foto(s) werden nirgends verwendet und nicht hochgeladen.";
      submitBtn.disabled = true;
      var label = submitBtn.textContent;
      submitBtn.textContent = "⏳ Wird gesendet …";
      var state = aktiv, step = function (t) { status.textContent = t; };
      // an earlier send was interrupted after the branch was created: finish that one first (K41/K42)
      if (state.pending) {
        GitHubApi.finishPullRequest(state.pending).then(function (pr) {
          var sentText = state.pending.text; state.pending = null;
          direct.sentOk(state, pr, sentText, path);
          if (sentText !== newText) status.innerHTML += " Deine neueren Änderungen bitte nochmal senden.";
        }).catch(function (err) { direct.showError(err); }).then(function () { submitBtn.disabled = false; submitBtn.textContent = label; direct.update(); });
        return;
      }
      direct.applyRecycling(state).then(function () { return GitHubApi.whoAmI(); }).then(function (me) {
        u = me;
        // photos follow the file name: if it changed after adding them, move them – with free numbers in the new folder (K26)
        return direct.relocate(photos, folder).then(function (moved) {
          moved.forEach(function (m) {
            ["", "-600w", "-social"].forEach(function (v) {
              newText = newText.split(direct.url(m.from, v)).join(direct.url(m.to, v));
              if (state.w.encrypted) BODY_FIELDS.forEach(function (n) { state.w[n] = String(state.w[n] || "").split(direct.url(m.from, v)).join(direct.url(m.to, v)); });
            });
          });
          // attachments follow the file name too (same name, new folder; a free name if it is taken there)
          return direct.relocateFiles(attachments).then(function (fmoved) {
            fmoved.forEach(function (m) { newText = newText.split(m.from).join(m.to); });
          });
        }).then(function () {
          var checkTarget = state.w.encrypted ? state.w.secret : newText;
          return direct.checkMissingImages(state, checkTarget, photos, attachments).then(function () {
            if (state.w.encrypted) return direct.checkMissingImages(state, publicText(state), photos, attachments, true);
          });
        });
      }).then(function () {
        return buildFilesAsync();
      }).then(function () {
        if (!state.edit) return Promise.all([GitHubApi.readFile(path), state.prBase ? GitHubApi.readFile(path, state.prBase.branch) : null]).then(function (cur) {
          if (cur[0] != null) throw new Error("Die Datei " + path + " gibt es schon – bitte den Dateinamen ändern.");
          if (cur[1] != null) throw new Error("Die Datei " + path + " gibt es in #" + state.prBase.number + " schon – bitte den Dateinamen ändern.");
          return GitHubApi.openPullsForFile(path);
        }).then(function (prs) {
          if (prs && prs.length) throw new Error("Pull Request #" + prs[0].number + " („" + prs[0].title + "“) legt " + path + " schon an – bitte dort weitermachen oder den Dateinamen ändern.");
        });
        return direct.prepareEdit(state, path, newText).then(function (prep) {
          if (prep.stop) throw prep.stop;
          files[0].text = newText = prep.text;
          parent = prep.parent;
          files[0].path = path = state.path; // someone may have renamed the file meanwhile
          if (!state.rename) return;
          step(t("form.rename.step", null, "Verweise auf die alte Adresse anpassen …"));
          return window.ladeSkripte(["rename.js"]).then(function () {
            return Promise.all([direct.renameReferences(state, parent), direct.nameTaken(state, state.rename.path)]);
          }).then(function (res) {
            if (res[1]) throw new Error(res[1]);
            references = res[0];
            movedFrom = path;
            files[0].path = path = state.rename.path;
            files.push({ path: movedFrom, delete: true });
            files = files.concat(references);
          });
        });
      }).then(function () {
        // names of encrypted files stay out of the public pull request
        var removedPublic = removedFiles.filter(function (f) { return !f.encrypted; });
        var shown = attachments.filter(function (f) { return !state.w.encrypted || direct.isPublic(direct.fileUrl(f)); });
        body = (state.edit ? "Änderung an `" + path + "`" : "Neue Datei `" + path + "`") + " – über das Formular auf " + siteHost() + " von @" + u.login
          + " ([Seite](" + location.origin + location.pathname + ")).\n\n"
          + (movedFrom ? "**Umbenannt:** `" + movedFrom + "` → `" + path + "`. " + (state.rename.published ? "`" + state.rename.url + "` leitet auf `" + state.rename.newUrl + "` weiter (`old_urls`). " : "")
            + (references.length ? "Angepasste Verweise: " + references.map(function (f) { return "`" + f.path + "`"; }).join(", ") + "." : "Keine Verweise auf anderen Seiten.") + "\n\n" : "")
          + (photos.length ? "**Fotos:** " + photos.length + " (im Browser vorbereitet: verkleinert auf max. 1600 px + 600w-Vorschau, ohne Metadaten/GPS)\n\n" : "")
          + (removedPublic.length ? "**Gelöschte Dateien:** " + removedPublic.map(function (f) { return "`" + f.name + "`"; }).join(", ") + "\n\n" : "")
          + (removedFiles.length > removedPublic.length ? "**Gelöschte verschlüsselte Dateien:** " + (removedFiles.length - removedPublic.length) + "\n\n" : "")
          + (shown.length ? "**Dateien:** " + shown.map(function (f) { return "`" + f.name + "` (" + (f.size / 1048576).toFixed(1) + " MB" + (f.shrunk ? ", im Browser neu aufgenommen: max. 1080p, ohne Metadaten" : f.asIs ? ", ⚠️ Original – im Browser nicht verkleinert: " + f.asIs : "") + ")"; }).join(", ") + "\n\n" : "")
          + (attachments.length > shown.length ? "**Verschlüsselte Dateien:** " + (attachments.length - shown.length) + " (Namen nur mit Passwort lesbar)\n\n" : "")
          + "### Vor dem Mergen prüfen\n\n- [ ] Text: Makespace statt Makerspace, keine Wohnadressen, keine fremden E-Mail-Adressen\n"
          + (photos.length ? "- [ ] Fotos: keine erkennbaren Kindergesichter, Kennzeichen, Namen oder Zugangscodes\n" : "")
          + (attachments.length ? "- [ ] Dateien: Videos ohne erkennbare Kindergesichter, keine fremden Dateien ohne Erlaubnis\n" : "")
          + (attachments.some(function (f) { return f.asIs; }) ? "- [ ] Video im Original hochgeladen: Standort in den Metadaten prüfen (z. B. `ffprobe`), ggf. mit ffmpeg verkleinern (`-map_metadata -1`)\n" : "")
          + "- [ ] Checks („Prüfen“) sind grün\n";
        return GitHubApi.createPullRequest({ title: title, body: body, files: files, branchHint: path.split("/").pop(), onStep: step, pr: state.prBase, parent: parent });
      }).then(function (pr) {
        if (aktiv !== state) return;
        direct.sentOk(state, pr, newText, path);
      }).catch(function (err) {
        if (aktiv !== state) return;
        // ♻️ nothing was sent: back to "own pull request" with the checkbox, so the next try decides again
        if (state.recycled && !err.conflicts && !(err.kind === "conflict" && /fast.forward/i.test(err.message))) { state.prBase = null; state.recycled = false; }
        // the branch with the commit exists, but the pull request didn't come back: next click finishes it (K41/K42)
        if (err.pendingBranch) {
          state.pending = { branch: err.pendingBranch, fork: err.pendingFork || null, title: title, body: body, text: newText };
          direct.showError(err);
          status.appendChild(document.createTextNode(" Nochmal senden setzt fort – es entsteht kein zweiter Pull Request."));
          return;
        }
        // someone pushed to the branch in between: fetch, merge and try again (max. 3×, K09)
        if (err.kind === "conflict" && /fast.forward/i.test(err.message) && (state.retries || 0) < 3) {
          state.retries = (state.retries || 0) + 1; status.textContent = "Inzwischen hat jemand gespeichert – führe zusammen …";
          setTimeout(function () { submitBtn.disabled = false; direct.submit(); }, 0);
          return;
        }
        state.retries = 0;
        if (err.prGone) { direct.prGone(err.prGone); return; }
        if (err.newPulls) { direct.newPulls(err.newPulls); return; }
        if (err.conflicts) return; // conflict box is open
        direct.showError(err);
      }).then(function () {
        submitBtn.disabled = !!d.querySelector(".form-conflicts"); // stays off while the conflict box is open
        if (submitBtn.textContent === "⏳ Wird gesendet …") { submitBtn.textContent = label; direct.update(); }
      });
    },
    // success: stay in this pull request – further changes become more commits there, not a second PR (K17–K19)
    sentOk: function (state, pr, text, path) {
      loescheEntwurf();
      state.recycled = false;
      state.gesendet = true; state.retries = 0;
      if (state.rename) { // a fork's branch isn't read again (see below): there the file keeps its name for the next send
        if (pr.fork) path = state.path; else state.path = path = state.rename.path;
        state.rename = null; state.renameOpen = false;
      }
      var savedPlain = state.crypto && state.crypto.unlocked && state.w.encrypted ? state.w.secret : null;
      var savedPw = state.crypto ? state.crypto.password : "";
      var savedAtts = savedPlain != null ? state.crypto.attachments.concat(collectEncryptedAttachments(state)) : [];
      var dropped = droppedNames(state);
      savedAtts = savedAtts.filter(function (a) { return dropped.indexOf(a.name) < 0; });
      state.dropped = {};
      function syncEditAfterSave() {
        state.edit = readSource(state.schema, text, path) || state.edit;
        state.w = JSON.parse(JSON.stringify(state.edit.w0)); state.beruehrt = allTouched();
        initCryptoState(state, true);
        if (state.crypto.wasEncrypted && savedPlain != null && savedPw) {
          state.crypto.unlocked = true;
          state.crypto.password = savedPw;
          state.crypto.initialPassword = savedPw;
          state.crypto.initialPlaintext = savedPlain;
          state.crypto.encryptedForText = savedPlain;
          state.crypto.encryptedForPw = savedPw;
          state.w.secret = savedPlain;
          setAttachments(state, savedAtts);
        }
      }
      // through the person's own fork (no push access, #186): the branch lives in the fork, so the next send starts a new
      // branch instead of reading this one from the repository; without a number GitHub's compare page opens the PR
      if (pr.fork) {
        state.sent = { text: text, url: pr.url || pr.compareUrl, number: pr.number || null };
        direct.clearPhotos();
        if (!state.edit) { state.path = path; dateiInput.readOnly = true; }
        syncEditAfterSave();
        baueFelder(); zeigeVorschau();
        status.innerHTML = pr.number
          ? "✅ " + t("github.sent_fork_html", { link: '<a href="' + esc(pr.url) + '" target="_blank" rel="noopener">Pull Request #' + pr.number + "</a>", fork: esc(pr.fork) }, '<a href="' + esc(pr.url) + '" target="_blank" rel="noopener">Pull Request #' + pr.number + "</a> ist angelegt (aus deinem Fork " + esc(pr.fork) + ") – danke!")
          : "✅ " + t("github.sent_fork_compare_html", { fork: esc(pr.fork), link: '<a href="' + esc(pr.compareUrl) + '" target="_blank" rel="noopener" data-compare-link>' + esc(t("github.compare_link", null, "Pull Request auf GitHub anlegen ↗")) + "</a>" }, "Deine Änderung liegt in deinem Fork " + esc(pr.fork) + '. Letzter Schritt: <a href="' + esc(pr.compareUrl) + '" target="_blank" rel="noopener" data-compare-link>Pull Request auf GitHub anlegen ↗</a> – dort „Create pull request“ klicken.');
        if (pr.forkStale) status.innerHTML += ' <span data-fork-stale>' + t("github.fork_stale_html", { fork: esc(pr.fork), url: esc("https://github.com/" + pr.fork) }, "⚠️ Dein Fork " + esc(pr.fork) + ' ließ sich nicht automatisch auf den neuesten Stand bringen. Deine Änderung baut trotzdem auf dem aktuellen Stand auf – für später auf <a href="https://github.com/' + esc(pr.fork) + '" target="_blank" rel="noopener">GitHub</a> „Sync fork“ klicken.') + "</span>";
        return;
      }
      state.sent = { text: text, url: pr.url, number: pr.number };
      try { localStorage.setItem(LAST_PR_KEY, String(pr.number)); } catch (x) { /* storage blocked */ }
      direct.clearPhotos();
      var branch = pr.branch || (state.prBase && state.prBase.branch);
      state.prBase = { number: pr.number, url: pr.url, branch: branch };
      if (!state.edit) { state.path = path; dateiInput.readOnly = true; }
      syncEditAfterSave();
      baueFelder(); zeigeVorschau();
      direct.showPrMode("Gespeichert in #" + pr.number + ".");
      status.innerHTML = '✅ <a href="' + esc(pr.url) + '" target="_blank" rel="noopener">Pull Request #' + pr.number + "</a> ist " + (pr.updated ? "ergänzt" : "angelegt") + '<span class="form-bar-extra"> – danke! Weitere Änderungen landen im selben Pull Request.</span>';
    },
    // photos whose folder changed (new file renamed after adding them): free numbers in the new folder → [{ from, to }]
    relocate: function (photos, folder) {
      var moving = photos.filter(function (p) { return p.folder !== folder; });
      if (!moving.length) return Promise.resolve([]);
      return Promise.all([GitHubApi.listFolder(folder, aktiv.prBase && aktiv.prBase.branch), GitHubApi.namesInOpenPulls(folder)]).then(function (res) {
        var taken = res[0].concat(res[1]).map(function (n) { return parseInt(n, 10); }).filter(function (n) { return n > 0; })
          .concat(photos.filter(function (p) { return p.folder === folder; }).map(function (p) { return parseInt(p.name, 10); }));
        var next = taken.reduce(function (a, b) { return Math.max(a, b); }, 0);
        return moving.map(function (p) {
          var from = { folder: p.folder, name: p.name }, nr = parseInt(p.name, 10);
          if (taken.indexOf(nr) >= 0) nr = ++next; else { taken.push(nr); next = Math.max(next, nr); }
          p.folder = folder; p.name = F.zwei(nr) + ".jpg";
          return { from: from, to: { folder: folder, name: p.name } };
        });
      });
    },
    relocateFiles: function (list) {
      var target = direct.fileFolder(), moving = list.filter(function (f) { return f.folder !== target; });
      return moving.reduce(function (chain, f) {
        return chain.then(function (out) {
          var from = direct.fileUrl(f);
          return direct.freeFileName(target, f.name).then(function (free) {
            f.folder = target; f.name = free;
            BODY_FIELDS.forEach(function (n) { if (aktiv.w[n]) aktiv.w[n] = aktiv.w[n].split(from).join(direct.fileUrl(f)); });
            return out.concat([{ from: from, to: direct.fileUrl(f) }]);
          });
        });
      }, Promise.resolve([]));
    },
    // images the text/fields newly point to must exist: in the photo pool, on the target branch or already before (K46 –
    // after a reload the pool is empty but the lines are still in the text)
    // The same for 📎 files. plainOnly: for the public text of an encrypted page – a file that is only there encrypted
    // (.blob) can't be shown there.
    checkMissingImages: function (state, text, photos, attachments, plainOnly) {
      var parts = plainOnly && state.crypto && state.crypto.parts;
      var before = parts ? parts.before + parts.after : state.edit ? state.edit.source : "";
      var re = /\/(assets\/(?:images\/[^\s)"'\]]+\.(?:jpe?g|png|webp|gif)|dateien\/[^\s)"'\]#?]+))/gi, m, refs = {};
      while ((m = re.exec(text))) if (before.indexOf(m[1]) < 0) refs[m[1]] = true;
      // -social.jpg only counts if its crop was made: a photo added again after a reload has none yet (#332)
      (photos || []).forEach(function (p) { ["", "-600w"].concat(p.social ? ["-social"] : []).forEach(function (v) { delete refs[direct.url(p, v).slice(1)]; }); });
      (attachments || []).forEach(function (f) { delete refs[direct.fileUrl(f).slice(1)]; });
      if (state.logo) delete refs[state.logo.path]; // the logo comes with this pull request
      var onlyEncrypted = [];
      ((state.crypto && state.crypto.attachments) || []).forEach(function (a) {
        var rel = String(a.name).slice(1);
        if (!refs[rel]) return;
        if (!plainOnly) delete refs[rel];
        else if (a.hidden) onlyEncrypted.push(rel.split("/").pop());
      });
      var paths = Object.keys(refs);
      if (!paths.length) return Promise.resolve();
      var dirs = {}; paths.forEach(function (x) { var d0 = x.slice(0, x.lastIndexOf("/")); (dirs[d0] = dirs[d0] || []).push(x); });
      return Promise.all(Object.keys(dirs).map(function (d0) {
        return GitHubApi.listFolder(d0, state.prBase && state.prBase.branch).then(function (names) {
          return dirs[d0].filter(function (x) {
            var fn = x.slice(d0.length + 1);
            if (plainOnly && names.indexOf(fn) < 0 && names.indexOf(fn + ".blob") >= 0) onlyEncrypted.push(fn);
            return names.indexOf(fn) < 0 && names.indexOf(fn + ".blob") < 0;
          });
        });
      })).then(function (lists) {
        var missing = [].concat.apply([], lists);
        if (onlyEncrypted.length) {
          throw Object.assign(new Error(t("crypto.only_encrypted", { files: onlyEncrypted.join(", ") }, "Nur verschlüsselt gespeichert und deshalb im öffentlichen Text nicht sichtbar: " + onlyEncrypted.join(", ")
            + ". Bitte dort neu hinzufügen oder die Zeilen entfernen.")), { kind: "missing" });
        }
        var social = state.w.social_media_preview_image;
        if (missing.length === 1 && social === "/" + missing[0]) {
          var name = social.split("/").pop();
          throw Object.assign(new Error(t("form.social_missing", { file: name }, "Das Social-Media-Vorschaubild " + name + " ist nicht mehr da (z. B. nach dem Neuladen der Seite). Bitte beim Foto nochmal „📣 Social-Media-Vorschau“ antippen oder das Feld leeren.")), { kind: "missing" });
        }
        if (missing.length) throw Object.assign(new Error((missing.some(function (x) { return /^assets\/dateien\//.test(x); }) ? "Diese Dateien" : "Diese Fotos") + " stehen im Text, sind aber nicht mehr da (z. B. nach dem Neuladen der Seite): "
          + missing.map(function (x) { return x.split("/").pop(); }).join(", ") + ". Bitte neu hinzufügen oder die Zeilen entfernen."), { kind: "missing" });
      });
    },
    // Before an edit is sent: where does it go (main or the PR's branch), is that PR still open, and what is there NOW?
    // If the file changed since the form was loaded, merge (base = loaded, mine = form, theirs = now) – automatically
    // if nothing overlaps, otherwise open the conflict box and stop. → { text, parent } or { stop: Error }
    prepareEdit: function (state, path, mineText) {
      var check = state.prBase ? GitHubApi.getPull(state.prBase.number) : GitHubApi.openPullsForFile(path, true).then(function (prs) {
        var known = (state.openPulls || []).map(function (x) { return x.number; }).concat(state.ownPrOk || []);
        var fresh = prs.filter(function (x) { return x.status !== "removed" && known.indexOf(x.number) < 0; });
        if (fresh.length) { var e = new Error("newPulls"); e.newPulls = fresh; throw e; }
        return null;
      });
      return Promise.all([check, withMerge()]).then(function (res) {
        var pr = res[0];
        if (pr && (pr.state !== "open")) { var gone = new Error("gone"); gone.prGone = pr; throw gone; }
        return GitHubApi.headSha(state.prBase ? state.prBase.branch : null);
      }).then(function (head) {
        if (!head) { var gone = new Error("gone"); gone.prGone = { number: state.prBase.number, url: state.prBase.url, state: "closed", branchGone: true }; throw gone; }
        return direct.readFollowing(path, head, state.w.uuid).then(function (found) {
          var mine = mineText, base = state.edit.source, theirs = found.text;
          if (found.path !== path) {
            direct.followTo(state, found.path);
            if (!state.prBase) state.mainPath = found.path;
          }
          if (theirs == null) return { stop: new Error("Die Datei " + path + " gibt es dort nicht mehr – sie wurde inzwischen gelöscht oder umbenannt.") };
          if (theirs === base) return { text: mine, parent: head };
          var r = mergeSources(base, mine, theirs, secretChanged(state));
          if (r.conflicts.length) {
            direct.showConflicts(r, theirs, state.prBase ? "#" + state.prBase.number : "der Seite");
            var stop = new Error("conflicts"); stop.conflicts = true; return { stop: stop };
          }
          var combined = r.build(), merged = withRealBlocks(combined, mine, theirs);
          direct.rebase(theirs, combined); // the form now shows the combined state
          if (merged === theirs && !state.rename) return { stop: Object.assign(new Error("Deine Änderungen sind dort schon enthalten – nichts zu senden."), { kind: "info" }) };
          status.textContent = "ℹ️ Die Seite wurde inzwischen geändert – deine Änderung wird auf den neuen Stand übertragen.";
          return { text: merged, parent: head };
        });
      });
    },
    // while the form was open, someone else opened a PR for the same file: send along there or own PR? (stale tab, K01/K06)
    newPulls: function (prs) {
      var box = direct.noticeBox();
      box.innerHTML = "<strong>⚠️ Während du geschrieben hast, hat jemand einen Pull Request zu dieser Seite angelegt:</strong><ul>" + prs.map(function (pr, i) {
        return '<li><a href="' + esc(pr.url) + '" target="_blank" rel="noopener">#' + pr.number + " " + esc(pr.title) + "</a>" + (pr.user ? " von @" + esc(pr.user) : "")
          + (pr.sameRepo && GitHubApi.canPushKnown() !== false ? ' <button type="button" class="btn btn-small" data-pr-continue="' + i + '">In #' + pr.number + " mitschicken</button>" : "") + "</li>";
      }).join("") + '</ul><button type="button" class="btn btn-small btn-ghost" data-pr-own>Trotzdem eigener Pull Request</button>';
      box.onclick = function (e) {
        var b = e.target.closest("[data-pr-continue]");
        if (b) { direct.pickUp(prs[+b.getAttribute("data-pr-continue")]); return; }
        if (e.target.closest("[data-pr-own]")) {
          aktiv.ownPrOk = (aktiv.ownPrOk || []).concat(prs.map(function (x) { return x.number; }));
          box.remove(); status.textContent = "Ok – nochmal senden legt einen eigenen Pull Request an.";
        }
      };
      status.textContent = "";
    },
    // the PR the form saves into was merged or closed meanwhile (or its branch is gone): offer a new PR (K10–K12)
    prGone: function (pr) {
      var box = direct.noticeBox(), merged = pr.merged;
      box.innerHTML = "<strong>" + (merged ? "✅ #" + pr.number + " ist inzwischen gemergt." : "⚠️ #" + pr.number + (pr.branchGone ? " gibt es so nicht mehr (Branch gelöscht)." : " wurde inzwischen geschlossen.")) + "</strong> "
        + "Deine Änderungen sind noch da. "
        + '<button type="button" class="btn btn-small" data-pr-new>Neuen Pull Request anlegen</button>';
      box.onclick = function (e) {
        if (!e.target.closest("[data-pr-new]")) return;
        // new PR from the current main: everything in the form (incl. what was in the old PR) counts as my change,
        // so the base becomes main as it is now – the form values stay as they are (K10/K11)
        var state = aktiv;
        GitHubApi.readFile(state.path).then(function (mainText) {
          if (mainText != null || state.path === state.mainPath) return mainText;
          // closed without merging, but it renamed the file: main still has the old name → rename it again
          return GitHubApi.readFile(state.mainPath).then(function (oldText) {
            if (oldText == null) return null;
            return window.ladeSkripte(["rename.js"]).then(function () {
              var url = PageRename.address(state.mainPath, (state.w.date || "").slice(0, 10), state.url), old = readSource(state.schema, oldText, state.mainPath);
              state.rename = { path: state.path, url: url, newUrl: PageRename.address(state.path, (state.w.date || "").slice(0, 10)), published: true,
                before: { oldUrls: (old && old.w0.old_urls) || [], tag: (old && old.w0.event_tag) || null } };
              state.path = state.mainPath;
              return oldText;
            });
          });
        }).then(function (mainText) {
          if (aktiv !== state) return;
          if (mainText != null) { var loaded = readSource(state.schema, mainText, state.path); if (loaded) state.edit = loaded; }
          state.prBase = null; state.sent = null; box.remove(); direct.update(); zeigeVorschau(); speichereEntwurf();
          status.textContent = "Ok – beim Senden entsteht ein neuer Pull Request auf dem aktuellen Stand.";
        }).catch(function (err) { direct.showError(err); });
      };
      status.textContent = "";
    },
    // small dialog: paste a fine-grained token, check it, remember it (or not), disconnect
    // → Promise of the open <dialog> (the overview /mitmachen/offen/ listens for "close", assets/js/open-work.js)
    connectDialog: function (then) {
      return window.ladeSkripte(["github-api.js"]).then(function () {
        var g = document.getElementById("github-connect");
        if (!g) {
          // texts with <strong>/<code> come from the UI strings as HTML: they are our own strings, not user input
          g = F.dialog({ id: "github-connect", klasse: "github-dialog", titel: t("github.dialog_title", null, "🔑 Mit GitHub verbinden") });
          g.insertAdjacentHTML("beforeend", '<div class="github-body">'
            + "<p>" + t("github.intro_html", null, "Mit einem GitHub-Token legen die Formulare <strong>Pull Requests direkt an</strong> – mit Fotos, ohne Kopieren. Gemergt wird wie immer erst nach Durchsicht.") + "</p>"
            + '<ol class="small"><li><a data-token-link target="_blank" rel="noopener">' + esc(t("github.create_token", null, "Token auf GitHub erstellen ↗")) + "</a> – "
            + t("github.token_classic_html", { repo: "<code>" + esc(GitHubApi.repo()) + "</code>" }, "<em>public_repo</em> ist schon angehakt, kurzes Ablaufdatum wählen (der Token gilt für alle öffentlichen Repositories, in die du schreiben darfst), „Generate token“. Geht mit jedem GitHub-Konto: mit Schreibrechten auf " + esc(GitHubApi.repo()) + " direkt, sonst über deinen eigenen Fork – der wird beim ersten Senden angelegt.") + "</li>"
            + "<li>" + esc(t("github.paste_token", null, "Token hier einfügen. Er bleibt nur in diesem Browser und wird nur an api.github.com geschickt.")) + "</li></ol>"
            + '<p class="small muted">' + t("github.no_token_html", null, "Ganz ohne Token geht es mit jedem Konto auch: „📋 Auf GitHub speichern“ – GitHub legt dann selbst einen Fork an und bietet „Create pull request“ an. Hast du schon einen älteren Fork, dort vorher „Sync fork“ klicken.") + "</p>"
            + '<label class="form-feld"><span>Token</span><input type="password" autocomplete="off" spellcheck="false" placeholder="ghp_…"></label>'
            + '<label class="form-check"><input type="checkbox" data-remember><span>' + esc(t("github.remember", null, "Auf diesem Gerät merken")) + '</span><small class="form-hilfe">' + esc(t("github.remember_hint", null, "Sonst ist er weg, sobald der Tab zu ist. Auf fremden Geräten nicht anhaken.")) + "</small></label>"
            + '<p class="github-who small" aria-live="polite"></p>'
            + '<div class="form-fuss"><button type="button" class="btn btn-small btn-ghost" data-logout>' + esc(t("github.logout", null, "Abmelden")) + '</button><span class="muted small"></span><button type="button" class="btn" data-connect>' + esc(t("github.connect_button", null, "Verbinden")) + "</button></div></div>");
          g.querySelector("[data-token-link]").href = GitHubApi.tokenUrl();
        }
        var input = g.querySelector("input[type=password]"), who = g.querySelector(".github-who");
        function show() {
          if (!GitHubApi.connected()) { who.textContent = t("github.not_connected_short", null, "Nicht verbunden."); return; }
          who.textContent = t("github.checking", null, "Prüfe …");
          GitHubApi.whoAmI().then(function (me) {
            // one text element next to the avatar: .github-who is a flex row, loose text nodes would each wrap on their own
            var repoName = esc(GitHubApi.repo()), parts = [];
            if (me.canPush) parts.push(esc(t("github.can_push", null, "darf Pull Requests anlegen ✅")));
            else {
              if (me.collaboratorNeedsClassic) parts.push(t("github.collaborator_classic_html", { repo: repoName }, "du bist Collaborator auf " + repoName + ", aber dieser <strong>fine-grained Token</strong> gilt nur für deine eigenen Repositories. Für Pull Requests direkt im Repository oben einen neuen Token erstellen – mit diesem geht es über deinen Fork."));
              parts.push(me.fork ? t("github.cannot_push_fork_html", { repo: repoName, fork: esc(me.fork) }, "hat keine Schreibrechte auf " + repoName + " – Änderungen gehen über deinen Fork <strong>" + esc(me.fork) + "</strong> ✅")
                : t("github.cannot_push_html", { repo: repoName }, "hat keine Schreibrechte auf " + repoName + " – beim ersten Senden wird <strong>dein eigener Fork</strong> angelegt ✅"));
              if (me.fork && me.forkBehind) parts.push('<span data-fork-behind>' + esc(t("github.fork_behind", null, "Dein Fork ist nicht auf dem neuesten Stand – er wird vor dem Senden abgeglichen, deine Änderung baut auf dem aktuellen Stand auf.")) + "</span>");
            }
            // one text element next to the avatar: .github-who is a flex row, loose text nodes would each wrap on their own
            who.innerHTML = '<img src="' + esc(me.avatar) + '" alt="" width="24" height="24"><span>'
              + t("github.connected_as_html", { login: "<strong>@" + esc(me.login) + "</strong>" }, "Verbunden als <strong>@" + esc(me.login) + "</strong>")
              + " – " + parts.join(" ") + "</span>";
          }, function (err) { who.textContent = "⚠️ " + err.message; });
        }
        g.querySelector("[data-connect]").onclick = function () {
          if (!input.value.trim()) { input.focus(); return; }
          GitHubApi.setToken(input.value, g.querySelector("[data-remember]").checked);
          input.value = "";
          show(); direct.update();
          GitHubApi.whoAmI().then(function (me) { if (then) { g.close(); then(); } }, function () {});
        };
        g.querySelector("[data-logout]").onclick = function () { GitHubApi.logout(); show(); direct.update(); if (d) setMode(!!(aktiv && aktiv.edit)); };
        show();
        g.showModal();
        return g;
      });
    }
  };
  // three-way merge (assets/js/merge.js), loaded on first use
  function withMerge() { return window.FileMerge ? Promise.resolve(window.FileMerge) : window.ladeSkripte(["merge.js"]).then(function () { return window.FileMerge; }); }
  // Encrypted text can't be merged line by line. For merging, a one-line stand-in takes the place of the block, so that the
  // public text around it merges like any other text, and the result says whose secret text it has.
  function standIn(s) { return '<script type="application/json" class="encrypted-data">' + s + "</script>"; }
  var OWN_BLOCK = standIn("own"), BASE_BLOCK = standIn("base"), SAME_BLOCK = standIn("same");
  // secret text (or its password) changed in this form?
  function secretChanged(state) {
    var c = state.crypto;
    if (!c || !state.w.encrypted || c.unreadable) return false;
    if (!c.wasEncrypted || c.drafted) return true;
    return c.unlocked && (state.w.secret !== c.initialPlaintext || c.password !== c.initialPassword || droppedNames(state).length > 0);
  }
  // the file with my changes for merging – without waiting for the encryption of what was typed last
  function mineSource(state) {
    var c = state.crypto;
    if (!c || !state.w.encrypted || c.unreadable) return dateiInhalt();
    return editedText(state.schema, state.edit, Object.assign({}, state.w, { text: composeBody(c.parts, state.w.text, OWN_BLOCK) }));
  }
  // FileMerge.merge for pages with an encrypted block (others: unchanged). build() → the merged file with OWN_BLOCK (my
  // secret text) or BASE_BLOCK (the one in theirs) as stand-in; changed on both sides → a conflict { where: "secret" }.
  // ownBlock: use this real block instead of OWN_BLOCK (draft of a page that gets encrypted)
  function mergeSources(base, mine, theirs, changed, ownBlock) {
    var b = splitBody(base), m = splitBody(mine), th = splitBody(theirs);
    if (!b && !m && !th) return FileMerge.merge(base, mine, theirs);
    function put(text, sp, block) { return sp ? sp.before + block + sp.after : text; }
    var all = !!(b && m && th), sameTheirs = !!(b && th && b.block === th.block), clash = all && changed && !sameTheirs;
    var r = FileMerge.merge(put(base, b, SAME_BLOCK), put(mine, m, all || (b && !changed) ? SAME_BLOCK : OWN_BLOCK), put(theirs, th, all || sameTheirs ? SAME_BLOCK : BASE_BLOCK));
    return {
      conflicts: r.conflicts.concat(clash ? [{ id: "secret", where: "secret", base: SAME_BLOCK, mine: OWN_BLOCK, theirs: BASE_BLOCK }] : []),
      build: function (choices) {
        var same = all ? (changed && !(clash && choices && choices.secret === "theirs") ? OWN_BLOCK : BASE_BLOCK) : th ? BASE_BLOCK : b ? b.block : OWN_BLOCK;
        var out = r.build(choices).split(SAME_BLOCK).join(same);
        return ownBlock ? out.split(OWN_BLOCK).join(ownBlock) : out;
      }
    };
  }
  function withRealBlocks(text, mine, theirs) {
    var m = splitBody(mine), th = splitBody(theirs);
    if (m) text = text.split(OWN_BLOCK).join(m.block);
    return th ? text.split(BASE_BLOCK).join(th.block) : text;
  }
  function replaceIn(name, v) {
    if (v === aktiv.w[name]) return;
    aktiv.w[name] = v;
    var ed = editors.filter(function (e) { return e.textarea && e.textarea.name === name; })[0];
    if (ed) ed.setValue(v); else if (form.elements[name]) form.elements[name].value = v;
  }
  function setText(v, name) {
    replaceIn(name || "text", v);
    nachAenderung();
  }
  // change the text and the public parts with fn (only the fields where something changes)
  function changeBody(fn) {
    BODY_FIELDS.forEach(function (n) {
      if (typeof aktiv.w[n] !== "string") return;
      var v = fn(aktiv.w[n]);
      if (v !== aktiv.w[n]) setText(v, n);
    });
  }
  // the text without the embeds of and links to a file: a line of its own goes, a link in a sentence leaves its words
  function withoutFile(text, url) {
    var target = "\\[([^\\]]*)\\]\\(" + url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\)";
    if (!new RegExp(target).test(text)) return text;
    // a linked preview image (YouTube) goes with its link
    text = text.replace(new RegExp("\\[!" + target + "\\]\\([^)\\s]*\\)", "g"), "![](" + url + ")");
    var ownLine = new RegExp("^\\s*(?:[-*+]\\s+|\\d+\\.\\s+)?!?" + target + "\\s*$"), inline = new RegExp("(!?)" + target, "g");
    var lines = text.split("\n").filter(function (l) { return !ownLine.test(l); })
      .map(function (l) { return l.replace(inline, function (all, image, label) { return image ? "" : label; }); });
    // a gallery marker without images above it is left over → remove it
    lines = lines.filter(function (l, k) { return !/^\{: \.gallery/.test(l) || /^!\[/.test(lines[k - 1] || ""); });
    return lines.join("\n").replace(/\n{3,}/g, "\n\n");
  }

  // step lists shown in the dialog (UI strings form.steps_*, German fallback; they contain <strong>)
  function stepsNew() {
    return "<li>" + t("form.steps_new_1", null, "„Auf GitHub anlegen“ kopiert die Datei und öffnet GitHub mit dem fertigen Inhalt.") + "</li>"
      + "<li>" + t("form.steps_commit_html", null, "Dort „Commit changes …“ → <strong>„Create a new branch … and start a pull request“</strong>.") + "</li>"
      + "<li>" + t("form.steps_new_3", null, "Nach dem Merge erscheint die Seite nach ein paar Minuten auf der Website.") + "</li>";
  }
  function stepsEdit() {
    return "<li>" + t("form.steps_edit_1", null, "„Auf GitHub speichern“ kopiert die geänderte Datei und öffnet sie im GitHub-Editor.") + "</li>"
      + "<li>" + t("form.steps_edit_2", null, "Dort den ganzen Inhalt markieren (⌘A / Strg+A) und einfügen (⌘V / Strg+V).") + "</li>"
      + "<li>" + t("form.steps_edit_commit_html", null, "„Commit changes …“ → <strong>„Create a new branch … and start a pull request“</strong>.") + "</li>"
      + "<li>" + t("form.steps_edit_4", null, "Nach dem Merge ist die Änderung nach ein paar Minuten auf der Website.") + "</li>";
  }
  // switch the dialog between "new file" and "edit existing file"
  function setMode(editing) {
    d.querySelectorAll(".form-pr-notice, .form-conflicts").forEach(function (x) { x.remove(); });
    stepsEl.innerHTML = editing ? stepsEdit() : stepsNew();
    discardBtn.textContent = editing ? t("form.discard", null, "↩️ Änderungen verwerfen") : t("form.restart", null, "🗑️ Neu anfangen");
    submitBtn.textContent = editing ? t("form.submit_edit", null, "📋 Auf GitHub speichern") : t("form.submit_new", null, "📋 Auf GitHub anlegen");
    submitBtn.disabled = false; submitBtn.title = "";
    toggleMore(false);
    direct.update();
    dateiInput.readOnly = !!editing;
    d.querySelector(".neu-pfad").previousElementSibling.textContent = editing ? t("form.file", null, "Datei") : t("form.new_file", null, "Neue Datei");
    vorlageLink.textContent = editing ? t("form.view_on_github", null, "Auf GitHub ansehen ↗") : t("form.template_link", null, "Vorlage mit allen Feldern ↗");
  }
  function allTouched() { var touched = {}; aktiv.felder.forEach(function (f) { touched[f.name] = true; }); return touched; }

  // ---------- open ----------
  // link: an a[data-neu] from _includes/neu-button.html
  function oeffnen(link) {
    var daten = JSON.parse(link.getAttribute("data-neu"));
    var schema = TYPEN[daten.typ];
    if (!schema) { window.open(link.href, "_blank", "noopener"); return; }
    if (!d) baueDialog();
    aktiv = { typ: daten.typ, schema: schema, felder: alleFelder(schema), vorgabe: daten.werte, beruehrt: {}, gesendet: false, photos: [], files: [],
      schluessel: STORE + daten.typ + ":" + location.pathname };
    var entwurf = ladeEntwurf();
    aktiv.w = Object.assign(anfangswerte(schema, daten.werte), entwurf && entwurf.w);
    if (entwurf) aktiv.beruehrt = entwurf.beruehrt || {};
    initCryptoState(aktiv, false);
    folge();

    setMode(false);
    // label/hint of the ➕ button in the UI language (_includes/neu-button.html puts the keys into data-neu)
    if (daten.i18n && window.I18n) { daten.label = t(daten.i18n + ".label", daten.i18nParams); daten.hinweis = t(daten.i18n + ".hint", daten.i18nParams); }
    d.titel("➕ " + (daten.label || typeName(daten.typ, schema)));
    hinweisEl.textContent = daten.hinweis || "";
    hinweisEl.hidden = !daten.hinweis;
    vorlageLink.href = link.href;
    ordnerEl.textContent = schema.ordner + "/";
    baueFelder();
    zeigeVorschau();
    status.textContent = entwurf ? t("form.draft_restored", null, "Entwurf wiederhergestellt.") : "";
    direct.loadPhotos();
    if (!d.open) d.showModal();
    var erstes = form.querySelector(".neu-links input:not([type=checkbox]), .neu-links textarea");
    if (erstes) erstes.focus();
    F.ladeIndex();
  }

  // link: an a[data-edit] from _includes/edit-buttons.html, data = { type, path, source }. → Promise
  function edit(link) {
    var data = JSON.parse(link.getAttribute("data-edit")), schema = TYPEN[data.type];
    if (!schema) return Promise.reject(new Error("type"));
    return fetch(data.source, { cache: "no-cache" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (source) {
      openEdit(data, source, null);
    });
  }
  // Which form a file in the repository belongs to (folder of the type, see TYPEN) – null for files without a form
  function typeForPath(path) {
    var dir = String(path || "").split("/").slice(0, -1).join("/");
    if (!/\.(md|markdown|html|ya?ml)$/.test(path) || !dir) return null;
    var hit = Object.keys(TYPEN).filter(function (k) { return TYPEN[k].ordner === dir; })[0]; // _projects → projekt
    return hit || null;
  }
  // Continue in an open pull request from /mitmachen/offen/ (assets/js/open-work.js): the file as it is on the PR's
  // branch, saving adds a commit there – also for pages that only exist in that pull request (not on the site yet).
  // pr = { number, url, branch }, path = file in the repository. → Promise
  function editPull(pr, path) {
    var type = typeForPath(path);
    if (!type) return Promise.reject(new Error("Für " + path + " gibt es kein Formular."));
    return window.ladeSkripte(["github-api.js"]).then(function () { return GitHubApi.readFile(path, pr.branch); }).then(function (source) {
      if (source == null) throw new Error(path + " gibt es im Branch von #" + pr.number + " nicht.");
      openEdit({ type: type, path: path, url: "" }, source, pr);
    });
  }
  // data = { type, path, url }, source = the file's text, pr = open pull request to save into (or null)
  function openEdit(data, source, pr) {
    var schema = TYPEN[data.type];
    {
      var loaded = readSource(schema, source, data.path);
      if (!loaded) throw new Error("no front matter");
      if (!d) baueDialog();
      var folder = data.path.split("/").slice(0, -1).join("/");
      aktiv = { typ: data.type, schema: schema, felder: alleFelder(schema), gesendet: false, photos: [], files: [], edit: loaded, path: data.path, mainPath: data.path,
        url: data.url || (typeof location !== "undefined" ? location.pathname : ""), schluessel: "ifsmb-edit:" + data.path };
      aktiv.beruehrt = allTouched(); // nothing is derived while editing (file name, event_tag, end …)
      var draft = ladeEntwurf(), draftFits = draft && draft.source === source && !draft.pr;
      aktiv.w = draftFits ? draftValues(loaded, draft.w) : JSON.parse(JSON.stringify(loaded.w0));
      if (draft && draft.rename && draft.rename.path !== data.path) aktiv.rename = draft.rename;
      initCryptoState(aktiv, true);
      // a draft that no longer fits (the page changed since, or it belongs to an open PR) is never thrown away: it is
      // carried over onto the current state below (direct.restoreDraft), with a conflict box if both changed the same thing
      setMode(true);
      d.titel(t("form.edit_title", { type: typeName(data.type, schema) }, "✏️ " + schema.titel + " bearbeiten"));
      hinweisEl.textContent = t("form.edit_hint", { path: data.path }, "Änderungen an " + data.path + " – nur geänderte Zeilen werden neu geschrieben, alles andere bleibt wie es ist.");
      hinweisEl.hidden = false;
      vorlageLink.href = F.githubFile(data.path);
      ordnerEl.textContent = folder + "/";
      baueFelder();
      zeigeVorschau();
      if (aktiv.crypto && aktiv.crypto.wasEncrypted) {
        var stateForUnlock = aktiv;
        withCrypto().then(function (CP) {
          if (aktiv !== stateForUnlock) return;
          var savedPw = CP.getUnlockedPassword(stateForUnlock.w.uuid) || CP.getUnlockedPassword(stateForUnlock.url);
          if (savedPw) return unlockCryptoForEdit(stateForUnlock, savedPw, true);
        }).catch(function () {});
      }
      status.textContent = draftFits ? t("form.draft_restored", null, "Entwurf wiederhergestellt.") : "";
      direct.loadPhotos();
      if (!d.open) d.showModal();
      F.ladeIndex();
      if (pr) { // from /mitmachen/offen/: straight into that pull request (no hash – the page is the overview)
        aktiv.prBase = { number: pr.number, url: pr.url, branch: pr.branch };
        direct.showPrMode();
        return;
      }
      if (draft && !draftFits && draft.source) direct.restoreDraft(draft);
      if (!EDIT_HASH.test(location.hash)) history.replaceState(history.state, "", location.pathname + location.search + "#bearbeiten");
      var hasToken = false;
      try { hasToken = !!(sessionStorage.getItem("ifsmb-github-token") || localStorage.getItem("ifsmb-github-token")); } catch (e) { /* storage blocked */ }
      if (hasToken && window.ladeSkripte) window.ladeSkripte(["github-api.js"]).then(function () { direct.update(); direct.checkOpenPulls(); }).catch(function () {});
      else direct.checkOpenPulls();
    }
  }

  // Headless helpers for automated tests (_scripts/test_crypto.js):
  // 1) Decrypt an encrypted source file for editing in the form → Promise<{ values, plaintext, payload }>
  function decryptFileForEdit(type, source, password, path) {
    var schema = TYPEN[type], editObj = readSource(schema, source, path);
    if (!editObj) return Promise.reject(new Error("Kein Front Matter"));
    var parts = encryptedParts(editObj.w0), payload = parts && parts.payload;
    if (!payload) return Promise.reject(new Error("Kein verschlüsselter Block in der Datei"));
    return withCrypto().then(function (CP) {
      return CP.decryptMarkdown(payload, password).then(function (plain) {
        var norm = String(plain || "").replace(/^\n+/, "").replace(/\s+$/, "");
        var values = Object.assign({}, editObj.w0, { text: norm });
        return { values: values, plaintext: norm, payload: payload };
      });
    });
  }
  // (changes.text = the secret text, changes.public_text = the public text)
  // 2) Encrypt an existing (unencrypted or already encrypted) file with changes and a password → Promise<{ content, payload }>
  function encryptEditedFile(type, source, changes, password, path) {
    var schema = TYPEN[type], editObj = readSource(schema, source, path);
    if (!editObj) return Promise.reject(new Error("Kein Front Matter"));
    if (hasUnreadableBody(editObj.w0)) return Promise.reject(new Error("Der verschlüsselte Teil lässt sich nicht lesen"));
    var parts = encryptedParts(editObj.w0), existingPayload = parts && parts.payload;
    var w = Object.assign(JSON.parse(JSON.stringify(editObj.w0)), changes || {}, { encrypted: true });
    function result(block, payload) {
      var wOut = Object.assign({}, w, { text: composeBody(parts, "public_text" in w ? w.public_text : parts ? parts.text : "", block) });
      return { content: editedText(schema, editObj, wOut), payload: payload };
    }
    if (parts && !(changes && "text" in changes)) return Promise.resolve(result(parts.block, existingPayload)); // secret part unchanged
    return withCrypto().then(function (CP) {
      return CP.encryptMarkdownPayload(w.text, password, existingPayload, !!existingPayload).then(function (res) { return result(res.block, res.payload); });
    });
  }

  return { oeffnen: oeffnen, edit: edit, editPull: editPull, typeForPath: typeForPath, datei: datei, editedFile: editedFile, decryptFileForEdit: decryptFileForEdit,
    encryptEditedFile: encryptEditedFile, TYPEN: TYPEN, THEMES: THEMES, alleFelder: alleFelder, checkHtml: checkHtml,
    connect: function () { return direct.connectDialog(); } };
})();
if (typeof module !== "undefined") module.exports = NeuFormular;
