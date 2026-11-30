---
title: Augmented 3d printing app
summary: "Gedruckte Objekte als 3D-Modelle georeferenziert ablegen und mit einer Android-App per Augmented Reality in der Stadt anzeigen – auf dem Boden oder an Hauswänden."
status: aktuell
start: 2026-11-30
period: seit 2026
event_tag: augmented-3d-printing-app
tags: [u1]
team: [falko-richter]
partners: [Siebdruck Sebastian]
linked: [/equipment/snapmaker-u1-falko/]
uuid: 2e7dd378-dd3c-405a-819a-59ac5d01c0e4
---

Erste Notizen:

- Pokémon Go
- 3D-Druck-Objekte in der Landschaft
- Berlin

## Die Idee {#idee}

Alles, was der [Snapmaker U1]({{ '/equipment/snapmaker-u1-falko/' | relative_url }}) über Klipper bekommt und gedruckt hat, landet als **3D-Modell auf ifsmb.de** und kann **georeferenziert** irgendwo abgelegt werden. Eine **App** (zuerst für Android) zeigt diese Objekte dann per Augmented Reality an der richtigen Stelle in der Stadt an – wie bei Pokémon Go, nur mit unseren Drucken.

Es gibt zwei Arten von Objekten:

1. **3D-Objekte auf dem Boden:** Ein Druck liegt flach auf dem Boden, so wie er auf dem Druckbett stand. Er hat eine Geokoordinate, eine Drehung und einen **Vergrößerungsfaktor von 1× bis höchstens 100×** – ein 5 cm großer Druck wird so bis zu 5 m groß.
2. **Bilder an Wänden:** Ein Bild klebt an einer Hauswand. Es hat eine Geokoordinate, eine **Höhe** über dem Boden und eine **Blickrichtung**. Idealerweise richtet die App das Bild genau an der Hauswand aus.

Im ersten Schritt geht es nur um die **Planung**: Konzept, Technik und Datenmodell. Danach bauen wir eine prototypische App.

## Der Weg eines Objekts {#ablauf}

1. **Drucken:** Der U1 druckt ein Modell. Er läuft mit Klipper und Moonraker, und Moonraker kennt die Druckaufträge samt G-Code-Datei.
2. **Modell erzeugen:** Aus der Quelldatei (STL/3MF) oder aus dem G-Code entsteht eine **GLB-Datei** (glTF), die Smartphones gut darstellen können.
3. **Auf ifsmb.de ablegen:** Das Modell kommt mit Koordinate, Drehung und Faktor als neue Datei ins Repository – wie alle anderen Inhalte über ein ➕-Formular und einen Pull Request.
4. **Veröffentlichen:** Jekyll erzeugt daraus eine Seite pro Objekt, einen Eintrag auf der [Karte]({{ '/map/' | relative_url }}) und eine **JSON-Liste für die App**.
5. **Ansehen:** Die App lädt die Liste, zeigt Objekte in der Nähe an und platziert sie in der Kamera-Ansicht.

## Vom Drucker zum Modell {#drucker}

Der U1 läuft mit Klipper und hat Moonraker eingebaut. Über Moonraker lassen sich im lokalen Netz die Druckaufträge, die Dateien samt Vorschaubildern und der Live-Zustand des Druckers abfragen.

**Das Problem:** Auf dem Drucker liegt nur der **G-Code**, nicht das ursprüngliche Modell. Zwei Wege:

