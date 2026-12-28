---
title: "Wärmebildkamera jetzt auch am Mac und am Android-Handy"
date: 2026-12-06 16:00:00 +0100
author: falko-richter
tags: [waermebildkamera, ifsmb-tools]
linked: [/equipment/waermebildkamera/, /news/2026/12/06/thermal-camera-on-mac-and-android/]
links:
  - title: "falkorichter/hik-e02-open-apps"
    url: https://github.com/falkorichter/hik-e02-open-apps
    category: link
  - title: "F-Droid: Wartezeit bis März 2027"
    url: https://github.com/falkorichter/hik-e02-open-apps/issues/1
    category: link
uuid: 7b27e070-b68c-4276-9551-7f444a5a2bc2
---

*English version: [Thermal camera now on the Mac and on Android phones]({{ '/news/2026/12/06/thermal-camera-on-mac-and-android/' | relative_url }})*

Mit unserer [Wärmebildkamera]({{ '/equipment/waermebildkamera/' | relative_url }}) sehen Kinder, wie heiß Düse und Druckbett eines 3D-Druckers werden. Damit alle gleichzeitig zuschauen können, hängt die Kamera per USB an einem Laptop – bisher ging das nur mit Windows. Jetzt gibt es **freie Programme für den Mac, für Android-Handys und fürs iPad**.

