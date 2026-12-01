import importlib.util
import json
import os
import sys
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
SCRIPT = HERE.parent / "scripts" / "ctb.py"


def load(home):
    os.environ["CTB_HOME"] = str(home)
    spec = importlib.util.spec_from_file_location("ctb", SCRIPT)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def assistant(ts, mid, req, inp=10, out=20, cw=0, cr=0, side=False):
    return json.dumps({
        "type": "assistant", "timestamp": ts.isoformat().replace("+00:00", "Z"),
        "requestId": req, "isSidechain": side,
        "message": {"id": mid, "usage": {
            "input_tokens": inp, "output_tokens": out,
            "cache_creation_input_tokens": cw, "cache_read_input_tokens": cr}},
    })


class CtbTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.home = Path(self.tmp.name)
        self.ctb = load(self.home)

    def tearDown(self):
        self.tmp.cleanup()

    def test_event_flow(self):
        s = self.ctb.apply_event({}, {"hook_event_name": "UserPromptSubmit", "prompt": "fix de tests", "session_id": "a"}, now=100)
        self.assertEqual(s["status"], "thinking")
        s = self.ctb.apply_event(s, {"hook_event_name": "PreToolUse", "tool_name": "Bash", "tool_input": {"command": "npm test"}}, now=101)
        self.assertEqual((s["status"], s["label"], s["detail"]), ("tool", "Bash", "npm test"))
        s = self.ctb.apply_event(s, {"hook_event_name": "PreToolUse", "tool_name": "Edit", "tool_input": {"file_path": "/x/y/app.js"}}, now=102)
        self.assertEqual(s["detail"], "app.js")
        s = self.ctb.apply_event(s, {"hook_event_name": "Notification", "message": "Claude needs permission"}, now=103)
        self.assertEqual(s["status"], "waiting")
        s = self.ctb.apply_event(s, {"hook_event_name": "Stop"}, now=112)
        self.assertEqual((s["status"], s["detail"]), ("done", "2 tools in 12s"))
        self.assertEqual(s["session_id"], "a")

    def test_stats_dedupe_and_context(self):
        now = datetime.now(timezone.utc).replace(microsecond=0)
        proj = self.home / ".claude" / "projects" / "p"
        proj.mkdir(parents=True)
        f = proj / "s.jsonl"
        t = now - timedelta(minutes=10)
        f.write_text("\n".join([
            json.dumps({"type": "user", "message": {"content": "hoi"}}),
            assistant(t, "m1", "r1", inp=100, out=50),
            assistant(t, "m1", "r1", inp=100, out=50),  # dubbele streaming-regel
            assistant(t + timedelta(minutes=1), "m2", "r2", inp=5, out=5, cw=1000, cr=39000),
            assistant(t + timedelta(minutes=2), "m3", "r3", inp=1, out=1, cr=999999, side=True),
        ]) + "\n")
        stats = self.ctb.compute_stats(now)
        # 'today' kan rond middernacht minder tellen; het blok telt altijd alles.
        b = stats["block"]
        self.assertEqual(b["messages"], 3)
        self.assertEqual(b["total"], 150 + 40010 + 1000001)
        self.assertEqual(stats["context"]["tokens"], 40005)
        self.assertEqual(stats["context"]["percent"], 20.0)

    def test_block_rollover(self):
        base = datetime(2026, 12, 1, 8, 30, tzinfo=timezone.utc)
        times = [base, base + timedelta(hours=2), base + timedelta(hours=6)]
        start = self.ctb.current_block(times, base + timedelta(hours=6, minutes=5))
        self.assertEqual(start, datetime(2026, 12, 1, 14, 0, tzinfo=timezone.utc))
        self.assertIsNone(self.ctb.current_block(times, base + timedelta(hours=12)))

    def test_commands(self):
        cmds = self.home / ".claude" / "commands" / "git"
        cmds.mkdir(parents=True)
        (cmds / "ship.md").write_text("---\ndescription: Commit en push\n---\nDoe het.")
        names = [c["name"] for c in self.ctb.list_commands()]
        self.assertEqual(names[0], "/git:ship")
        self.assertIn("/compact", names)

    def test_install_preserves_settings(self):
        settings = self.home / ".claude" / "settings.json"
        settings.parent.mkdir(parents=True)
        settings.write_text(json.dumps({"model": "opus", "hooks": {"Stop": [{"hooks": [{"type": "command", "command": "say klaar"}]}]}}))
        self.ctb.install(SCRIPT)
        self.ctb.install(SCRIPT)  # idempotent
        data = json.loads(settings.read_text())
        self.assertEqual(data["model"], "opus")
        self.assertEqual(len(data["hooks"]["Stop"]), 2)
        self.assertEqual(len(data["hooks"]["PreToolUse"]), 1)
        self.ctb.uninstall()
        data = json.loads(settings.read_text())
        self.assertEqual(data["hooks"], {"Stop": [{"hooks": [{"type": "command", "command": "say klaar"}]}]})


if __name__ == "__main__":
    unittest.main()
