---
title: "Cargobike-Steuerung mit frei wählbarer Hardware"
summary: Anton entwickelt eine eigene Steuerung für Pedelecs und Lastenräder. Sie wertet die Fahrerleistung aus und arbeitet mit frei wählbaren Motoren, Akkus und VESC-kompatiblen Reglern.
status: aktuell
personal: true
start: 2026-08-27
period: seit August 2026
event_tag: cargobike-steuerung
tags: [cargobike-steuerung, lastenrad, pedelec]
team:
  - anton
uuid: 708249fa-1415-4efc-a276-f868eb58ddf4
---

[Anton]({{ '/team/anton/' | relative_url }}) entwickelt eine eigene Steuerung für Pedelecs und Lastenräder. Moderne Serien-Pedelecs fahren sich gut, aber Motor, Akku, Regler und Display sind fest aufeinander abgestimmt und lassen sich meist nicht einzeln kaufen oder austauschen. Bei E-Bike-Bausätzen und günstigen Pedelecs bleibt dagegen oft nur eine grobe Unterstützung in festen Stromstufen. Das Rad fährt, aber das feine Gefühl eines guten Serien-Pedelecs fehlt.

Das Projekt soll beides verbinden: freie Wahl der Komponenten und eine Unterstützung, die sich am Fahrer orientiert.

## Was das System macht

Die Steuerung läuft auf einem STM32 und liest die Sensoren am Rad. Dazu gehören ein Drehmomentsensor am Tretlager mit Winkelgeber, der Radtacho und die Temperatur am Motor. Aus Drehmoment und Trittfrequenz berechnet die Firmware die Leistung, die der Fahrer selbst aufbringt. Der Sollwert geht per UART an einen VESC-kompatiblen Motorregler.

Der grobe Aufbau sieht so aus:

```text
                    Fahrradsensoren und Bedienteile
        ┌───────────────┬───────────────┬──────────────┬──────────────┐
        │ Drehmoment-   │ Radtacho,     │ Gasgriff     │ Display 860C │
        │ sensor,       │ Motortemp.    │              │              │
        │ Winkelgeber   │               │              │              │
        └───────┬───────┴───────┬───────┴──────┬───────┴──────┬───────┘
                └───────────────┴──────────────┴──────────────┘
                                │
                                ▼
        ┌──────────────────────────────────────────────────────────────┐
        │                         STM32                                │
        │   Regelkern (100 Hz): Fahrerleistung, Unterstützung,         │
        │   Begrenzerkette, Sicherheitsfreigabe                        │
        └───────────────┬──────────────────────────────┬───────────────┘
                        │ UART                         │ UART
                        ▼                              ▼
                ┌───────────────┐          ┌───────────────────────────┐
                │ VESC-Regler   │          │ Raspberry Pi              │
                │ Motorstrom +  │          │ Logger, Dateiverwaltung   │
                │ Telemetrie    │          │ nicht im Regelpfad        │
                └───────────────┘          └─────────────┬─────────────┘
                                                         │ Logdateien
                                                         ▼
                                                Entwicklungsrechner
                                                Replay mit demselben Kern
```

Die Bauteile sind dabei nicht festgelegt. Motor, Akku und Regler können frei gewählt werden, solange sie elektrisch zusammenpassen. Als Anzeige wird ein gängiges Display mit dem 860C-Protokoll unterstützt. Damit ist der Aufbau nicht an einen Hersteller gebunden. Ein defekter Regler oder ein verschlissener Akku lässt sich ersetzen, ohne das ganze Antriebssystem zu tauschen.

## Fahrgefühl statt Stromstufen

Der Unterschied zu einfachen Nachrüstsätzen liegt vor allem in der Regelung. Die Unterstützung richtet sich nicht nach ein paar festen Stromstufen, sondern nach der aktuellen Fahrerleistung. Die Firmware kann einen festen Anteil der Fahrerleistung berechnen oder einen progressiven Anteil, der mit der eigenen Trittleistung steigt. Wer mehr tritt, bekommt mehr Unterstützung, aber immer in einem Verhältnis zur eigenen Leistung.

Für den Start gibt es eine Anfahrhilfe. Sie wirkt nur bis zur ersten vollständigen Kurbelumdrehung und nur, wenn der Drehmomentsensor gültige Werte liefert. Danach übernimmt die normale Unterstützung.

Das Ziel ist ein Antrieb, der sich wie ein gutes Pedelec anfühlt: Die Unterstützung setzt weich ein, folgt dem Fahrer und wirkt nicht unabhängig von ihm. Deshalb konzentriert sich die Entwicklung auf die Regelung und die Auswertung der Messdaten und nicht auf zusätzliche Unterstützungsstufen.

