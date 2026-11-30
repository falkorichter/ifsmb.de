# Augmented 3D Printing

Code zum Projekt [Augmented 3d printing app](https://ifsmb.de/projects/augmented-3d-printing-app/): Gedruckte Objekte werden als 3D-Modelle georeferenziert abgelegt und per Augmented Reality in der Stadt gezeigt – auf dem Boden (Faktor 1–100×) oder als Bild an einer Hauswand. Das Konzept steht auf der Projektseite, offene Entscheidungen in Issue #328.

```
augmented-printing/
├── print-server/   Druck-Server für den Mac Mini (Python, nur Standardbibliothek)
│   ├── src/print_server/
│   │   ├── gcode.py    G-Code lesen: Bahnen mit Druckkopf, Schicht und Byte-Position
│   │   ├── voxels.py   Klötzchen-Modell (Minecraft-Stil), Live-Nachspielen per Byte-Position
│   │   ├── glb.py      Klötzchen als GLB (glTF) speichern
│   │   └── cli.py      Kommandozeile
│   └── tests/
└── android/        Android-App (noch leer, Aufbau in android/README.md)
```

## Stand

- ✅ **Klötzchen aus G-Code:** `print-server` wandelt eine G-Code-Datei in ein Klötzchen-Modell (GLB) und eine Klötzchen-Liste mit Byte-Positionen (JSON) um.
- ⬜ Moonraker beobachten, fertige Drucke archivieren
- ⬜ Live-Druck per Websocket (über Tailscale)
- ⬜ Pull Request mit einem Klick
- ⬜ Android-App
