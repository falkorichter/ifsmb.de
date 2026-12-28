---
title: "Eckenradius-Schablone für die Oberfräse (August 2024)"
summary: "Opa Andi und Falko haben auf dem Creality CR-6 Max den großen Halter (R85–R160) aus dem „Modular Corner Radius Guide“ von Alexandre Chappel (ALCH) gedruckt – eine Schablone, mit der die Oberfräse runde Ecken ins Holz fräst, für die Werkstatt von 35services."
status: abgeschlossen
personal: true
start: 2024-08-07
period: August 2024
event_tag: oberfraesen-schablone
tags: [creality-cr-6-max, 3d-drucker]
related:
  - 35services-3d
team:
  - opa-andi
  - falko-richter
partners:
  - "35 services e. V."
linked:
  - /equipment/creality-cr-6-max/
  - /news/2024/08/04/erste-drucke-mit-dem-creality-cr-6-max/
links:
  - title: "Modular Corner Radius Guide (ALCH)"
    url: https://www.alch.shop/shop/p/modular-corner-radius-guide
    category: link
  - title: "3D Print Tools Instead of Buying Them (Alexandre Chappel, YouTube)"
    url: https://www.youtube.com/watch?v=68pUUR5Ej60
    category: link
image: /assets/images/projekte/oberfraesen-schablone/02.jpg
social_media_preview_image: /assets/images/projekte/oberfraesen-schablone/02-social.jpg
uuid: cfd0a60c-6471-4a7b-9d76-20e95146bec1
---

**Worum ging es?**

Für die **Oberfräse** in der Werkstatt von [35services e. V.]({{ '/partners/35services/' | relative_url }}) wollten wir eine Schablone, um Ecken von Holzplatten sauber und immer gleich abzurunden. Die Vorlage ist der **[Modular Corner Radius Guide](https://www.alch.shop/shop/p/modular-corner-radius-guide)** von Alexandre Chappel (ALCH; kostenpflichtiges 3D-Modell): ein Grundkörper, der an der Ecke des Werkstücks anliegt, und austauschbare Radius-Einsätze von 5 bis 160 mm in 5-mm-Schritten. Die Fräse fährt mit dem Anlaufring an der Kante entlang – ohne jede Ecke einzeln anzuzeichnen.

Seine 3D-gedruckten Werkzeuge zeigt Alexandre Chappel im Video „3D Print Tools Instead of Buying Them“:

<a class="video-link" href="https://www.youtube.com/watch?v=68pUUR5Ej60" target="_blank" rel="noopener">
  <img src="/assets/images/projekte/oberfraesen-schablone/youtube-68pUUR5Ej60.jpg" alt="Vorschaubild des Videos „3D Print Tools Instead of Buying Them“: Alexandre Chappel hält links ein teures rotes Metall-Winkelmaß („expensive“) und rechts ein 3D-gedrucktes („3D printed“) in die Kamera" loading="lazy">
  <span class="video-play">▶ Video auf YouTube ansehen</span>
</a>

**Was wir gemacht haben:**

[Opa Andi]({{ '/team/opa-andi/' | relative_url }}) und [Falko]({{ '/team/falko-richter/' | relative_url }}) haben am 7. und 8. August 2024 den **„Large Holder“** – den großen Halter für die Radien **R85 bis R160** – auf dem großen [Creality CR-6 Max]({{ '/equipment/creality-cr-6-max/' | relative_url }}) gedruckt: 230 × 230 × 27 mm, fast das ganze Druckbett, in orangem PLA. Gesliced wurde mit PrusaSlicer 2.8.0 und dem Profil für den CR-6 Max von 35services (50 % Infill, Brim, ohne Stützen, Ironing für eine glatte Oberseite). PrusaSlicer schätzte **gut 28 Stunden** Druckzeit und knapp **99 m Filament** – allein das Ironing machte über sieben Stunden davon aus. Damit die Platte nicht zu schwer wird, ist sie in den äußeren Bereichen mit einem offenen Wabenmuster gedruckt; auf der Oberseite steht „corner radius template R85-160“.

Warum ausgerechnet der CR-6 Max? Die **kleinen Größen** passen super auf einen Prusa MK4 – der **große Holder aber nicht** 🙈: Mit 230 × 230 mm ragt er über das Druckbett des MK4 hinaus, und PrusaSlicer meldet „An object outside the print area was detected“. Für den großen Halter braucht es also den Großformatdrucker mit seinen 400 × 400 mm.

**Was daraus geworden ist:**

Eine fertige Eckenradius-Schablone für die Oberfräse – und ein schönes Beispiel dafür, wofür ein Großformatdrucker gut ist: Das Teil passt gerade so aufs Druckbett.

![Die erste Schicht der Schablone auf dem Druckbett des Creality CR-6 Max: Umriss und geschwungene Kante in Orange](/assets/images/projekte/oberfraesen-schablone/01.jpg)
![Blick von oben auf den Creality CR-6 Max: Die orange Schablone mit geschwungener Kante und Führungsnuten wächst auf dem Druckbett](/assets/images/projekte/oberfraesen-schablone/02.jpg)
![Eine Hand neben der Schablone auf dem Druckbett zeigt, wie groß das Teil ist](/assets/images/projekte/oberfraesen-schablone/03.jpg)
![Der Druckkopf über der Schablone mit Wabenmuster in den äußeren Bereichen](/assets/images/projekte/oberfraesen-schablone/04.jpg)
![Seitenansicht: Druckkopf über den erhöhten Führungsleisten der Schablone](/assets/images/projekte/oberfraesen-schablone/05.jpg)
![Nahaufnahme der fertigen Schablone: glatte Innenfläche, Wabenmuster am Rand und zwei Führungsnuten](/assets/images/projekte/oberfraesen-schablone/06.jpg)
![PrusaSlicer-Vorschau des „Large Holder“ (230 × 230 × 27 mm) mit der Aufschrift „corner radius template R85-160“ auf dem Druckbett; links die Aufschlüsselung der Druckzeit nach Linienart, rechts das 35services-Profil für den CR-6 Max und die geschätzte Druckzeit von 1 Tag 4 Stunden 27 Minuten](/assets/images/projekte/oberfraesen-schablone/07.jpg)
![PrusaSlicer mit dem großen Holder (blau) auf dem Druckbett des Prusa MK4: Die beiden Enden ragen über das Bett hinaus (gelb eingekreist), unten rechts die Fehlermeldung „An object outside the print area was detected“](/assets/images/projekte/oberfraesen-schablone/08.jpg)
{: .gallery}
