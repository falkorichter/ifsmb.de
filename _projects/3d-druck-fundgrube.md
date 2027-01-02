---
title: "3D-Druck-Tools-Fundgrube: Software, Websites und Mods"
summary: Falko sammelt nützliche Werkzeuge, Websites und Umbauten rund um den 3D-Drucker – von Kalibrierung per Flachbettscanner bis zum Schilder-Generator im Browser.
status: aktuell
personal: true
start: 2026-12-28
period: seit Dezember 2026
event_tag: 3d-druck-fundgrube
tags: [3d-drucker]
team: [falko-richter]
related: [modellbau-fundgrube, alternative-firmware-fur-den-snapmaker-u1, u1-mehrfarbdruck-schneller, rfid-tags-fuer-den-snapmaker-u1, nonplanarer-druck, recherche-ki-tools-cad-openscad]
linked: [/projects/ornament-macher/, /news/2026/12/28/ornament-macher-bei-printables/, /ornament-macher/, /laser-bmp-konverter/, /project/ideas/, /equipment/snapmaker-u1-falko/]
social_media_preview_image: /assets/images/projekte/3d-druck-fundgrube/03-social.jpg
uuid: 76078460-be78-4c41-b596-ee7d52407705
---

Hier sammelt [Falko]({{ '/team/falko-richter/' | relative_url }}) **Werkzeuge** für den 3D-Druck: Software, Websites und Mods für den Drucker. Die Liste fängt klein an und wächst. Modelle und Projekte zum **Nachbauen** stehen nicht hier, sondern bei den [Projekt-Ideen]({{ '/project/ideas/' | relative_url }}). Fundstücke zu RC-Modellen und FPV stehen in der [Modellbau-Fundgrube]({{ '/projects/modellbau-fundgrube/' | relative_url }}).

*Stand: 02.01.2027. Die externen Tools sind gesammelt, aber noch nicht von uns getestet – außer, es steht dabei.*

## farm management 

