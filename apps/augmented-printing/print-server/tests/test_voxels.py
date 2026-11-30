import io
import json
import struct
import unittest
from pathlib import Path

from print_server.gcode import GcodeInfo, read_segments
from print_server.glb import write_glb
from print_server.voxels import VoxelModel

FIXTURE = Path(__file__).parent / "fixtures" / "two-layers.gcode"


def load(size=2.0):
    with FIXTURE.open("rb") as f:
        return VoxelModel.from_gcode(f, voxel_size=size)


class GcodeTest(unittest.TestCase):
    def test_segments_tools_layers_colors(self):
        info = GcodeInfo(colors=[])
        with FIXTURE.open("rb") as f:
            segs = list(read_segments(f, info))
        self.assertEqual(len(segs), 8)  # 4 per layer, travels and retracts ignored
        self.assertEqual({s.tool for s in segs if s.layer == 0}, {0})
        self.assertEqual({s.tool for s in segs if s.layer == 1}, {1})
        self.assertEqual(info.colors, ["#FF0000", "#0000FF"])
        offsets = [s.offset for s in segs]
        self.assertEqual(offsets, sorted(offsets))

    def test_absolute_extrusion_and_g92(self):
        g = b"M82\nG92 E0\nG1 X0 Y0 Z0.2\nG1 X10 E1\nG92 E0\nG1 X20 E0.5\nG1 X30 E0.5\n"
        segs = list(read_segments(io.BytesIO(g)))
        self.assertEqual(len(segs), 2)  # last move does not extrude

    def test_layers_without_markers(self):
        g = b"M83\nG1 Z0.2\nG1 X10 E1\nG1 Z0.4\nG1 X0 E1\n"
        self.assertEqual([s.layer for s in read_segments(io.BytesIO(g))], [0, 1])


class VoxelTest(unittest.TestCase):
    def test_square_ring(self):
        model = load(2.0)
        # 10 mm square at 2 mm: ring of 6x6 cells minus 4x4 inside = 20; both 0.2 mm
        # layers fall into the same row of blocks, the first print wins (tool 0)
        self.assertEqual(len(model), 20)
        self.assertEqual({v.tool for v in model.voxels()}, {0})
        self.assertEqual(model.colors, ["#FF0000", "#0000FF"])

    def test_fine_blocks_keep_layers(self):
        model = load(0.2)
        by_layer = {}
        for v in model.voxels():
            by_layer.setdefault(v.layer, set()).add((v.z, v.tool))
        self.assertEqual(sorted(by_layer), [0, 1])
        self.assertEqual({t for _, t in by_layer[0]}, {0})
        self.assertEqual({t for _, t in by_layer[1]}, {1})

    def test_live_replay(self):
        model = load(2.0)
        blocks = model.voxels()
        half = blocks[len(blocks) // 2].offset
        partial = model.voxels(until_offset=half)
        self.assertTrue(0 < len(partial) < len(blocks))
        new = model.since(half, blocks[-1].offset)
        self.assertEqual(len(partial) + len(new), len(blocks))

    def test_stream_json(self):
        data = load().to_stream_json()
        self.assertEqual(data["version"], 1)
        self.assertEqual(len(data["voxels"][0]), 6)
        json.dumps(data)


class GlbTest(unittest.TestCase):
    def test_valid_glb(self):
        buf = io.BytesIO()
        faces = write_glb(load(0.2), buf)
        raw = buf.getvalue()
        magic, version, length = struct.unpack_from("<4sII", raw, 0)
        self.assertEqual((magic, version, length), (b"glTF", 2, len(raw)))
        json_len, json_type = struct.unpack_from("<I4s", raw, 12)
        self.assertEqual(json_type, b"JSON")
        gltf = json.loads(raw[20:20 + json_len])
        self.assertEqual(len(gltf["meshes"][0]["primitives"]), 2)  # one per tool
        self.assertGreater(faces, 0)
        pos = gltf["accessors"][0]
        self.assertGreaterEqual(min(pos["min"][1], 0.0), 0.0)  # stands on the ground

    def test_empty_model_refused(self):
        with self.assertRaises(ValueError):
            write_glb(VoxelModel(), io.BytesIO())


if __name__ == "__main__":
    unittest.main()
