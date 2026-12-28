---
title: "The Ornament-Macher: turn any graphic into a hanging ornament (English)"
date: 2026-12-01 18:01:00 +0100
author: falko-richter
tags: [ornament-macher, u1, mehrfarbdruck, rosalind-franklin-gym, ifsmb-tools]
linked: [/news/2026/12/01/ornament-macher/, /ornament-macher/, /equipment/snapmaker-u1-falko/, /projects/3d-druck-ag-rosalind-franklin-gymnasium/, /equipment/drucker-rosalind-franklin-gymnasium/]
links:
  - title: "falkorichter/2d (still private)"
    url: https://github.com/falkorichter/2d
    category: link
social_media_preview_image: /assets/images/news/ornament-macher/01-social.jpg
uuid: 194fe642-4366-4497-a864-3d453ce70c21
---

*Deutsche Fassung: [Der Ornament-Macher: Anhänger aus jeder Grafik]({{ '/news/2026/12/01/ornament-macher/' | relative_url }})*

Just in time for Christmas, there is a new tool on our site: the **[Ornament-Macher]({{ '/ornament-macher/' | relative_url }})** (“ornament maker”). It turns an SVG graphic into a two-colour ornament for your 3D printer, right in the browser, with nothing to install. The tool’s own interface is in German for now.

![The Ornament-Macher with the sample Christmas tree: green body, red connectors between the star, hanging loop, baubles and trunk](/assets/images/news/ornament-macher/01.jpg)
{: .gallery}

## The problem: loose islands

Cut out a logo or a drawing as an ornament, like a paper silhouette, and you soon notice that the picture falls apart into many **islands**. The star floats above the tree, the baubles sit inside holes, letters stand on their own. Once printed, all these pieces lie loose on the table.

## The solution: connectors in a second colour

The Ornament-Macher finds all the islands and suggests the **shortest connections** that hold everything together (a *minimum spanning tree*). The connectors are a separate part in a second colour:

- **half as tall** as the body and flush at the bottom, so the ornament prints flat and without supports,
- reaching **1.5 mm into the body** at both ends, so the colours bond along more than just a thin edge,
- the graphic itself stays **unchanged**: nothing is cut into it, the slicer takes care of the rest.

You can move, delete or redraw every connector and adjust its width and height. The result is a **3MF file with two parts**: the body on filament 1, the connectors on filament 2. If you only have one colour, assign both parts to the same filament in the slicer.

## What we learned about 3MF

- A 3MF file is a **ZIP archive** full of XML files, just like a Word document. The geometry is in `3D/3dmodel.model`, but the colours are not.
- Snapmaker Orca and Bambu Studio store which part gets which filament in a file of their own, `Metadata/model_settings.config`. For other programs we also save the colours as standard “base materials”.
- An **incomplete** `project_settings.config` (containing only the filament colours) makes **Snapmaker Orca 2.4.1 crash**. So we leave it out entirely.
- Always save colours as **separate parts**: separate parts quickly become a single-colour print in the slicer, but a part that has been merged will never be multicolour again.

## Where it came from and where it is going

It all started with a Christmas ornament featuring a sports club’s logo. We print on [Falko’s Snapmaker U1]({{ '/equipment/snapmaker-u1-falko/' | relative_url }}), which has a tool changer, and the 3MF file has been tested for it with Snapmaker Orca 2.4.1.

We have also made tags for the [3D printing club at the Rosalind-Franklin-Gymnasium]({{ '/projects/3d-druck-ag-rosalind-franklin-gymnasium/' | relative_url }}), a secondary school in Berlin: round key rings with a rim, a logo and the school’s name set flush into the back, made in Bambu Studio for the [school’s printers]({{ '/equipment/drucker-rosalind-franklin-gymnasium/' | relative_url }}) (A1 mini and P2S with AMS). With the Ornament-Macher, anyone can now turn their own drawing into an ornament like that.

The files, the scripts (including a Python version of the generator) and a detailed explanation of what a 3MF file looks like inside are in the repository [falkorichter/2d](https://github.com/falkorichter/2d), which is **still private**.

**[Open the Ornament-Macher →]({{ '/ornament-macher/' | relative_url }})**