- [bambuddy für bambulab](https://github.com/maziggy/bambuddy) [bambuddy.cool](https://bambuddy.cool/)


## Tools im Browser
{: #tools}

- **[Make My Sign](https://makerworld.com/en/makerlab/makeMySign)** (MakerWorld, MakerLab) – Schilder selbst gestalten: Form und Dicke wählen, Text, Emojis, Grafiken und Löcher dazu, dann drucken
- **[Joint Maker](https://rawmechatronics.com/tools/joint-maker/)** (Raw Mechatronics) – zwei Balken platzieren, angeben, wo die Last zieht oder dreht, und eine passende Verbindung als STL bekommen
- **[Support Fins](https://printfins.com/)** (printfins.com) – setzt dünne Stützrippen zum Abbrechen unter Überhänge, statt Stützen aus dem Slicer. Modell laden (STL, 3MF, STEP oder OBJ), drehen, bis es gut liegt, und als 3MF oder STL mit eingebauten Rippen speichern. Kostenlos, nichts wird hochgeladen, Quellcode auf [GitHub](https://github.com/gittrahan/support-fins), dazu Plugins unter anderem für OrcaSlicer und PrusaSlicer
- **[Autolack-Filamente](https://martincollar.github.io/car-paint-filaments/)** (Martin Collar) – welche Filamentfarbe passt zu welchem echten Autolack? Die Seite vergleicht Original-Farbkarten klassischer Autos mit PLA, PETG und ASA. Bisher für einige Modelle von 3DSets, die Filamente stammen aus tschechischen Onlineshops ([Quellcode](https://github.com/martincollar/car-paint-filaments))
- **[Ornament-Macher]({{ '/ornament-macher/' | relative_url }})** (von uns) – macht aus einer SVG-Grafik einen mehrfarbigen Anhänger ([Projekt]({{ '/projects/ornament-macher/' | relative_url }}))
- **[Laser-BMP-Konverter]({{ '/laser-bmp-konverter/' | relative_url }})** (von uns) – macht aus Bildern BMP-Dateien für das Lasermodul des Anycubic Mega Pro

## Apps fürs Handy
{: #apps}

- **[Blendy](https://play.google.com/store/apps/details?id=app.blendy)** (Polasik Studio, Android) – 3D-Modelle direkt auf Handy oder Tablet bauen: Grundformen und 3D-Text kombinieren, Flächen ziehen, mit Pinseln formen und bemalen. Die App warnt vor zu dünnen Wänden und Teilen ohne Stütze und speichert als STL, 3MF, OBJ oder GLB. Kostenlos, ohne Werbung und Konto, läuft offline. Im Test von [Hackaday](https://hackaday.com/2027/01/01/blendy-cad-for-android/) (1.1.2027) kamen die Farben aus der 3MF-Datei in der Prusa-App nicht an. Die Screenshots zeigen einen ersten Versuch

![Blendy im Modus „Build“: brauner Quader mit dem Schriftzug „Hallo Welt“ und einem schraffierten Zylinder, der senkrecht hindurchgeht](/assets/images/projekte/3d-druck-fundgrube/01.jpg)
![Blendy im Modus „Sculpt“: derselbe Quader mit sichtbarem Dreiecksnetz und einer geformten Stelle an der Kante, unten die Pinsel Clay, Grab, Smooth, Pinch und Groove](/assets/images/projekte/3d-druck-fundgrube/02.jpg)
{: .gallery .gallery-small}

## Websites und Verzeichnisse
{: #websites}

- **[Printables Apps](https://www.printables.com/app)** (Prusa) – neues Verzeichnis für Web-Apps zum 3D-Druck, seit dem 15. Dezember 2026: Generatoren, Konverter, Kalibrierhilfen. Jede App ist als kostenlos oder (teilweise) kostenpflichtig markiert ([Ankündigung](https://www.printables.com/article/introducing-apps-a-new-home-for-3d-printing-tools-0dByyy5)). Unser Ornament-Macher ist dort [eingereicht]({{ '/news/2026/12/28/ornament-macher-bei-printables/' | relative_url }})
- **[Raw Mechatronics](https://rawmechatronics.com/)** – offene Projekte, Werkzeuge und Bauberichte zu 3D-Druck, Motorsteuerung, Robotik und Computer Vision

## Programme für den Rechner
{: #programme}

- **[DabbleCAD](https://github.com/DJMcNewgent/DabbleCAD)** (DJMcNewgent) – 3D-Modelle aus Grundformen bauen, ähnlich wie in Tinkercad, aber ohne Konto und offline. Importiert unter anderem STL, 3MF und STEP, speichert als STL, 3MF, OBJ oder GLB. Dazu kommen Bereiche für Laser und CNC-Fräse mit G-Code für GRBL. Für Windows, Mac, Linux und iPad, für Android noch experimentell. Kostenlos, Open Source (Apache 2.0), Oberfläche auch auf Deutsch. Gefunden bei [Hackaday](https://hackaday.com/2026/11/19/dabblecad-takes-design-offline/)

**Ausprobiert am 02.01.2027** (Version 2.15.0 unter Linux, automatisiert mit Claude, noch nichts gedruckt): ein Schild mit Loch und aufgesetzter Schrift in zweiter Farbe.

- **Klappt:** Das Programm läuft ohne Netz. Die STL-Datei ist geschlossen, maßhaltig und ließ sich in PrusaSlicer fehlerfrei slicen
- **Aufpassen bei 3MF:** Platte und Schrift kommen als getrennte Teile an. PrusaSlicer 2.7.2 (Kommandozeile) setzte die Schrift deshalb aufs Druckbett statt auf die Platte, auch beim Export mit einem Teil pro Farbe. Für einfarbige Drucke lieber STL nehmen, bei 3MF vor dem Druck die Vorschau ansehen
- **Nicht getestet:** Laser, CNC und der eingebaute Slicer an echten Geräten. Auch der Entwickler schreibt, dass G-Code aus dem Slicer und die CNC-Steuerung noch nicht an echten Maschinen liefen

![DabbleCAD mit deutscher Oberfläche: gelbes Schild mit Loch und schwarzer Schrift „IfsMB“ auf der Arbeitsebene, rechts die Auswahl der Grundformen](/assets/images/projekte/3d-druck-fundgrube/03.jpg)
{: .gallery .gallery-small}

Das Testschild zum Drehen und Herunterladen, zweifarbig als 3MF und einfarbig als [STL zum Drucken](/assets/dateien/projekte/3d-druck-fundgrube/dabblecad-schild.stl) (70 × 24 × 4,4 mm):

![Testschild „IfsMB“ aus DabbleCAD, gelbe Platte mit schwarzer Schrift](/assets/dateien/projekte/3d-druck-fundgrube/dabblecad-schild.3mf)

## Kalibrieren und Scannen
{: #kalibrieren}

- **[TrueToSize](https://rawmechatronics.com/projects/truetosize/)** (Raw Mechatronics) – Testblatt drucken, auf den Flachbettscanner legen, und ein Skript schlägt Werte für Pressure Advance, Fluss und Düsenhöhe vor. Braucht Klipper, einen Scanner mit 1200 dpi und Python. Noch in Arbeit und bisher nur auf einem einzigen Drucker getestet
- **[EasyScanner](https://rawmechatronics.com/projects/easy-scanner/)** (Raw Mechatronics) – 3D-Scannen von Hand mit Handy, Linienlaser und gedruckten Teilen, dazu eine offene Android-App
- **[Orbiter Lab-Kit](https://rawmechatronics.com/projects/orbiter-v0-1/)** (Raw Mechatronics) – Kamera-Schwenkarm mit WLAN für kalibrierte Fotoserien kleiner Objekte, noch im Alpha-Stadium

## Mods und Firmware
{: #mods}

Dazu gibt es schon eigene Seiten, vor allem für den [Snapmaker U1]({{ '/equipment/snapmaker-u1-falko/' | relative_url }}):

- [Alternative Firmware für den U1]({{ '/projects/alternative-firmware-fur-den-snapmaker-u1/' | relative_url }}) – mit gedruckten Umbauten
- [Mehrfarbdruck auf dem U1 schneller machen]({{ '/projects/u1-mehrfarbdruck-schneller/' | relative_url }})
- [RFID-Tags für den U1 selbst beschreiben]({{ '/projects/rfid-tags-fuer-den-snapmaker-u1/' | relative_url }})
- [Non-Planar 3D Druck]({{ '/projects/nonplanarer-druck/' | relative_url }}) – mit dem Werkzeug Impasto

## non planar

- [pancakeslicer](https://github.com/zimengxiong/pancakeslicer) siehe auch [pancake.cooking/](https://pancake.cooking/) und die Vorstellung auf [Youtube](https://www.youtube.com/watch?v=cRSoVq_reGQ&t=1s)
- [unlayered3d.com/slicer/non-planar/](https://unlayered3d.com/slicer/non-planar/)