**Direkt zu:** [Mac](#mac) · [Android-Handy](#android) · [iPad](#ipad)

![Die Wärmebildkamera auf einem kleinen Stativ, per USB an einem Windows-Laptop, der das Wärmebild eines 3D-Druckers zeigt](/assets/images/ausstattung/waermebildkamera/01.jpg)
{: .gallery}

## Warum es am Mac nicht ging

Die Kamera (eine HIKMICRO E02) meldet sich am USB-Kabel wie eine ganz normale Webcam. Der Mac erkennt sie auch – zeigt aber nur ein schwarzes Bild. Der Grund: Die Kamera schickt ihre Bilder in einer anderen Größe, als sie vorher ankündigt. Windows sieht darüber hinweg, macOS verwirft jedes Bild.

## Die Lösung: selbst mit der Kamera sprechen
{: #loesung}

Unsere Programme holen die Bilder direkt über USB ab und zeigen sie so, wie sie ankommen.

### Mac
{: #mac}

Das Programm `hikstream` zeigt das Live-Bild im Browser – zum Beispiel über den Beamer für die ganze Gruppe. Es wird im Terminal gestartet ([Anleitung](https://github.com/falkorichter/hik-e02-open-apps#quick-start)).

![Die Wärmebildkamera vor einem Mac-Laptop: Im Browser auf dem Mac erscheint dasselbe Wärmebild wie auf dem Display der Kamera](/assets/images/news/waermebildkamera-am-mac-und-android/03.jpg)
![Das Live-Wärmebild der Kamera im Browser auf dem Mac, mit den Knöpfen „Toggle smoothing“, „Snapshot“ und „Raw stream“](/assets/images/news/waermebildkamera-am-mac-und-android/01.jpg)
{: .gallery}

### Android-Handy
{: #android}

Die App **HIK-Android** zeigt das Live-Bild auf dem Handy, macht Fotos und nimmt Videos auf. Beides landet direkt in der Galerie. Kamera per USB-C-Kabel anstecken, fertig – ohne Root und ohne Internet. Die App gibt es als APK zum Herunterladen unter **[Releases](https://github.com/falkorichter/hik-e02-open-apps/releases/latest)**; bei F-Droid frühestens ab März 2027 ([mehr dazu](#fdroid)).

![Die App HIK-Android mit dem Live-Wärmebild auf einem Android-Handy, darunter die Knöpfe Connect, Snapshot und Record](/assets/images/news/waermebildkamera-am-mac-und-android/02.jpg)
![Die App HIK-Android während einer Videoaufnahme: In der Statuszeile steht „● REC“, der Knopf rechts heißt jetzt Stop](/assets/images/news/waermebildkamera-am-mac-und-android/06.jpg)
{: .gallery}

### iPad
{: #ipad}

Die App **HIK-iPad** zeigt das Live-Bild auf einem iPad mit USB-C, lässt sich drehen, macht Fotos und nimmt Videos auf – beides landet in der Fotos-App. Das iPad kann die Bilder der Kamera zwar lesen, legt aber die kleinen Bildblöcke in der falschen Reihenfolge ab – die App sortiert sie zurück. Die App gibt es noch nicht im App Store; wer einen Mac hat, kann sie mit Xcode selbst aufs iPad bringen ([Anleitung](https://github.com/falkorichter/hik-e02-open-apps/tree/main/ipad)).

![Ein iPad mit der App HIK-iPad neben der Wärmebildkamera: Auf dem iPad erscheint dasselbe Wärmebild wie auf dem Display der Kamera](/assets/images/news/waermebildkamera-am-mac-und-android/05.jpg)
![Die App HIK-iPad mit dem Live-Wärmebild der Kamera auf einem iPad, oben die Knöpfe der App, unten eine Statuszeile mit 27 Bildern pro Sekunde](/assets/images/news/waermebildkamera-am-mac-und-android/04.jpg)
{: .gallery}

## Für die Arbeit mit Kindern

Mit dem Handy wird die Wärmebildkamera mobil: Die Kinder können selbst auf die Suche nach warmen und kalten Stellen gehen, Fotos und Videos machen und sie danach gemeinsam anschauen – das Druckbett, die eigenen Hände, die Heizung, das Fenster. Am Mac reicht ein Browserfenster am Beamer, damit alle zusehen.

Die Kamera schickt dabei ein Bild ihres eigenen Bildschirms: Die Temperaturen (Mitte, Maximum, Minimum) stehen als Zahlen im Bild.

## Selbst ausprobieren

Alles ist **Open Source** (Apache-2.0) und liegt mit Anleitung im Repository [falkorichter/hik-e02-open-apps](https://github.com/falkorichter/hik-e02-open-apps). Die Android-App gibt es schon jetzt zum Herunterladen als APK unter [Releases](https://github.com/falkorichter/hik-e02-open-apps/releases/latest).

{: #fdroid}
**F-Droid frühestens ab März 2027:** Wir haben HIK-Android bei [F-Droid](https://f-droid.org/) eingereicht, einem freien App-Store nur für Open-Source-Apps. F-Droid nimmt aber nur Apps auf, die schon länger als drei Monate gepflegt werden ([Antrag](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/60919)). Das Projekt ist vom 6. Dezember 2026 – also können wir die App frühestens am **7. März 2027** erneut einreichen ([Issue #1](https://github.com/falkorichter/hik-e02-open-apps/issues/1)). <strong class="fdroid-countdown-de" hidden></strong> Nach der Prüfung lässt sie sich dort mit einem Fingertipp installieren und bekommt Updates automatisch. Bis dahin gibt es die APK wie oben beschrieben bei GitHub.

<script>
(function () {
  var el = document.querySelector(".fdroid-countdown-de");
  if (!el) return;
  var ziel = new Date(2027, 2, 7);  // 7. März 2027, Ortszeit
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var tage = Math.round((ziel - heute) / 86400000);
  el.textContent = tage > 1 ? "Noch " + tage + " Tage." : tage === 1 ? 'Noch 1 Tag.' : 'Die Wartezeit ist vorbei – die App kann jetzt erneut eingereicht werden.';
  el.hidden = false;
})();
</script>

Am Mac wird `hikstream` im Terminal gestartet; eine richtige Mac-Kamera für QuickTime und Videokonferenzen ist angefangen, aber noch nicht fertig.

**[Zum Repository →](https://github.com/falkorichter/hik-e02-open-apps)**
