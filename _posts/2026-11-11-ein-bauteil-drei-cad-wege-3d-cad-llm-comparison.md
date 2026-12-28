---
title: "Ein Bauteil, drei CAD-Wege (`3d-cad-llm-comparison`)"
date: 2026-11-11 12:00:00 +0100
author: falko-richter
personal: true
tags: [ki-cad]
linked: [/projects/recherche-ki-tools-cad-openscad/]
uuid: c1ff1b61-1f1c-4535-bd25-1f9bcfef82af
---

Im neuen Repository **[3d-cad-llm-comparison](https://github.com/falkorichter/3d-cad-llm-comparison)** hat Falko denselben parametrischen, 3D-druckbaren **Halter für Gastronorm-Behälter (GN 1/1)** – geteilt für ein `256×256-mm`-Druckbett – parallel von KI-Agenten in drei verschiedenen Werkzeugen konstruieren lassen ([Protokoll](https://github.com/falkorichter/3d-cad-llm-comparison/blob/main/challenges/01-gn-holder/LOG.md) & [Gegenüberstellung](https://github.com/falkorichter/3d-cad-llm-comparison/blob/main/docs/featurescript-openscad-solidcraft.md)):

- **[OpenSCAD](https://github.com/falkorichter/3d-cad-llm-comparison/tree/main/challenges/01-gn-holder/openscad) (Referenz):** ~15 Minuten, `.scad`-Code mit Schwalbenschwanz-Steckverbindungen ohne Schrauben (14 Druckteile, nur STL, kein STEP).
- **[SolidCraft](https://github.com/tangency-labs/solidcraft) über MCP ([`solidcraft/`](https://github.com/falkorichter/3d-cad-llm-comparison/tree/main/challenges/01-gn-holder/solidcraft)):** ~15 Minuten, der Agent steuert das lokale B-Rep-CAD per `solidcraft-cli mcp` und baut einen Feature-Baum aus 58 Features mit Parametern (18 Teile mit M4-Verbindungslaschen und Schmelzeinsätzen, Export als STEP + STL, Prüfung direkt über `measure`).
- **[Onshape FeatureScript MCP](https://github.com/falkorichter/3d-cad-llm-comparison/tree/main/challenges/01-gn-holder/onshape):** ~20 Minuten über den Remote-MCP-Server von Onshape Labs (`https://fs-mcp.labs.onshape.app/mcp` per HTTP + OAuth). Der Agent schreibt ein eigenes Onshape-Feature **„GN Holder“** in FeatureScript mit echtem Parameter-Dialog im Part Studio (18 Teile, STEP + STL).

Alle drei Wege lieferten in rund 15 bis 20 Minuten denselben Rahmen – die Mittelschiene stimmt zwischen SolidCraft (`78.679,3 mm³`) und Onshape (`78.679,0 mm³`) auf den Kubikmillimeter überein. ([CADCraft](https://github.com/storytold/cadcraft) wurde ebenfalls per MCP angebunden, ist aber rein für 2D-Zeichnungen gedacht.)

![Der GN-1/1-Halter in OpenSCAD: 14 farbig unterschiedene Druckteile mit Schwalbenschwanz-Verbindungen](/assets/images/projekte/recherche-ki-tools-cad-openscad/01.jpg)
![Derselbe GN-Halter in SolidCraft, vom Agenten über MCP als B-Rep-Modell mit M4-Verbindungslaschen aufgebaut](/assets/images/projekte/recherche-ki-tools-cad-openscad/02.jpg)
![Das vom Agenten geschriebene Feature „GN Holder“ in Onshape mit geöffnetem Parameter-Dialog und den 18 erzeugten Bauteilen](/assets/images/projekte/recherche-ki-tools-cad-openscad/03.jpg)
{: .gallery}
