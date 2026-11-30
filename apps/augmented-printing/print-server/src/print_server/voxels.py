"""Voxel ("block") model built from G-code segments.

Every grid cell touched by an extruding move becomes a block. Each block remembers
the tool (colour), the layer and the byte offset where it was printed first, so a
running print can be replayed up to the printer's current file position.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import BinaryIO, Iterable

from .gcode import GcodeInfo, Segment, read_segments

DEFAULT_COLORS = ["#E8E8E8", "#D9412B", "#2B6CD9", "#F2C12E"]


@dataclass(frozen=True)
class Voxel:
    x: int
    y: int
    z: int  # grid indices in printer axes (Z up)
    tool: int
    layer: int
    offset: int


class VoxelModel:
    def __init__(self, voxel_size: float = 2.0) -> None:
        if voxel_size <= 0:
            raise ValueError("voxel_size must be positive")
        self.voxel_size = voxel_size
        self.colors: list[str] = list(DEFAULT_COLORS)
        self._cells: dict[tuple[int, int, int], Voxel] = {}

    # -- building -----------------------------------------------------------

    def add_segment(self, seg: Segment) -> None:
        size = self.voxel_size
        (x0, y0, z0), (x1, y1, z1) = seg.start, seg.end
        length = math.dist(seg.start, seg.end)
        # sample at half a block so no cell along the line is skipped
        steps = max(1, math.ceil(length / (size * 0.5)))
        for i in range(steps + 1):
            t = i / steps
            key = (
                math.floor((x0 + (x1 - x0) * t) / size),
                math.floor((y0 + (y1 - y0) * t) / size),
                math.floor((z0 + (z1 - z0) * t) / size),
            )
            if key not in self._cells:  # first print wins
                self._cells[key] = Voxel(*key, seg.tool, seg.layer, seg.offset)

    def add_segments(self, segments: Iterable[Segment]) -> None:
        for seg in segments:
            self.add_segment(seg)

    @classmethod
    def from_gcode(cls, stream: BinaryIO, voxel_size: float = 2.0) -> "VoxelModel":
        model = cls(voxel_size)
        info = GcodeInfo(colors=[])
        model.add_segments(read_segments(stream, info))
        if info.colors:
            model.colors = info.colors
        return model

    # -- reading ------------------------------------------------------------

    def __len__(self) -> int:
        return len(self._cells)

    def voxels(self, until_offset: int | None = None) -> list[Voxel]:
        """All blocks in print order; with `until_offset` only those printed up to that byte."""
        result = sorted(self._cells.values(), key=lambda v: (v.offset, v.z, v.y, v.x))
        if until_offset is not None:
            result = [v for v in result if v.offset <= until_offset]
        return result

    def since(self, after_offset: int, until_offset: int) -> list[Voxel]:
        """Blocks that appeared between two file positions – what a live stream sends."""
        return [v for v in self.voxels(until_offset) if v.offset > after_offset]

    def color(self, tool: int) -> str:
        return self.colors[tool % len(self.colors)] if self.colors else DEFAULT_COLORS[0]

    def to_stream_json(self, until_offset: int | None = None) -> dict:
        """Compact JSON for the app: one row per block [x, y, z, tool, layer, offset]."""
        return {
            "format": "voxels",
            "version": 1,
            "voxel_size_mm": self.voxel_size,
            "axes": "printer (x, y, z up), grid indices",
            "colors": self.colors,
            "voxels": [[v.x, v.y, v.z, v.tool, v.layer, v.offset] for v in self.voxels(until_offset)],
        }
