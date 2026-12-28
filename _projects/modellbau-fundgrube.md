---
title: "Modellbau-Fundgrube: Tools, Websites und Mods"
summary: Falko sammelt nützliche Werkzeuge, Websites und Umbauten rund um RC-Modellbau und FPV – zum Start eine App, die billige WLAN-Sticks zu FPV-Empfängern macht.
status: aktuell
personal: true
start: 2026-12-28
period: seit Dezember 2026
event_tag: modellbau-fundgrube
tags: [rc-modellbau]
team: [falko-richter]
related: [3dsets-mogster-bauen, mini-250gr-nurflugler, rc-tractor-professorboots, modellbau-ag]
linked: [/news/2026/10/03/mogster-fpv-auf-dem-spielplatz/, /equipment/fpv-quadrocopter/, /project/ideas/]
uuid: df706788-8215-4e12-bc48-f4137c6be863
---

Hier sammelt [Falko]({{ '/team/falko-richter/' | relative_url }}) Tools, Websites und Mods rund um RC-Modellbau und FPV. Die Liste fängt klein an und wächst. Modelle zum **Nachbauen** stehen bei den [Projekt-Ideen]({{ '/project/ideas/' | relative_url }}); hier geht es um Technik und Werkzeug drumherum.

*Stand: 28.12.2026. Die externen Tools sind gesammelt, aber noch nicht von uns getestet.*

## FPV und Funk
{: #fpv}

### PlayRX: WLAN-Stick als FPV-Empfänger
{: #playrx}

**[PlayRX](https://github.com/scerstt/PlayRX)** ist eine Windows-App, die günstige USB-WLAN-Sticks als Empfänger für **analoges FPV-Video auf 5,8 GHz** nutzt. Gelötet wird nichts: Die App bringt einen anderen Treiber mit und liest die rohen Funkdaten des Sticks aus. Das Bild erscheint in einem eigenen Fenster, in OBS, in FPV Trackside oder als Webcam.

- **Passende Sticks:** nur solche mit dem Chip **RTL8812BU**, zum Beispiel TP-Link Archer T4U v3 oder Cudy AC1300. Der ähnlich klingende RTL8812**A**U geht nicht
- **Rechner:** Windows 10 oder 11 (64 Bit) und ein **USB-3-Anschluss** pro Stick, USB 2 ist zu langsam
- **Mehrere Kameras:** ein Stick pro Videosender, bis zu acht Bilder gleichzeitig
- **Gut zu wissen:** Mit dem neuen Treiber geht der Stick nicht mehr als WLAN-Karte, bis der Treiber des Herstellers wieder installiert ist. Windows warnt beim Installieren, weil das Programm nicht signiert ist
- **Stand:** experimentell, Open Source (GPL-2.0)

**Wofür wir das brauchen könnten:** Der [Mogster fährt schon mit analoger 5,8-GHz-Kamera]({{ '/news/2026/10/03/mogster-fpv-auf-dem-spielplatz/' | relative_url }}). Mit PlayRX könnten alle am Laptop mitschauen, nicht nur die Person mit der Brille. Auch für den [FPV-Quadrocopter]({{ '/equipment/fpv-quadrocopter/' | relative_url }}) wäre das interessant.
