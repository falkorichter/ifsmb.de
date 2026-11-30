"""Write a voxel model as binary glTF (GLB) – no external libraries.

Only faces without a neighbouring block are emitted. One mesh primitive per tool,
coloured with the filament colour. glTF is Y-up and in metres: printer X stays X,
printer Z becomes Y (up), printer Y becomes -Z. The model is centred on the origin
and stands on y = 0, so the app can lay it flat on the ground.
"""

from __future__ import annotations

import json
import struct
from typing import BinaryIO

from .voxels import Voxel, VoxelModel

# (neighbour direction in grid axes, four corners of that face in grid axes)
_FACES = [
    ((1, 0, 0), [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)]),
    ((-1, 0, 0), [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)]),
    ((0, 1, 0), [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)]),
    ((0, -1, 0), [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)]),
    ((0, 0, 1), [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)]),
    ((0, 0, -1), [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)]),
]


def _rgba(hex_color: str) -> list[float]:
    h = hex_color.lstrip("#")
    if len(h) not in (6, 8):
        return [0.8, 0.8, 0.8, 1.0]
    vals = [int(h[i:i + 2], 16) / 255 for i in range(0, len(h), 2)]
    return vals + [1.0] if len(vals) == 3 else vals


def _to_gltf(p: tuple[float, float, float]) -> tuple[float, float, float]:
    # printer (x, y, z-up) in mm -> glTF (x, y-up, z) in m
    return (p[0] / 1000, p[2] / 1000, -p[1] / 1000)


def write_glb(model: VoxelModel, out: BinaryIO, until_offset: int | None = None) -> int:
    """Write the model; returns the number of faces."""
    voxels = model.voxels(until_offset)
    if not voxels:
        raise ValueError("model has no blocks")
    occupied = {(v.x, v.y, v.z) for v in voxels}
    size = model.voxel_size

    # centre in X/Y, bottom on the ground
    min_x = min(v.x for v in voxels); max_x = max(v.x for v in voxels) + 1
    min_y = min(v.y for v in voxels); max_y = max(v.y for v in voxels) + 1
    min_z = min(v.z for v in voxels)
    cx, cy = (min_x + max_x) / 2, (min_y + max_y) / 2

    by_tool: dict[int, list[Voxel]] = {}
    for v in voxels:
        by_tool.setdefault(v.tool, []).append(v)

    blob = bytearray()
    buffer_views: list[dict] = []
    accessors: list[dict] = []
    primitives: list[dict] = []
    materials: list[dict] = []
    faces_total = 0

    def add_view(data: bytes, target: int) -> int:
        while len(blob) % 4:
            blob.append(0)
        buffer_views.append({"buffer": 0, "byteOffset": len(blob), "byteLength": len(data), "target": target})
        blob.extend(data)
        return len(buffer_views) - 1

    for tool in sorted(by_tool):
        positions: list[tuple[float, float, float]] = []
        normals: list[tuple[float, float, float]] = []
        indices: list[int] = []
        for v in by_tool[tool]:
            for (dx, dy, dz), corners in _FACES:
                if (v.x + dx, v.y + dy, v.z + dz) in occupied:
                    continue
                base = len(positions)
                n = _to_gltf((dx * 1000.0, dy * 1000.0, dz * 1000.0))
                for ox, oy, oz in corners:
                    p = ((v.x + ox - cx) * size, (v.y + oy - cy) * size, (v.z + oz - min_z) * size)
                    positions.append(_to_gltf(p))
                    normals.append(n)
                indices += [base, base + 1, base + 2, base, base + 2, base + 3]
                faces_total += 1
        if not positions:
            continue

        pos_view = add_view(b"".join(struct.pack("<3f", *p) for p in positions), 34962)
        nrm_view = add_view(b"".join(struct.pack("<3f", *n) for n in normals), 34962)
        idx_view = add_view(struct.pack(f"<{len(indices)}I", *indices), 34963)
        accessors.append({
            "bufferView": pos_view, "componentType": 5126, "count": len(positions), "type": "VEC3",
            "min": [min(p[i] for p in positions) for i in range(3)],
            "max": [max(p[i] for p in positions) for i in range(3)],
        })
        accessors.append({"bufferView": nrm_view, "componentType": 5126, "count": len(normals), "type": "VEC3"})
        accessors.append({"bufferView": idx_view, "componentType": 5125, "count": len(indices), "type": "SCALAR"})
        materials.append({
            "name": f"T{tool}",
            "pbrMetallicRoughness": {"baseColorFactor": _rgba(model.color(tool)), "metallicFactor": 0.0, "roughnessFactor": 0.8},
        })
        primitives.append({
            "attributes": {"POSITION": len(accessors) - 3, "NORMAL": len(accessors) - 2},
            "indices": len(accessors) - 1,
            "material": len(materials) - 1,
        })

    while len(blob) % 4:
        blob.append(0)
    gltf = {
        "asset": {"version": "2.0", "generator": "print-server voxels"},
        "scene": 0,
        "scenes": [{"nodes": [0]}],
        "nodes": [{"mesh": 0, "name": "print"}],
        "meshes": [{"primitives": primitives}],
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{"byteLength": len(blob)}],
    }
    json_chunk = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
    json_chunk += b" " * (-len(json_chunk) % 4)
    total = 12 + 8 + len(json_chunk) + 8 + len(blob)
    out.write(struct.pack("<4sII", b"glTF", 2, total))
    out.write(struct.pack("<I4s", len(json_chunk), b"JSON") + json_chunk)
    out.write(struct.pack("<I4s", len(blob), b"BIN\x00") + bytes(blob))
    return faces_total
