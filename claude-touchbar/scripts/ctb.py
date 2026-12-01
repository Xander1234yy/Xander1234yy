#!/usr/bin/env python3
"""ctb — helper voor Claude Touch Bar.

Subcommando's:
  hook      Lees een Claude Code hook-event (JSON op stdin) en werk de live status bij.
  stats     Print JSON met tokens van vandaag, het huidige 5-uursblok en de context.
  commands  Print JSON met alle slash-commando's (ingebouwd + eigen commando's).
  state     Print de huidige live status.
  install   Zet de hooks in ~/.claude/settings.json (met back-up) en kopieer dit script.
  uninstall Haal de hooks weer weg.

Alleen de standaardbibliotheek, zodat het werkt met de python3 van macOS.
"""
from __future__ import annotations

import json
import os
import shutil
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

HOME = Path(os.environ.get("CTB_HOME", str(Path.home())))
CLAUDE_DIR = HOME / ".claude"
CTB_DIR = CLAUDE_DIR / "touchbar"
STATE_FILE = CTB_DIR / "state.json"
CONFIG_FILE = CTB_DIR / "config.json"
PROJECTS_DIR = CLAUDE_DIR / "projects"
SETTINGS_FILE = CLAUDE_DIR / "settings.json"

BLOCK_HOURS = 5
DEFAULT_CONFIG = {
    "context_window": 200_000,
    # Optioneel: tokenlimiet per 5-uursblok van je abonnement, om een percentage te tonen.
    "block_token_limit": None,
    # Optioneel: tokenbudget per dag.
    "daily_token_limit": None,
    # Extra knoppen, bijv. ["/review", "/security-review"].
    "extra_commands": [],
}

HOOK_EVENTS = [
    "SessionStart",
    "UserPromptSubmit",
    "PreToolUse",
    "PostToolUse",
    "Notification",
    "Stop",
    "SubagentStop",
    "PreCompact",
    "SessionEnd",
]
HOOK_MARKER = "touchbar/ctb.py"

BUILTIN_COMMANDS = [
    ("/clear", "Wis het gesprek"),
    ("/compact", "Vat het gesprek samen"),
    ("/context", "Toon contextgebruik"),
    ("/usage", "Toon abonnementsgebruik"),
    ("/cost", "Toon kosten van deze sessie"),
    ("/model", "Kies een model"),
    ("/resume", "Hervat een sessie"),
    ("/rewind", "Ga terug naar een eerder punt"),
    ("/review", "Review een pull request"),
    ("/init", "Maak een CLAUDE.md"),
    ("/memory", "Bewerk geheugenbestanden"),
    ("/agents", "Beheer subagents"),
    ("/mcp", "Beheer MCP-servers"),
    ("/permissions", "Beheer rechten"),
    ("/hooks", "Beheer hooks"),
    ("/status", "Toon status"),
    ("/config", "Open instellingen"),
    ("/export", "Exporteer het gesprek"),
    ("/doctor", "Controleer de installatie"),
    ("/help", "Help"),
]


# ---------------------------------------------------------------- helpers

def load_config() -> dict:
    cfg = dict(DEFAULT_CONFIG)
    try:
        cfg.update(json.loads(CONFIG_FILE.read_text()))
    except (OSError, ValueError):
        pass
    return cfg


def write_json_atomic(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False))
    os.replace(tmp, path)


def read_state() -> dict:
    try:
        return json.loads(STATE_FILE.read_text())
    except (OSError, ValueError):
        return {}


