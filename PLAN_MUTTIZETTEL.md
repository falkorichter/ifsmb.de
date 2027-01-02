# Muttizettel – Anforderungen und Software-Plan

Stand: 01.01.2027 · Status: **geplant, noch nicht gebaut** · Technik-Entscheidung: [ADR 0001](adr/0001-outing-slip-in-the-browser.md) · Aufgaben: [Issue #640](https://github.com/falkorichter/ifsmb.de/issues/640)

„Muttizettel“ ist der Arbeitstitel, leicht ironisch gemeint und natürlich für alle Eltern. Es geht um die Zettel, mit denen Eltern einem AG-Ausflug zustimmen. Oben unterschreiben die Eltern und das Kind bringt den Abschnitt zurück; unten bleibt ein Streifen zu Hause, der an den Ausflug erinnert.

## Problem

Für jeden Ausflug wird ein altes Google-Doc kopiert und von Hand angepasst. Dabei steht dasselbe Datum an mehreren Stellen, und eine davon wird leicht vergessen. Wer seinen Zettel schon abgegeben hat, wird nirgends festgehalten.

## Ziel

1. Ein neuer Zettel entsteht aus wenigen Angaben, jede nur einmal eingetragen.
2. Der Streifen für zu Hause ist immer dabei und passt immer zum oberen Teil.
3. Falko und Gregor können ihn ohne Installation selbst machen.

Die Regel dahinter bleibt: **Kein Zettel, kein Ausflug.** Das Papier ist der Nachweis, eine digitale Liste braucht es dafür nicht.

## Was es schon gibt

Fünf Zettel, alle A5 quer, eine Seite, mit QR-Code auf die [AG-Seite von 35services](https://35services.de/ag/):

| Anlass | Datum | Im Kalender |
| --- | --- | --- |
| Max, 3dBoutiqueBerlin | 29.04.2024 | [Termin](https://ifsmb.de/calendar/2024-04-29-ausflug-zu-max-in-der-stephanstrasse/) |
| 35services e. V. | 01.07.2024 | – |
| Helfen am nullten Elternabend | 09.07.2024 | – |
| Max, 3dBoutiqueBerlin | 03.03.2025 | [Termin](https://ifsmb.de/calendar/2025-03-03-zweiter-besuch-bei-max/) |
| Philippe Bietenholz / HeartLabs | 15.12.2025 | [Termin](https://ifsmb.de/calendar/2025-12-15-ausflug-zu-philippe-bietenholz/) |

Zum Ausflug zu [happybite](https://ifsmb.de/calendar/2026-06-29-ausflug-der-ag-zu-happybite/) (29.06.2026) lag im selben Ordner kein Zettel.

### Was immer gleich ist

- „Bitte für jeden Ausflug ein gesondertes Formular ausfüllen!“
- Zeile für Vorname, Nachname und Klasse
- Unterschrift der Erziehungsberechtigten
- Telefonnummer für Notfälle **am Tag des Ausflugs**
- Streifen: Schere, Adresse der AG-Seite, „Ohne Erlaubnis der Eltern darfst du nicht mitkommen!“, Telefonnummer der AG-Leitung

### Was sich ändert

| Angabe | Beispiele | Wo |
| --- | --- | --- |
| Titel | AG-Ausflug, AG-Ausflug/Workshop, AG-Unterstützung … | oben |
| Name der AG | 3D-Druck, 3D-Druck und Elektronik | oben |
| Ziel, Hinweis zum Zugang | „Zugang über Klara-Franke-Spielplatz“ | oben |
| Datum | mal mit, mal ohne Wochentag | oben zweimal, Streifen einmal |
| Beginn und Ende | 16:00–18:00; „spätestens 18:00 wieder da“; fehlt am 01.07.2024 | oben |
| Treffpunkt und Uhrzeit | 14:30 im Mathe-Labor; 15:20 davor | nur Streifen |
| Mitbringen | Ranzen und Jacke; nur Jacke | nur Streifen |
| Rückweg | zurück zur Schule oder Ende am Ziel | oben |
| Ankreuzfelder | siehe unten | oben |
| Betreuung | Jan und Falko; Falko; Gregor und Falko | Streifen |
| Aktuelle Infos | Kanal in der schul.cloud | oben, nur Dezember 2025 |

Ankreuzfelder bisher: Kind kommt mit · darf vom Ziel direkt nach Hause (einmal mit „spätestens um … Uhr“) · geht von der Schule allein nach Hause · wird abgeholt.

### Was dabei schiefging

- **Falsches Datum auf dem Streifen:** Beim Elternabend steht oben der 09.07.2024, auf dem Streifen noch der 01.07.2024 vom Zettel davor. Zu Hause hing also das falsche Datum.
- **Grund:** Der Text des Streifens fehlt im Text-Export der Google-Docs, steckt also offenbar in einer Zeichnung. Suchen und Ersetzen und das Datumsfeld oben erreichen ihn nicht.
- **Schreibweisen wandern mit:** „3 Mar 2025“ oben und „03.03.2025“ unten, „Stephan Str.“ neben „Stephanstr.“, „gibst es“.
- **Beginn und Treffpunkt sind verschiedene Zeiten:** März 2025 oben 15:00, Streifen 14:45. Das ist richtig, aber die Treffzeit steht nur auf dem Streifen.
- **Kein „Nein“:** Kein Zettel hat ein Feld „kommt nicht mit“. Nein und vergessen sehen gleich aus.

## Anforderungen

### Muss

- Jede Angabe wird nur einmal eingetragen und erscheint überall gleich, auch auf dem Streifen.
- Der Streifen enthält Datum mit Wochentag, Treffpunkt, Uhrzeit und was mitzubringen ist.
- Deutsches Datum; der Wochentag wird berechnet, nicht getippt.
- Die Ankreuzfelder lassen sich je Ausflug wählen und ergänzen.
- Ergebnis ist druckbar und schwarz-weiß gut lesbar.
- Namen, Klassen, Telefonnummern und Unterschriften stehen nie unverschlüsselt im Repository. Es ist öffentlich.

### Soll

- Angaben, die schon im Termin auf der Website stehen (Datum, Ort, Team), werden nicht noch einmal getippt.
- Auch für andere Anlässe (Helfen, Workshop) und andere AGs brauchbar.
- Gregor und andere können ebenfalls einen Zettel machen.

### Später

- Namensliste für andere Anlässe und die Fotoerlaubnis: eigenes Issue, nicht Teil von Version 1.

### Nicht geplant

- Digitale Unterschrift oder Online-Zustimmung der Eltern.
- Namen der Kinder im Werkzeug.
- Zettel oder Listen auf verschlüsselten Seiten.
- Ein Feld „kommt nicht mit“: Viele Zettel kommen erst am Tag selbst, dann sagt es nichts aus.
- QR-Code: Ein Kurzlink reicht.

## Was die Website schon kann – und was nicht

- **Termine** (`_events/`) haben Datum, Ort, Team und `project_only: true` für interne Ausflüge. Es fehlen Treffpunkt, Treffzeit, Mitbringen, Rückweg und Ankreuzfelder.
- **Verschlüsselte Seiten** entschlüsseln Text und Anhänge im Browser mit einem Passwort. Aufgabenlisten (`- [x]`) werden angezeigt, lassen sich auf der Seite aber nicht anklicken; Abhaken hieße heute: Seite bearbeiten.
- **Druckansicht:** nur der Spenden-Button wird ausgeblendet, sonst gibt es keine Druck-Stile.
- **Kurzlinks** gibt es schon: `short_link: ktg` ergibt `ifsmb.de/s/ktg/`.
- **Werkzeuge im Browser:** Laser-BMP-Konverter und Ornament-Macher arbeiten ohne Server; ihr Aufbau ist das Vorbild.

## Entscheidungen

| Thema | Entscheidung |
| --- | --- |
| Technik | Seite im Browser, kein Server ([ADR 0001](adr/0001-outing-slip-in-the-browser.md)) |
| Veranstalter | Falko Richter, namentlich auf dem Zettel; dazu das Logo des Instituts |
| Kein Zettel dabei | Kind kommt nicht mit |
| Telefonnummer | Falkos private Nummer auf dem Streifen, aus den privaten Angaben im Browser |
| Nach dem Ausflug | Die unterschriebenen Zettel bekommt die Schule |
| Format | A5 quer, nur Deutsch |
| Link | Kurzlink statt QR-Code |

Vorschläge, die beim Bauen gelten, solange niemand widerspricht:

- Die Unterschrift bedeutet „darf mitkommen“. Darunter kreuzen die Eltern genau einen Heimweg an.
- Gedruckt werden zwei gleiche Zettel auf ein A4-Blatt, wahlweise einer auf A5.
- Fotos unterschriebener Zettel kommen nie auf die Website oder ins Repository. Fotos werden zwei Wochen nach dem Ausflug gelöscht.

## Software-Plan

### So läuft es

1. `/muttizettel/` öffnen. Beim ersten Mal die privaten Angaben eintragen oder die Datei von Falko importieren.
2. Einen kommenden Termin wählen oder ohne Termin beginnen. Titel, Datum, Ort und Team sind ausgefüllt.
3. Treffpunkt, Treffzeit, Mitbringen und Heimwege ergänzen. Die Vorschau zeigt sofort beide Teile.
4. „Drucken“.

### Der Zettel

```
┌──────────────────────────────────────────────────────────────┐
│ [IfsMB]  AG-Ausflug · 3D-Druck AG                            │
│ Ziel: Werkstatt von Max, Stephanstraße                       │
│ Montag, 18.01.2027, 15:00–18:00 Uhr                          │
│ Bitte für jeden Ausflug einen eigenen Zettel ausfüllen!      │
│                                                              │
│ Mein Kind ____________________________  Klasse ______        │
│ darf mitkommen. Danach (bitte genau eins ankreuzen):         │
│ ☐ darf vom Ziel direkt nach Hause                            │
│ ☐ geht von der Schule allein nach Hause                      │
│ ☐ wird an der Schule abgeholt                                │
│                                                              │
│ Notfallnummer am Ausflugstag ____________________            │
│ Datum, Unterschrift Erziehungsberechtigte ________________   │
│ Veranstalter: Falko Richter (<Zusatz aus den Angaben>)       │
├ ✂ ─ ─ ─ ─ ─ ─ ─ ─  bleibt zu Hause  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─┤
│ Montag, 18.01.2027 · Treffpunkt 14:45 Uhr, Mathe-Labor       │
│ Ziel: Werkstatt von Max · zurück gegen 18:00 Uhr             │
│ Mitbringen: Ranzen und Jacke                                 │
│ Ohne Erlaubnis der Eltern darfst du nicht mitkommen!         │
│ Falko Richter, Tel. <private Angabe> · ifsmb.de/s/ktg/       │
└──────────────────────────────────────────────────────────────┘
```

Uhrzeiten und Treffpunkt sind hier Beispiele, auch der 18.01.2027 ist noch nicht mit Max abgesprochen.

### Dateien

| Datei | Aufgabe |
| --- | --- |
| `muttizettel/index.html` | Seite mit `layout: page`, `tool: true`, `edit_form: false`, eigener uuid; alle sichtbaren Texte, Vorlage des Zettels, Termine als JSON |
| `assets/js/outing-slip.js` | Logik ohne DOM, auch in Node nutzbar: Termin übernehmen, prüfen, Datum formatieren, Zettel-Modell bauen, private Angaben lesen und schreiben |
| `assets/js/outing-slip-tool.js` | Formular, Vorschau, Speichern, Import/Export, Drucken |
| `assets/css/outing-slip.css` | Formular, Vorschau und Druck (`@page`, `@media print`), nur auf dieser Seite geladen |
| `_scripts/test_outing_slip.js` | Tests der Logik mit `node --test`, in `pruefen.yml` aufgenommen |
| `_tests/e2e/outing-slip.test.js` | Ablauf in Headless-Chrome |

Dazu `short_link: ktg` beim Projekt `3d-druck-ag-ktg` (der Code ist frei; einmal gedruckt, bleibt er), ein Satz im Impressum unter „Werkzeuge im Browser“ und ein Eintrag im `CHANGELOG.md`. Auf `/news/` erscheint das Werkzeug durch `tool: true` von selbst.

### Daten

**Ausflug** (`ifsmb-outing-slip-draft` in `localStorage`, damit ein Neuladen nichts löscht):

| Feld | Pflicht | Herkunft |
| --- | --- | --- |
| `title`, `destination` | ja | Termin, änderbar |
| `date` | ja | Termin, aber siehe unten |
| `start_time`, `end_time` | ja | Termin, wenn er Uhrzeiten hat |
| `meeting_point`, `meeting_time` | ja | getippt |
| `access_note`, `bring` | nein | getippt |
| `supervisors` | ja | Team des Termins, änderbar |
| `ways_home` | ja, mindestens einer | Liste aus den privaten Angaben, pro Zettel abwählbar und ergänzbar |
| `free_text` | nein | getippt, Markdown (nur Textformatierung, keine Bilder), steht unter den Heimwegen |
| `paper` | ja | A4 mit zwei Zetteln oder A5 |

Der Zettel lässt sich als `muttizettel-<Datum>.json` speichern und laden. Treffpunkt und Heimwege sind darin ausgeschrieben, damit er bei anderen gleich aussieht. Telefonnummer und Veranstalter stehen nicht darin.

**Private Angaben** (`ifsmb-outing-slip-config`, als `muttizettel-angaben.json` exportierbar): `version`, `group_name`, `organizer`, `organizer_note`, `phone`, `default_meeting_point`, `info_link`, `ways_home` (drei Heimwege als Vorgabe). Das Logo kommt aus `short_title` in `_config.yml`.

**Termine:** Die Seite enthält die Termine als JSON, ohne `personal: true` und ohne verschlüsselte. Vergangene blendet das Skript aus. `project_only`-Termine sind dabei: Genau das sind die Ausflüge, und ihre Seiten sind ohnehin öffentlich.

### Regeln, die Fehler verhindern

- **Vorläufiges Datum nie übernehmen.** Hat ein Termin `date_label`, bleibt das Datum leer. Der Termin bei Max steht zurzeit mit dem Platzhalter 04.01.2027 im Kalender; das ist ein Montag und sähe auf dem Zettel richtig aus.
- **Ganztägige Termine** liefern keine Uhrzeit, auch nicht 00:00. Bei mehrtägigen bleibt das Datum leer.
- **Wochentag** wird aus dem Datum berechnet und lässt sich nicht tippen. Gerechnet wird mit Jahr, Monat, Tag, ohne Zeitzone.
- **Drucken ist gesperrt,** solange Pflichtfelder fehlen, das Datum vergangen ist, das Ende vor dem Beginn oder die Treffzeit nach dem Beginn liegt. Die Seite nennt den Grund.
- **Zu viel Text:** Ein voller Zettel bekommt erst kleinere Schrift und engere Abstände. Passt der Inhalt auch dann nicht auf A5, kommt ein Hinweis statt eines abgeschnittenen Zettels.
- **Eingaben, Termine und importierte Dateien** landen nur als Text auf der Seite, nie als HTML. Ein Import mit unbekannter `version` wird abgelehnt.

### Druck

- A4 hoch mit zwei gleichen A5-Zetteln und Schnittlinie, oder A5 quer. Die Auswahl setzt `@page`.
- Im Druck ist nur der Zettel zu sehen, ohne Menü, Footer und Spenden-Button.
- Innenabstand mindestens 8 mm, weil viele Drucker nicht bis zum Rand drucken.
- Der Zettel sieht in jedem Theme gleich aus: schwarz auf weiß, nur das Logo hat eine Farbe (`print-color-adjust: exact`).

### Tests

- **Logik:** Termin mit `date_label`, ganztägig, mehrtägig und mit Uhrzeit; Wochentag an Jahreswechsel und Schalttag; jede Druck-Sperre; Export und Import ergeben dasselbe; Datum und Ziel sind in beiden Teilen gleich.
- **Browser:** Termin wählen, ausfüllen, neu laden, private Angaben löschen; PDF aus Chrome hat eine Seite im richtigen Format; HTML in einem Feld bleibt Text; es geht keine Anfrage mit den Eingaben hinaus. Ohne passende Termine wird übersprungen, damit die Tests auf jeder Instanz laufen.
- **Von Hand:** Probedruck in Schwarz-Weiß aus Chrome und Safari, schneiden, ausfüllen. Gregor macht einen Zettel ohne Hilfe.

### Reihenfolge

| Schritt | Inhalt | Fertig, wenn |
| --- | --- | --- |
| 1 | Logik und ihre Tests | `node --test _scripts/test_outing_slip.js` ist grün |
| 2 | Seite mit Formular, Vorschau und Druck | Probedruck stimmt |
| 3 | Terminauswahl, private Angaben mit Import/Export | Gregor kann die Datei nutzen |
| 4 | Kurzlink, Impressum, Changelog, Browser-Tests | Checks grün, gemergt |

Alles kommt in einen Pull Request, getrennt von diesem Plan.

**Zeitplan für Max (Ziel Montag, 18.01.2027):** Tag und Uhrzeit möglichst bis 04.01. mit Max klären · Werkzeug bis 10.01. · Zettel am 11.01. austeilen · Ausflug am 18.01. Ist das Werkzeug am 10.01. nicht so weit, reichen Schritt 1 und 2. Fehlt auch das, nehmen wir einmal noch das alte Google-Doc und prüfen das Datum auf dem Streifen.

## Datenschutz

- Die Seite schickt nichts ab. Private Angaben und Entwurf bleiben im Browser, bis man sie löscht.
- Die Telefonnummer steht auf Papier bei den Eltern, aber weder im Repository noch in Tests, Screenshots oder Pull Requests. Beispiele nutzen erkennbar erfundene Werte.
- Ausgefüllte Zettel enthalten Namen, Notfallnummern und Heimwege von Kindern. Sie bleiben auf Papier bei der AG-Leitung und gehen nach dem Ausflug an die Schule.
- Die Google-Docs der alten Zettel lassen sich ohne Anmeldung öffnen, wenn man den Link kennt. Sie enthalten eine Telefonnummer, deshalb sind sie hier nicht verlinkt. Die Freigabe sollte beendet werden.

## Offene Fragen

1. **Max:** Passt der 18.01.2027, und um wie viel Uhr?
2. **Schule:** Wohin geht ein Kind ohne Zettel, nach Hause oder in die Betreuung, und wer muss davon wissen? Bis das klar ist, sagt der Zettel dazu nichts.
3. **Versicherung:** Deckt Falkos Haftpflicht die Ausflüge ab, wenn er selbst der Veranstalter ist?
4. **Abholen an der Schule:** „Wird an der Schule abgeholt“ sagt indirekt zu, dass wir mit dem Kind warten. Wie lange, und was passiert, wenn niemand kommt? Denkbar: feste Abholzeit auf dem Zettel oder Übergabe an die Betreuung.

## Nächste Ausflüge

- [Max in der Stephanstraße](https://ifsmb.de/calendar/2027-01-04-besuch-bei-max-2027/) – Ziel ist Montag, 18.01.2027, noch nicht abgesprochen. In den Todos steht dazu schon „handout bauen und ausdrucken“.
- [Firma von Nima am Südkreuz](https://ifsmb.de/calendar/2027-03-01-besuch-bei-der-firma-von-nima-am-suedkreuz/) – März 2027, genauer Tag offen.

## Fertig, wenn

- ein neuer Zettel in wenigen Minuten druckfertig ist,
- Datum und Uhrzeiten auf beiden Teilen nicht mehr auseinanderlaufen können,
- Gregor ohne Hilfe einen Zettel machen kann,
- und vor dem Losgehen klar ist, welches Kind mitdarf und wie es nach Hause kommt.
