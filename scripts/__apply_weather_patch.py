#!/usr/bin/env python3
"""Apply the weather live-status changes to existing web files.

Temporary helper used to patch files on the branch from CI. Removed after use.
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def replace_once(path: str, old: str, new: str) -> None:
    target = ROOT / path
    text = target.read_text(encoding="utf-8")
    if new in text:
        return
    count = text.count(old)
    if count != 1:
        raise SystemExit(f"{path}: expected 1 match, found {count}")
    target.write_text(text.replace(old, new, 1), encoding="utf-8")


replace_once(
    "web/users/home/chat-home.js",
    """    'home/stream/stream.js?v=20261231i',
    'home/stream/tools/calculator.js?v=20261231i',
    'home/stream/tools/festival_lookup.js?v=20261231i',
    'home/stream/tools/current_time.js?v=20261231i',
    'home/stream/tools/unit_convert.js?v=20261231i',
    'home/stream/tools/date_calc.js?v=20261231i',
    'home/stream/tools/finance_calc.js?v=20261231i',
    'home/stream/tools/search_web.js?v=20261231i',
    'home/stream/tools/web_fetch_page.js?v=20261231i',""",
    """    'home/stream/stream.js?v=20270102a',
    'home/stream/tools/calculator.js?v=20270102a',
    'home/stream/tools/festival_lookup.js?v=20270102a',
    'home/stream/tools/current_time.js?v=20270102a',
    'home/stream/tools/unit_convert.js?v=20270102a',
    'home/stream/tools/date_calc.js?v=20270102a',
    'home/stream/tools/finance_calc.js?v=20270102a',
    'home/stream/tools/weather.js?v=20270102a',
    'home/stream/tools/search_web.js?v=20270102a',
    'home/stream/tools/web_fetch_page.js?v=20270102a',""",
)

replace_once(
    "web/users/home/stream/stream.js",
    """  // A tool's own status line, from its own file under stream/tools/.
  function labelFor(status) {
    const tools = window.SankalpVibeStreamTools || {};
    const stage = String(status?.stage || '');

    if (stage === 'searching') {
      return 'Searching the web…';
    }

    if (stage === 'reading') {
      return `Reading ${status?.site || 'the page'}…`;
    }

    if (stage === 'working') {
      const tool = tools[String(status?.detail || '')];
      return tool?.label || 'Working…';
    }

    return ACTIVITY_LABELS[stage] || ACTIVITY_LABELS.thinking;
  }""",
    """  // A tool's own status line, from its own file under stream/tools/.
  // The label is chosen by the tool name the server sent, never by a stage keyword.
  function labelFor(status) {
    const tools = window.SankalpVibeStreamTools || {};
    const tool = tools[String(status?.tool || '')];

    if (tool) {
      return typeof tool.label === 'function' ? tool.label(status) : tool.label;
    }

    const stage = String(status?.stage || '');
    return ACTIVITY_LABELS[stage] || ACTIVITY_LABELS.thinking;
  }""",
)

for tool, label in (
    ("calculator", "Using the calculator…"),
    ("current_time", "Checking the time…"),
    ("date_calc", "Working out the date…"),
    ("festival_lookup", "Checking the festival calendar…"),
    ("finance_calc", "Working out the numbers…"),
    ("unit_convert", "Converting the units…"),
    ("web_fetch_page", "status => `Reading ${status?.site || 'the page'}…`"),
):
    replace_once(
        f"web/users/home/stream/tools/{tool}.js",
        "    label: 'Working…'" if tool != "web_fetch_page" else "    label: 'Reading the page…'",
        f"    label: {label if tool == 'web_fetch_page' else repr(label)}",
    )

print("Weather status patch applied.")
