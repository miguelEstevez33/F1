"""Unit tests for bank verification (verify_bank.py) and batch merging (merge_batch.py)."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import merge_batch  # noqa: E402
import verify_bank  # noqa: E402

SYLLABUS_FIXTURE = [
    {
        "unidad": 3,
        "codigo": "u03",
        "nombre": "Cinemática del punto material",
        "carga_horaria": 10,
        "color": "#1D4ED8",
        "contenidos": ["MRU", "MRUV"],
    }
]


def make_valid_practica(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "id": "u03-prac-99",
        "unidad": 3,
        "tema": "Cinemática del punto material",
        "tipo": "practica",
        "enunciado": "Un cuerpo recorre $10\\text{ m}$ en $2\\text{ s}$. Calcule su rapidez.",
        "respuesta": 5.0,
        "unidad_medida": "m/s",
        "tolerancia": 2,
        "tipo_tolerancia": "porcentual",
        "verificacion_py": "10 / 2",
        "pista": "Usá $v = d / t$.",
        "explicacion": "$v = 10 / 2 = 5\\text{ m/s}$.",
        "fuente": "Test fixture",
        "estado": "aprobada",
        "editada_manualmente": False,
    }
    base.update(overrides)
    return base


def make_valid_teorica(**overrides: object) -> dict[str, object]:
    base: dict[str, object] = {
        "id": "u03-teo-99",
        "unidad": 3,
        "tema": "Cinemática del punto material",
        "tipo": "teorica",
        "enunciado": "¿Qué magnitud mide la pendiente de un gráfico $x(t)$?",
        "opciones": ["Aceleración", "Velocidad", "Desplazamiento", "Impulso"],
        "correcta": 1,
        "pista": "Recordá $v = dx/dt$.",
        "explicacion": "La derivada de la posición respecto del tiempo es la velocidad instantánea.",
        "fuente": "Test fixture",
        "estado": "aprobada",
        "editada_manualmente": False,
    }
    base.update(overrides)
    return base


class VerifyBankTests(unittest.TestCase):
    def _run_in_temp(self, questions: list[dict[str, object]], create_img: str | None = None) -> tuple[int, list[str], Path]:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bank_dir = root / "bank"
            units_dir = bank_dir / "units"
            public_dir = root / "public"
            units_dir.mkdir(parents=True)
            public_dir.mkdir(parents=True)

            (bank_dir / "syllabus.json").write_text(
                json.dumps(SYLLABUS_FIXTURE, ensure_ascii=False), encoding="utf-8"
            )
            (units_dir / "u03.json").write_text(
                json.dumps(questions, ensure_ascii=False), encoding="utf-8"
            )
            if create_img:
                img_path = public_dir / create_img
                img_path.parent.mkdir(parents=True, exist_ok=True)
                img_path.write_text("<svg></svg>", encoding="utf-8")

            code, errors, _warnings = verify_bank.run_verification(bank_dir, public_dir)
            return code, errors, public_dir

    def test_real_workspace_bank_passes(self) -> None:
        repo_root = SCRIPTS_DIR.parent
        code, errors, _ = verify_bank.run_verification(
            repo_root / "bank", repo_root / "web" / "public", check_only=True
        )
        self.assertEqual(code, 0, f"Expected 0 errors, got: {errors}")

    def test_catches_sympy_math_mismatch(self) -> None:
        bad = make_valid_practica(respuesta=99.0, verificacion_py="10 / 2")
        code, errors, _ = self._run_in_temp([bad])
        self.assertNotEqual(code, 0)
        self.assertTrue(any("math mismatch" in e for e in errors), errors)

    def test_catches_missing_image_file(self) -> None:
        bad = make_valid_practica(imagen="figures/nonexistent.svg")
        code, errors, _ = self._run_in_temp([bad])
        self.assertNotEqual(code, 0)
        self.assertTrue(any("image file not found" in e for e in errors), errors)

    def test_catches_duplicate_ids(self) -> None:
        q1 = make_valid_teorica(id="u03-teo-01")
        q2 = make_valid_practica(id="u03-teo-01")
        code, errors, _ = self._run_in_temp([q1, q2])
        self.assertNotEqual(code, 0)
        self.assertTrue(any("duplicate question id" in e for e in errors), errors)

    def test_catches_invalid_correcta_index(self) -> None:
        bad = make_valid_teorica(correcta=4)
        code, errors, _ = self._run_in_temp([bad])
        self.assertNotEqual(code, 0)
        self.assertTrue(any("'correcta'" in e for e in errors), errors)

    def test_catches_invalid_study_guide(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bank_dir = root / "bank"
            units_dir = bank_dir / "units"
            public_dir = root / "public"
            units_dir.mkdir(parents=True)
            public_dir.mkdir(parents=True)

            (bank_dir / "syllabus.json").write_text(
                json.dumps(SYLLABUS_FIXTURE, ensure_ascii=False), encoding="utf-8"
            )
            (units_dir / "u03.json").write_text(
                json.dumps([make_valid_teorica()], ensure_ascii=False), encoding="utf-8"
            )
            (bank_dir / "study_guide.json").write_text(
                json.dumps(
                    [
                        {
                            "unidad": 3,
                            "resumen_corto": "",
                            "conceptos_clave": [],
                            "trampas_frecuentes": [],
                            "formulas": [],
                        }
                    ],
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )

            code, errors, _warnings = verify_bank.run_verification(bank_dir, public_dir)
            self.assertNotEqual(code, 0)
            self.assertTrue(any("study_guide.json" in e for e in errors), errors)

    def test_catches_invalid_common_exercises(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bank_dir = root / "bank"
            units_dir = bank_dir / "units"
            public_dir = root / "public"
            units_dir.mkdir(parents=True)
            public_dir.mkdir(parents=True)

            (bank_dir / "syllabus.json").write_text(
                json.dumps(SYLLABUS_FIXTURE, ensure_ascii=False), encoding="utf-8"
            )
            (units_dir / "u03.json").write_text(
                json.dumps([make_valid_teorica()], ensure_ascii=False), encoding="utf-8"
            )
            (bank_dir / "common_exercises.json").write_text(
                json.dumps(
                    [
                        {
                            "id": "ej-u03-bad",
                            "unidad": 3,
                            "titulo": "",
                            "frecuencia": "invalida",
                            "tipo_examen": "Final",
                            "referencias_finales": "2025",
                            "por_que_se_toma": "Motivo",
                            "enunciado_modelo": "Enunciado",
                            "estrategia_pasos": ["Paso 1"],
                            "resolucion_resumida": "Resolución",
                            "errores_tipicos": ["Error 1"],
                            "formulas_clave": ["x = vt"],
                            "ids_relacionados": ["u03-teo-inexistente"],
                            "imagen": "figures/missing_diagram.svg",
                        }
                    ],
                    ensure_ascii=False,
                ),
                encoding="utf-8",
            )

            code, errors, _warnings = verify_bank.run_verification(bank_dir, public_dir)
            self.assertNotEqual(code, 0)
            self.assertTrue(any("common_exercises.json" in e for e in errors), errors)
            self.assertTrue(any("u03-teo-inexistente" in e for e in errors), errors)
            self.assertTrue(any("image file not found" in e for e in errors), errors)


class MergeBatchTests(unittest.TestCase):
    def test_preserves_manual_edits_and_updates_auto_entries(self) -> None:
        existing = [
            make_valid_teorica(
                id="u03-teo-01",
                enunciado="Editada a mano por el usuario",
                editada_manualmente=True,
            ),
            make_valid_practica(
                id="u03-prac-01",
                respuesta=5.0,
                editada_manualmente=False,
            ),
        ]
        incoming = [
            make_valid_teorica(
                id="u03-teo-01",
                enunciado="Versión nueva generada automáticamente",
                editada_manualmente=False,
            ),
            make_valid_practica(
                id="u03-prac-01",
                respuesta=10.0,
                verificacion_py="20 / 2",
                editada_manualmente=False,
            ),
            make_valid_teorica(
                id="u03-teo-02",
                enunciado="Pregunta nueva agregada en lote",
                editada_manualmente=False,
            ),
        ]

        merged, stats = merge_batch.merge_questions(existing, incoming)
        by_id = {q["id"]: q for q in merged}

        self.assertEqual(stats, {"added": 1, "updated": 1, "preserved": 1, "unchanged": 0})
        self.assertEqual(by_id["u03-teo-01"]["enunciado"], "Editada a mano por el usuario")
        self.assertTrue(by_id["u03-teo-01"]["editada_manualmente"])
        self.assertEqual(by_id["u03-prac-01"]["respuesta"], 10.0)
        self.assertIn("u03-teo-02", by_id)


if __name__ == "__main__":
    unittest.main()
