---
title: "Monocell – ein Text-Desktop für alte Rechner"
summary: Ein vollständiger Desktop in ASCII-Zeichen – überlappende Fenster, Apps, Browser, sogar Video. Läuft in jedem Terminal und auf der Linux-Konsole, auch auf einem ThinkPad von 2007.
status: aktuell
personal: true
start: 2026-10-21
period: seit Oktober 2026
event_tag: monocell
tags: [monocell, retro, linux, altrechner]
team:
  - alexander-riedel
image: /assets/images/projekte/monocell/01.png
uuid: 91c61984-bc6e-4bdd-b3b4-4994a3f5b2ca
theme: augenrahmen
---

Monocell ist ein Desktop, der komplett aus Textzeichen besteht – und dabei alles hat, was man zum Arbeiten braucht: überlappende Fenster, eine Taskleiste, ein Startmenü mit Kategorien, Dateimanager, Editor, Tabellen, PDF-Betrachter, Bild- und Videowiedergabe, Browser, Mail, Kalender.

Der Punkt ist nicht Nostalgie allein. Der Punkt ist, dass ein Rechner mit 1 GB RAM und einer alten CPU damit wieder **benutzbar** wird, statt im Schrank zu liegen.

![Der Monocell-Desktop mit großer orangefarbener Wortmarke und geöffnetem Startmenü](/assets/images/projekte/monocell/01.png)
{: .gallery}

## Warum Text?

Weil Text unglaublich wenig kostet. Monocell braucht im Leerlauf etwa **25 MB Arbeitsspeicher** – nicht weil es sparsam wäre, sondern weil ein Zeichenraster nun einmal klein ist. Auf einem Gerät, das kein modernes Betriebssystem mehr trägt, ist das der Unterschied zwischen „geht nicht" und „geht".

Dafür wird die ganze Maschine selbst gebaut: ein eigener Zellen-Compositor mit Diff-Renderer, vier Farb-Modi (24-bit, Palette, Linux-Konsole mit acht Hintergrundslots, ANSI) und Mausunterstützung – in modernen Terminals über das SGR-Protokoll, auf der echten Konsole über `/dev/input/mice`.

## Was drin ist

- **Fenstermanager** mit Z-Order, Ziehen, Größe ändern, Andocken an Hälften und Viertel, Taskleiste, Uhranzeige, Akkustand, Drag & Drop zwischen Fenstern
- **Writer** als WYSIWYG-Textverarbeitung mit Seitenansicht – und einer Druckausgabe im **PPDS-Format für Nadeldrucker**
- **Sheets** mit Formeln, CSV/XLSX/ODS und ASCII-Diagrammen
- **Browser** mit eigener Textansicht und einem Grafikmodus, in dem headless Chromium die Seite rendert und als Bild zurückschickt; findet Captive-Portale und öffnet die Anmeldeseite
- **Bilder, Video, Musik, YouTube, Maps, PDF** – Video mit Playlist und sechs Dither-Modi, Maps mit dem Regenradar des DWD, YouTube mit persönlichen Vorschlägen, **Flash Radio** als eigener Sender im Media-Menü
- **Paint** als ASCII-Malprogramm für Maus, Stift und Touchscreen
- **System, Bluetooth, Netzwerk, Einstellungen** inklusive Themes, Schriftauswahl, WLAN mit Captive-Portal-Erkennung und Akkuwarnung
- **Spiele** – von Snake über JezzBall bis zu den klassischen Konsolenspielen

![Der Writer mit einem Geschäftsbrief auf einer A4-Seite, unten die Seitenzahl](/assets/images/projekte/monocell/02.png)
{: .gallery}

## Auf welcher Hardware

Entwickelt und täglich benutzt auf einem **ThinkPad X61s von 2007**: Core 2 Duo, 8 GB DDR2, 1024 × 768. Monocell startet dort direkt auf der Textkonsole, ohne X, ohne Wayland, ohne Displaymanager. Der Rechner läuft hoch, meldet sich per Fingerabdruck an und ist nach wenigen Sekunden arbeitsbereit.

![Monocell auf der echten Linux-Konsole, aufgenommen am Bildschirm des X61s](/assets/images/projekte/monocell/03.png)
{: .gallery}

## Stand

Version 1.5.0, **991 Tests**, offen auf GitHub: **[3p1cball-code/monocell](https://github.com/3p1cball-code/monocell)** (MIT), die aktuelle Fassung als [Release 1.5.0](https://github.com/3p1cball-code/monocell/releases/tag/v1.5.0). Seit Version 1.4.1 kamen Paint, JezzBall, Flash Radio, das DWD-Regenradar in Maps, Drag & Drop zwischen Fenstern, eine Playlist im Videoplayer, persönliche YouTube-Vorschläge, WLAN mit Captive-Portal-Erkennung und der stehenbleibende Mauszeiger beim Scrollen dazu. Das Projekt ist aus einem verworfenen Anlauf entstanden – erst sollte ein fertiges TUI-Setup genügen, dann wurde klar, dass es einen eigenen Desktop braucht.
