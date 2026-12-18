"""Validate question bank, verify practice math with SymPy, generate report, and compile web/public/bank.json."""

from __future__ import annotations

import argparse
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import sympy as sp

VALID_ESTADOS = ("aprobada", "requiere_revision")
VALID_TOLERANCIA_TIPOS = ("porcentual", "absoluta")
VALID_FRECUENCIAS = ("muy_alta", "alta", "media")

SYMPY_LOCALS: dict[str, Any] = {
    "pi": sp.pi,
    "sqrt": sp.sqrt,
    "sin": sp.sin,
    "cos": sp.cos,
    "tan": sp.tan,
    "asin": sp.asin,
    "acos": sp.acos,
    "atan": sp.atan,
    "exp": sp.exp,
    "log": sp.log,
    "Abs": sp.Abs,
}


def is_number(value: Any) -> bool:
    """Return True for int/float excluding bool."""
    return isinstance(value, (int, float)) and not isinstance(value, bool)


def normalize_text(text: str) -> str:
    """Normalize enunciado text for duplicate detection."""
    cleaned = re.sub(r"[^\w\s]", "", text.lower())
    return re.sub(r"\s+", " ", cleaned).strip()


def evaluate_sympy_expr(expr: str) -> float:
    """Safely evaluate a SymPy expression string to float."""
    parsed = sp.sympify(expr, locals=SYMPY_LOCALS)
    numeric = parsed.evalf()
    return float(numeric)


def validate_common_fields(
    q: dict[str, Any],
    idx_label: str,
    syllabus_by_num: dict[int, dict[str, Any]],
    expected_unit_num: int | None,
    public_dir: Path,
) -> list[str]:
    """Validate fields shared across all question types."""
    errors: list[str] = []

    qid = q.get("id")
    if not isinstance(qid, str) or not qid.strip():
        errors.append(f"{idx_label}: missing non-empty string 'id'")

    unidad = q.get("unidad")
    if isinstance(unidad, bool) or not isinstance(unidad, int) or unidad not in syllabus_by_num:
        errors.append(f"{idx_label}: invalid 'unidad' {unidad!r}")
    else:
        if expected_unit_num is not None and unidad != expected_unit_num:
            errors.append(f"{idx_label}: 'unidad' {unidad} does not match file unit {expected_unit_num}")
        if isinstance(qid, str) and not qid.startswith(f"u{unidad:02d}-"):
            errors.append(f"{idx_label}: 'id' {qid!r} must start with 'u{unidad:02d}-'")
        expected_tema = syllabus_by_num[unidad]["nombre"]
        if q.get("tema") != expected_tema:
            errors.append(
                f"{idx_label}: 'tema' {q.get('tema')!r} does not match syllabus {expected_tema!r}"
            )

    estado = q.get("estado")
    if estado not in VALID_ESTADOS:
        errors.append(f"{idx_label}: invalid 'estado' {estado!r}")

    if not isinstance(q.get("editada_manualmente"), bool):
        errors.append(f"{idx_label}: 'editada_manualmente' must be a boolean")

    for field in ("enunciado", "fuente"):
        val = q.get(field)
        if not isinstance(val, str) or not val.strip():
            errors.append(f"{idx_label}: missing non-empty string '{field}'")

    if estado == "requiere_revision":
        motivo = q.get("motivo_revision")
        if not isinstance(motivo, str) or not motivo.strip():
            errors.append(f"{idx_label}: 'requiere_revision' requires non-empty 'motivo_revision'")
    elif estado == "aprobada":
        for field in ("pista", "explicacion"):
            val = q.get(field)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"{idx_label}: approved question requires non-empty '{field}'")
        imagen = q.get("imagen")
        if imagen is not None:
            if not isinstance(imagen, str) or not imagen.strip():
                errors.append(f"{idx_label}: 'imagen' must be a non-empty relative path string")
            else:
                img_path = public_dir / imagen
                if not img_path.is_file():
                    errors.append(f"{idx_label}: referenced image file not found: {img_path}")

    return errors


