---
title: "Vertraulicher Bericht: Verschlüsselte Inhalte & Anhänge -> geheim123 "
date: 2026-11-25 10:00:00 +0100
author: falko-richter
tags: [35services, experiment]
linked: [/news/2026/12/22/claywoven-com-angefragt/]
social_media_preview_image: /assets/images/news/vertraulicher-bericht/01-social.jpg
uuid: 9b2d8e41-47fa-4e9b-a312-32b04781df59
encrypted: true
search: false # Verschlüsselter Inhalt nicht im öffentlichen Suchindex
---

**UPDATE 28.12.2026: Eine Seite kann jetzt beides – öffentlich und verschlüsselt.** Diesen Absatz können alle lesen, der Teil darunter öffnet sich nur mit dem Passwort. Bei dieser Demo steht es zum Ausprobieren im Titel: `geheim123`.

## Öffentlich und verschlüsselt auf einer Seite
{: #gemischte-inhalte}

Bisher war bei einer verschlüsselten Seite der ganze Text geheim. Jetzt steht oben ein **öffentlicher Teil** und darunter ein **verschlüsselter Teil**. Praktisch, wenn alle wissen dürfen, worum es geht, aber nicht alles für alle bestimmt ist – so wie beim Beitrag [claywoven.com angefragt](/news/2026/12/22/claywoven-com-angefragt/).

Im ➕/✏️-Formular gibt es dafür zwei Editoren:

- **🌍 Öffentlicher Text:** können alle lesen.
- **🔒 Verschlüsselter Text:** wird schon im Browser verschlüsselt. Passwort und Dateien gehören hier direkt dazu.

Bei jedem Foto und jeder Datei lässt sich wählen, ob sie öffentlich oder verschlüsselt hochgeladen wird.

Nach dem Entsperren umgibt ein gestrichelter Rahmen den verschlüsselten Teil. So ist klar zu sehen, wo er anfängt und wo er aufhört:

![Entsperrter Beitrag: Der öffentliche Text steht oben auf normalem Hintergrund, der verschlüsselte Teil darunter in einem gestrichelten, hellgelben Rahmen](/assets/images/news/vertraulicher-bericht/01.jpg)
{: .gallery .gallery-small}

### Mit einem Link direkt entsperren

Ein Link kann das Passwort schon enthalten. Wer ihn öffnet, muss nichts eintippen und sieht den verschlüsselten Teil weiter unten sofort. Zum Ausprobieren: **[Diesen Beitrag per Link entsperren](/news/2026/11/25/vertraulicher-bericht/#a=Z2VoZWltMTIz)**

Das Passwort steckt hinter `#a=` und ist dort nur umgeschrieben, nicht verschlüsselt. Wer so einen Link hat, kann also alles lesen. Bei dieser Demo ist das egal, bei echten Geheimnissen sollte man ihn nur gezielt weitergeben.

### So sieht das in der Datei aus

Die Seite ist eine ganz normale Markdown-Datei auf GitHub, die sich alle ansehen können: **[Markdown-Datei dieses Beitrags auf GitHub ansehen](https://github.com/falkorichter/ifsmb.de/blob/main/_posts/2026-11-25-vertraulicher-bericht.md?plain=1)**

Oben steht dieser Text im Klartext. Darunter kommt ein Block, der mit `<script …>` beginnt und mit `</script>` endet. Unter `data` steht dort der geheime Text, ohne Passwort nur Buchstabensalat.

**Was trotzdem alle sehen:** Titel, Datum und Stichworte, und dass es einen verschlüsselten Teil gibt. In diesem älteren Beitrag sind auch die Dateinamen der Anhänge lesbar. Bei neuen Dateien steckt der Name mit in der Verschlüsselung; nur durchnummerierte Fotos wie `01.jpg` behalten ihren.

<script type="application/json" class="encrypted-data">
{
  "v": 1,
  "kdf": {
    "salt": "G79RAvB6rSuba/8u3EBPuw==",
    "iterations": 600000
  },
  "iv": "CJRfV6tejojs3bg1",
  "data": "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",
  "attachments": [
    {
      "name": "/assets/attachments/vertraulicher-bericht/protokoll.txt",
      "blob": "/assets/attachments/vertraulicher-bericht/protokoll.txt.blob",
      "mime": "text/plain"
    },
    {
      "name": "/assets/attachments/vertraulicher-bericht/zugangslink-fenster.jpg",
      "blob": "/assets/attachments/vertraulicher-bericht/zugangslink-fenster.jpg.blob",
      "mime": "image/jpeg"
    },
    {
      "name": "/assets/attachments/vertraulicher-bericht/zugangslink-haekchen.jpg",
      "blob": "/assets/attachments/vertraulicher-bericht/zugangslink-haekchen.jpg.blob",
      "mime": "image/jpeg"
    }
  ]
}
</script>
