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
  - title: "F-Droid: waiting until March 2027"
    url: https://github.com/falkorichter/hik-e02-open-apps/issues/1
    category: link
uuid: f89d651b-b645-48c7-8a6a-d0c7638a3334
---

*Deutsche Fassung: [Wärmebildkamera jetzt auch am Mac und am Android-Handy]({{ '/news/2026/12/06/waermebildkamera-am-mac-und-android/' | relative_url }})*

With our [thermal camera]({{ '/equipment/waermebildkamera/' | relative_url }}), kids can see how hot the nozzle and the bed of a 3D printer get. So that everyone can watch at the same time, the camera is plugged into a laptop over USB – until now that only worked on Windows. Now there are **free apps for the Mac, for Android phones and for the iPad**.

**Jump to:** [Mac](#mac) · [Android phone](#android) · [iPad](#ipad)

![The thermal camera on a small tripod, connected over USB to a Windows laptop that shows the thermal image of a 3D printer](/assets/images/ausstattung/waermebildkamera/01.jpg)
{: .gallery}

## Why it didn't work on the Mac

Over USB, the camera (a HIKMICRO E02) presents itself as a normal webcam. The Mac does detect it – but only shows a black picture. The reason: the camera sends its images in a different size than it announces. Windows doesn't mind, macOS throws every image away.

## The fix: talking to the camera ourselves
{: #fix}

Our apps fetch the images directly over USB and show them exactly as they arrive.

### Mac
{: #mac}

The program `hikstream` shows the live image in the browser – for example on a projector for the whole group. It is started from the terminal ([instructions](https://github.com/falkorichter/hik-e02-open-apps#quick-start)).

![The thermal camera in front of a Mac laptop: the browser on the Mac shows the same thermal image as the camera's display](/assets/images/news/waermebildkamera-am-mac-und-android/03.jpg)
![The camera's live thermal image in the browser on the Mac, with the buttons “Toggle smoothing”, “Snapshot” and “Raw stream”](/assets/images/news/waermebildkamera-am-mac-und-android/01.jpg)
{: .gallery}

### Android phone
{: #android}

The app **HIK-Android** shows the live image on the phone, takes photos and records videos. Both go straight to the gallery. Plug in the camera with a USB-C cable and you're done – no root, no internet. Download the APK from **[Releases](https://github.com/falkorichter/hik-e02-open-apps/releases/latest)**; on F-Droid from March 2027 at the earliest ([more](#fdroid)).

![The HIK-Android app with the live thermal image on an Android phone, with the buttons Connect, Snapshot and Record below](/assets/images/news/waermebildkamera-am-mac-und-android/02.jpg)
![The HIK-Android app while recording a video: the status line shows “● REC” and the right button now says Stop](/assets/images/news/waermebildkamera-am-mac-und-android/06.jpg)
{: .gallery}

### iPad
{: #ipad}

The app **HIK-iPad** shows the live image on an iPad with USB-C, can rotate it, takes photos and records videos – both go to the Photos app. The iPad does decode the camera's images, but stores their small blocks in the wrong order – the app sorts them back. The app isn't in the App Store yet; with a Mac you can install it yourself using Xcode ([instructions](https://github.com/falkorichter/hik-e02-open-apps/tree/main/ipad)).

![An iPad running HIK-iPad next to the thermal camera: the iPad shows the same thermal image as the camera's display](/assets/images/news/waermebildkamera-am-mac-und-android/05.jpg)
![The HIK-iPad app with the camera's live thermal image on an iPad, the app's buttons at the top and a status line showing 27 frames per second at the bottom](/assets/images/news/waermebildkamera-am-mac-und-android/04.jpg)
{: .gallery}

## Working with kids

With a phone, the thermal camera becomes mobile: kids can go looking for warm and cold spots themselves, take photos and videos, and look at them together afterwards – the print bed, their own hands, the radiator, the window. On the Mac, a browser window on the projector is enough for everyone to watch.

The camera sends a picture of its own screen: the temperatures (center, maximum, minimum) appear as numbers in the image.

## Try it yourself

Everything is **open source** (Apache-2.0) and available with instructions in the repository [falkorichter/hik-e02-open-apps](https://github.com/falkorichter/hik-e02-open-apps). The Android app can already be downloaded as an APK from [Releases](https://github.com/falkorichter/hik-e02-open-apps/releases/latest).

{: #fdroid}
**F-Droid: March 2027 at the earliest.** We submitted HIK-Android to [F-Droid](https://f-droid.org/), a free app store for open-source apps only. However, F-Droid only accepts apps that have been maintained for more than three months ([submission](https://gitlab.com/fdroid/fdroiddata/-/merge_requests/60919)). The project started on 6 December 2026, so we can resubmit the app on **7 March 2027** at the earliest ([issue #1](https://github.com/falkorichter/hik-e02-open-apps/issues/1)). <strong class="fdroid-countdown-en" hidden></strong> After review, it can be installed from there with one tap and gets updates automatically. Until then, the APK is available on GitHub as described above.

<script>
(function () {
  var el = document.querySelector(".fdroid-countdown-en");
  if (!el) return;
  var ziel = new Date(2027, 2, 7);  // 7. März 2027, Ortszeit
  var heute = new Date(); heute.setHours(0, 0, 0, 0);
  var tage = Math.round((ziel - heute) / 86400000);
  el.textContent = tage > 1 ? tage + " days to go." : tage === 1 ? '1 day to go.' : 'The waiting period is over – the app can now be resubmitted.';
  el.hidden = false;
})();
</script>

On the Mac, `hikstream` is started from the terminal; a proper Mac camera for QuickTime and video calls has been started but isn't finished yet.

**[Go to the repository →](https://github.com/falkorichter/hik-e02-open-apps)**
