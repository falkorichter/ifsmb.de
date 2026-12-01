#!/usr/bin/env python3
"""Bakes the site logo into every social media preview image (issue #345) – runs after `jekyll build`.

Messengers and networks (Signal, WhatsApp, Mastodon, LinkedIn …) only fetch the file named in
<meta property="og:image"> / <meta name="twitter:image"> and never draw anything onto it, so the logo has to be in
the image itself. For each page in _site/:

  - takes the image from og:image (only local files; external URLs stay as they are),
  - crops it to 1200 × 630 around the centre (like the -social.jpg files), PNG transparency on white,
  - lays assets/images/og-logo.png on top (made by _scripts/og_logo.py),
  - writes _site/assets/images/og/<hash>.jpg (hash of image + logo: same image → one file, new logo → new files),
  - points og:image, twitter:image and the preview card in "🤖 Maschinenlesbar" to it.

The photos on the pages themselves stay without logo. Skipped: /assets/images/og-*.* (the default preview already
contains the logo). Without this step (e.g. `jekyll serve`) the pages keep the image without logo.

    python3 -I _scripts/og_bilder.py [_site]
"""
import hashlib
import html
import os
import re
import sys

from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, "_site")
LOGO = os.path.join(ROOT, "assets", "images", "og-logo.png")
W, H = 1200, 630
OUT_URL = "/assets/images/og/"

META_RE = re.compile(r'(<meta (?:property="og:image"|name="twitter:image")\s+content=")([^"]+)(")')
CARD_IMG_RE = re.compile(r'(<img class="neu-social-bild" src=")([^"]+)(")')
CARD_LINK_RE = re.compile(r'(<a href=")([^"]+)("><code>)([^<]+)(</code></a>)')
SKIP_RE = re.compile(r"^/assets/images/og-[^/]+$")


def local_path(url):
    """Path of an og:image URL inside _site (None: external, skipped or missing)."""
    path = re.sub(r"^https?://[^/]+", "", html.unescape(url)).split("?")[0].split("#")[0]
    if not path.startswith("/") or SKIP_RE.match(path) or path.startswith(OUT_URL):
        return None, path
    f = os.path.join(SITE, path.lstrip("/"))
    return (f if os.path.isfile(f) else None), path


def bake(src, logo, logo_hash, done):
    with open(src, "rb") as fh:
        key = hashlib.sha1(fh.read() + logo_hash).hexdigest()[:16]
    name = key + ".jpg"
    dst = os.path.join(SITE, OUT_URL.lstrip("/"), name)
    if name not in done and not os.path.exists(dst):
        im = Image.open(src)
        im.seek(0)  # animated GIF/WebP: first frame
        im = ImageOps.exif_transpose(im)
        if im.mode in ("RGBA", "LA", "P"):
            im = im.convert("RGBA")
            bg = Image.new("RGBA", im.size, "white")
            im = Image.alpha_composite(bg, im)
        im = ImageOps.fit(im.convert("RGB"), (W, H), Image.LANCZOS, centering=(0.5, 0.4))  # a bit above centre: faces in portraits
        im = Image.alpha_composite(im.convert("RGBA"), logo).convert("RGB")
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        im.save(dst, "JPEG", quality=84, optimize=True, progressive=True)  # no EXIF/GPS: new image without metadata
    done.add(name)
    return OUT_URL + name


def main():
    logo = Image.open(LOGO).convert("RGBA")
    if logo.size != (W, H):
        sys.exit(f"{LOGO}: muss {W}×{H} groß sein (python3 -I _scripts/og_logo.py)")
    with open(LOGO, "rb") as fh:
        logo_hash = fh.read()
    done, pages, skipped = set(), 0, set()
    for dirpath, _, files in os.walk(SITE):
        for fn in files:
            if not fn.endswith(".html"):
                continue
            p = os.path.join(dirpath, fn)
            with open(p, encoding="utf-8") as fh:
                text = fh.read()
            m = META_RE.search(text)
            if not m:
                continue
            old_abs = m.group(2)
            src, path = local_path(old_abs)
            if not src:
                if path.startswith("/") and not SKIP_RE.match(path) and not path.startswith(OUT_URL):
                    skipped.add(path)
                continue
            new_path = bake(src, logo, logo_hash, done)
            host = re.match(r"^(https?://[^/]+)?", old_abs).group(0)  # keep the site URL of the meta tag
            new_abs = host + new_path
            text = META_RE.sub(lambda mm: mm.group(1) + new_abs + mm.group(3) if mm.group(2) == old_abs else mm.group(0), text)
            text = CARD_IMG_RE.sub(lambda mm: mm.group(1) + new_path + mm.group(3) if mm.group(2).endswith(path) else mm.group(0), text)
            text = CARD_LINK_RE.sub(lambda mm: mm.group(1) + new_path + mm.group(3) + new_abs + mm.group(5) if mm.group(4) == old_abs else mm.group(0), text)
            with open(p, "w", encoding="utf-8") as fh:
                fh.write(text)
            pages += 1
    print(f"✓ Logo in Vorschaubildern: {pages} Seiten, {len(done)} Bilder unter {OUT_URL}")
    for s in sorted(skipped):
        print(f"  ! nicht gefunden, ohne Logo: {s}")


if __name__ == "__main__":
    main()
