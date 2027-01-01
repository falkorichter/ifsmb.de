# ADR 0001: Muttizettel als Seite im Browser, private Angaben nur lokal

- **Status:** vorgeschlagen (gilt mit dem Merge dieses Pull Requests)
- **Datum:** 01.01.2027
- **Entscheidung durch:** Falko Richter
- **Gehört zu:** [Plan](../PLAN_MUTTIZETTEL.md), [Issue #640](https://github.com/falkorichter/ifsmb.de/issues/640)

Ein ADR („Architecture Decision Record“) hält eine Entscheidung mit Gründen und Folgen fest. Ändert sie sich später, kommt ein neues ADR dazu, und dieses bekommt den Status „ersetzt durch …“.

## Kontext

Für AG-Ausflüge brauchen wir einen Zettel auf Papier: Der obere Teil kommt unterschrieben zurück, der Streifen bleibt zu Hause. Bisher wird ein Google-Doc kopiert, und der Streifen hatte schon einmal ein falsches Datum.

Was die Entscheidung bestimmt:

- Jede Angabe wird nur einmal eingetragen und steht auf beiden Teilen gleich.
- Falko macht die Zettel, Gregor soll es auch können, ohne etwas zu installieren.
- Falkos private Telefonnummer steht auf dem Streifen. Das Repository ist öffentlich.
- Wann und wo sich eine Kindergruppe trifft, soll nicht öffentlich stehen.
- Andere Instanzen sollen das Werkzeug mit eigenen Angaben nutzen können.
- Der erste Einsatz ist im Januar 2027.

## Entscheidung

1. **Der Zettel entsteht auf einer statischen Seite der Website**, `/muttizettel/`, nach dem Muster von Laser-BMP-Konverter und Ornament-Macher. Gedruckt wird mit dem Druckdialog des Browsers, der auch PDFs speichert. Kein Server, keine neue Abhängigkeit.
2. **Beide Teile werden aus demselben Datenobjekt gezeichnet.** Es gibt kein eigenes Datumsfeld für den Streifen.
3. **Private Angaben liegen nur im Browser** (`localStorage`) und lassen sich als Datei exportieren und importieren. So bekommt Gregor sie von Falko. Im Repository stehen weder Werte noch echte Beispiele.
4. **Aus dem Termin kommen nur Angaben, die schon öffentlich sind:** Titel, Datum, Uhrzeit, Ort, Team. Treffpunkt und Treffzeit werden auf der Seite eingetippt und bekommen keine Felder in `_events/`.
5. **Das Werkzeug kennt keine Daten von Kindern.** Name, Klasse, Notfallnummer und Unterschrift sind leere Linien zum Ausfüllen von Hand.

## Geprüfte Alternativen

| Alternative | Dafür | Dagegen |
| --- | --- | --- |
| Google-Doc verbessern | sofort da, alle kennen es | Streifen bleibt getrennt vom Rest, Kopieren bleibt Handarbeit |
| LaTeX-Vorlage | sauberer Satz, Vorlage ist Text | Gregor müsste LaTeX installieren; Telefonnummer braucht trotzdem eine eigene private Datei |
| Dienst auf Mac mini oder Raspberry Pi (Tailscale) | private Angaben zentral, später auch Listen möglich | Gerät muss laufen und gepflegt werden, jede Person braucht Tailscale; für ein Formular mit Druck zu viel |
| Zettel beim Build aus dem Termin erzeugen | kein eigenes Formular | Treffpunkt, Treffzeit und Telefonnummer stünden öffentlich im Repository |
| Verschlüsselte Seite pro Zettel | Ablage auf der Website | bleibt in der Git-Historie, auch nach dem Löschen; zum Drucken unnötig |
| PDF-Bibliothek im Browser | Ergebnis hängt nicht vom Browser ab | neue Abhängigkeit, die der Druckdialog ersetzt |

## Folgen

**Gut**

- Datum und Uhrzeiten können nicht mehr auseinanderlaufen.
- Nichts zu betreiben, nichts zu installieren, und es funktioniert auf jeder Instanz.
- Ohne Kinderdaten im Werkzeug gibt es dort auch nichts zu schützen oder zu löschen.

**Nachteile, die wir in Kauf nehmen**

- Jedes Gerät braucht die privaten Angaben einmal. Ändern sie sich, muss die Datei neu verschickt werden.
- Die Export-Datei ist unverschlüsselter Text mit einer Telefonnummer. Sie gehört nicht ins Repository und nicht in öffentliche Kanäle.
- Wer an einem gemeinsam genutzten Rechner arbeitet, muss die Angaben danach löschen. Dafür gibt es einen Knopf.
- Browser drucken etwas unterschiedlich. Deshalb gehört ein Probedruck auf Papier zur Abnahme.

## Wann wir das neu entscheiden

- Die Liste, wer abgegeben hat, soll digital und auf mehreren Geräten gleichzeitig geführt werden. Dann ist ein Dienst hinter Tailscale wieder eine gute Option.
- Die Schule verlangt ein eigenes Formular.
