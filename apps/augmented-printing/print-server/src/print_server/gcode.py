"""Minimal G-code reader: yields extruding segments with tool, layer and byte offset.

Supported: G0/G1 (G2/G3 arcs are approximated by a straight line to the end point),
G90/G91, M82/M83, G92, tool changes (T0..T9), layer markers from OrcaSlicer/PrusaSlicer
(";LAYER_CHANGE") and Klipper (SET_PRINT_STATS_INFO CURRENT_LAYER=n).
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import BinaryIO, Iterator

_WORD = re.compile(r"([A-Za-z])\s*([-+]?(?:\d+\.?\d*|\.\d+))")
_TOOL = re.compile(r"^T(\d+)\b")
_CURRENT_LAYER = re.compile(r"CURRENT_LAYER\s*=\s*(\d+)", re.IGNORECASE)
_COLOUR_KEYS = ("filament_colour", "extruder_colour")


@dataclass(frozen=True)
class Segment:
    """A straight extruding move in printer coordinates (millimetres)."""

    start: tuple[float, float, float]
    end: tuple[float, float, float]
    tool: int
    layer: int
    offset: int  # byte offset of the line in the G-code file


@dataclass
class GcodeInfo:
    """Metadata found while reading (colours from the slicer header)."""

    colors: list[str]


def _parse_colors(comment: str) -> list[str] | None:
    # e.g. "; filament_colour = #FF0000;#00FF00"
    key, _, value = comment.partition("=")
    if key.strip().lower() not in _COLOUR_KEYS:
        return None
    colors = [c.strip() for c in value.split(";") if c.strip().startswith("#")]
    return colors or None


def read_segments(stream: BinaryIO, info: GcodeInfo | None = None) -> Iterator[Segment]:
    """Yield every extruding segment. `info.colors` is filled from the header if present."""
    pos = [0.0, 0.0, 0.0]
    e = 0.0
    absolute_xyz = True
    absolute_e = True
    tool = 0
    layer = 0
    seen_layer_marker = False
    last_extrude_z: float | None = None
    found_colors: dict[str, list[str]] = {}
    offset = 0

    for raw in stream:
        line_offset = offset
        offset += len(raw)
        line = raw.decode("utf-8", errors="replace").strip()
        if not line:
            continue

        code, _, comment = line.partition(";")
        comment = comment.strip()
        if comment:
            if comment.upper().startswith("LAYER_CHANGE"):
                if seen_layer_marker:
                    layer += 1
                seen_layer_marker = True
            else:
                colors = _parse_colors(comment)
                if colors:
                    found_colors[comment.partition("=")[0].strip().lower()] = colors

        code = code.strip()
        if not code:
            continue
        upper = code.upper()

        m = _CURRENT_LAYER.search(upper)
        if upper.startswith("SET_PRINT_STATS_INFO") and m:
            layer = int(m.group(1))
            seen_layer_marker = True
            continue

        m = _TOOL.match(upper)
        if m:
            tool = int(m.group(1))
            continue

        command = upper.split()[0]
        words = {k.upper(): float(v) for k, v in _WORD.findall(code[len(command):])}

        if command == "G90":
            absolute_xyz = absolute_e = True
        elif command == "G91":
            absolute_xyz = absolute_e = False
        elif command == "M82":
            absolute_e = True
        elif command == "M83":
            absolute_e = False
        elif command == "G92":
            for i, axis in enumerate("XYZ"):
                if axis in words:
                    pos[i] = words[axis]
            if "E" in words:
                e = words["E"]
        elif command in ("G0", "G1", "G2", "G3"):
            start = (pos[0], pos[1], pos[2])
            for i, axis in enumerate("XYZ"):
                if axis in words:
                    pos[i] = words[axis] if absolute_xyz else pos[i] + words[axis]
            extruded = 0.0
            if "E" in words:
                if absolute_e:
                    extruded = words["E"] - e
                    e = words["E"]
                else:
                    extruded = words["E"]
            end = (pos[0], pos[1], pos[2])
            if extruded > 0 and start != end:
                # Without slicer markers: a new layer starts when Z rises between extrusions.
                if not seen_layer_marker and last_extrude_z is not None and end[2] > last_extrude_z + 1e-6:
                    layer += 1
                last_extrude_z = end[2]
                yield Segment(start, end, tool, layer, line_offset)

    if info is not None:
        for key in _COLOUR_KEYS:
            if key in found_colors:
                info.colors = found_colors[key]
                break
