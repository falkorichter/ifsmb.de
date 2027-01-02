---
title: "Windows Me, 2000 und XP nativ auf dem X61s – und Monocell 1.5"
date: 2027-01-02 12:00:00 +0100
author: alexander-riedel
personal: true
tags: [monocell]
linked: [/projects/monocell/, /news/2026/11/16/auf-drei-rechnern-im-einsatz/]
links:
  - title: "Monocell auf GitHub"
    url: https://github.com/3p1cball-code/monocell
    category: link
  - title: "Monocell 1.5.0 (Release)"
    url: https://github.com/3p1cball-code/monocell/releases/tag/v1.5.0
    category: link
  - title: "Velocity9x"
    url: https://github.com/michaeldale/velocity9x
    category: link
  - title: "WDMHDA"
    url: https://github.com/andrew-hoffman/WDMHDA
    category: link
social_media_preview_image: /assets/images/news/x61s-windows-und-monocell/01-social.jpg
uuid: 79a6358b-8469-4fe2-9ffe-dab436865fb3
theme: augenrahmen
---

Auf dem ThinkPad X61s laufen jetzt drei alte Windows-Installationen nativ: Windows Me, Windows 2000 und Windows XP. Dazu kommt [Monocell]({{ '/projects/monocell/' | relative_url }}) in Version 1.5.0 und 1.5.1. Alle Systeme teilen sich eine 512-GiB-SSD, die seit dem 30. Dezember 2026 eingebaut ist. Der Rechner von 2007 hat einen Core 2 Duo L7700, 8 GB DDR2, 1024 × 768 Pixel und die GMA X3100.

Die SSD ist so aufgeteilt: 4 GiB Swap, Windows Me 10 GiB, Windows XP 32 GiB, Windows 2000 12 GiB, 64 GiB FAT32 als DATEN I, Debian 65,31 GiB und 289,62 GiB NTFS als DATEN II. Windows 2000 liegt als logische Partition in der erweiterten Partition. Die Windows-Systeme sind offline. Nach fünf Sekunden im GRUB-Menü startet Monocell, Windows gibt es nur auf ausdrückliche Auswahl.

## Windows 2000 startet nur über eine Einmaltabelle

Windows 2000 ließ sich nicht einfach neben die anderen Systeme legen. Im Labor auf VEGA hat es auch versteckte primäre Partitionen verändert: Im MBR wechselten die Typen von 0x0C auf 0x1C und von 0x07 auf 0x17, in die Me-Partition schrieb es zwei Bytes, in die XP-Partition mehrere Tausend. Ausblenden allein schützt also nicht.

Deshalb startet Windows 2000 auf dem X61s nur über einen geschützten Einmalweg in GRUB. Ein Hilfssystem legt vorher im ehemaligen Swap-Bereich eine temporäre Partitionstabelle an, in der Me, XP und DATEN II fehlen. GRUB prüft MBR und Tabellensektoren per SHA-256 und lädt erst danach NTLDR. Wird Esc innerhalb von drei Sekunden gedrückt, baut der Helfer zurück. Nach dem Herunterfahren stellt der nächste Start die ursprüngliche Tabelle wieder her und bootet Monocell. Bei einem Stromausfall zwischen Maskierung und Rückbau kann Windows 2000 noch einmal anlaufen. Bei einer STOP-Meldung wird nichts repariert und nichts im BIOS geändert.

![Der geschützte Einmalstart auf dem X61s: schwarzer Bildschirm mit „THINKPAD / X61s“ und „SYSTEMSTART“, Windows 2000 Professional, Laufwerken C: und D: (DATEN1, 64 GiB), Hinweis auf Esc und Countdown „Start in Sekunden: 2“](/assets/images/news/x61s-windows-und-monocell/01.jpg)
{: .gallery}

## Windows 2000: Treiber in fester Reihenfolge

