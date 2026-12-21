---
title: RFID-Tags für den Snapmaker U1 selbst beschreiben
summary: "Falko und Markus beschreiben eigene NFC-Tags (NTAG215) im OpenSpool-Format, damit der U1 jede Spule beim Einlegen selbst erkennt – auch von anderen Herstellern."
status: aktuell
start: 2026-12-21
period: seit Dezember 2026
event_tag: rfid-tags-u1
tags: [u1, 3d-drucker]
team: [falko-richter, markus]
linked: [/projects/alternative-firmware-fur-den-snapmaker-u1/, /equipment/snapmaker-u1-falko/]
personal: true
uuid: 355111c4-1405-4c3c-9787-6d0034ba0a89
---

Der Snapmaker U1 hat an jedem Spulenhalter einen **RFID-Leser**. Ab Werk erkennt er damit aber nur die verschlüsselten Tags auf Snapmakers eigenen Spulen. Mit **eigenen NFC-Aufklebern** im offenen Format [OpenSpool](https://openspool.io) weiß der Drucker auch bei Filament anderer Hersteller, was eingelegt ist: Material, Farbe, Temperaturen – und kann den Verbrauch an [Spoolman](https://github.com/Donkie/Spoolman) melden.

Entstanden aus der Recherche zur [alternativen Firmware für den U1]({{ '/projects/alternative-firmware-fur-den-snapmaker-u1/' | relative_url }}), ausprobiert wird auf [Falkos U1]({{ '/equipment/snapmaker-u1-falko/' | relative_url }}).

## Die Tags

Falko hat [50 runde NFC-Tags vom Typ NTAG215](https://de.aliexpress.com/item/1005008249234598.html) bestellt. NTAG215 (540 Byte) ist laut Bespok3d der beste Kompromiss aus Platz und Verträglichkeit; NTAG216 geht auch.

**Wichtig:** Der Leser im U1 kann nur diese Art Tags (ISO 14443). Tags nach ISO 15693 – die nutzt das Format OpenPrintTag – liest er nicht. Für den U1 also immer **OpenSpool auf NTAG215**.

## Und Snapmakers eigenes Format?
{: #snapmaker-format}

Snapmaker hat den Code des U1 [offengelegt](https://github.com/Snapmaker/u1-klipper) – auch den Teil, der die Tags liest. Ein Blick hinein (Stand 21.12.2026) zeigt:

- **Lesen ist offen.** Snapmakers Tags sind Mifare Classic 1K (1024 Byte). Die Schlüssel für jeden Sektor leitet der Drucker aus der Seriennummer des Tags ab, mit einem fest im Code stehenden Wert ([`fm175xx_reader.py`](https://github.com/Snapmaker/u1-klipper/blob/HEAD/klippy/extras/fm175xx_reader.py)). Wie die Daten aufgebaut sind – Hersteller, Material, Farbe, Temperaturen –, steht ebenfalls im Code ([`filament_protocol.py`](https://github.com/Snapmaker/u1-klipper/blob/HEAD/klippy/extras/filament_protocol.py)).
- **Schreiben geht trotzdem nicht.** Jedes Tag trägt eine **digitale Signatur** (RSA-2048) über die ersten 640 Byte – samt Seriennummer. Der Drucker prüft sie mit Snapmakers öffentlichen Schlüsseln, die im Code stehen; passt sie nicht, ignoriert er das Tag. Erstellen kann so eine Signatur nur, wer den **privaten Schlüssel** hat – und den hat nur Snapmaker. Offener Code heißt also nicht, dass man gültige Tags selbst machen kann.
- **Kopieren bringt nichts.** Weil die Seriennummer mit signiert ist, ginge ein Tag nur 1:1 auf ein spezielles Tag mit änderbarer Seriennummer zu kopieren – und zeigte dann dieselbe Spule wie das Original.
- **Den Prüfschritt im eigenen Drucker abschalten** ginge theoretisch, weil der Code offen ist – das wäre aber eine selbst gebaute Firmware und mehr Aufwand als OpenSpool, das die Extended Firmware und Bespok3d schon mitbringen.

**Fazit:** OpenSpool auf NTAG215 bleibt der Weg für eigene Tags. Snapmakers Tags auf Snapmakers Spulen liest der U1 weiter wie gewohnt.

## Tags beschreiben

- **[Filament Tag Generator](https://printtag-web.pages.dev/)** von paxx12 (dem Autor der Extended Firmware, quelloffen): im Browser eine Spule anlegen – Hersteller, Material, Farbe(n), Temperaturen, optional die Spoolman-ID – und direkt auf den Tag schreiben oder als Datei speichern. Kann auch vorhandene Tags auslesen und ändern. Direkt schreiben geht nur in Browsern mit Web NFC (Chrome auf Android); sonst die Datei mit einer NFC-App aufs Handy schreiben.
- OpenSpool ist einfaches JSON – **jede NFC-App**, die NDEF schreiben kann, kommt damit zurecht.
- Im Video von LayerLab wird der Tag direkt aus OrcaSlicer heraus beschrieben (siehe [Projektseite zur Firmware]({{ '/projects/alternative-firmware-fur-den-snapmaker-u1/' | relative_url }}), Abschnitt 7).

## Tags lesen: zwei Wege auf dem Drucker

1. **[Bespok3d-Plugin „RFID Spool Reader“](https://bespok3d.app/docs/plugins/rfid-ntag/)** (Version 0.1.19) – auf der Original-Firmware: liest OpenSpool-Tags beim Einlegen, vergisst sie beim Herausnehmen und gibt die Spule weiter, zusammen mit dem Plugin „Spoolman Bridge“ auch an Spoolman.
2. **[Extended Firmware von paxx12](https://github.com/paxx12-snapmaker-u1/SnapmakerU1-Extended-Firmware)** – liest ebenfalls OpenSpool-/NTAG-Tags und bindet Spoolman an.

Welchen Weg wir nehmen, ist noch offen – beide gleichzeitig eher nicht.

## Nächste Schritte

- [ ] Tags kommen an: passen sie an die Spulen, liest der U1 sie durch die Spule hindurch?
- [ ] Ersten Tag mit dem Filament Tag Generator beschreiben und am U1 testen
- [ ] Entscheiden: Bespok3d oder Extended Firmware
- [ ] Spoolman aufsetzen und anbinden
- [ ] Gute Stelle für den Aufkleber auf verschiedenen Spulen finden (Pappe, Kunststoff)
