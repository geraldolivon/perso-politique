#!/usr/bin/env python3
"""Applique scripts/stance_rewrites.json sur src/data/programmes/*.json."""

from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src" / "data" / "programmes"
REWRITES = Path(__file__).resolve().parent / "stance_rewrites.json"


def main() -> None:
    blob = json.loads(REWRITES.read_text(encoding="utf-8"))
    missing: list[str] = []
    updated = 0
    for party, axes in blob.items():
        path = DATA / f"{party}.json"
        if not path.exists():
            raise SystemExit(f"missing programme: {party}")
        doc = json.loads(path.read_text(encoding="utf-8"))
        by_axis = {s["axis"]: s for s in doc["stances"]}
        for axis, fields in axes.items():
            if axis not in by_axis:
                missing.append(f"{party}.{axis}")
                continue
            st = by_axis[axis]
            for key in ("position", "analysis", "forYou"):
                if key in fields and fields[key]:
                    st[key] = fields[key].strip()
                    updated += 1
        path.write_text(
            json.dumps(doc, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
    print(f"updated fields: {updated}")
    if missing:
        print("missing axes:", ", ".join(missing))
        raise SystemExit(1)
    # coverage check
    for path in sorted(DATA.glob("*.json")):
        doc = json.loads(path.read_text(encoding="utf-8"))
        party = path.stem
        if party not in blob:
            raise SystemExit(f"no rewrites for {party}")
        for s in doc["stances"]:
            if s["axis"] not in blob[party]:
                raise SystemExit(f"no rewrite for {party}.{s['axis']}")
    print("coverage OK")


if __name__ == "__main__":
    main()
