"""Command line: turn a G-code file into a block model.

    python3 -m print_server.cli voxelize druck.gcode -o druck.glb --json druck.json
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

from .glb import write_glb
from .voxels import VoxelModel


def _voxelize(args: argparse.Namespace) -> int:
    source = Path(args.gcode)
    if not source.is_file():
        print(f"Datei nicht gefunden: {source}", file=sys.stderr)
        return 2
    with source.open("rb") as f:
        model = VoxelModel.from_gcode(f, voxel_size=args.voxel_size)
    if args.colors:
        model.colors = [c.strip() for c in args.colors.split(",") if c.strip()]
    blocks = model.voxels(args.until_offset)
    if not blocks:
        print("Keine gedruckten Bahnen gefunden (keine Extrusion im G-Code?).", file=sys.stderr)
        return 1

    out = Path(args.output or source.with_suffix(".glb"))
    with out.open("wb") as f:
        faces = write_glb(model, f, args.until_offset)
    layers = max(v.layer for v in blocks) + 1
    print(f"{len(blocks)} Klötzchen ({args.voxel_size} mm), {layers} Schichten, {faces} Flächen → {out}")

    if args.json:
        Path(args.json).write_text(json.dumps(model.to_stream_json(args.until_offset), separators=(",", ":")), encoding="utf-8")
        print(f"Klötzchen-Liste für die App → {args.json}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="print_server", description="Druck-Server der Augmented-3D-Printing-App")
    sub = parser.add_subparsers(dest="command", required=True)

    v = sub.add_parser("voxelize", help="G-Code in ein Klötzchen-Modell (GLB) umwandeln")
    v.add_argument("gcode", help="G-Code-Datei")
    v.add_argument("-o", "--output", help="Ziel-GLB (Standard: neben der G-Code-Datei)")
    v.add_argument("--voxel-size", type=float, default=2.0, help="Kantenlänge eines Klötzchens in mm (Standard: 2)")
    v.add_argument("--json", help="zusätzlich die Klötzchen-Liste (mit Byte-Positionen) als JSON schreiben")
    v.add_argument("--until-offset", type=int, help="nur bis zu dieser Byte-Position im G-Code (Live-Zustand nachstellen)")
    v.add_argument("--colors", help="Farben pro Druckkopf, z. B. \"#ffffff,#ff0000\" (Standard: aus dem G-Code)")
    v.set_defaults(func=_voxelize)

    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
