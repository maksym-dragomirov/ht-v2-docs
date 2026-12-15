"""Check CLI output across platform encodings and publication defaults."""
import os
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Preview(unittest.TestCase):
    def test_jira_preview_is_utf8_without_credentials(self):
        env = dict(os.environ, PYTHONIOENCODING="ascii")
        env.pop("ATLASSIAN_API_TOKEN", None)
        result = subprocess.run([sys.executable, str(ROOT / "factory.py"), "jira",
                                 str(ROOT / "hackathon-kit/demo/story.json")],
                                env=env, capture_output=True, timeout=15)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("→", result.stdout.decode("utf-8"))
        self.assertIn(b"kit-pickup-001", result.stdout)

    def test_rehearsal_cannot_create_a_jira_story(self):
        result = subprocess.run([sys.executable, str(ROOT / "factory.py"), "jira",
                                 str(ROOT / "hackathon-kit/demo/story.json"), "--site",
                                 "test.atlassian.net", "--project", "TEST", "--publish"],
                                capture_output=True, timeout=15)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b"Do not publish rehearsal", result.stderr)
