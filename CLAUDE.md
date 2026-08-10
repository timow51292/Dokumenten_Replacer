# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Vite dev server (http://localhost:5173)
npm run build      # tsc typecheck + production build to dist/
npm run preview    # Preview the production build locally
```

No test suite or linter is configured. Type errors surface via `npm run build` (runs `tsc` before `vite build`) — always run this before considering a change done.

## Architecture

React 18 + TypeScript + Vite + Tailwind SPA. Two routes (`src/App.tsx`): `/editor` (build a template from a `.docx`) and `/filler` (open a template, fill it in, export). Global state is a `useReducer` context (`src/store/AppContext.tsx`) but it only holds UI state (loading/error/success) — `EditorPage` and `FillerPage` each keep their own template/values state locally via `useState`.

### Core principle: the original .docx is never parsed into a rebuildable structure

This codebase went through a deliberate architecture change: it used to convert `.docx` → HTML (via `mammoth`) and rebuild a new `.docx` from that HTML on export (via `docx`/docx.js). That destroyed most Word formatting (lists became text prefixes, custom styles/indentation/fonts were dropped) because HTML was the source of truth in the middle.

The current design instead treats **the original `.docx` file as the untouched source of truth**:

- **Import** (`src/services/parserService.ts`): reads the uploaded `.docx`, extracts placeholder tokens directly from `word/document.xml` (via `pizzip`, concatenating `<w:t>` node text so a token isn't missed at a formatting-run boundary), and stores the whole file as a base64 string (`Template.fileData`). A separate `mammoth`-generated HTML string is produced *only* for on-screen preview — it has zero influence on the exported file.
- **Export** (`src/services/exportService.ts`): re-opens `Template.fileData` with `pizzip` + `docxtemplater` and calls `.render(values)`. Docxtemplater substitutes text directly inside the OOXML at the placeholder locations — everything else (character styles, real Word numbering/`numPr`, indentation, tables, fonts) is left completely untouched because it's never deserialized into an intermediate model.
- Consequence: **do not** reintroduce an HTML-round-trip for the main document body. If a feature seems to need parsing the document's structure (e.g. "add a paragraph programmatically"), that's a sign it belongs in Word itself, not in this app — the app intentionally only fills in placeholders, selects attachments, and lets the user re-download.

### Placeholder syntax

Tokens are `{{TokenName}}` — must be plain word characters (`\p{L}\p{N}_`), see `PLACEHOLDER_REGEX` in `src/constants/index.ts`. This is the **single source of truth** for the token shape and is used consistently by: placeholder extraction/replacement (`src/utils/placeholderUtils.ts`), formula tokenizing (`src/utils/formulaUtils.ts`), and the docxtemplater `delimiters: { start: '{{', end: '}}' }` config in `exportService.ts`. If the token syntax ever changes again, `PLACEHOLDER_REGEX` and the docxtemplater `delimiters` must be updated together — they encode the same syntax in two different consumers (JS regex vs. docxtemplater's own lexer) and easily drift out of sync.

A `{{Token}}` must sit inside a single Word formatting run (i.e. not be half-bold/half-plain) or the XML `<w:t>` split will break both detection and substitution — this is called out to end users in the upload hint in `FileUploadZone.tsx`.

### Placeholder field types

`Placeholder.config` is a discriminated union (`src/types/index.ts`): `text`, `dropdown`, `calculation`. Calculation fields hold a formula string (also using `{{Token}}` syntax, e.g. `{{Kaltmiete}} * 3`) evaluated by a hand-rolled safe expression parser (`src/utils/formulaUtils.ts` — whitelist tokenizer + recursive-descent parser, no `eval`). `src/services/calculationService.ts` resolves all calculation placeholders in dependency order and detects circular references before evaluating.

### Export output shape

`toDocx()` in `exportService.ts` does **not** produce one merged `.docx`. It produces a **ZIP** containing multiple separate `.docx` files with sequential numeric prefixes (`01_Deckblatt.docx`, `02_<template-name>.docx`, `03_Anlage_...`, …):

- Cover page and appendices (statutory attachments like Widerrufsbelehrung/DSGVO/BetrKV, custom uploads) are still HTML→docx.js generated (`buildAppDocxBlob`) because the app fully controls their layout — no fidelity concern there.
- The main contract body is the docxtemplater output described above.
- They're kept as separate files instead of merged into one document because merging a docxtemplater-produced OOXML tree with a docx.js-produced one is fragile; the numeric filename prefixes preserve reading/attachment order instead.

If you change appendix ordering logic, the numbering must stay consistent with how appendices are displayed/toggled in `FillerPage.tsx`'s "Anhänge" tab.

### Template persistence

`storageService.ts` uses the File System Access API (`showSaveFilePicker`/`showOpenFilePicker` — Chromium-only, hence the Firefox warning banner in both pages) to save/load `Template`/`DocumentDraft` as `.vorlage.json`/`.entwurf.json`. These are JSON files with the `.docx` embedded as base64 in `fileData` — not real `.docx` files themselves.

### Data flow summary

```
EditorPage:  upload .docx → parseSourceFile() → { fileData (base64), placeholders, previewHtml }
             → configure placeholders/field types → saveTemplate() → .vorlage.json

FillerPage:  loadTemplate() → fill PlaceholderForm values (+ cover page, appendix selection)
             → resolveAllValues() (resolves calculation fields)
             → toDocx() → ZIP download (or toPdf() → rasterized single PDF via html2canvas+jsPDF,
               built from the mammoth preview HTML, not from the docxtemplater output)
```

### Appendices

`src/data/appendices/` holds the built-in statutory appendix templates (Widerrufsbelehrung, DSGVO consent, BetrKV, Inventarverzeichnis) as HTML strings with `{{Token}}` placeholders, loaded via `src/utils/appendixUtils.ts`. Custom appendices can be uploaded (`CustomAppendixUpload.tsx`) — note that non-image custom uploads (Word/PDF) are currently just a filename stub, not actually parsed/embedded.