def parse_ts(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def shorten(text: str, n: int = 48) -> str:
    text = " ".join(str(text).split())
    return text if len(text) <= n else text[: n - 1] + "…"


# ---------------------------------------------------------------- hook

def describe_tool(tool: str, inp: dict) -> str:
    inp = inp or {}
    if tool == "Bash":
        return shorten(inp.get("command", ""), 40)
    for key in ("file_path", "notebook_path", "path"):
        if inp.get(key):
            return Path(inp[key]).name
    if inp.get("pattern"):
        return shorten(inp["pattern"], 30)
    if inp.get("url"):
        return shorten(inp["url"], 40)
    if inp.get("query"):
        return shorten(inp["query"], 40)
    if inp.get("description"):
        return shorten(inp["description"], 40)
    return ""


def apply_event(state: dict, ev: dict, now: float | None = None) -> dict:
    """Pure functie: nieuw state-dict op basis van een hook-event."""
    now = time.time() if now is None else now
    name = ev.get("hook_event_name", "")
    new = dict(state)
    new.update(
        {
            "session_id": ev.get("session_id", state.get("session_id")),
            "cwd": ev.get("cwd", state.get("cwd")),
            "transcript_path": ev.get("transcript_path", state.get("transcript_path")),
            "event": name,
            "updated_at": now,
        }
    )
    if name == "SessionStart":
        new.update(status="idle", label="Klaar", detail=Path(ev.get("cwd", "")).name, tools_this_turn=0)
    elif name == "UserPromptSubmit":
        new.update(
            status="thinking",
            label="Denkt na",
            detail=shorten(ev.get("prompt", ""), 40),
            tools_this_turn=0,
            turn_started_at=now,
        )
    elif name == "PreToolUse":
        tool = ev.get("tool_name", "Tool")
        new.update(
            status="tool",
            label=tool,
            tool=tool,
            detail=describe_tool(tool, ev.get("tool_input", {})),
            tools_this_turn=int(state.get("tools_this_turn", 0)) + 1,
        )
    elif name in ("PostToolUse", "SubagentStop"):
        new.update(status="thinking", label="Denkt na")
    elif name == "Notification":
        new.update(status="waiting", label="Wacht op jou", detail=shorten(ev.get("message", ""), 48))
    elif name == "PreCompact":
        new.update(status="compacting", label="Comprimeert", detail="")
    elif name == "Stop":
        started = state.get("turn_started_at")
        took = f" in {int(now - started)}s" if started else ""
        n = int(state.get("tools_this_turn", 0))
        new.update(status="done", label="Klaar", detail=f"{n} tools{took}")
    elif name == "SessionEnd":
        new.update(status="idle", label="Sessie gesloten", detail="")
    return new


def cmd_hook() -> int:
    try:
        ev = json.loads(sys.stdin.read() or "{}")
    except ValueError:
        return 0
    try:
        write_json_atomic(STATE_FILE, apply_event(read_state(), ev))
    except OSError:
        pass
    return 0  # Nooit Claude Code blokkeren.


# ---------------------------------------------------------------- stats

def iter_usage(paths, since: datetime):
    """Levert (timestamp, usage, session_file) per unieke assistant-response."""
    seen = set()
    for path in paths:
        try:
            fh = open(path, encoding="utf-8", errors="replace")
        except OSError:
            continue
        with fh:
            for line in fh:
                if '"usage"' not in line:
                    continue
                try:
                    entry = json.loads(line)
                except ValueError:
                    continue
                msg = entry.get("message") or {}
                usage = msg.get("usage")
                if entry.get("type") != "assistant" or not isinstance(usage, dict):
                    continue
                ts = parse_ts(entry.get("timestamp"))
                if ts is None or ts < since:
                    continue
                key = (msg.get("id"), entry.get("requestId"))
                if key != (None, None):
                    if key in seen:
                        continue
                    seen.add(key)
                yield ts, usage, path


def tokens_of(u: dict) -> dict:
    return {
        "input": int(u.get("input_tokens") or 0),
        "output": int(u.get("output_tokens") or 0),
        "cache_write": int(u.get("cache_creation_input_tokens") or 0),
        "cache_read": int(u.get("cache_read_input_tokens") or 0),
    }


def empty_totals() -> dict:
    return {"input": 0, "output": 0, "cache_write": 0, "cache_read": 0, "total": 0, "messages": 0}


def add_to(tot: dict, t: dict) -> None:
    for k, v in t.items():
        tot[k] += v
    tot["total"] += sum(t.values())
    tot["messages"] += 1


def current_block(times, now: datetime):
    """5-uursblokken zoals de abonnementen ze rekenen: start op het hele uur van het
    eerste bericht; een nieuw blok begint na het verlopen van het vorige."""
    start = None
    for ts in sorted(times):
        if start is None or ts >= start + timedelta(hours=BLOCK_HOURS):
            start = ts.replace(minute=0, second=0, microsecond=0)
    if start is None or now >= start + timedelta(hours=BLOCK_HOURS):
        return None
    return start


def last_context(path) -> int:
    """Contextgrootte = input + cache van de laatste response in de transcript."""
    if not path:
        return 0
    try:
        with open(path, "rb") as fh:
            fh.seek(0, os.SEEK_END)
            size = fh.tell()
            fh.seek(max(0, size - 512_000))
            tail = fh.read().decode("utf-8", errors="replace").splitlines()
    except OSError:
        return 0
    for line in reversed(tail):
        if '"usage"' not in line:
            continue
        try:
            entry = json.loads(line)
        except ValueError:
            continue
        if entry.get("isSidechain"):
            continue
        u = (entry.get("message") or {}).get("usage")
        if entry.get("type") == "assistant" and isinstance(u, dict):
            t = tokens_of(u)
            return t["input"] + t["cache_write"] + t["cache_read"]
    return 0


def compute_stats(now: datetime | None = None) -> dict:
    cfg = load_config()
    now = now or datetime.now(timezone.utc)
    local_midnight = now.astimezone().replace(hour=0, minute=0, second=0, microsecond=0)
    since = min(local_midnight.astimezone(timezone.utc), now - timedelta(hours=BLOCK_HOURS))
    cutoff = since.timestamp() - 3600

    files = []
    if PROJECTS_DIR.is_dir():
        for p in PROJECTS_DIR.glob("*/*.jsonl"):
            try:
                if p.stat().st_mtime >= cutoff:
                    files.append(p)
            except OSError:
                pass

    today = empty_totals()
    rows = []
    for ts, usage, _ in iter_usage(files, since):
        t = tokens_of(usage)
        rows.append((ts, t))
        if ts >= local_midnight:
            add_to(today, t)

    block = empty_totals()
    start = current_block([ts for ts, _ in rows], now)
    block_info = None
    if start:
        for ts, t in rows:
            if ts >= start:
                add_to(block, t)
        end = start + timedelta(hours=BLOCK_HOURS)
        block_info = {
            "start": start.isoformat(),
            "end": end.isoformat(),
            "minutes_left": max(0, int((end - now).total_seconds() // 60)),
            **block,
        }
        if cfg.get("block_token_limit"):
            block_info["percent"] = round(100 * block["total"] / cfg["block_token_limit"], 1)
    if cfg.get("daily_token_limit"):
        today["percent"] = round(100 * today["total"] / cfg["daily_token_limit"], 1)

    state = read_state()
    transcript = state.get("transcript_path")
    if not transcript and files:
        transcript = str(max(files, key=lambda p: p.stat().st_mtime))
    ctx = last_context(transcript)
    window = int(cfg.get("context_window") or 200_000)
    return {
        "generated_at": now.isoformat(),
        "today": today,
        "block": block_info,
        "context": {"tokens": ctx, "window": window, "percent": round(100 * ctx / window, 1)},
    }


# ---------------------------------------------------------------- commands

def custom_commands(base: Path, scope: str):
    root = base / ".claude" / "commands"
    out = []
    if not root.is_dir():
        return out
    for md in sorted(root.rglob("*.md")):
        rel = md.relative_to(root).with_suffix("")
        name = ":".join(rel.parts)
        desc = ""
        try:
            text = md.read_text(errors="replace")
            for line in text.splitlines():
                if line.startswith("description:"):
                    desc = line.split(":", 1)[1].strip().strip("\"'")
                    break
            else:
                desc = next((shorten(l, 40) for l in text.splitlines() if l.strip() and l.strip() != "---"), "")
        except OSError:
            pass
        out.append({"name": "/" + name, "description": desc, "scope": scope})
    return out


def list_commands() -> list:
    cfg = load_config()
    seen, out = set(), []

    def add(item):
        if item["name"] not in seen:
            seen.add(item["name"])
            out.append(item)

    cwd = read_state().get("cwd")
    if cwd:
        for c in custom_commands(Path(cwd), "project"):
            add(c)
    for c in custom_commands(HOME, "user"):
        add(c)
    for name in cfg.get("extra_commands") or []:
        add({"name": name, "description": "", "scope": "extra"})
    for name, desc in BUILTIN_COMMANDS:
        add({"name": name, "description": desc, "scope": "builtin"})
    return out


# ---------------------------------------------------------------- install

def hook_command(script: Path) -> str:
    return f'python3 "{script}" hook'


def install(src: Path = Path(__file__).resolve()) -> Path:
    CTB_DIR.mkdir(parents=True, exist_ok=True)
    target = CTB_DIR / "ctb.py"
    if src != target:
        shutil.copy2(src, target)
    target.chmod(0o755)
    if not CONFIG_FILE.exists():
        write_json_atomic(CONFIG_FILE, DEFAULT_CONFIG)

    settings = {}
    if SETTINGS_FILE.exists():
        settings = json.loads(SETTINGS_FILE.read_text() or "{}")
        backup = SETTINGS_FILE.with_name(f"settings.json.bak-{int(time.time())}")
        shutil.copy2(SETTINGS_FILE, backup)
    settings = remove_hooks(settings)
    hooks = settings.setdefault("hooks", {})
    entry = {"type": "command", "command": hook_command(target), "timeout": 5}
    for ev in HOOK_EVENTS:
        group = {"hooks": [entry]}
        if ev in ("PreToolUse", "PostToolUse"):
            group["matcher"] = "*"
        hooks.setdefault(ev, []).append(group)
    write_json_atomic(SETTINGS_FILE, settings)
    return target


def remove_hooks(settings: dict) -> dict:
    hooks = settings.get("hooks") or {}
    for ev in list(hooks):
        groups = []
        for g in hooks[ev]:
            kept = [h for h in g.get("hooks", []) if HOOK_MARKER not in h.get("command", "")]
            if kept:
                groups.append({**g, "hooks": kept})
        if groups:
            hooks[ev] = groups
        else:
            del hooks[ev]
    if "hooks" in settings and not hooks:
        del settings["hooks"]
    return settings


def uninstall() -> None:
    if SETTINGS_FILE.exists():
        settings = json.loads(SETTINGS_FILE.read_text() or "{}")
        write_json_atomic(SETTINGS_FILE, remove_hooks(settings))


# ---------------------------------------------------------------- main

def main(argv) -> int:
    cmd = argv[1] if len(argv) > 1 else "help"
    if cmd == "hook":
        return cmd_hook()
    if cmd == "stats":
        print(json.dumps(compute_stats()))
    elif cmd == "commands":
        print(json.dumps(list_commands(), ensure_ascii=False))
    elif cmd == "state":
        print(json.dumps(read_state(), ensure_ascii=False))
    elif cmd == "install":
        target = install()
        print(f"Hooks geïnstalleerd. Script: {target}\nHerstart lopende Claude Code-sessies.")
    elif cmd == "uninstall":
        uninstall()
        print("Hooks verwijderd.")
    else:
        print(__doc__)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