def validate_teorica(q: dict[str, Any], idx_label: str) -> list[str]:
    """Validate multiple-choice theory questions."""
    if q.get("estado") != "aprobada":
        return []
    errors: list[str] = []
    opciones = q.get("opciones")
    if not isinstance(opciones, list) or len(opciones) != 4:
        errors.append(f"{idx_label}: 'opciones' must be a list of 4 strings")
    else:
        if any(not isinstance(opt, str) or not opt.strip() for opt in opciones):
            errors.append(f"{idx_label}: all 4 'opciones' must be non-empty strings")
        elif len({opt.strip() for opt in opciones}) != 4:
            errors.append(f"{idx_label}: 'opciones' must contain 4 distinct options")

    correcta = q.get("correcta")
    if isinstance(correcta, bool) or not isinstance(correcta, int) or correcta not in (0, 1, 2, 3):
        errors.append(f"{idx_label}: 'correcta' must be an integer in 0..3")
    return errors


def validate_practica(q: dict[str, Any], idx_label: str) -> list[str]:
    """Validate numeric practice questions and verify math with SymPy."""
    if q.get("estado") != "aprobada":
        return []
    errors: list[str] = []

    respuesta = q.get("respuesta")
    if not is_number(respuesta):
        errors.append(f"{idx_label}: 'respuesta' must be a number")

    unidad_medida = q.get("unidad_medida")
    if not isinstance(unidad_medida, str) or not unidad_medida.strip():
        errors.append(f"{idx_label}: 'unidad_medida' must be a non-empty string")

    tolerancia = q.get("tolerancia")
    if not is_number(tolerancia) or float(tolerancia) <= 0:
        errors.append(f"{idx_label}: 'tolerancia' must be a positive number")

    tipo_tol = q.get("tipo_tolerancia")
    if tipo_tol not in VALID_TOLERANCIA_TIPOS:
        errors.append(f"{idx_label}: 'tipo_tolerancia' must be one of {VALID_TOLERANCIA_TIPOS}")

    expr = q.get("verificacion_py")
    if not isinstance(expr, str) or not expr.strip():
        errors.append(f"{idx_label}: approved practica question requires 'verificacion_py'")
    elif is_number(respuesta):
        try:
            computed = evaluate_sympy_expr(expr)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"{idx_label}: SymPy evaluation failed for {expr!r}: {exc}")
        else:
            stored = float(respuesta)
            allowed_diff = max(0.005 * abs(computed), 1e-3)
            if abs(computed - stored) > allowed_diff:
                errors.append(
                    f"{idx_label}: math mismatch! stored respuesta={stored}, "
                    f"verificacion_py={computed:.6g} (allowed diff {allowed_diff:.6g})"
                )

    return errors


# Extensible type validator registry so future question types can be plugged in cleanly.
TYPE_VALIDATORS = {
    "teorica": validate_teorica,
    "practica": validate_practica,
}


def build_report(
    syllabus: list[dict[str, Any]],
    all_questions: list[dict[str, Any]],
    errors: list[str],
    warnings: list[str],
) -> str:
    """Build Markdown summary report for the question bank."""
    total = len(all_questions)
    approved = [q for q in all_questions if q.get("estado") == "aprobada"]
    review = [q for q in all_questions if q.get("estado") == "requiere_revision"]
    manual = [q for q in all_questions if q.get("editada_manualmente") is True]

    lines = [
        "# Reporte del Banco de Preguntas — Física I",
        "",
        f"- **Total registradas:** {total}",
        f"- **Aprobadas (listas para jugar):** {len(approved)}",
        f"- **Requieren revisión:** {len(review)}",
        f"- **Editadas manualmente (protegidas):** {len(manual)}",
        f"- **Errores de validación:** {len(errors)}",
        f"- **Advertencias:** {len(warnings)}",
        "",
        "## Cobertura por Unidad",
        "",
        "| Unidad | Tema | Teóricas (aprob.) | Prácticas (aprob.) | Total aprob. | Requiere revisión |",
        "|---:|---|---:|---:|---:|---:|",
    ]

    for unit in syllabus:
        u_num = unit["unidad"]
        u_qs = [q for q in all_questions if q.get("unidad") == u_num]
        teo_ok = sum(1 for q in u_qs if q.get("estado") == "aprobada" and q.get("tipo") == "teorica")
        prac_ok = sum(1 for q in u_qs if q.get("estado") == "aprobada" and q.get("tipo") == "practica")
        rev_cnt = sum(1 for q in u_qs if q.get("estado") == "requiere_revision")
        lines.append(
            f"| {u_num} | {unit['nombre']} | {teo_ok} | {prac_ok} | {teo_ok + prac_ok} | {rev_cnt} |"
        )

    lines.extend(["", "## Preguntas marcadas como `requiere_revision`", ""])
    if not review:
        lines.append("_Ninguna pregunta requiere revisión._")
    else:
        for q in review:
            lines.append(
                f"- **`{q.get('id', '?')}`** (Unidad {q.get('unidad', '?')}): "
                f"{q.get('motivo_revision', 'Sin motivo')} — _Fuente:_ {q.get('fuente', 'N/A')}"
            )

    if errors:
        lines.extend(["", "## Errores de validación", ""])
        for err in errors:
            lines.append(f"- {err}")

    if warnings:
        lines.extend(["", "## Advertencias", ""])
        for warn in warnings:
            lines.append(f"- {warn}")

    lines.append("")
    return "\n".join(lines)


