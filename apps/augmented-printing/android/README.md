# Android-App

Noch kein Code – hier entsteht der Prototyp. Geplanter Aufbau (Gradle-Projekt):

```
android/
├── settings.gradle.kts
├── build.gradle.kts
└── app/
    └── src/main/java/…/
        ├── data/        /ar/index.json von der Website laden, Modelle zwischenspeichern
        ├── printserver/ Verbindung zum Druck-Server über Tailscale (fertige Drucke, Live-Klötzchen)
        ├── ar/          ARCore-Sitzung, Geospatial- und Streetscape-Anker, Platzieren-Modus
        └── ui/          Jetpack Compose: Liste, Karte, AR-Ansicht
```

Technik (Vorschlag, siehe Projektseite): Kotlin, Jetpack Compose, ARCore mit Geospatial API und Streetscape Geometry, SceneView für GLB-Modelle. Klötzchen aus dem Live-Druck als Instanzen eines einzigen Würfels zeichnen.

Bevor Bibliotheken dazukommen: Eintrag mit genauer Version in `DEPENDENCIES.md`.