Die Unterstützung braucht dafür einen Drehmomentsensor. Er misst, wie stark der Fahrer tritt. Zusammen mit der Trittfrequenz ergibt das die Leistung. Ein reiner Trittfrequenzsensor erkennt nur, dass sich die Kurbel dreht, und kann die eigene Anstrengung nicht bewerten. Deshalb fällt die Unterstützung mit einem einfachen Sensor gröber aus als bei einem Serien-Pedelec mit Drehmomentmessung.

## Sicherheit im Fehlerfall

Die Steuerung muss auch bei einem Fehler verlässlich reagieren. Ohne plausible Tretbewegung schaltet der Motor nicht ein. Der Bremskontakt nimmt die Unterstützung sofort und ohne Rampe zurück. Der Drehmomentsensor wird laufend geprüft: Dreht sich die Kurbel, muss das Signal Varianz zeigen. Ein konstant stehender Wert über längere Zeit gilt als Defekt und sperrt den Antrieb.

Alle Begrenzungen sind als Kette aufgebaut. Geschwindigkeit, Motortemperatur, Schlupf und die Anstiegsrate der Kraft können den Sollwert nur reduzieren, nie erhöhen. Am Ende der Kette steht eine Freigabe, die den Motor bei einem Fehler oder bei fehlender Sensorgültigkeit auf null setzt. Der Schalter am Batteriemanagement trennt den Motorstrom zusätzlich in Hardware und bleibt die letzte Sicherungsebene.

## Entwicklung mit Messdaten

Die Firmware schreibt für jeden Regeltakt die Eingänge und Ausgänge in einen Logstrom. Ein Raspberry Pi zeichnet diesen Strom auf und verwaltet die Dateien. Der Pi liegt nie im Regelpfad und kann den Motor nicht steuern. Fällt er aus, fährt das Rad weiter.

Der Regelkern ist hardwarefrei geschrieben und deterministisch. Gleiche Eingaben ergeben immer die gleiche Ausgabe. Deshalb lässt sich jeder aufgezeichnete Log auf dem Entwicklungsrechner mit demselben Code nachrechnen. Neue Verfahren werden zuerst offline mit realen Fahrdaten geprüft und erst danach auf das Rad gebracht. Tests prüfen unter anderem, dass die Begrenzerkette den Sollwert nie erhöht und dass ungültige Messwerte den Antrieb sperren.

## Wo das Projekt steht

Das Projekt ist eine Entwicklungsplattform und noch kein fertiges Produkt. Der Regelkern mit Kurbelauswertung, Drehmomentfilter, Nullpunktnachführung, Anfahrhilfe und Begrenzerkette läuft. Die Verbindung zum VESC, das Display, der Logger und das Replay auf dem Rechner sind umgesetzt. Der erste fahrbare Modus mit leistungsabhängiger Unterstützung ist in Arbeit. Mit ihm sind bereits etwa 100 Kilometer Testfahrt gefahren worden. Der Aufbau ist allerdings noch ein fliegender Laboraufbau in einer Tupperbox: Auf schlechten Wegen setzt sich die Elektronik regelmäßig zurück. Bis zu einem fest verbauten, alltagstauglichen System sind daher noch mehrere Schritte offen.

Die nächsten Schritte stehen im Konzept. Ein Modus soll ein leichteres Referenzrad modellieren und nur die Mehrlast des Lastenrads ausgleichen. Ein anderer soll die Fahrerleistung auf einem gewünschten Wert halten, ohne wie ein Tempomat zu wirken. Dazu kommen später weitere Sensoren und Funktionen wie ein Schalt-Halt, der beim Gangwechsel die Motorkraft kurz hält, damit der Fahrer ohne Ruck entlasten kann.

Der Quellcode und die Dokumentation liegen auf GitHub. Die Lizenzfrage ist noch offen. Wer Interesse an einer Zusammenarbeit, an Tests oder an einer Diskussion über die Regelung hat, ist willkommen. Auch Hinweise von Fahrern, die selbst mit VESC-Reglern experimentieren, helfen weiter.

## Nächster Schritt: eigene Platine

Das nächste große Arbeitspaket ist die Hardware. Bisher läuft die Schaltung auf einem Entwicklungsboard, und die Verbindungen bestehen aus einzelnen Kabeln. Als Nächstes entsteht ein eigenes Platinenlayout. Darauf sollen der STM32, die Stromversorgung, die Anschlüsse für Sensoren, Display, Motorregler und Raspberry Pi sowie der Abschaltkanal zusammenkommen. Damit wird aus dem Laboraufbau ein fester Teil des Rads.

## Warum das wichtig ist

Pedelec-Antriebe sind heute meist geschlossene Systeme. Das ist für den Hersteller bequem, macht Reparaturen und eigene Anpassungen aber schwer. Dieses Projekt ist ein Gegenentwurf: ein Antrieb aus frei wählbaren Teilen, bei dem die Fahrerleistung die Unterstützung bestimmt. Ein gutes Fahrgefühl muss nicht an geschlossene Technik gebunden sein.
