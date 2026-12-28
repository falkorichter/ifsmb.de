---
title: "Modellbau-Fundgrube: Tools, Websites und Mods"
summary: Falko sammelt nützliche Werkzeuge, Websites und Umbauten rund um RC-Modellbau und FPV – zum Start drei verwandte Apps, die billige WLAN-Sticks zu FPV-Empfängern machen.
status: aktuell
personal: true
start: 2026-12-28
period: seit Dezember 2026
event_tag: modellbau-fundgrube
tags: [rc-modellbau]
team: [falko-richter]
related: [3dsets-mogster-bauen, mini-250gr-nurflugler, rc-tractor-professorboots, modellbau-ag]
linked: [/news/2026/10/03/mogster-fpv-auf-dem-spielplatz/, /equipment/fpv-quadrocopter/, /project/ideas/]
social_media_preview_image: /assets/images/og-preview.jpg
uuid: df706788-8215-4e12-bc48-f4137c6be863
---

Hier sammelt [Falko]({{ '/team/falko-richter/' | relative_url }}) Tools, Websites und Mods rund um RC-Modellbau und FPV. Die Liste fängt klein an und wächst. Modelle zum **Nachbauen** stehen bei den [Projekt-Ideen]({{ '/project/ideas/' | relative_url }}); hier geht es um Technik und Werkzeug drumherum. Alles zum 3D-Drucker steht in der [3D-Druck-Tools-Fundgrube]({{ '/projects/3d-druck-fundgrube/' | relative_url }}).

*Stand: 28.12.2026. Die externen Tools sind gesammelt, aber noch nicht von uns getestet.*