| Weg | Wie | Vorteil | Nachteil |
| --- | --- | --- | --- |
| **A: Quelldatei** | STL/3MF aus dem Slicer (oder von Printables/Thingiverse) nehmen und nach GLB umwandeln | sauberes, kleines Modell, Farben aus dem 3MF | Quelle muss man finden und zuordnen |
| **B: G-Code** | Die Druckbahnen aus dem G-Code lesen und daraus ein Würfel-Modell bauen ([Klötzchen-Modus](#kloetzchen)) | genau das, was gedruckt wurde – mit den Farben der vier Druckköpfe, auch live | grob, sieht aus wie Minecraft (gewollt) |

Beides übernimmt der **Druck-Server** auf dem Mac Mini (siehe unten). Auf die Website kommt nie automatisch etwas – jedes Objekt geht über einen Pull Request.

## Der Druck-Server auf dem Mac Mini {#druck-server}

Ein kleines Serverprogramm läuft zu Hause auf Falkos **Mac Mini** und beobachtet den U1:

1. **Beobachten:** Er hält eine Websocket-Verbindung zu Moonraker und merkt, wenn ein Druck fertig ist (`print_stats` wechselt auf `complete`).
2. **Herunterladen:** Er lädt die G-Code-Datei und ihre Vorschaubilder vom Drucker und legt sie in einem eigenen Archiv ab – mit Datum, Druckdauer, Filament und Farben.
3. **Modell bauen:** Er baut aus dem G-Code ein Würfel-Modell (Weg B, [Klötzchen-Modus](#kloetzchen)) und, wenn es die Quelldatei gibt, zusätzlich ein glattes Modell (Weg A).
4. **Vorschlagen:** Er zeigt eine Liste der fertigen Drucke. Mit einem Klick wird daraus ein Pull Request für ifsmb.de – mit Modell, Vorschaubild und leeren `placements`, die man in der App oder im Formular ausfüllt.

### Klötzchen-Modus: Modelle aus dem G-Code im Minecraft-Stil {#kloetzchen}

Statt aus dem G-Code ein schönes Modell zu bauen, machen wir es absichtlich grob und lustig: **Jedes Stück gedruckte Bahn wird zu kleinen Würfeln** – wie in Minecraft. Das ist einfach, schnell und braucht kaum Speicher.

**So geht's:**

1. **Raster:** Der Druckraum des U1 wird in Würfel geteilt, zum Beispiel 2 mm groß. Bei 270 × 270 × 270 mm sind das etwa 135 × 135 × 135 ≈ 2,5 Millionen Zellen – als Bit-Raster nur ein paar hundert Kilobyte. Die 16 GB des Mac Mini sind dafür riesig.
2. **G-Code lesen:** Der Server geht Zeile für Zeile durch. Jede Bewegung, bei der Filament gefördert wird (`G1` mit E-Wert), läuft durch das Raster; jede Zelle, die sie berührt, wird ein Würfel.
3. **Farbe:** Der aktive Druckkopf (`T0`–`T3`) gibt die Farbe – der Würfel bekommt die Filamentfarbe dieses Kopfes.
4. **Merken, wann:** Zu jedem Würfel speichert der Server die **Stelle im G-Code** (Byte-Position) und die **Schicht**, an der er zum ersten Mal entsteht.
5. **Ausgabe:** Für fertige Drucke werden aus den Würfeln Flächen zusammengefasst (nur die sichtbaren Außenseiten, benachbarte gleichfarbige Flächen verschmolzen) und als GLB gespeichert – das ist dann das Modell für ifsmb.de.

Die Würfelgröße ist einstellbar: 1 mm für mehr Details, 4 mm für richtig klobig. Mit dem Faktor 100× wird aus einem 2-mm-Würfel ein 20-cm-Block in der Stadt.

### Live-Druck in AR {#live}

Weil jeder Würfel weiß, an welcher Stelle im G-Code er entsteht, ist der Live-Modus fast geschenkt:

- Sobald ein Druck startet, rechnet der Server den **ganzen G-Code einmal vorab** in Würfel um (Sekunden, nicht Minuten).
- Moonraker meldet laufend, wie weit der Drucker in der Datei ist (Dateiposition) und auf welcher Schicht er gerade ist.
- Der Server schickt der App über einen Websocket nur die **neuen Würfel** seit der letzten Meldung: „Diese 37 Würfel sind jetzt gedruckt.“
- Die App setzt sie dazu – das Modell wächst Schicht für Schicht mit, auf dem Tisch neben dem Drucker oder 100× vergrößert draußen.
- Wer später einsteigt, bekommt zuerst alle bisherigen Würfel und dann die neuen.

Der Drucker plant ein paar Bewegungen im Voraus, deshalb hängt die Anzeige vielleicht ein, zwei Sekunden hinterher – fürs Zuschauen egal.

**In der App:** Würfel als „Instanzen“ eines einzigen Würfel-Modells zeichnen (eine Zeichenanweisung für alle) – so schafft auch ein normales Handy zehntausende Würfel. Neue Würfel können kurz aufleuchten oder von oben hineinfallen.

Später vielleicht auch das Bild der eingebauten Kamera des U1.

### Verbindung über Tailscale {#tailscale}

Das läuft **nicht über die Website**, sondern direkt vom Handy zum Mac Mini:

- Der Mac Mini ist über **Tailscale** erreichbar (privates Netz, verschlüsselt). Auf dem Handy läuft die Tailscale-App, die AR-App spricht dann den Mac Mini unter seinem Tailscale-Namen an.
- Der Server ist **nie öffentlich im Internet** und gibt nur Lesezugriff (keine Steuerung des Druckers über die App).
- Ohne Tailscale funktioniert die App trotzdem – dann eben nur mit den veröffentlichten Objekten von ifsmb.de.

### Technik des Servers (Vorschlag) {#server-technik}

- **Python** mit einem kleinen Web-Framework (zum Beispiel FastAPI) – Moonraker spricht JSON über HTTP und Websocket, G-Code ist Text, und für die 3D-Umwandlung gibt es gute Python-Bibliotheken.
- Läuft als Hintergrunddienst auf dem Mac Mini (`launchd`), speichert in einem einfachen Ordner plus SQLite-Datei.
- Schnittstelle für die App: `GET /prints` (fertige Drucke), `GET /prints/<id>/model.glb`, `GET /live` (Websocket mit Fortschritt und neuen Schichten).
- Pull Requests legt er über die GitHub-API an, wie die ➕-Formulare.
- Eigenes Repository, nicht im Website-Repository.

## Die App {#app}

### Technik (Vorschlag) {#technik}

- **Sprache und Oberfläche:** Kotlin mit Jetpack Compose – der Standard für neue Android-Apps.
- **AR-Grundlage:** Google ARCore mit der **Geospatial API**. Sie kombiniert GPS mit dem Visual Positioning System (VPS) aus Street-View-Bildern und kann Inhalte an Längengrad, Breitengrad und Höhe verankern.
- **Hauswände:** Die **Streetscape Geometry** der Geospatial API liefert die Geometrie von Gelände und Gebäuden aus Street View. Damit kann die App ein Bild per Treffer-Test genau an einer Hauswand ausrichten.
- **3D-Darstellung:** [SceneView](https://github.com/SceneView/sceneview-android) (ARSceneView) baut auf Googles Filament auf und lädt GLB-Modelle direkt – deutlich weniger Code als eigenes OpenGL.
- **Daten:** Die App lädt `/ar/index.json` von ifsmb.de und speichert Modelle zwischen – dafür braucht sie kein Konto. Zusätzlich kann sie sich über Tailscale mit dem Druck-Server verbinden (fertige, noch nicht veröffentlichte Drucke und Live-Druck).

**Ankertypen der Geospatial API:**

- **Geländeanker (Terrain Anchor)** für Objekte auf dem Boden: Die Höhe gilt über dem Gelände, wir brauchen keine absolute Höhe über dem Meeresspiegel.
- **Anker an der Streetscape Geometry** für Bilder an Wänden: Die App sucht die Wand in Blickrichtung und klebt das Bild darauf.
- **WGS84-Anker** nur als Rückfall, wenn beides nicht geht.

### Was die App kann (Prototyp) {#prototyp}

1. **Liste und Karte:** Objekte in der Nähe mit Entfernung anzeigen.
2. **AR-Ansicht:** Objekte im Umkreis (zum Beispiel 200 m) laden und anzeigen, sobald die Ortung genau genug ist.
3. **Ortungsgenauigkeit anzeigen:** Die App zeigt an, ob VPS an diesem Ort verfügbar ist und wie genau die Position gerade ist.
4. **Platzieren-Modus:** Ein Objekt vor Ort hinstellen oder an eine Wand klicken, drehen und skalieren. Die App gibt dann die fertigen Werte (Koordinate, Höhe, Blickrichtung, Faktor) aus – zum Kopieren in das ➕-Formular. Später kann sie den Pull Request mit „🔑 GitHub verbinden“ selbst anlegen.
5. **Live-Druck:** Mit Tailscale-Verbindung den laufenden Druck als wachsendes Modell zeigen.
6. **Testmodus ohne Ort:** Ein Objekt auf der nächsten erkannten Fläche (Tisch, Boden) anzeigen – für die AG und zum Ausprobieren zu Hause.

### Ausrichtung an Hauswänden {#ausrichtung}

Das ist der schwierigste Teil und Aufgabe der App:

1. Die Daten auf ifsmb.de geben Koordinate, Höhe und **Blickrichtung** (Kompassrichtung, in die das Bild schaut) vor.
2. Die App schaut von diesem Punkt entgegen der Blickrichtung, sucht die Wand in der Streetscape Geometry und setzt das Bild **auf die Wandfläche**.
3. Findet sie keine Wand (keine Street-View-Daten, zu ungenau), hängt sie das Bild frei an Koordinate und Höhe und zeigt einen Hinweis.
4. Im Platzieren-Modus tippt man die Wand an, und die App berechnet daraus die Werte für die Datei.

## Datenmodell auf ifsmb.de {#datenmodell}

Vorschlag: eine neue Sammlung **`_ar/`** (Adressen `/ar/<name>/`), **eine Datei pro Objekt**. Ein Modell kann an mehreren Orten liegen, deshalb stehen die Orte als Liste `placements` in der Datei.

### 3D-Objekt auf dem Boden

```yaml
---
title: "Benchy in Riesengröße"
kind: model                 # model = 3D-Objekt, image = Bild an einer Wand
uuid: UUID-NEU
model: /assets/ar/benchy/model.glb      # das, was die App lädt (GLB, höchstens ~5 MB)
source: /assets/dateien/ar/benchy/benchy.3mf    # Quelldatei (STL/3MF), optional – die Seite zeigt sie drehbar mit model3d.js
source_url: https://www.printables.com/…   # woher das Modell stammt, optional
license: CC BY 4.0          # Lizenz des Modells – nur freie oder eigene Modelle
printed_on: 2026-11-28      # wann gedruckt
equipment: [snapmaker-u1-falko]   # auf welchem Drucker
team: [falko-richter]
projects: [augmented-3d-printing-app]
placements:
  - lat: 52.52345
    lon: 13.34567
    heading: 90             # Drehung um die senkrechte Achse in Grad (0 = Norden)
    scale: 40               # Vergrößerung 1 … 100
    anchor: terrain         # terrain | wgs84
    altitude: 0             # Meter über dem Gelände (terrain) bzw. über dem Ellipsoid (wgs84)
    place: ktg              # optional: Ort aus _data/places.yml
    note: "Auf dem Schulhof"
---
Freier Text zum Objekt …
```

### Bild an einer Wand

```yaml
---
title: "Siebdruck an der Brandwand"
kind: image
uuid: UUID-NEU
image: /assets/ar/siebdruck-wand/bild.png
width: 4.0                  # Breite in Metern (Höhe ergibt sich aus dem Seitenverhältnis)
partners: [Siebdruck Sebastian]
projects: [augmented-3d-printing-app]
placements:
  - lat: 52.52345
    lon: 13.34567
    elevation: 3.5          # Unterkante des Bildes in Metern über dem Boden
    facing: 225             # Blickrichtung des Bildes in Grad (0 = schaut nach Norden)
    anchor: streetscape     # streetscape = an der Wand ausrichten, sonst terrain
---
```

### Regeln {#regeln}

- `scale` liegt zwischen **1 und 100** – ein Prüfskript (wie `_scripts/test_formulare.rb`) lässt Dateien mit anderen Werten durchfallen.
- `heading` und `facing` liegen zwischen 0 und 359, `lat`/`lon` mit fünf Nachkommastellen (etwa 1 m) reichen.
- Modelle liegen als **GLB** unter `assets/ar/<name>/`, mit Obergrenze für die Dateigröße (Vorschlag 5 MB), damit das Repository klein bleibt.
- Die Umwandlung nach GLB macht der Druck-Server; für Uploads ohne Server ein Skript in `_scripts/`. Das Werkzeug dafür kommt vorher in `DEPENDENCIES.md`.

### Was Jekyll daraus macht {#ausgabe}

- **Seite pro Objekt** (`/ar/<name>/`, Layout `ar`): die Quelldatei als drehbares 3D-Modell mit Filamentfarben (`model3d.js`, gibt es schon), Liste der Orte, „Verbindungen“.
- **`/ar/index.json`** für die App – pro Objekt `uuid`, `title`, `kind`, absolute Adresse der GLB- bzw. Bilddatei, Dateigröße und alle `placements`. Mit Versionsfeld (`"version": 1`), damit alte Apps neue Felder ignorieren können.
- **Karte** `/map/`: Objekte erscheinen als eigene Markierungen.
- **Netzwerk** `/network/`: neuer Knotentyp, verbunden mit Drucker, Projekt, Personen und Partnern. Eintrag in `meta_graph.json`, damit Föderation funktioniert (gleiche `uuid` auf einer anderen Instanz = dasselbe Objekt).
- **Microdata:** schema.org `3DModel` bzw. `ImageObject` mit `GeoCoordinates`.
- **➕-Formular** „AR-Objekt“ und Pages CMS (`.pages.yml`), wie bei den anderen Sammlungen.

## Code {#code}

Der Code liegt im Repository dieser Website im Ordner [`apps/augmented-printing/`](https://github.com/falkorichter/ifsmb.de/tree/main/apps/augmented-printing):

- **`print-server/`** – der Druck-Server (Python, ohne Zusatzpakete). Er kann schon den [Klötzchen-Modus](#kloetzchen): G-Code rein, Klötzchen-Modell (GLB) und Klötzchen-Liste mit Byte-Positionen raus. Moonraker, Live-Druck und Pull Requests kommen als Nächstes.
- **`android/`** – die App, bisher nur der geplante Aufbau.

## Datenschutz und Regeln {#datenschutz}

- **Nur öffentliche Orte:** keine Objekte an Wohnhäusern oder Wohnadressen. Bilder an Hauswänden nur an öffentlichen Gebäuden oder mit Erlaubnis der Eigentümer*innen.
- **Nur eigene oder frei lizenzierte Modelle und Bilder** – die Lizenz steht in der Datei.
- **Kinder:** Werke aus den AGs ohne Namen der Kinder.
- **Google:** Für VPS schickt die App Kamera-Merkmale an Google. Das muss in der App und im Impressum stehen; die Website selbst lädt weiterhin nichts von außen.

## Nächste Schritte {#naechste-schritte}

1. Datenmodell festlegen (offene Fragen unten).
2. Sammlung `_ar/` mit Layout, `/ar/index.json` und Prüfskript anlegen, dazu zwei Testobjekte (ein Druck, ein Bild).
3. Druck-Server, erste Stufe: Moonraker beobachten, fertige Drucke mit G-Code und Vorschaubild archivieren.
4. Klötzchen-Modus: G-Code → Würfel → GLB als Kommandozeilen-Werkzeug ✅ – jetzt mit ein paar echten G-Code-Dateien vom U1 ausprobieren.
5. Prototyp der App: Liste von ifsmb.de laden, ein Objekt per Geländeanker zeigen.
6. „Pull Request mit einem Klick“ aus dem Druck-Server.
7. Bilder an Wänden mit Streetscape Geometry ausprobieren, dann der Platzieren-Modus.
8. Live-Druck über Tailscale: Würfel streamen.

## Offene Fragen {#offene-fragen}

- Heißt die Sammlung `_ar/` oder lieber `_prints/` (dann auch für Drucke ohne Ort nutzbar)?
- Gehören die Orte in die Objekt-Datei (`placements`) oder in eigene Dateien – zum Beispiel, wenn andere Leute ein Modell an weiteren Orten ablegen wollen?
- Sollen Drucke aus den AGs automatisch vorgeschlagen werden oder nur auf Wunsch?
- Wie groß dürfen Modelle werden, und wie vereinfachen wir sie (Polygonzahl)?
- Wo liegen App und Druck-Server: je ein eigenes Repository (Vorschlag) oder eines für beide?
- Brauchen wir die Quelldatei überhaupt noch, oder reicht für den Anfang das Würfel-Modell aus dem G-Code?
- Welche Würfelgröße (1, 2 oder 4 mm) – fest oder pro Objekt einstellbar (`voxel_size`)?
- Darf die App den Live-Druck auch Leuten ohne Tailscale zeigen (zum Beispiel in der AG), oder bleibt das privat?
- Soll der Faktor von 100× auch für Bilder gelten, oder geben wir dort nur die Breite in Metern an?