def sanitize_for_client(q: dict[str, Any]) -> dict[str, Any]:
    """Strip internal verification/review metadata before emitting web/public/bank.json."""
    excluded = {"verificacion_py", "motivo_revision"}
    return {k: v for k, v in q.items() if k not in excluded}


def validate_study_guide(
    study_guide_path: Path,
    syllabus_by_num: dict[int, dict[str, Any]],
) -> tuple[list[dict[str, Any]] | None, list[str]]:
    """Validate optional bank/study_guide.json covering theoretical summaries and formulas."""
    if not study_guide_path.is_file():
        return None, []

    try:
        items = json.loads(study_guide_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return None, [f"study_guide.json: invalid JSON ({exc})"]

    if not isinstance(items, list):
        return None, ["study_guide.json: root JSON value must be a list of unit guides"]

    errors: list[str] = []
    seen_units: set[int] = set()

    for pos, entry in enumerate(items):
        if not isinstance(entry, dict):
            errors.append(f"study_guide.json[{pos}]: entry must be a JSON object")
            continue

        unidad = entry.get("unidad")
        label = f"study_guide.json::u{unidad if isinstance(unidad, int) else pos}"
        if isinstance(unidad, bool) or not isinstance(unidad, int) or unidad not in syllabus_by_num:
            errors.append(f"{label}: invalid 'unidad' {unidad!r}")
        elif unidad in seen_units:
            errors.append(f"{label}: duplicate unit {unidad}")
        else:
            seen_units.add(unidad)

        resumen = entry.get("resumen_corto")
        if not isinstance(resumen, str) or not resumen.strip():
            errors.append(f"{label}: missing non-empty string 'resumen_corto'")

        conceptos = entry.get("conceptos_clave")
        if not isinstance(conceptos, list) or not conceptos:
            errors.append(f"{label}: 'conceptos_clave' must be a non-empty list")
        else:
            for c_idx, c in enumerate(conceptos):
                if not isinstance(c, dict):
                    errors.append(f"{label}: conceptos_clave[{c_idx}] must be an object")
                    continue
                for field in ("titulo", "explicacion"):
                    val = c.get(field)
                    if not isinstance(val, str) or not val.strip():
                        errors.append(
                            f"{label}: conceptos_clave[{c_idx}] missing non-empty '{field}'"
                        )

        trampas = entry.get("trampas_frecuentes")
        if not isinstance(trampas, list) or not trampas:
            errors.append(f"{label}: 'trampas_frecuentes' must be a non-empty list")
        else:
            for t_idx, t in enumerate(trampas):
                if not isinstance(t, str) or not t.strip():
                    errors.append(
                        f"{label}: trampas_frecuentes[{t_idx}] must be a non-empty string"
                    )

        formulas = entry.get("formulas")
        if not isinstance(formulas, list) or not formulas:
            errors.append(f"{label}: 'formulas' must be a non-empty list")
        else:
            for f_idx, f in enumerate(formulas):
                if not isinstance(f, dict):
                    errors.append(f"{label}: formulas[{f_idx}] must be an object")
                    continue
                for field in ("nombre", "latex", "variables", "cuando_usar"):
                    val = f.get(field)
                    if not isinstance(val, str) or not val.strip():
                        errors.append(
                            f"{label}: formulas[{f_idx}] missing non-empty '{field}'"
                        )

    missing_units = sorted(set(syllabus_by_num.keys()) - seen_units)
    if missing_units:
        errors.append(f"study_guide.json: missing syllabus units {missing_units}")

    return items, errors


def validate_common_exercises(
    common_path: Path,
    syllabus_by_num: dict[int, dict[str, Any]],
    seen_question_ids: set[str],
    public_dir: Path,
) -> tuple[list[dict[str, Any]] | None, list[str]]:
    """Validate optional bank/common_exercises.json covering frequent exam archetypes."""
    if not common_path.is_file():
        return None, []

    try:
        items = json.loads(common_path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return None, [f"common_exercises.json: invalid JSON ({exc})"]

    if not isinstance(items, list):
        return None, ["common_exercises.json: root JSON value must be a list of exercises"]

    errors: list[str] = []
    seen_ex_ids: set[str] = set()

    for pos, entry in enumerate(items):
        if not isinstance(entry, dict):
            errors.append(f"common_exercises.json[{pos}]: entry must be a JSON object")
            continue

        eid = entry.get("id")
        label = f"common_exercises.json::{eid if isinstance(eid, str) and eid.strip() else pos}"
        if not isinstance(eid, str) or not eid.strip():
            errors.append(f"{label}: missing non-empty string 'id'")
        elif eid in seen_ex_ids:
            errors.append(f"{label}: duplicate exercise id {eid!r}")
        else:
            seen_ex_ids.add(eid)

        unidad = entry.get("unidad")
        if isinstance(unidad, bool) or not isinstance(unidad, int) or unidad not in syllabus_by_num:
            errors.append(f"{label}: invalid 'unidad' {unidad!r}")

        freq = entry.get("frecuencia")
        if freq not in VALID_FRECUENCIAS:
            errors.append(f"{label}: 'frecuencia' must be one of {VALID_FRECUENCIAS}")

        for field in (
            "titulo",
            "tipo_examen",
            "referencias_finales",
            "por_que_se_toma",
            "enunciado_modelo",
            "resolucion_resumida",
        ):
            val = entry.get(field)
            if not isinstance(val, str) or not val.strip():
                errors.append(f"{label}: missing non-empty string '{field}'")

        for list_field in (
            "estrategia_pasos",
            "errores_tipicos",
            "formulas_clave",
            "ids_relacionados",
        ):
            lst = entry.get(list_field)
            if not isinstance(lst, list) or not lst:
                errors.append(f"{label}: '{list_field}' must be a non-empty list")
            elif any(not isinstance(item, str) or not item.strip() for item in lst):
                errors.append(f"{label}: all items in '{list_field}' must be non-empty strings")

        rel_ids = entry.get("ids_relacionados")
        if isinstance(rel_ids, list):
            for qid in rel_ids:
                if isinstance(qid, str) and qid not in seen_question_ids:
                    errors.append(f"{label}: related question id {qid!r} not found in bank")

        imagen = entry.get("imagen")
        if imagen is not None:
            if not isinstance(imagen, str) or not imagen.strip():
                errors.append(f"{label}: 'imagen' must be a non-empty relative path string")
            else:
                img_path = public_dir / imagen
                if not img_path.is_file():
                    errors.append(f"{label}: referenced image file not found: {img_path}")

    return items, errors


def run_verification(
    bank_dir: Path,
    public_dir: Path,
    check_only: bool = False,
) -> tuple[int, list[str], list[str]]:
    """Run full validation, generate report.md, and optionally compile public/bank.json."""
    syllabus_path = bank_dir / "syllabus.json"
    if not syllabus_path.is_file():
        return 1, [f"Missing syllabus file: {syllabus_path}"], []

    syllabus: list[dict[str, Any]] = json.loads(syllabus_path.read_text(encoding="utf-8"))
    syllabus_by_num = {int(u["unidad"]): u for u in syllabus}

    units_dir = bank_dir / "units"
    unit_files = sorted(units_dir.glob("u*.json")) if units_dir.is_dir() else []

    errors: list[str] = []
    warnings: list[str] = []
    all_questions: list[dict[str, Any]] = []
    seen_ids: set[str] = set()
    seen_enunciados: dict[str, str] = {}

    for ufile in unit_files:
        match = re.fullmatch(r"u(\d{2})\.json", ufile.name)
        expected_unit_num = int(match.group(1)) if match else None
        try:
            items = json.loads(ufile.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"{ufile.name}: invalid JSON ({exc})")
            continue

        if not isinstance(items, list):
            errors.append(f"{ufile.name}: root JSON value must be a list of questions")
            continue

        for pos, q in enumerate(items):
            if not isinstance(q, dict):
                errors.append(f"{ufile.name}[{pos}]: entry must be a JSON object")
                continue

            qid = q.get("id", f"index-{pos}")
            idx_label = f"{ufile.name}::{qid}"

            if isinstance(q.get("id"), str):
                if q["id"] in seen_ids:
                    errors.append(f"{idx_label}: duplicate question id {q['id']!r}")
                seen_ids.add(q["id"])

            if isinstance(q.get("enunciado"), str) and q["enunciado"].strip():
                norm = normalize_text(q["enunciado"])
                if norm in seen_enunciados:
                    warnings.append(
                        f"{idx_label}: near-duplicate enunciado with {seen_enunciados[norm]}"
                    )
                else:
                    seen_enunciados[norm] = idx_label

            errors.extend(
                validate_common_fields(q, idx_label, syllabus_by_num, expected_unit_num, public_dir)
            )

            qtype = q.get("tipo")
            if qtype not in TYPE_VALIDATORS:
                errors.append(f"{idx_label}: unsupported 'tipo' {qtype!r}")
            else:
                errors.extend(TYPE_VALIDATORS[qtype](q, idx_label))

            all_questions.append(q)

    study_guide, sg_errors = validate_study_guide(
        bank_dir / "study_guide.json", syllabus_by_num
    )
    errors.extend(sg_errors)

    common_exercises, ce_errors = validate_common_exercises(
        bank_dir / "common_exercises.json", syllabus_by_num, seen_ids, public_dir
    )
    errors.extend(ce_errors)

    report_md = build_report(syllabus, all_questions, errors, warnings)
    report_path = bank_dir / "report.md"
    report_path.write_text(report_md, encoding="utf-8")

    if errors:
        return 1, errors, warnings

    if not check_only:
        approved_questions = [
            sanitize_for_client(q) for q in all_questions if q.get("estado") == "aprobada"
        ]
        compiled = {
            "version": 1,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "syllabus": syllabus,
            "questions": approved_questions,
        }
        public_dir.mkdir(parents=True, exist_ok=True)
        out_path = public_dir / "bank.json"
        out_path.write_text(json.dumps(compiled, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

        if study_guide is not None:
            sorted_guide = sorted(study_guide, key=lambda item: int(item["unidad"]))
            compiled_guide = {
                "version": 1,
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "units": sorted_guide,
            }
            guide_out_path = public_dir / "study_guide.json"
            guide_out_path.write_text(
                json.dumps(compiled_guide, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )

        if common_exercises is not None:
            compiled_common = {
                "version": 1,
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "exercises": common_exercises,
            }
            common_out_path = public_dir / "common_exercises.json"
            common_out_path.write_text(
                json.dumps(compiled_common, ensure_ascii=False, indent=2) + "\n",
                encoding="utf-8",
            )

    return 0, errors, warnings


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Validate bank/units/*.json with SymPy, emit report.md, and compile web/public/bank.json."
    )
    parser.add_argument("--bank-dir", type=Path, default=Path("bank"))
    parser.add_argument("--public-dir", type=Path, default=Path("web/public"))
    parser.add_argument(
        "--check-only",
        action="store_true",
        help="Validate and update report.md without writing web/public/bank.json",
    )
    args = parser.parse_args()

    code, errors, warnings = run_verification(
        args.bank_dir, args.public_dir, check_only=args.check_only
    )
    for warn in warnings:
        print(f"[WARN] {warn}", file=sys.stderr)
    for err in errors:
        print(f"[ERROR] {err}", file=sys.stderr)

    if code == 0:
        action = "checked" if args.check_only else "verified & compiled"
        print(f"[OK] Bank {action}. Report written to {args.bank_dir / 'report.md'}.")
    return code


if __name__ == "__main__":
    raise SystemExit(main())
