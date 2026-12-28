---
title: "Läuft jetzt auch auf Android"
date: 2026-11-26 12:00:00 +0100
author: falko-richter
personal: true
tags: [stickfigures]
linked: [/projects/stickfigures/]
uuid: ad13edfc-d603-4ba0-ba60-8c2512a8825c
---

Ein erster Prototyp bringt die Erkennung auf ein Pixel-Handy. Die Kamera-Bilder gehen dort an MediaPipe, das auf der Grafikeinheit des Handys rechnet. Das Handy spielt dabei einfach den Raspberry Pi: dieselben Adressen, dasselbe Datenformat und **dieselbe Weboberfläche**, ohne eine Zeile Änderung an der Hüft-Auswertung. Im Emulator läuft die ganze Kette; der Test auf dem echten Pixel 10 Pro mit einem echten Menschen vor der Kamera kommt als Nächstes.

![Die Stickfigures-App im Android-Emulator: oben die Anzeigen „camera“ und „AI on (MediaPipe CPU)“, darunter das Kamerabild einer gepixelten Testszene, unten die Hüftwerte mit „no person“](/assets/images/projekte/stickfigures/01.jpg)
{: .gallery}
