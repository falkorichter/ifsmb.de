# Druck-Server

Läuft später auf dem Mac Mini, beobachtet den Snapmaker U1 (Klipper/Moonraker) und macht aus jedem Druck ein **Klötzchen-Modell im Minecraft-Stil**. Bisher gibt es die Umwandlung als Kommandozeilen-Werkzeug.

**Nur Python-Standardbibliothek**, Python ≥ 3.10 – nichts zu installieren.

## Ausprobieren

```bash
cd apps/augmented-printing/print-server
PYTHONPATH=src python3 -m print_server voxelize meine-datei.gcode -o modell.glb --json klotzchen.json
```

| Option | Bedeutung |
|---|---|
| `--voxel-size 2` | Kantenlänge eines Klötzchens in mm (1 = feiner, 4 = richtig klobig) |
| `--json DATEI` | zusätzlich die Liste aller Klötzchen `[x, y, z, Druckkopf, Schicht, Byte-Position]` – das, was die App später live bekommt |
| `--until-offset N` | nur bis Byte N im G-Code – stellt den Zustand mitten im Druck nach |
| `--colors "#fff,#f00"` | Farben pro Druckkopf; Standard: aus dem G-Code-Kopf (`filament_colour`) |

Das GLB lässt sich zum Anschauen in jeden glTF-Viewer ziehen (zum Beispiel den in macOS-Vorschau/Quick Look oder [gltf-viewer.donmccurdy.com](https://gltf-viewer.donmccurdy.com/)).

## So funktioniert's

1. `gcode.py` liest den G-Code Zeile für Zeile und gibt jede Bewegung mit Extrusion zurück – mit Druckkopf (`T0`–`T3`), Schicht (`;LAYER_CHANGE` oder `SET_PRINT_STATS_INFO CURRENT_LAYER=…`) und Byte-Position der Zeile.
2. `voxels.py` legt ein Raster über den Druckraum. Jede Zelle, die eine Bahn berührt, wird ein Klötzchen; das erste Drucken gewinnt (Farbe, Schicht, Byte-Position).
3. `glb.py` schreibt nur die sichtbaren Außenflächen, eine Fläche pro Druckkopf-Farbe. Das Modell steht mittig auf dem Boden (glTF: Y nach oben, Meter).

Ein Testdruck mit 145 000 Zeilen G-Code braucht etwa 0,6 Sekunden.

**Grenzen:** Bögen (`G2`/`G3`) werden als gerade Linie zum Endpunkt genähert. Bei Klötzchen, die größer als die Schichthöhe sind, fallen mehrere Schichten in eine Reihe – die Farbe kommt dann von der untersten.

## Tests

```bash
cd apps/augmented-printing/print-server
PYTHONPATH=src python3 -m unittest discover -s tests
```

Laufen auch im Workflow „Prüfen“.

## Geplant

- `moonraker.py` – Websocket zu Moonraker: Druckende erkennen, G-Code und Vorschaubild laden, Dateiposition für den Live-Druck
- `server.py` – kleine HTTP-/Websocket-Schnittstelle für die App (`/prints`, `/prints/<id>/model.glb`, `/live`), nur über Tailscale erreichbar
- Pull Requests für die Website über die GitHub-API
- Start als Dienst auf dem Mac Mini (`launchd`)

Zusätzliche Pakete (zum Beispiel ein Web-Framework) erst nach Eintrag in `DEPENDENCIES.md`.
