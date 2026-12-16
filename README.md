# Física I — Duelo 1v1

Juego de preguntas y respuestas **1v1 local para pantalla compartida** sobre el programa oficial de **Física I (UTN-FRC)**, con soporte de fórmulas en **KaTeX**, preguntas teóricas (*multiple choice*) y prácticas numéricas con modo **exacto + aproximado**.

## Estructura del proyecto

```text
JuegoFisica/
├── Data/                   # Material original (Programa, Guías, Libros, Finales)
├── bank/
│   ├── syllabus.json       # Las 15 unidades oficiales del programa
│   ├── study_guide.json    # Resumen teórico y formulario KaTeX por unidad
│   ├── units/              # Banco editable por unidad (u01.json ... u15.json)
│   └── report.md           # Reporte autogenerado de cobertura y revisión
├── scripts/
│   ├── extract_text.py     # Extractor de texto de PDFs y DOCX
│   ├── verify_bank.py      # Validador, verificador matemático SymPy y compilador
│   ├── merge_batch.py      # Fusión segura de lotes sin pisar ediciones manuales
│   └── test_pipeline.py    # Tests unitarios del pipeline Python
├── web/
│   ├── public/
│   │   ├── bank.json       # Banco compilado (solo preguntas "aprobada")
│   │   ├── study_guide.json# Guía de estudio compilada (Resumen Teórico y Fórmulas)
│   │   └── figures/        # Diagramas SVG/imágenes referenciadas
│   └── src/
│       ├── engine/         # Parser numérico, evaluador aproximado y lógica pura
│       ├── components/     # TopNav, marcador 1v1, tableros, barra de estudio y MathText
│       └── screens/        # Configuración, Partida, Resumen, Resumen Teórico y Fórmulas
└── README.md
```

## Cómo correr el juego localmente

1. Entrá a la carpeta `web` y levantá el servidor de desarrollo:
   ```powershell
   cd web
   npm run dev
   ```
   *(Para abrirlo desde el celular o tablet en el mismo Wi-Fi, usá `npm run dev:lan` y entrá a la URL `http://192.168.x.x:5173` que muestra Vite).*
2. Abrí en tu navegador la URL local y compartí la ventana en Discord/Meet/Zoom para jugar 1v1.

## Cómo publicar en GitHub Pages y usarlo en celular/tablet (PWA offline)

El proyecto incluye el workflow `.github/workflows/deploy-pages.yml` y soporte PWA (`manifest.webmanifest` + `sw.js`):

1. En GitHub, entrá a **Settings → Pages** y en **Source** elegí **GitHub Actions**.
2. Cada `git push` a `main` corre los tests, compila `web/dist/` y publica el link HTTPS automáticamente.
3. Al abrir ese link en Android (Chrome) o iPhone/iPad (Safari), podés tocar **"Agregar a pantalla de inicio"** para instalarlo como app y usarlo incluso sin conexión.

## Reglas rápidas de puntuación

- **Teórica (Multiple Choice):** 4 opciones mezcladas en cada partida; **+1 punto** por acierto.
- **Práctica (Numérica Aproximada):** acepta coma o punto (`0,33` = `0.33`), negativos, notación científica (`3e8`, `1,2e-3`, `1,5x10^-2`) y unidad opcional (rechaza unidades incorrectas).
  - Dentro de tolerancia: **+2 puntos (Exacto)**.
  - Si ninguno entra en tolerancia: **+1 punto + coronita** para quien quedó más cerca.
- **Pistas (`★`):** configurables por jugador (3 por defecto).

## Cómo gestionar y ampliar el banco de preguntas

### 1. Verificar cálculos y compilar `web/public/bank.json`
Cada vez que agregues o edites preguntas en `bank/units/uXX.json`, ejecutá:

```powershell
.\.venv\Scripts\python.exe scripts/verify_bank.py
```

Este comando:
- Valida el esquema de cada pregunta y comprueba la existencia de sus imágenes en `web/public/`.
- Recalcula las respuestas prácticas usando **SymPy** (`verificacion_py`) y falla si hay diferencias.
- Actualiza `bank/report.md` con el conteo por unidad y el listado de preguntas en `"requiere_revision"`.
- Compila `web/public/bank.json` incluyendo únicamente las preguntas con `"estado": "aprobada"`.

### 2. Editar preguntas a mano sin perder cambios
Si corregís una pregunta manualmente en `bank/units/uXX.json`, cambiá su campo a:

```json
"editada_manualmente": true
```

Al incorporar nuevos lotes con `merge_batch.py`, las preguntas marcadas como `editada_manualmente: true` quedan intactas:

```powershell
.\.venv\Scripts\python.exe scripts/merge_batch.py --target bank/units/u03.json --incoming lote_nuevo.json
```

### 3. Extraer texto de PDFs o DOCX de `Data/`
```powershell
.\.venv\Scripts\python.exe scripts/extract_text.py "Data/Nueva Guía de Fisica I-2024.pdf" --pages 26-46
```

## Cómo correr los tests

- **Pipeline Python (SymPy + validación + merge):**
  ```powershell
  .\.venv\Scripts\python.exe -m unittest scripts/test_pipeline.py -v
  ```
- **Motor del juego (Vitest) y compilación de producción:**
  ```powershell
  cd web
  npm test
  npm run build
  ```
