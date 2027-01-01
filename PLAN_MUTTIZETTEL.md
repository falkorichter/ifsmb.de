# Muttizettel – Anforderungen und Bestandsaufnahme

Stand: 01.01.2027 · Status: **Informationen sammeln** – hier steht noch keine Lösung und keine Entscheidung für eine Technik.

„Muttizettel“ ist der Arbeitstitel für die Zettel, mit denen Eltern einem AG-Ausflug zustimmen. Oben unterschreiben die Eltern und das Kind bringt den Abschnitt zurück; unten bleibt ein Streifen zu Hause, der an den Ausflug erinnert.

## Problem

Für jeden Ausflug wird ein altes Google-Doc kopiert und von Hand angepasst. Dabei steht dasselbe Datum an mehreren Stellen, und eine davon wird leicht vergessen. Wer seinen Zettel schon abgegeben hat, wird nirgends festgehalten.

## Ziel

1. Ein neuer Zettel entsteht aus wenigen Angaben, jede nur einmal eingetragen.
2. Der Streifen für zu Hause ist immer dabei und passt immer zum oberen Teil.
3. Namen und Liste der Kinder lassen sich einfach einfügen.
4. Später: fertige Zettel auf verschlüsselten Seiten ablegen und abhaken, wer unterschrieben zurückgegeben hat.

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

- Die Vorlage ist Text (Markdown wäre schön, LaTeX ist auch willkommen).
- Angaben, die schon im Termin auf der Website stehen (Datum, Ort, Team), werden nicht noch einmal getippt.
- Auch für andere Anlässe (Helfen, Workshop) und andere AGs brauchbar.
- Gregor und andere können ebenfalls einen Zettel machen.

### Später

- Zettel auf einer verschlüsselten Seite ablegen.
- Liste pro Ausflug: wer hat abgegeben, wer darf allein nach Hause, wer wird abgeholt, Notfallnummer.

### Nicht geplant

- Digitale Unterschrift oder Online-Zustimmung der Eltern.

## Was die Website schon kann – und was nicht

- **Termine** (`_events/`) haben Datum, Ort, Team und `project_only: true` für interne Ausflüge. Es fehlen Treffpunkt, Treffzeit, Mitbringen, Rückweg und Ankreuzfelder.
- **Verschlüsselte Seiten** entschlüsseln Text und Anhänge im Browser mit einem Passwort. Aufgabenlisten (`- [x]`) werden angezeigt, lassen sich auf der Seite aber nicht anklicken; Abhaken hieße heute: Seite bearbeiten.
- **Druckansicht:** nur der Spenden-Button wird ausgeblendet, sonst gibt es keine Druck-Stile.
- **QR-Codes** erzeugt der Code der Website bisher nicht.
- **Auf Falkos Mac:** XeLaTeX und LuaLaTeX sind installiert, das LaTeX-Paket `qrcode`, Pandoc und Typst nicht.

## Datenschutz

Es geht um Kinder, deshalb vor dem Bauen klären:

- Verschlüsselte Dateien in einem öffentlichen Repository bleiben in der Git-Historie, auch nach dem Löschen. Jede Person kann sie kopieren und Passwörter in Ruhe durchprobieren. Ein später bekanntes Passwort öffnet auch alte Stände.
- Der leere Zettel enthält nur die Telefonnummer der AG-Leitung. Die Liste mit Namen, Notfallnummern und Heimweg ist viel heikler. Beides muss nicht am selben Ort liegen.
- Die Google-Docs der alten Zettel lassen sich ohne Anmeldung öffnen, wenn man den Link kennt. Sie enthalten eine Telefonnummer, deshalb sind sie hier nicht verlinkt.

## Offene Fragen

1. **Namen:** Sollen sie vorgedruckt werden (ein Zettel pro Kind) oder nur in die Liste zum Abhaken?
2. **Liste der Kinder:** Wo steht sie heute, und wer darf sie sehen?
3. **Abhaken:** Wo passiert das – am Handy in der AG, am Rechner oder auf Papier?
4. **Ablage der Liste:** Reicht eine verschlüsselte Seite im öffentlichen Repository, oder soll sie nur lokal oder in der schul.cloud liegen?
5. **Aufbewahrung:** Wie lange bleiben Zettel und Liste nach dem Ausflug? Hat die Schule eine Vorgabe oder ein eigenes Formular?
6. **„Kommt nicht mit“:** Soll es dafür ein Feld geben?
7. **Druck:** Zwei Zettel auf ein A4-Blatt und schneiden, oder direkt A5?
8. **Streifen:** Reicht er so, oder soll mehr darauf (Rückkehr, Ziel, Kalender-QR-Code)?
9. **Sprachen:** Brauchen manche Eltern den Zettel in einer anderen Sprache?
10. **Wer macht Zettel:** nur Falko oder auch Gregor und andere AGs?

## Nächste Ausflüge

- [Max in der Stephanstraße](https://ifsmb.de/calendar/2027-01-04-besuch-bei-max-2027/) – Januar 2027, genauer Tag offen. In den Todos steht dazu schon „handout bauen und ausdrucken“.
- [Firma von Nima am Südkreuz](https://ifsmb.de/calendar/2027-03-01-besuch-bei-der-firma-von-nima-am-suedkreuz/) – März 2027, genauer Tag offen.

## Fertig, wenn

- ein neuer Zettel in wenigen Minuten druckfertig ist,
- Datum und Uhrzeiten auf beiden Teilen nicht mehr auseinanderlaufen können,
- und vor dem Losgehen klar ist, welches Kind mitdarf und wie es nach Hause kommt.
