"""Merge new/regenerated question batches into bank/units/uXX.json without overwriting manual edits."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any


def load_question_list(path: Path) -> list[dict[str, Any]]:
    """Load a list of questions from either a bare JSON array or {'questions': [...]}."""
    data = json.loads(path.read_text(encoding="utf-8"))
    if isinstance(data, list):
        return data
    if isinstance(data, dict) and isinstance(data.get("questions"), list):
        return data["questions"]
    raise ValueError(f"{path}: expected a JSON list or an object with a 'questions' list")


def merge_questions(
    existing: list[dict[str, Any]], incoming: list[dict[str, Any]]
) -> tuple[list[dict[str, Any]], dict[str, int]]:
    """Merge incoming questions into existing list, preserving items with editada_manualmente=True."""
    merged = [dict(q) for q in existing]
    index_by_id: dict[str, int] = {}
    for idx, item in enumerate(merged):
        qid = item.get("id")
        if isinstance(qid, str):
            index_by_id[qid] = idx

    stats = {"added": 0, "updated": 0, "preserved": 0, "unchanged": 0}

    for item in incoming:
        qid = item.get("id")
        if not isinstance(qid, str) or not qid.strip():
            raise ValueError("Incoming question is missing a valid string 'id'")

        if qid not in index_by_id:
            index_by_id[qid] = len(merged)
            merged.append(dict(item))
            stats["added"] += 1
            continue

        pos = index_by_id[qid]
        current = merged[pos]
        if current.get("editada_manualmente") is True:
            stats["preserved"] += 1
            continue

        if current == item:
            stats["unchanged"] += 1
        else:
            merged[pos] = dict(item)
            stats["updated"] += 1

    return merged, stats


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Safely merge an incoming batch JSON into a unit bank file."
    )
    parser.add_argument("--target", type=Path, required=True, help="Target file (e.g. bank/units/u03.json)")
    parser.add_argument("--incoming", type=Path, required=True, help="Incoming batch JSON file")
    parser.add_argument("--dry-run", action="store_true", help="Print stats without writing target")
    args = parser.parse_args()

    if not args.incoming.is_file():
        print(f"[ERROR] Incoming file not found: {args.incoming}", file=sys.stderr)
        return 1

    existing = load_question_list(args.target) if args.target.is_file() else []
    incoming = load_question_list(args.incoming)
    merged, stats = merge_questions(existing, incoming)

    print(
        f"Merge summary for {args.target}: "
        f"added={stats['added']}, updated={stats['updated']}, "
        f"preserved(manual)={stats['preserved']}, unchanged={stats['unchanged']}"
    )

    if not args.dry_run:
        args.target.parent.mkdir(parents=True, exist_ok=True)
        args.target.write_text(
            json.dumps(merged, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
