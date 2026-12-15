"""Exercise the public CLI with isolated, deliberately incomplete rehearsal inputs."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

KIT = Path(__file__).resolve().parents[1]


class DeliveryContract(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.story = json.loads((KIT / 'demo/story.json').read_text(encoding='utf-8-sig'))

    def invoke(self, mode='plan'):
        (self.root / 'story.json').write_text(json.dumps(self.story), encoding='utf-8')
        args = [sys.executable, str(KIT / 'quality-gates/run.py'), mode, 'story.json']
        if mode == 'verify':
            args.append('checks.json')
        return subprocess.run(args, cwd=self.root, capture_output=True, timeout=30)

    def test_planning_writes_a_local_ticket_without_running_checks(self):
        result = self.invoke()
        self.assertEqual(result.returncode, 0, result.stderr)
        ticket, = self.root.glob('.delivery/*/jira.md')
        content = ticket.read_text(encoding='utf-8')
        self.assertIn('kit-' + self.story['id'], content)
        for case in self.story['cases']:
            self.assertIn(case['id'], content)
        self.assertFalse((ticket.parent / 'pr.md').exists())

    def test_real_story_without_authorization_never_starts_an_adapter(self):
        self.story['synthetic'] = False
        command = ['{python}', '-c', "from pathlib import Path; Path('started').touch()"]
        gates = json.loads((KIT / 'demo/checks.json').read_text(encoding='utf-8-sig'))
        (self.root / 'checks.json').write_text(json.dumps(dict.fromkeys(gates, command)))
        result = self.invoke('verify')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(b'approvals.json', result.stderr)
        self.assertFalse((self.root / 'started').exists())
        self.assertFalse((self.root / '.delivery').exists())

    def test_existing_reports_cannot_make_a_no_op_adapter_pass(self):
        old = self.root / '.delivery' / 'previous'
        old.mkdir(parents=True)
        for suite in ['unit', 'api', 'ui', 'security']:
            cases = ''.join('<testcase name="[{}] old pass"/>'.format(case['id'])
                            for case in self.story['cases'] if suite in case['suites'])
            (old / (suite + '.xml')).write_text(f'<testsuite>{cases}</testsuite>', encoding='utf-8')
        gates = json.loads((KIT / 'demo/checks.json').read_text(encoding='utf-8-sig'))
        (self.root / 'checks.json').write_text(json.dumps(dict.fromkeys(gates, ['{python}', '-c', 'pass'])))
        result = self.invoke('verify')
        self.assertNotEqual(result.returncode, 0)
        report, = self.root.glob('.delivery/*/pr.md')
        self.assertNotEqual(report.parent, old)
        body = report.read_text(encoding='utf-8')
        self.assertIn('BLOCKED', body)
        self.assertIn('Missing fresh unit.xml', body)
        self.assertIn('**MISSING**', body)
