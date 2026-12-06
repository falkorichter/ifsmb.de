---
layout: page
title: Vorschaubilder beim Teilen
lead: Wie das IfsMB-Logo in die Vorschau kommt, wenn jemand einen Link zu dieser Website in Signal, WhatsApp, Mastodon oder LinkedIn teilt.
linked: [/maschinenlesbar/]
uuid: 5f7c6228-caf9-4763-a7a2-8186ebb151d6
---
<div class="prose" markdown="1">

Wer einen Link teilt, sieht in der Nachricht eine **Vorschau-Karte**: Bild, Titel, kurzer Text. Auf unseren Karten steht oben links das **IfsMB-Logo** – damit man auf einen Blick sieht, woher der Link kommt.

![Das Standard-Vorschaubild: gelbes IfsMB-Logo, „Wir bauen Makespaces. Spontan.“ und ifsmb.de](/assets/images/og-preview.jpg)

So sieht das Standardbild aus. Seiten mit eigenem Foto bekommen dasselbe gelbe IfsMB-Logo oben links ins Foto.

## Warum das Logo im Bild selbst stecken muss {#warum}

Messenger und Netzwerke holen sich nur die **Bilddatei**, die im Kopf der Seite als `og:image` steht. Sie führen kein JavaScript aus und malen nichts darüber – ein Logo per CSS oder Skript würde dort nie ankommen.

```text
  jemand teilt  https://ifsmb.de/news/…
         │
         ▼
  ┌──────────────┐   1. lädt die Seite   ┌──────────────────────────────┐
  │  Signal,     │ ────────────────────▶ │  <meta property="og:image"   │
  │  WhatsApp …  │                       │   content="/assets/images/   │
  │              │ ◀──────────────────── │   og/1a2b3c….jpg">           │
  │              │   2. liest og:image   └──────────────────────────────┘
  │              │
  │              │   3. lädt NUR diese Datei – kein JavaScript, kein CSS
  │              │ ────────────────────▶  🖼️  1200 × 630, Logo schon drin
  └──────────────┘
```

Deshalb gibt es zu jedem Vorschaubild eine eigene Kopie **mit eingebranntem Logo**. Die Fotos auf den Seiten selbst bleiben ohne Logo.

## Welches Bild? {#welches-bild}

Jede Seite nimmt das erste, das sie findet:

```text
  social_media_preview_image   (selbst gewählt, z. B. NN-social.jpg)
          │ fehlt?
          ▼
  image / photo                (Titelbild der Seite, kein SVG)
          │ fehlt?
          ▼
  erstes Galeriebild  →  erstes Foto im Text
          │ fehlt?
          ▼
  /assets/images/og-preview.jpg   (Standardbild, Logo schon drin)
```

## Weg 1: Logo beim Bauen der Website {#beim-bauen}

Für fast alle Seiten passiert das automatisch, **jedes Mal, wenn die Website gebaut wird** (GitHub Actions, `pages.yml`):

```text
  git push / Merge
        │
        ▼
  ┌───────────────┐    ┌────────────────────────────────────────────┐
  │ jekyll build  │ ─▶ │ _scripts/og_bilder.py                      │
  │  → _site/     │    │  für jede Seite in _site/:                 │
  └───────────────┘    │   og:image = /assets/images/news/x/01.jpg  │
                       │        │                                   │
                       │        ▼                                   │
                       │   Logo schon drin? ── ja ──▶ so lassen     │
                       │        │ nein                              │
                       │        ▼                                   │
                       │   zuschneiden auf 1200 × 630               │
                       │   + og-logo.png darüberlegen               │
                       │   → _site/assets/images/og/<hash>.jpg      │
                       │   og:image auf die neue Datei umbiegen     │
                       └────────────────────────────────────────────┘
                                        │
                                        ▼
                               GitHub Pages (statisch)
```

- **Nichts davon wird eingecheckt** – die Bilder entstehen bei jedem Bauen neu, nur in `_site/`. So gibt es keine Merge-Konflikte zwischen Pull Requests.
- Der Dateiname ist ein **Hash aus Foto und Logo**: dasselbe Foto ergibt dieselbe Datei; ändert sich das Logo, bekommen alle Seiten automatisch die neue Version.
- **Keine Serverlast**: GitHub Pages liefert nur fertige Dateien aus. Gerechnet wird einmal pro Veröffentlichung, ein paar Sekunden in CI – nicht, wenn jemand die Seite aufruft oder teilt.
- Lokal mit `jekyll serve` fehlt das Logo. Wer es sehen will: `bundle exec jekyll build && python3 -I _scripts/og_bilder.py`.

## Weg 2: Logo schon beim Hochladen im ➕-Formular {#beim-hochladen}

Wählt man im ➕-Formular bei einem Foto **„Social-Media-Vorschau“**, öffnet sich der Foto-Editor mit einem festen Ausschnitt von 1200 × 630. Beim Speichern zeichnet der **Browser** das Logo gleich mit hinein:

```text
  📷 Foto auswählen
        │
        ▼
  ┌─────────────────────────────── Browser ───────────────────────────────┐
  │  Foto-Editor (photo-editor.js)                                        │
  │   drehen · unkenntlich machen · Ausschnitt 1200 × 630 wählen          │
  │        │                                                              │
  │        ▼                                                              │
  │   <canvas>  ◀── /assets/images/og-logo.png  (transparent, 1200 × 630) │
  │        │                                                              │
  │        ▼                                                              │
  │   NN-social.jpg  (JPEG, ohne Metadaten, Logo schon drin)              │
  └───────────────────────────────────────────────────────────────────────┘
        │  Pull Request
        ▼
  Repository  ──▶  beim Bauen: „Logo schon drin? ja“ ──▶ bleibt, wie es ist
```

Vorteil: Die Vorschau im Formular zeigt schon vor dem Veröffentlichen genau das Bild, das später beim Teilen erscheint. Damit das Logo nicht doppelt eingebrannt wird, vergleicht `og_bilder.py` (`has_logo()`) das Bild an den Stellen, an denen das Logo deckend ist, mit dem Logo selbst.

## Zum Weiterlesen {#weiterlesen}

- [`_scripts/og_bilder.py`](https://github.com/{{ site.repository }}/blob/main/_scripts/og_bilder.py) – brennt das Logo beim Bauen ein
- [`assets/js/photo-editor.js`](https://github.com/{{ site.repository }}/blob/main/assets/js/photo-editor.js) – Foto-Editor im ➕-Formular (Option `overlay`)
- [`_scripts/og_logo.py`](https://github.com/{{ site.repository }}/blob/main/_scripts/og_logo.py) – zeichnet `og-logo.png` neu, wenn sich Name oder Aussehen ändern
- Die Box **„🤖 Maschinenlesbar“** unten auf jeder Seite zeigt die Vorschau-Karte und woher das Bild kommt – mehr dazu unter [Maschinenlesbar]({{ '/maschinenlesbar/' | relative_url }}).

</div>