## FPV und Funk
{: #fpv}

### WLAN-Stick als FPV-Empfänger
{: #wlan-stick}

Ein günstiger USB-WLAN-Stick, ein Handy oder Laptop und eine freie App: Damit lässt sich **FPV-Video auf 5,8 GHz** ansehen, ohne Brille und ohne eigenen Empfänger. Gelötet wird nichts, die App liest die rohen Funkdaten des Sticks aus. Dafür gibt es drei Projekte, die eng zusammenhängen:

| App | Läuft auf | Empfängt | Stärke |
|---|---|---|---|
| **[kepyur](https://github.com/gilankpam/kepyur)** | Android, Meta Quest 3, Browser (Chrome, Edge) | analog | das Original, im Browser ganz ohne Installation |
| **[fpvDROID](https://github.com/Auburn/fpvDROID)** | Android; früh: Windows, macOS, Linux | analog, HDZero | fürs Handy: Spektrum-Anzeige, Aufnahme, Brillen-Modus |
| **[PlayRX](https://github.com/scerstt/PlayRX)** | Windows, macOS (Apple-Chip), Linux | analog, HDZero | bis zu acht Kameras gleichzeitig, OBS und FPV Trackside |

**Gemeinsam für alle drei:**

- **Stick:** Es muss der Chip **RTL8812BU** sein. Der TP-Link Archer T4U **v3** steht bei allen dreien auf der Liste. Der ähnlich klingende RTL8812**A**U (T4U v1 und v2) geht bei PlayRX ausdrücklich nicht
- **USB 3** auf der ganzen Strecke. Am Handy braucht es dafür einen USB-3-OTG-Adapter
- **Windows:** Der Stick bekommt einen anderen Treiber und ist dann keine WLAN-Karte mehr, bis man das zurückstellt
- **DJI-Video** zeigt keine der Apps, fpvDROID erkennt nur, dass ein DJI-Signal da ist

### Wie die Projekte zusammenhängen
{: #beziehungen}

```
wifi-sdr + devourer    Funkdaten aus dem Stick
        │
        ▼
     kepyur            das Original
      │    │
 Fork │    │ Basis
      ▼    ▼
fpvDROID ◄──► PlayRX   tauschen Code aus
```

- **[wifi-sdr](https://github.com/snokvist/wifi-sdr)** und **[devourer](https://github.com/OpenIPC/devourer)** (von OpenIPC) sind das Fundament: Sie machen aus dem WLAN-Chip ein Software-Funkgerät
- **kepyur** baut darauf die erste App
- **fpvDROID** ist ein **Fork** von kepyur, mit besserem Bild bei schwachem Signal und weniger Verzögerung
- **PlayRX** nutzt kepyur als **Basis** für Funk und Bild
- **Es geht auch zurück:** PlayRX hat den HDZero-Decoder und einen Analog-Decoder von fpvDROID, kepyur hat ebenfalls den Analog-Decoder von fpvDROID übernommen, und dessen Bildverarbeitung stammt wiederum aus PlayRX

Möglich ist das, weil alle drei unter derselben freien Lizenz stehen (GPL-2.0).

### Fertiger USB-Empfänger fürs Handy
{: #usb-empfaenger}

Wer nicht basteln will, nimmt einen fertigen Empfänger für **analoges Video auf 5,8 GHz**: per USB-Kabel ans Android-Handy, dort meldet er sich wie eine Webcam (**UVC**). Das Handy muss USB-OTG und UVC unterstützen.

- **[EWRF 5.8G OTG Receiver](https://de.aliexpress.com/item/1005010645563255.html)** (AliExpress) – eine Antenne, **78,39 €** am 28.12.2026. Auf der Artikelseite gibt es auch Kamera und Sender zur Auswahl, also auf die Variante „OTG Receiver“ achten; sie war an dem Tag ausgegraut
- Falko hat ein ähnliches Gerät, sogar mit **Diversity**: zwei Antennen, die sich gegenseitig aushelfen

![Beispiel für einen fertigen Empfänger: EWRF 5.8G OTG Receiver mit Antenne und zwei USB-Kabeln für 78,39 € (Screenshot von AliExpress vom 28.12.2026, Produktfoto © Anbieter)](/assets/images/projekte/modellbau-fundgrube/01.jpg)
{: .gallery}

**Früher war das viel billiger:** Der vergleichbare [Eachine ROTG01](https://www.eachine.com/Eachine-ROTG01-UVC-OTG-5.8G-150CH-Full-Channel-FPV-Receiver-For-Android-Mobile-Phone-Smartphone-p-843.html) stand um 2019 für rund 30 US-Dollar im Shop. Falko vermutet den **Krieg in der Ukraine** als Grund. Belegt ist, dass FPV-Bauteile für das Hobby deshalb schon 2023 [knapp wurden](https://www.digitalcameraworld.com/news/kamikaze-drones-in-the-ukraine-conflict-are-causing-an-fpv-component-shortage); ob das auch den Preis genau dieser Empfänger erklärt, wissen wir nicht. Umso interessanter ist der [WLAN-Stick](#wlan-stick) als Alternative.

### Wofür wir das brauchen könnten
{: #einsatz}

Der [Mogster fährt schon mit analoger 5,8-GHz-Kamera]({{ '/news/2026/10/03/mogster-fpv-auf-dem-spielplatz/' | relative_url }}). Mit so einem Stick oder Empfänger könnten alle am Handy oder Laptop mitschauen, nicht nur die Person mit der Brille. Auch für den [FPV-Quadrocopter]({{ '/equipment/fpv-quadrocopter/' | relative_url }}) wäre das interessant.

## Elektronik und Fernsteuerung
{: #elektronik}

- **Universal Xbox RC Receiver** von 4x3D – steuert RC-Modelle mit einem Xbox-Controller über Bluetooth: 20 Kanäle für normale Servos und Fahrtregler, Einstellungen im Browser über das eigene WLAN (z. B. Mischer für Kettenfahrzeuge, Blinklichter), Reichweite etwa 50–100 m; fertig für 120 € ([Shop](https://4x3dmodels.eu/products/4x3d-universal-xbox-reciever), [Handbuch und Firmware](https://drive.google.com/drive/folders/1S25DHv59ha_jf08Sxdga3CQxl3by5seX))
  - Achtung: Reißt die Verbindung ab, kann das Modell bis zu 3 Sekunden weiterfahren. Laut Hersteller nur für Crawler und Baufahrzeuge in Schrittgeschwindigkeit – nicht für Flugzeuge, Boote oder schnelle Autos. Nicht wasserdicht.

![Vorschau: Universal Xbox RC Receiver mit Antenne (Screenshot von 4x3dmodels.eu, © 4x3D Model Vehicles)](/assets/images/projekte/modellbau-fundgrube/02.jpg)
{: .gallery .gallery-small}
