---
title: "Der vierte Weg: FreeCAD über MCP"
date: 2026-11-25 12:00:00 +0100
author: falko-richter
personal: true
tags: [ki-cad]
linked: [/projects/recherche-ki-tools-cad-openscad/]
uuid: 624c4d52-f4d2-4783-b5f6-315c14be52ea
---

Derselbe GN-1/1-Halter ist jetzt auch in **[FreeCAD](https://www.freecad.org/)** 1.1 entstanden. FreeCAD hat selbst keinen MCP-Server; Falko hat dafür das Community-Projekt **[neka-nat/freecad-mcp](https://github.com/neka-nat/freecad-mcp)** eingerichtet: ein Add-on, das im FreeCAD-Fenster einen kleinen Server startet, plus ein MCP-Server, den Claude Code über `uvx` startet ([Einrichtung](https://github.com/falkorichter/3d-cad-llm-comparison/blob/main/docs/freecad-mcp/LOG.md)).

- Der Agent hat ein Python-Skript in FreeCAD ausgeführt, das ein **parametrisches FreeCAD-Dokument** baut: Alle Maße stehen in einer Tabelle (`Params`), und jedes der 131 Features hängt per Formel daran. Wer die Datei öffnet und z. B. `gn_l` auf 354 (GN 2/3) setzt, bekommt alle 18 Teile neu.
- Nach jedem Schritt kommt ein Screenshot zurück, so sieht der Agent, was er gebaut hat – anders als beim Onshape-MCP.
- Ergebnis: 18 Teile mit denselben M4-Verbindungslaschen wie bei SolidCraft und Onshape, STEP + STL. Rahmen (`557.707,7 mm³`) und Mittelschiene (`79.311,5 mm³`) stimmen exakt mit der Handrechnung überein, kein Teil überschneidet sich mit einem anderen.
- Aufwand: 8 Aufrufe an FreeCAD und rund 4 Minuten Rechenzeit; dazu kommt die Zeit, in der der Agent das Skript geschrieben hat. Ein fairer Zeitvergleich ist das nicht – FreeCAD kam als Letztes dran, die Stolpersteine der anderen drei waren schon bekannt.
- Stolperstein: `clear` ist in FreeCAD-Formeln ein reserviertes Wort, der Parameter heißt deshalb `clearance`.
- Dasselbe Skript läuft auch ohne Fenster mit `freecadcmd` (in rund einer Sekunde) – damit ginge es auch in CI.

Details: [Notizen zum FreeCAD-Build](https://github.com/falkorichter/3d-cad-llm-comparison/blob/main/challenges/01-gn-holder/freecad/NOTES.md) und die [Tabelle mit allen vier Wegen](https://github.com/falkorichter/3d-cad-llm-comparison/blob/main/challenges/01-gn-holder/LOG.md#2026-11-25).

![Der GN-1/1-Halter in FreeCAD: Ecken, Mittelschienen, Beine und zwei Trennstege, farbig nach Teiletyp, vom Agenten über MCP gebaut](/assets/images/projekte/recherche-ki-tools-cad-openscad/04.jpg)
