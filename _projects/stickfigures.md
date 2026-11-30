---
title: "Stickfigures – steht die Hüfte?"
summary: Falko baut eine Strichmännchen-Erkennung, die beim Training warnt, wenn die Hüfte nicht ruhig bleibt – zuerst auf einem Raspberry Pi 5 mit KI-Beschleuniger, jetzt auch direkt auf dem Handy.
status: aktuell
personal: true
start: 2026-11-14
period: seit November 2026
event_tag: stickfigures
tags: [pose-erkennung, raspberry-pi, android]
team:
  - falko-richter
uuid: 48065dad-1cca-4d53-80ad-fed331deda49
---

Bei vielen Übungen soll die **Hüfte ruhig bleiben** – sie soll nicht kippen, nicht zur Seite wandern und nicht wackeln. Das merkt man selbst oft nicht. Falko baut deshalb eine Kamera, die ein **Strichmännchen** über den Menschen legt und warnt (auf Wunsch mit Piepton), sobald die Hüfte unruhig wird.

## Wie es funktioniert
{: #funktionsweise}

1. Eine Kamera filmt die Übung.
2. Ein KI-Modell findet in jedem Bild **17 Körperpunkte** – Schultern, Ellbogen, Hüften, Knie, Füße …
3. Die Weboberfläche zeichnet daraus das Strichmännchen und rechnet für die Hüfte drei Werte aus: **Neigung**, **seitliches Wandern** und **Wackeln** in der letzten Sekunde. Vor der Übung kalibriert man kurz im Stillstand.

Alles läuft **lokal** – kein Bild verlässt das Gerät. Anschauen kann man das Ganze im Browser, auch vom Laptop aus.

## Zwei Geräte, eine Oberfläche
{: #geraete}

- **Raspberry Pi 5 mit Hailo-8L**: Der KI-Beschleuniger rechnet das Modell *YOLOv8s-Pose*, das Ganze läuft in einem Docker-Container. Kamera und Hüft-Warnung sind noch in Arbeit.
- **Android-Handy (Pixel 10 Pro)**: Das Handy hat seine eigene KI-Hardware schon eingebaut. Der Prototyp nutzt MediaPipe auf der Grafikeinheit; als Nächstes soll dasselbe Modell wie auf dem Pi auf dem KI-Chip des Handys laufen, damit beide Geräte gleich gut erkennen.

Der Trick dabei: Beide Geräte sprechen **dieselbe Sprache**. Die Weboberfläche mit der Hüft-Auswertung gibt es nur einmal, und sie merkt nicht, ob sie mit dem Pi oder mit dem Handy redet.

## Stand

Der Code ist noch privat. Die Software ist ein Prototyp, kein Medizinprodukt – sie ersetzt keine Trainerin und keinen Physiotherapeuten.
