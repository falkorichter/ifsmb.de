---
title: Alternative Firmware für den Snapmaker U1
summary: "Markus hat alternative Firmware für den Snapmaker U1 recherchiert: Extended Firmware von paxx12 und multiACE für bis zu 16 Farben – Vorteile, Risiken, Videos"
status: aktuell
start: 2026-12-20
period: seit 2026
event_tag: alternative-firmware-fur-den-snapmaker-u1
team: [markus, falko-richter]
linked: [/equipment/snapmaker-u1-falko/]
personal: true
uuid: 2f8416a1-2f45-440e-bd9e-172547274297
---

Das hier hat Markus recherchiert:

- [postapocalyptic-diy.com/multiace/](https://postapocalyptic-diy.com/multiace/)
- [github.com/paxx12-snapmaker-u1/SnapmakerU1-Extended-Firmware](https://github.com/paxx12-snapmaker-u1/SnapmakerU1-Extended-Firmware)

## Auf einer Seite: Lohnt sich alternative Firmware für den U1?
{: #ueberblick}

*Stand: 20.12.2026 – Recherche zu Markus' Links.*

**Kurz gesagt:** Der U1 läuft schon ab Werk auf [Klipper](https://www.klipper3d.org/) mit der Weboberfläche Fluidd, und Snapmaker hat die Quellen im März 2026 [offengelegt](https://www.snapmaker.com/blog/snapmaker-u1-firmware-now-on-github). Die **Extended Firmware** baut darauf auf und schaltet vieles frei, was Snapmaker verschlossen hält. **multiACE** hängt externe Filamentwechsler an und macht aus 4 Farben bis zu 16. Beides lässt sich per USB-Stick wieder auf die Original-Firmware zurückspielen. Neu dazu: **Bespok3d** installiert einzelne Erweiterungen auf der Original-Firmware – und vieles geht ganz **ohne Software**, mit gedruckten Teilen.

### 1. SnapmakerU1-Extended-Firmware (paxx12)

Keine Neuentwicklung, sondern die **Original-Firmware von Snapmaker, neu verpackt und erweitert** ([Repo](https://github.com/paxx12-snapmaker-u1/SnapmakerU1-Extended-Firmware), [Doku](https://snapmakeru1-extended-firmware.pages.dev/), GPL-3.0). Etwa einmal im Monat ein Release; zuletzt stabil **v2.0.0-paxx12-24** (25.10.2026), als Vorabversion **v2.1.2-paxx12-25** (14.12.2026).

Was dazukommt (Auswahl):
- **SSH-Zugang**, Weboberfläche wahlweise **Fluidd oder Mainsail**, Einstellungen im Browser unter `/firmware-config`
- **Kamera-Stream** (WebRTC, auch USB-Kameras) und **Zeitraffer**
- **eigene Klipper-Makros** und Hooks für Druckstart und -ende
- **RFID** auch mit eigenen Tags (OpenSpool/NTAG) und Tags von Bambu, Creality, Anycubic; **Spoolman** für die Filamentverwaltung
- **Benachrichtigungen** (ntfy, Telegram, Discord …), Home Assistant, Fernzugriff (Tailscale, OctoEverywhere)
- Weiterdrucken mit einem Kopf, dessen Temperaturfühler defekt ist („Faulty Toolhead Bypass“)

**Installieren:** `.bin` auf einen FAT32-USB-Stick, am Drucker *Settings → About → Firmware Version → Local Update*. **Zurück:** genauso mit der offiziellen Firmware aus dem [Snapmaker-Wiki](https://wiki.snapmaker.com/en/snapmaker_u1/firmware/release_notes) ([Anleitung](https://github.com/paxx12-snapmaker-u1/SnapmakerU1-Extended-Firmware/blob/develop/docs/install.md)). Die Update-Prüfung von Snapmaker ist standardmäßig blockiert – die Extended wird also nicht unbemerkt überschrieben.

### 2. multiACE (postapocalyptic-diy.com)

Der U1 hat 4 Druckköpfe mit je einer Spule. [multiACE](https://postapocalyptic-diy.com/multiace/) ([Repo](https://github.com/decay71/multiACE), GPL-3.0, v2.01.1 vom 16.12.2026) verbindet bis zu **4 externe Filamentwechsler** – Anycubic ACE Pro, ACE 2 Pro, Creality CFS Nano – mit dem Drucker: **bis zu 16 Farben**, dazu Filament trocknen und automatisch nachladen. Eine eigene Weboberfläche ordnet vor dem Druck die Farben aus dem Slicer den eingelegten Spulen zu.

- **Braucht:** U1 mit Original-Firmware 1.4–2.1 **oder** Extended Firmware (nicht zwingend), SSH für die Installation, USB-Kabel zum Wechsler, PTFE-Splitter.
- **Kostet:** fertiges Kabel 22 € ([Shop](https://postapocalyptic-diy.com/shop/), gerade ausverkauft) oder [selbst bauen](https://postapocalyptic-diy.com/ace-pro-1-2-cable-guide/) – plus die Wechsler selbst.
- **Ehrlich:** Der Autor schreibt selbst, es sei „kein AMS mit tausenden zuverlässigen Wechseln“; geht etwas schief, pausiert der Druck. In der Extended Firmware ausdrücklich **experimentell**.

### 3. Vorteile und Nachteile

| 👍 Vorteile | 👎 Nachteile |
|---|---|
| Mehr Einblick und Kontrolle: SSH, Makros, Mainsail/Fluidd | Snapmaker-Support nur, wenn sich ein Fehler auch mit der Original-Firmware zeigt |
| Drucke aus der Ferne sehen und benachrichtigt werden | Schäden durch die Firmware sind nicht von der Garantie gedeckt |
| Filamentverwaltung mit Spoolman und eigenen RFID-Tags | Hängt im Wesentlichen an einer Person (paxx12), über 200 offene Issues |
| Mit multiACE mehr Farben und getrocknetes Filament | Neue Funktionen oft erst als Vorabversion; jede neue Original-Firmware muss erst nachgezogen werden |
| Quelloffen, jederzeit zurück zur Original-Firmware | Mehr Pflege und Wissen nötig; multiACE macht Schläuche, Splitter und Kabel deutlich komplizierter |
| Gutes Lernobjekt: So funktioniert Klipper | Einige Funktionen laden Pakete aus dem Netz nach |

### 4. Was heißt das für uns?

- **Falkos U1 im Keller** ist der richtige Ort zum Ausprobieren: stabiles Extended-Release (kein Rolling-Build), Kamera und Benachrichtigungen sind der größte Gewinn im Alltag.
- **AGs und Schulen:** besser bei der Original-Firmware oder höchstens einem stabilen Extended-Release bleiben – Kinder und Jugendliche brauchen einen Drucker, der einfach läuft.
- **multiACE:** spannend, aber ein eigenes Bastelprojekt, solange es experimentell ist.

### 5. Zum Anschauen (YouTube)

Ein eigenes Video zur Extended Firmware gab es bei der Recherche noch nicht. Diese sind sehenswert:

- [multiACE Software for Snapmaker U1 v0.92b released + WEB UI](https://www.youtube.com/watch?v=9uLE1uydWmo) – Post Apocalyptic DIY Projects: vom Autor selbst, zeigt die Weboberfläche (frühe Version)
- [Snapmaker U1 Just Got a Massive Opensource Upgrade (With Anycubic)](https://www.youtube.com/watch?v=M3-9-SAfT8A) – 3DPrintSOS: ACE Pro am U1 zum Lagern und Trocknen
- [#50 Anycubic Ace Pro an snapmaker U1 Teil 1v2.](https://www.youtube.com/watch?v=GTYIlcMfNU0) – Arno's 3D: **auf Deutsch**, Umbau von Hardware und Software
- [U1 Ace Setup](https://www.youtube.com/watch?v=sk9fGzlz-C4) – DnG Crafts: eine andere ACE-Lösung zum Vergleich
- [Snapmaker U1: Setup, Walkthrough, Print Samples, Projects, and Review!](https://www.youtube.com/watch?v=cZtKWayznrw) – Embrace Making: ausführlicher Überblick über den Drucker
- [Is Snapmaker U1 Worth It? 250 Hours, 16 Prints, Honest Review](https://www.youtube.com/watch?v=o8n5LNnFMRg) – Initiative Design: Erfahrungen nach 250 Stunden
- [I Didn't Know My Snapmaker U1 Could Do This!](https://www.youtube.com/watch?v=gWkLNGcMyvk) – LayerLab, 6 Minuten: RFID-Tags mit Bespok3d selbst beschreiben, Spoolman (Abschnitt 7)
- [These Upgrades Unlock The Snapmaker U1's Potential](https://www.youtube.com/watch?v=MLTifrRX9j8) – ModBot, 17 Minuten: Haube, Kammerheizung Panda Breath, Kühlung der Elektronik, gehärtete Hotends, Tests mit ABS und PETG (Abschnitt 8)
- [Ultimate Snapmaker U1 — No Firmware Mods](https://www.youtube.com/watch?v=TM5w91xh430) – Extrusion Therapy, 4 Minuten: gedruckte Verbesserungen ohne neue Software (Abschnitt 8)
- [Snapmaker U1 Review: It Made Me Rethink Bambu Lab](https://www.youtube.com/watch?v=Bk_fQV3vtmU) – LayerLab: Vergleich mit Bambu Lab, betont die Anpassbarkeit

### 6. Im Blick behalten: Snapmaker U1 Innovation Fund

Snapmaker fördert Projekte aus der Community mit dem [U1 Innovation Fund](https://www.snapmaker.com/innovation-fund) – insgesamt 150.000 US-Dollar für Software, Firmware, Umbauten, Zubehör und Arbeitsabläufe rund um den U1. multiACE war laut [README](https://github.com/decay71/multiACE) einer der Gewinner der ersten Runde. **Phase 2** (50.000 US-Dollar) nimmt Einreichungen über das Snapmaker-Forum bis **24.12.2026** an; die öffentliche Abstimmung beginnt am 25.12.2026, die Gewinner kommen am 14.01.2027. Über die erste Runde berichtet 3Druck.com: [Snapmaker U1 Innovation Fund supports 20 community projects for the toolchanger](https://3druck.com/en/diy/snapmaker-u1-innovation-fund-supports-20-community-projects-for-the-toolchanger-19164044/) (englisch). Die Regeln stehen in den [FAQ im Snapmaker-Wiki](https://wiki.snapmaker.com/en/Service_Policy/Innovation_Fund_Program):

- **Mitmachen kann jede*r**, ein eigener U1 hilft beim Testen; wer eine gute Idee, aber keinen Drucker hat, kann sich melden – Snapmaker stellt dann vielleicht ein Gerät.
- **Open Source ist keine Pflicht**, eine funktionierende Demo schon. Mehrere Einreichungen pro Phase sind erlaubt, auch Projekte, die schon vorher begonnen haben.
- **Die Rechte bleiben bei den Entwickler*innen**; Snapmaker bietet bei Bedarf eine weitere Zusammenarbeit an.
- **Zwei Wege:** Förderung („Sponsorship Track“) für Leute, deren Arbeit den U1 schon voranbringt – Kontakt per Mail oder über die Admins der Community – und offene Wettbewerbe mit Abstimmung der Community. Preisgeld kommt per Überweisung, Steuern zahlen die Gewinner*innen selbst.

Ein guter Ort, um neue Firmware-Erweiterungen und Umbauten früh zu entdecken – und vielleicht einmal etwas Eigenes einzureichen.

### 7. Neu entdeckt: Bespok3d – Apps statt eigener Firmware

[Bespok3d](https://bespok3d.app) ([Quellcode](https://github.com/Bespok3d)) geht einen **dritten Weg**: keine eigene Firmware wie paxx12, sondern ein **„App Store“ für Klipper-Drucker**. Ein kleiner Dienst auf dem Drucker installiert einzelne Erweiterungen per Klick in der Desktop-App (macOS, Windows, Linux) – ohne Terminal, und die Original-Firmware bleibt drauf. Der U1 ist der erste unterstützte Drucker, andere Klipper-Drucker sollen folgen.

- **Ist das in paxx12 oder multiACE enthalten?** Nein – ein eigenständiges Projekt; das Repo der Extended Firmware erwähnt es nicht. Inhaltlich überschneidet es sich aber stark: Fluidd/Mainsail, Kamera-Stream, RFID mit OpenSpool/NTAG-Tags, Spoolman, Kammerheizung Panda Breath, „Faulty Toolhead“ gibt es in beiden. **Beides zugleich** auf demselben Drucker ist vermutlich keine gute Idee.
- **Was das Video zeigt:** Der U1 kann damit RFID-Tags **beschreiben**, nicht nur lesen. Man legt eine Spule in OrcaSlicer an, schreibt ihre Daten auf einen leeren NTAG215-Aufkleber – danach erkennt der U1 die Spule beim Einlegen selbst und meldet den Verbrauch an Spoolman oder SimplyPrint.
- **Stand:** Beta (0.7.7), Lizenz GPL-3.0/AGPL-3.0, sehr jung (die Repos haben erst eine Handvoll Sterne). Zum Ausprobieren auf Falkos U1 interessant, für AGs noch zu früh.

### 8. Ganz ohne Firmware-Mods: Hardware-Upgrades

Vieles geht auch ohne neue Software. Das Video „Ultimate Snapmaker U1 – No Firmware Mods“ (siehe Abschnitt 5) zeigt ein paar **druckbare Umbauten**, alle auf MakerWorld:

- [Filament Feed Adapter für den U1](https://makerworld.com/en/models/2373962-filament-feed-adapter-snapmaker-u1) – Filament über PTFE-Schläuche von außen zuführen, z. B. aus einer Trockenbox
- [PTFE-Kabelclip](https://makerworld.com/en/models/1275570-ptfe-cable-clip) – Schläuche ordentlich führen
- [Abdeckung für den Spulenhalter](https://makerworld.com/en/models/2464017-snapmaker-u1-spool-holder-cover)
- [Griff für die Haube („Pop Cap“)](https://makerworld.com/en/models/2771825-snapmaker-pop-cap-handle)
- [Durchführung 7/8″ mit Kappe](https://makerworld.com/en/models/2862683-7-8-grommet-with-cap) – für die Schläuche durch die Haube

Dazu kommen gekaufte Teile: Haube, Filamenttrockner, PTFE-Schlauch und Steckverbinder.

Weiter geht das Video [„These Upgrades Unlock The Snapmaker U1's Potential“](https://www.youtube.com/watch?v=MLTifrRX9j8) von ModBot (17 Minuten) – mit gekauften und gedruckten Teilen, getestet mit ABS und PETG:

- **Haube** von Snapmaker (Top Cover) und wie warm der Bauraum damit wird ([Snapmaker-Blog zum Test der Haube](https://www.snapmaker.com/blog/snapmaker-u1-top-cover-user-test-feedback-next-steps/))
- **Kammerheizung BIQU Panda Breath** – heizt den Bauraum für ABS & Co. Die Extended Firmware und Bespok3d können sie direkt steuern (Abschnitte 1 und 7).
- **Kühlung für die Elektronik:** Die Schrittmotor-Treiber werden in der warmen Kammer zu heiß; Abhilfe schaffen ein gedruckter [Lüfterhalter](https://makerworld.com/en/models/2602089-snapmaker-u1-fan-mount-rockchip-driver-cooling) und [Abstandshalter für die Seitenwand](https://www.printables.com/model/1833160-snapmaker-u1-side-panel-spacers)
- **gehärtete Hotends** von Snapmaker – für abrasive Filamente (z. B. mit Kohlefaser)
- **Druckplatte Eibos Krios** **Für AGs ist das der sicherste Weg:** Der Drucker bleibt bei der Original-Firmware, und die Teile druckt man selbst – ein schönes erstes Projekt mit dem U1.

### 9. Weiterlesen

- Snapmaker: [U1](https://www.snapmaker.com/snapmaker-u1) · [Hinweis zu Firmware von Dritten](https://forum.snapmaker.com/t/third-party-firmware-risk-and-important-notice/40526) · [Quellen auf GitHub (u1-klipper)](https://github.com/Snapmaker/u1-klipper)
- Forum: [Paxx12 Extended Firmware](https://forum.snapmaker.com/t/paxx12-extended-firmware/41402) · [multiACE-Wiki](https://github.com/decay71/multiACE/wiki) · Hilfe im [Snapmaker-Discord](https://discord.com/invite/snapmaker-official-1086575708903571536), Kanal #u1-printer
- Anleitungen und Tests: [OctoEverywhere: Klipper und Kamera am U1](https://blog.octoeverywhere.com/snapmaker-u1-full-klipper-webrtc-camera-setup-guide/) · [Tom's Hardware](https://www.tomshardware.com/3d-printing/snapmaker-u1-review) · [All3DP](https://all3dp.com/1/snapmaker-u1-reviewed-make-haste-not-waste/)

