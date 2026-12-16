"""CLI helper to extract text from PDFs and DOCX files in Data/."""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

import docx
import pymupdf


def parse_pages_arg(pages_arg: str, total_pages: int) -> list[int]:
    """Parse a 1-based page specification like '29' or '26-46' into 0-based indices."""
    parts = pages_arg.strip().split("-")
    if len(parts) == 1:
        page = int(parts[0])
        if page < 1 or page > total_pages:
            raise ValueError(f"Page {page} out of range (1-{total_pages})")
        return [page - 1]
    if len(parts) == 2:
        start, end = int(parts[0]), int(parts[1])
        if start < 1 or end > total_pages or start > end:
            raise ValueError(f"Page range {start}-{end} invalid (1-{total_pages})")
        return list(range(start - 1, end))
    raise ValueError(f"Invalid --pages format: {pages_arg!r} (expected N or N-M)")


def extract_pdf(path: Path, pages_arg: str | None, search: str | None) -> str:
    """Extract text from selected pages of a PDF, optionally filtering by keyword."""
    chunks: list[str] = []
    empty_pages = 0
    search_lower = search.lower() if search else None

    with pymupdf.open(path) as doc:
        indices = parse_pages_arg(pages_arg, len(doc)) if pages_arg else list(range(len(doc)))
        for idx in indices:
            text = doc[idx].get_text().strip()
            if not text:
                empty_pages += 1
            if search_lower and search_lower not in text.lower():
                continue
            chunks.append(f"=== PAGE {idx + 1} ===\n{text}")

    if empty_pages == len(indices) and indices:
        print(
            f"[WARN] {path.name}: no selectable text found in requested pages (likely scanned PDF).",
            file=sys.stderr,
        )
    elif empty_pages > 0:
        print(
            f"[WARN] {path.name}: {empty_pages}/{len(indices)} requested pages had no selectable text.",
            file=sys.stderr,
        )
    return "\n\n".join(chunks)


def extract_docx(path: Path, search: str | None) -> str:
    """Extract non-empty paragraphs from a DOCX file and report embedded image count."""
    document = docx.Document(path)
    img_count = len(document.inline_shapes)
    search_lower = search.lower() if search else None
    lines = [f"=== DOCX: {path.name} (embedded images: {img_count}) ==="]
    for para in document.paragraphs:
        text = para.text.strip()
        if not text:
            continue
        if search_lower and search_lower not in text.lower():
            continue
        lines.append(text)
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Extract selectable text from PDF or DOCX material in Data/."
    )
    parser.add_argument("source", type=Path, help="Path to PDF or DOCX file")
    parser.add_argument(
        "--pages",
        type=str,
        default=None,
        help="1-based page number or range for PDFs (e.g. '29' or '26-46')",
    )
    parser.add_argument(
        "--search",
        type=str,
        default=None,
        help="Case-insensitive keyword filter (prints matching pages/paragraphs)",
    )
    parser.add_argument(
        "--out",
        type=Path,
        default=None,
        help="Optional UTF-8 file path to write extracted text instead of stdout",
    )
    args = parser.parse_args()

    if not args.source.exists():
        print(f"[ERROR] File not found: {args.source}", file=sys.stderr)
        return 1

    ext = args.source.suffix.lower()
    if ext == ".pdf":
        output = extract_pdf(args.source, args.pages, args.search)
    elif ext == ".docx":
        output = extract_docx(args.source, args.search)
    else:
        print(f"[ERROR] Unsupported file extension: {ext}", file=sys.stderr)
        return 1

    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(output, encoding="utf-8")
        print(f"Wrote {len(output)} chars to {args.out}")
    else:
        if hasattr(sys.stdout, "reconfigure"):
            sys.stdout.reconfigure(encoding="utf-8")
        print(output)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
