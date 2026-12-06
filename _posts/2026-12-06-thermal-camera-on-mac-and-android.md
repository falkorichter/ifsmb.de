---
title: "Thermal camera now on the Mac and on Android phones (English)"
date: 2026-12-06 16:01:00 +0100
author: falko-richter
tags: [waermebildkamera, ifsmb-tools]
linked: [/equipment/waermebildkamera/, /news/2026/12/06/waermebildkamera-am-mac-und-android/]
links:
  - title: "falkorichter/hik-e02-open-apps"
    url: https://github.com/falkorichter/hik-e02-open-apps
    category: link
  - title: "F-Droid submission for HIK-Android"
    url: https://gitlab.com/fdroid/fdroiddata/-/merge_requests/60919
    category: link
uuid: f89d651b-b645-48c7-8a6a-d0c7638a3334
---

*Deutsche Fassung: [Wärmebildkamera jetzt auch am Mac und am Android-Handy]({{ '/news/2026/12/06/waermebildkamera-am-mac-und-android/' | relative_url }})*

With our [thermal camera]({{ '/equipment/waermebildkamera/' | relative_url }}), kids can see how hot the nozzle and the bed of a 3D printer get. So that everyone can watch at the same time, the camera is plugged into a laptop over USB – until now that only worked on Windows. Now there are **free apps for the Mac and for Android phones**.

![The thermal camera on a small tripod, connected over USB to a Windows laptop that shows the thermal image of a 3D printer](/assets/images/ausstattung/waermebildkamera/01.jpg)
{: .gallery}

## Why it didn't work on the Mac

Over USB, the camera (a HIKMICRO E02) presents itself as a normal webcam. The Mac does detect it – but only shows a black picture. The reason: the camera sends its images in a different size than it announces. Windows doesn't mind, macOS throws every image away.

## The fix: talking to the camera ourselves

Our apps fetch the images directly over USB and show them exactly as they arrive:

- **Mac:** the program `hikstream` shows the live image in the browser – for example on a projector for the whole group.
- **Android:** the app **HIK-Android** shows the live image on the phone, takes photos and records videos. Both go straight to the gallery. Plug in the camera with a USB-C cable and you're done – no root, no internet.

![The thermal camera in front of a Mac laptop: the browser on the Mac shows the same thermal image as the camera's display](/assets/images/news/waermebildkamera-am-mac-und-android/03.jpg)
![The camera's live thermal image in the browser on the Mac, with the buttons “Toggle smoothing”, “Snapshot” and “Raw stream”](/assets/images/news/waermebildkamera-am-mac-und-android/01.jpg)
![The HIK-Android app with the live thermal image on an Android phone, with the buttons Connect, Snapshot and Record below](/assets/images/news/waermebildkamera-am-mac-und-android/02.jpg)
{: .gallery}

## Working with kids

With a phone, the thermal camera becomes mobile: kids can go looking for warm and cold spots themselves, take photos and videos, and look at them together afterwards – the print bed, their own hands, the radiator, the window. On the Mac, a browser window on the projector is enough for everyone to watch.

The camera sends a picture of its own screen: the temperatures (center, maximum, minimum) appear as numbers in the image.

## Try it yourself

Everything is **open source** (Apache-2.0) and available with instructions in the repository [falkorichter/hik-e02-open-apps](https://github.com/falkorichter/hik-e02-open-apps). The Android app can already be downloaded as an APK from [Releases](https://github.com/falkorichter/hik-e02-open-apps/releases/latest).

**Coming soon to F-Droid:** we have submitted HIK-Android to [F-Droid](https://f-droid.org/), a free app store for open-source apps only. You can follow its progress in the [F-Droid submission](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/60919). Once F-Droid's volunteers have reviewed the app, it can be installed from there with one tap and gets updates automatically.

On the Mac, `hikstream` is started from the terminal; a proper Mac camera for QuickTime and video calls has been started but isn't finished yet.

**[Go to the repository →](https://github.com/falkorichter/hik-e02-open-apps)**