Windows 2000 Professional SP4 (englisch) entstand zuerst in einer QEMU-Laborumgebung auf VEGA und wurde danach nativ auf dem X61s installiert. Der erste native Start klappte, aber der SATA-Controller 8086:2829 (ICH8M AHCI) hatte Code 28. `setupapi.log` zeigte Fehler 0x800b0003 bei der Signaturprüfung, weil `iaahci.cat` neben `C:\WINNT\inf\iaahci.inf` fehlte. Mit Katalog und `iaStor.sys` im inf-Ordner bindet der Treiber `iaStor` 7.0.0.1020 sauber.

Danach kamen Chipsatz und Grafik (`ialm` 6.14.10.5218, 1024 × 768), DirectX 9.0c, UAA 5.10.0.5010 und SoundMAX 5.10.1.5520. Die Reihenfolge musste stimmen: erst `DX9\DXSETUP.exe`, dann `UAA\888111US.exe`, zuletzt `AUDIO\setup.exe`. Startton, DirectDraw und Direct3D sind bestätigt. Lenovo TrackPoint 3.55 ist installiert, Scrollen ging schon mit dem Standardtreiber. TPM, Power Management, Ricoh-SD, LAN, WLAN und Fingerabdruck sind registriert; für Bluetooth (0A5C:21E6) fehlt ein Treiber.

Die HAL blieb Uniprocessor (`halaacpi.dll`, Ereignis 6009 „Uniprocessor Free“, `boot.ini` nur mit `/fastdetect`). DATEN I erscheint als D:, Empire Earth startet über `D:\Games\EE2000.VBS`. Im Labortest auf VEGA hat Windows 2000 außerdem oberhalb der 128-GiB-Grenze eine Testdatei geschrieben und zurückgelesen, in einem Modell mit Platzhalterpartitionen statt DATEN. USB- und SD-Treiber sind installiert, ein Test mit Gerät steht aus; die Akkuanzeige ist offen.

![Labor-Screenshot auf VEGA: Windows 2000 SP4 zeigt in einer Eingabeaufforderung auf Laufwerk F: die kopierte Datei der DATEN1-Partition, dazu die Ausgabe „X61S DATEN1 VEGA 29.12.2026“ und „Windows 2000 SP4“](/assets/images/news/x61s-windows-und-monocell/02.jpg)
{: .gallery}

## Windows Me: Grafik, Ton und TrackPoint

