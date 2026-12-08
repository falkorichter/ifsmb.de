---
title: "Lasercutter KTG: Warum der Laser nur Linien brannte"
date: 2026-12-01 12:00:00 +0100
author: falko-richter
personal: true
tags: [lasercutter, ifsmb-tools]
linked: [/equipment/lasercutter-ktg/, /laser-bmp-konverter/, /news/2026/11/30/lasercutter-ktg-der-erste-gravurtest/, /challenges/laser-am-anycubic-installieren/, /projects/blockface-klassensatz/]
links:
  - title: "falkorichter/anycubic (noch privat)"
    url: https://github.com/falkorichter/anycubic
    category: link
uuid: 70ad0181-976c-43fa-ae9c-75c5553c9a4c
---

Beim [ersten Gravurtest]({{ '/news/2026/11/30/lasercutter-ktg-der-erste-gravurtest/' | relative_url }}) hat der Laser am Anycubic Mega Pro den mitgelieferten Dinosaurier sauber in Sperrholz gebrannt. Unsere eigenen Bilder „referenz“ und „vektor“ dagegen wurden nur **zufällige Linien**. Jetzt wissen wir, warum – und der Laser ist wieder im Spiel.

![Display mit den Einstellungen des Bilds „referenz“ (Bitmap) vor dem Start der Gravur](/assets/images/ausstattung/lasercutter-ktg/04.jpg)
![Statt des Bilds hat der Laser nur einen schmalen dunklen Streifen in die Sperrholzplatte gebrannt](/assets/images/ausstattung/lasercutter-ktg/05.jpg)
![Display mit den Einstellungen des Bilds „vektor“, Laserintensität 100](/assets/images/ausstattung/lasercutter-ktg/07.jpg)
{: .gallery}

## Am Bild lag es nicht – am Dateiformat

BMP ist nicht gleich BMP. Die Firmware des Lasers kann nur das **alte Windows-3.x-Format** lesen, so wie es die Beispielbilder von Anycubic haben. Pixelmator (und viele andere Programme) speichert BMP heute in einer neueren Variante:

| | dinosaur.bmp (geht) | unsere Bilder (Linien) |
|---|---|---|
| Kopf der Datei | 40 Byte (Windows 3.x) | 124 Byte (Windows 98 und neuer) |
| Farbtiefe | 24 Bit | 32 Bit, mit Transparenz |
| Kompression | keine | „Bitfields“ |
| Zeilen | von unten nach oben | von oben nach unten |
| Bilddaten ab | Byte 54 | Byte 138 |

Die Firmware liest einfach ab Byte 54 drei Byte pro Pixel, die unterste Zeile zuerst. In unseren Dateien stehen dort aber noch Kopfdaten, jeder Pixel hat vier Byte und die Reihenfolge der Zeilen ist umgedreht. Jede Zeile ist verschoben – heraus kommen Streifen und Linien.

## Die Lösung: umwandeln

Wir haben einen kleinen Konverter geschrieben, der jedes Bild in genau das Format bringt, das die Firmware erwartet. Ihn gibt es jetzt direkt hier auf der Seite:

**[Laser-BMP-Konverter]({{ '/laser-bmp-konverter/' | relative_url }})** – Bild hineinziehen, umgewandelte Datei herunterladen, auf die SD-Karte. Alles passiert im Browser, nichts wird hochgeladen.

Er kann zwei Dinge:

- **Gravieren**: Graustufen bleiben erhalten, für schattierte Bilder.
- **Schneiden**: nur Schwarz und Weiß. Alles, was nicht weiß ist, wird schwarz und damit mit voller Leistung gelasert – so lassen sich dünne Materialien wie Papier oder Karton schneiden. Mit einer Schwelle lassen sich blasse Flecken herausfiltern.

Zur Sicherheit haben wir den Dinosaurier durch den Konverter geschickt: Heraus kommt Byte für Byte die Originaldatei von Anycubic.

**Was wir sonst gelernt haben:**

- Echte Größe = Pixel × Pixelgröße. Bei der empfohlenen Pixelgröße von 0,10 mm wird ein Bild mit 600 Pixeln 60 mm breit.
- Eine Linie mit 1 Pixel ist bei 0,10 mm nur 0,1 mm dünn und kaum zu sehen. Für Gravuren Linien 3–5 Pixel breit zeichnen.
- Schwarz = Laser an, weiß = Laser aus. Transparente Flächen macht der Konverter weiß.
- Ob ein Schnitt durchgeht, entscheiden Laserleistung und Anzahl der Durchgänge, nicht die Datei. Erst an einem Rest testen – und immer mit Schutzbrille, nie unbeaufsichtigt.

## Alles zum Anycubic Mega Pro in einem Repository

Handbücher, Treiber, Cura-Profile, Beispieldateien, unsere Notizen und den Konverter (auch als Python-Skript `to_laser_bmp.py`) sammeln wir im Repository [falkorichter/anycubic](https://github.com/falkorichter/anycubic). Das ist **noch privat**.

Nicht im Repository sind die Installationsdateien von **Ultimaker Cura 4.2.1** für Mac und Windows, die Anycubic mitliefert: Sie sind größer als 100 MB, und so große Dateien nimmt GitHub nicht an. Wir haben sie lokal. Gebraucht werden sie aber nicht, denn neuere Versionen gibt es kostenlos bei [Ultimaker](https://ultimaker.com/software/ultimaker-cura/) – darin den Drucker *Anycubic i3 Mega* auswählen und die mitgelieferten `.curaprofile`-Dateien importieren.
