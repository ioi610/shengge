"""Exercise patch upgrades and fail-closed source verification without a compiler."""
import contextlib
import hashlib
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location("prepare_source", Path(__file__).with_name("prepare-source.py"))
patch = importlib.util.module_from_spec(spec)
spec.loader.exec_module(patch)


class SourcePreparation(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        (self.root / "src").mkdir()
        self.target = self.root / "src/whisper.cpp"
        # A minimal source exercises the actual upgrade/verification driver.
        # Real pinned source and compiled output are checked in the audio A/B run.
        self.original = "\n".join(before for before, _ in patch.ENCODER_PATCHES) + "\n" + patch.ANCHOR
        pinned = patch.ORIGINAL_SHA256
        self.addCleanup(setattr, patch, "ORIGINAL_SHA256", pinned)
        patch.ORIGINAL_SHA256 = hashlib.sha256(self.original.encode()).hexdigest()
        self.target.write_text(self.original)

    def prepare(self):
        with contextlib.redirect_stdout(io.StringIO()):
            patch.prepare(self.root)

    def test_idempotent(self):
        self.prepare()
        once = self.target.read_bytes()
        self.prepare()
        self.assertEqual(once, self.target.read_bytes())
        self.assertTrue((self.root / "src/shengge-repeat-guard.hpp").exists())

    def test_upgrade_previous_guard(self):
        self.prepare()
        expected = self.target.read_bytes()
        old = patch.INCLUDE + self.original.replace(patch.ANCHOR, patch.GUARD + patch.ANCHOR)
        self.target.write_text(old)
        self.prepare()
        self.assertEqual(expected, self.target.read_bytes())

    def test_unknown_source_is_not_changed(self):
        self.target.write_text(self.original + "\nunknown edit")
        before = self.target.read_bytes()
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertEqual(before, self.target.read_bytes())

    def test_partially_modified_patch_is_not_changed(self):
        self.prepare()
        self.target.write_text(self.target.read_text().replace("seek == 0", "seek >= 0"))
        before = self.target.read_bytes()
        with self.assertRaises(ValueError):
            self.prepare()
        self.assertEqual(before, self.target.read_bytes())


if __name__ == "__main__":
    unittest.main()