Windows Me (englisch, 10 GiB) läuft nativ und sieht DATEN I als D:. Für die GMA X3100 gibt es [Velocity9x](https://github.com/michaeldale/velocity9x) 1.12.0: 1024 × 768 mit 16 Bit, DirectDraw und Direct3D sind bestätigt, OpenGL 1.1 mit einem Testdreieck auch. Als stabiler Rückweg bleibt VBEMP mit 32 MB und 1024 × 768 mit 32 Bit.

Ton kommt über [WDMHDA](https://github.com/andrew-hoffman/WDMHDA) 0.27. Die Originalversion klopfte in den Kopfhörern; ein lokaler Patch (`hp.03`) ersetzt HDA.SYS durch HPREAD.SYS und entfernt die aktive Messung 0x709 im Kopfhörerpfad. Seitdem ist der Ton auch beim Ein- und Ausstecken einwandfrei. Der IBM-TrackPoint-Treiber 3.12 scrollt, und die Fn-Helligkeitstasten funktionieren.

Der USB-Host-Controller 8086:2830 musste aus bleiben: Mit aktivem UHCI fiel der TrackPoint reproduzierbar aus (Code 24), deshalb liegen `UH34.OFF` und `UHCD.SY_` geparkt. Bluetooth und Fingerabdruck bleiben am UHCI mit Code 28. Dungeon Siege läuft nativ, mit Transparenzfehlern bei Opacity-Masks, die nachrangig sind. Empire Earth spielt mit Musik (`C:\RETRO\EE` inklusive `redist\win32`), VLC 0.8.6i zeigt DX50-AVIs mit lokaler `UNICOWS.DLL`. Die deutsche Tastaturdatei `KBDGR.KBD` ist aus der CAB-Reihe unter `C:\WIN9X` extrahiert und muss noch in der Systemsteuerung als Sprache „Deutsch (Deutschland)“ hinzugefügt werden. Me startet über einen eigenen Starter auf C:.

![Labor-Screenshot auf VEGA: Windows Me mit geöffnetem CHECK-Fenster, das die Datenpartition DATEN1 auflistet („X61S DATEN1 VEGA 29.12.2026“, „Windows Me“)](/assets/images/news/x61s-windows-und-monocell/03.jpg)
{: .gallery}

## Windows XP: Laufwerke und Wartezeit

Windows XP (deutsch, IBM-Version, SP3, 32 GiB) läuft nativ. Nach dem Umzug auf die neue SSD musste es einmal CHKDSK über C: laufen lassen; die Laufwerkszuordnungen in MountedDevices und der Dienst `intelide` waren vorher in einer Testkopie angepasst worden. Im Arbeitsplatz sieht XP C: (XP), D: (DATEN II), E: (DVD) und G: (DATEN I). F: für Windows 2000 blendet der GRUB-Eintrag mit `parttool (hd0,msdos5) hidden+` aus.

Der lange Anmeldeweg kam von Lenovo Access Connections 4.40: Rund 61 Sekunden vergingen zwischen Richtlinie und `userinit.exe`. Der Dienst `AcSvc` ist deaktiviert, die Benachrichtigung `ACNotify` für An- und Abmeldung entfernt (Rückweg `ACNotify-restore.reg`). Ohne Internet ist XP außerdem mit einer Reihe von Registry- und Dienständerungen beruhigt: Die Autostarts von AwaySch, LPManager und cssauth sind entfernt, WebClient und EvtEng aus, W32Time synchronisiert nicht mehr. Der Bluetooth-Treiber `h1wt03ww.exe` 5.6.0.8900 liegt auf DATEN unter `Treiber/Bluetooth-BCM20702-XP/`.

Empire Earth startet über `Zukunft-spielen.bat`. FlatOut (Steam-Fassung) läuft unter XP nicht: `FlatOut.exe` importiert `InitializeCriticalSectionEx` über `fo_zoom.dll`, und diese Funktion fehlt in kernel32 unter XP. Das WLAN 4965AGN ignoriert den MAC-Override, deshalb hängt XP nur mit fester Adresse ohne Gateway am Netz.

![Windows XP nach dem Klon: Blauer CHKDSK-Bildschirm mit drei abgeschlossenen Prüfphasen, 0 KB in fehlerhaften Sektoren und der Aufforderung zum Neustart](/assets/images/news/x61s-windows-und-monocell/04.jpg)
{: .gallery}

## Spiele von DATEN I

Die 64 GiB große FAT32-Partition DATEN I ist das gemeinsame Spiellaufwerk. Me und Windows 2000 sehen sie als D:, XP als G:. Spielkonfigurationen mit absoluten Pfaden bleiben pro System getrennt.

## Monocell 1.5.0 und 1.5.1

Auf GitHub ist seit dem 2. Januar 2027 Version 1.5.0 veröffentlicht: [3p1cball-code/monocell](https://github.com/3p1cball-code/monocell), [Release v1.5.0](https://github.com/3p1cball-code/monocell/releases/tag/v1.5.0), 991 Tests, MIT. 1.5.0 führt die Workstation-Historie (Flash Radio, Pi-Benchmark, KDE-Connect, YouTube-Retry) mit `origin/main` (Captive Portal, WLAN, OSC 52) und den offenen Arbeitsständen zusammen. Der letzte Stand hier stand in [Auf drei Rechnern im Einsatz]({{ '/news/2026/11/16/auf-drei-rechnern-im-einsatz/' | relative_url }}).

1.5.1 ist auf VEGA, der Workstation und dem X61s installiert: jeweils 1.055 Tests, auf VEGA drei übersprungen. Auf dem X61s lief die alte tty1-Sitzung noch bis zum nächsten Login; zurück geht es mit `python3 deploy/update.py --rollback`. Beim Scrollen im Browser brachte 1.5.1 auf dem X61s 2,52 ms pro Bild statt 5,01 ms, auf der Workstation 0,84 statt 1,80 ms. Der Start im ANSI-PTY und der Speicherbedarf mit vier Fenstern stiegen leicht: von 238 auf 263 ms und von 33,4 auf 37,8 MiB.

Neu in 1.5.1 ist ein Player für Musik, Filme, Bilder und YouTube; die alten Startnamen bleiben nutzbar. Der Browser hat Tabs, Downloads und private Textfenster bekommen. Dazu kommen Meldungen (`Ctrl+Shift+E`), Neuzeichnen (`Alt+R`) und OpenCode-Kontingente (`Alt+U`; OpenAI und DeepSeek liefern Werte, Claude antwortet mit HTTP 403). Der Audiorekorder nimmt über den AD1984 und `plughw:0,0` auf: `M` gibt das Mikrofon systemweit frei, `R` startet und stoppt, `P` öffnet den Player, `O` den Ordner `~/Recordings/`. Die Punkte 65 bis 70 ergänzen Papierkorb (`Ctrl+U`), Aufnahme des Textdesktops (`Alt+Shift+S`), Uhr mit Timer und Erinnerung, Entwürfe alle zehn Sekunden, Energieprofile mit Deckelaktion und die Sprache unter Settings → Windows.

Beim Scrollen mit TrackPoint und mittlerer Taste bleibt der Zeiger jetzt stehen; das Bewegungssignal geht als `Mouse.dy` an das Fenster darunter. Unbekannte Zeichen werden transliteriert oder durch ASCII-Fallbacks und U+FFFD ersetzt. Löschen auf Netzwerk-Mounts ist endgültig und fragt vorher nach. Der Papierkorb zeigt „Empty Trash“, DATEN I und II stehen direkt in der Seitenleiste.

Unter `Games > Windows-Spiele` scannt Monocell `D:\Games` und ersetzt die vier festen Wine-Einträge. Pro Ordner lassen sich mit `E` die EXE, mit `V` der Wine-Desktop und mit `D` die DirectDraw-Reihenfolge wählen; die Einstellungen stehen in `~/.config/monocell/winegames.json`. Nach dem Beenden eines Spiels registriert Monocell die Maus neu. Wine 10 läuft im Prefix `~/.local/share/wine-x61s` mit `WINEARCH=win32` und `D:` auf `/mnt/games`. Empire Earth ist nur unter Windows 2000 bestätigt, unter Wine stürzt es ab. FlatOut (2004) kommt unter Xvfb mit abgeschaltetem 8×-MSAA bis zum Intro, weil Mesa auf dem 965GM nur `GL_MAX_SAMPLES=1` meldet; der Test am echten Display steht aus. FlatOut Ultimate Carnage wurde von DATEN I entfernt.

![Monocell-Textdesktop mit großer oranger Wortmarke „MONOCELL“, geöffnetem Startmenü links oben und Statusleiste unten (Screenshot vom November)](/assets/images/news/x61s-windows-und-monocell/05.jpg)
{: .gallery}

## Was offen bleibt

Offen sind ein USB- und SD-Test unter Windows 2000, die Akkuanzeige dort, die deutsche Tastatur unter Me, die Dungeon-Siege-Transparenzen und der Start von FlatOut am X61s-Display. Der geschützte Windows-2000-Start bleibt ein Einmalweg mit Countdown; Monocell bleibt nach fünf Sekunden Standard.
