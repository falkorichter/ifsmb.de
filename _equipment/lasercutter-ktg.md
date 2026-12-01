---
title: Lasercutter für die KTG
category: 3D-Drucker (FDM) mit Lasermodul
status: im-test
summary: Ein Anycubic Mega Pro – 3D-Drucker mit Lasermodul – für die 3D-Druck AG an der KTG. Der Laser graviert schon, wird aber noch getestet und eingerichtet.
owner_partner: 35 services e. V.
location_partner: Kurt-Tucholsky-Grundschule
location: Kurt-Tucholsky-Grundschule (3D-Druck AG)
image: /assets/images/ausstattung/lasercutter-ktg/illustration.svg
image_alt: "Illustration eines Lasercutters mit geöffnetem Deckel, Laserkopf und einem ausgeschnittenen Stempel (kein Foto des Geräts)"
image_is_illustration: true
tags: [lasercutter, blockface, ktg]
linked: [/laser-bmp-konverter/]
uuid: 43eedda4-adc0-498b-b44a-23872ce51a55
---

Die [3D-Druck AG an der KTG]({{ '/projects/3d-druck-ag-ktg/' | relative_url }}) hat einen **Lasercutter** bekommen. Bevor die Kinder damit arbeiten, müssen wir ihn noch **testen und einrichten**: Abluft, Fokus, Materialeinstellungen und vor allem die Sicherheit.

Gebraucht wird er zuerst für das Teilprojekt [Blockface-Stempel als Klassensatz]({{ '/projects/blockface-klassensatz/' | relative_url }}): Die Stempel des Blockface-Kits lassen sich lasern, die Griffe drucken wir mit dem 3D-Drucker.

Das Gerät ist ein **Anycubic Mega Pro**: ein 3D-Drucker, bei dem sich statt des Druckkopfs ein Lasermodul montieren lässt. Der Laser graviert Bitmaps von der SD-Karte.

**Bilder vorbereiten:** Die Firmware liest nur das alte BMP-Format (24 Bit, ohne Kompression). Moderne BMPs aus Pixelmator & Co. brennt sie als zufällige Linien. Der [Laser-BMP-Konverter]({{ '/laser-bmp-konverter/' | relative_url }}) wandelt jedes Bild passend um – zum Gravieren mit Graustufen oder zum Schneiden in reinem Schwarz-Weiß. Wie wir darauf gekommen sind, steht im [Beitrag dazu]({{ '/news/2026/12/01/lasercutter-ktg-warum-der-laser-nur-linien-brannte/' | relative_url }}).

Handbücher, Treiber, Profile und Notizen sammeln wir im Repository [falkorichter/anycubic](https://github.com/falkorichter/anycubic) (noch privat).

<span class="todo">Arbeitsfläche und Laserleistung ergänzen.</span>
