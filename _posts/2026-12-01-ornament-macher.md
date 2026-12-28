---
title: "Der Ornament-Macher: Anhänger aus jeder Grafik"
date: 2026-12-01 18:00:00 +0100
author: falko-richter
tags: [ornament-macher, u1, mehrfarbdruck, rosalind-franklin-gym, ifsmb-tools]
linked: [/news/2026/12/01/ornament-maker/, /ornament-macher/, /equipment/snapmaker-u1-falko/, /projects/3d-druck-ag-rosalind-franklin-gymnasium/, /equipment/drucker-rosalind-franklin-gymnasium/]
links:
  - title: "falkorichter/2d (noch privat)"
    url: https://github.com/falkorichter/2d
    category: link
uuid: 150965fa-42de-40dc-b225-cd8864af24dd
---

*English version: [The Ornament-Macher: turn any graphic into a hanging ornament]({{ '/news/2026/12/01/ornament-maker/' | relative_url }})*

Pünktlich zur Weihnachtszeit gibt es ein neues Werkzeug auf der Seite: den **[Ornament-Macher]({{ '/ornament-macher/' | relative_url }})**. Er macht aus einer SVG-Grafik einen zweifarbigen Anhänger für den 3D-Drucker – direkt im Browser, ohne Installation.

![Der Ornament-Macher mit dem Beispiel-Tannenbaum: grüner Körper, rote Verbinder zwischen Stern, Aufhängeöse, Kugeln und Stamm](/assets/images/news/ornament-macher/01.jpg)
{: .gallery}

## Das Problem: lose Inseln

Wer ein Logo oder eine Zeichnung als Anhänger ausschneidet („Scherenschnitt“), merkt schnell: Das Bild zerfällt in viele **Inseln**. Der Stern schwebt über dem Baum, die Kugeln sitzen in Löchern, Buchstaben stehen einzeln. Gedruckt liegen diese Teile hinterher lose auf dem Tisch.

## Die Lösung: Verbinder in einer zweiten Farbe

Der Ornament-Macher findet alle Inseln und schlägt die **kürzesten Verbindungen** vor, die alles zusammenhalten (ein *minimaler Spannbaum*). Die Verbinder sind ein eigenes Teil in einer zweiten Farbe:

- **halb so hoch** wie der Körper und unten bündig – der Anhänger druckt flach, ohne Stützen,
- an beiden Enden **1,5 mm in den Körper hinein**, damit die Farben nicht nur an einer dünnen Kante aneinanderkleben,
- die Grafik selbst bleibt **unverändert** – nichts wird hineingeschnitten, den Rest erledigt der Slicer.

Jeder Verbinder lässt sich verschieben, löschen oder neu ziehen, Breite und Höhe sind einstellbar. Heraus kommt eine **3MF-Datei mit zwei Teilen**: Körper auf Filament 1, Verbinder auf Filament 2. Wer nur eine Farbe hat, legt im Slicer beide Teile auf dasselbe Filament.

## Was wir über 3MF gelernt haben

- Eine 3MF-Datei ist ein **ZIP-Archiv** voller XML-Dateien – wie eine Word-Datei. Die Geometrie steht in `3D/3dmodel.model`, die Farben stehen dort aber nicht.
- Welches Teil welches Filament bekommt, schreiben Snapmaker Orca und Bambu Studio in ihre eigene Datei `Metadata/model_settings.config`. Für andere Programme legen wir die Farben zusätzlich als Standard-„Base Materials“ ab.
- Eine **unvollständige** `project_settings.config` (nur mit den Filamentfarben) bringt **Snapmaker Orca 2.4.1 zum Absturz**. Also lassen wir sie ganz weg.
- Farben immer als **getrennte Teile** speichern: Aus getrennten Teilen wird im Slicer schnell ein einfarbiger Druck – aus einem zusammengeschmolzenen Teil nie wieder ein mehrfarbiger.

## Wo das herkommt und wo es hingeht

Entstanden ist das Ganze für einen Weihnachtsanhänger mit dem Logo eines Sportvereins, gedruckt wird auf [Falkos Snapmaker U1]({{ '/equipment/snapmaker-u1-falko/' | relative_url }}) mit Werkzeugwechsler – dafür ist die 3MF-Datei mit Snapmaker Orca 2.4.1 getestet.

Auch für die [3D-Druck AG am Rosalind-Franklin-Gymnasium]({{ '/projects/3d-druck-ag-rosalind-franklin-gymnasium/' | relative_url }}) haben wir schon Anhänger gebaut: runde Schlüsselanhänger mit Rand, Logo und dem Schulnamen bündig in der Rückseite, in Bambu Studio für die [Drucker der Schule]({{ '/equipment/drucker-rosalind-franklin-gymnasium/' | relative_url }}) (A1 mini und P2S mit AMS). Mit dem Ornament-Macher können jetzt alle aus einer eigenen Zeichnung so einen Anhänger machen.

Die Dateien, die Skripte (auch eine Python-Version des Generators) und eine ausführliche Erklärung, wie eine 3MF-Datei innen aussieht, liegen im Repository [falkorichter/2d](https://github.com/falkorichter/2d) – das ist **noch privat**.

**[Zum Ornament-Macher →]({{ '/ornament-macher/' | relative_url }})**
