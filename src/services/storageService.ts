/**
 * ==========================================
 * DATEI: storageService.ts
 * ZWECK: Lesen und Schreiben von Templates/Entwürfen als JSON-Dateien
 *        via File System Access API (Chrome/Edge)
 * ==========================================
 */
import { STORAGE, UI_MESSAGES } from '../constants'
import type { Template, DocumentDraft } from '../types'

/**
 * Prüft ob die File System Access API verfügbar ist (Chrome/Edge).
 * @returns true wenn unterstützt
 */
export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window
}

/**
 * Speichert ein Template als JSON-Datei auf dem lokalen Dateisystem.
 * @param template - Das zu speichernde Template
 * @throws Error bei abgebrochenem Dialog oder Schreibfehler
 */
export async function saveTemplate(template: Template): Promise<void> {
  const json = JSON.stringify(template, null, 2)
  await saveJsonFile(json, `${template.name}${STORAGE.TEMPLATE_FILE_EXTENSION}`)
}

/**
 * Öffnet einen Datei-Dialog und lädt eine Template-JSON-Datei.
 * @returns Das geladene Template
 * @throws Error wenn die Datei kein gültiges Template ist
 */
export async function loadTemplate(): Promise<Template> {
  const json = await openJsonFile()
  const data = parseJson(json)
  assertIsTemplate(data)
  return data
}

/**
 * Speichert einen Entwurf als JSON-Datei auf dem lokalen Dateisystem.
 * @param draft - Der zu speichernde Entwurf
 * @throws Error bei abgebrochenem Dialog oder Schreibfehler
 */
export async function saveDraft(draft: DocumentDraft): Promise<void> {
  const json = JSON.stringify(draft, null, 2)
  await saveJsonFile(json, `${draft.name}${STORAGE.DRAFT_FILE_EXTENSION}`)
}

/**
 * Öffnet einen Datei-Dialog und lädt eine Entwurf-JSON-Datei.
 * @returns Der geladene Entwurf
 * @throws Error wenn die Datei kein gültiger Entwurf ist
 */
export async function loadDraft(): Promise<DocumentDraft> {
  const json = await openJsonFile()
  const data = parseJson(json)
  assertIsDraft(data)
  return data
}

/**
 * Zeigt einen Speichern-Dialog und schreibt JSON-Inhalt in die gewählte Datei.
 * @param json - JSON-String
 * @param suggestedName - Vorgeschlagener Dateiname
 */
async function saveJsonFile(json: string, suggestedName: string): Promise<void> {
  try {
    const handle = await (window as Window & typeof globalThis & {
      showSaveFilePicker: (opts: object) => Promise<FileSystemFileHandle>
    }).showSaveFilePicker({
      suggestedName,
      types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
    })
    const writable = await handle.createWritable()
    await writable.write(json)
    await writable.close()
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(UI_MESSAGES.ERROR_FILE_ACCESS_DENIED)
    }
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error(UI_MESSAGES.ERROR_STORAGE_QUOTA)
    }
    throw err
  }
}

/**
 * Zeigt einen Öffnen-Dialog und liest eine JSON-Datei als String.
 * @returns JSON-String der ausgewählten Datei
 */
async function openJsonFile(): Promise<string> {
  try {
    const [handle] = await (window as Window & typeof globalThis & {
      showOpenFilePicker: (opts: object) => Promise<FileSystemFileHandle[]>
    }).showOpenFilePicker({
      types: [{ description: 'JSON', accept: { 'application/json': ['.json'] } }],
      multiple: false,
    })
    const file = await handle.getFile()
    return await file.text()
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(UI_MESSAGES.ERROR_FILE_ACCESS_DENIED)
    }
    throw err
  }
}

/**
 * Parst einen JSON-String sicher.
 * @param json - Roher JSON-String
 * @returns Geparste Daten
 */
function parseJson(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    throw new Error('Ungültige JSON-Datei.')
  }
}

/**
 * Prüft ob ein Objekt die Mindeststruktur eines Template hat.
 * @param data - Beliebige Daten
 */
function assertIsTemplate(data: unknown): asserts data is Template {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('id' in data) ||
    !('placeholders' in data) ||
    !('fileData' in data)
  ) {
    throw new Error('Die Datei ist kein gültiges Vorlagen-Format.')
  }
}

/**
 * Prüft ob ein Objekt die Mindeststruktur eines DocumentDraft hat.
 * @param data - Beliebige Daten
 */
function assertIsDraft(data: unknown): asserts data is DocumentDraft {
  if (
    typeof data !== 'object' ||
    data === null ||
    !('id' in data) ||
    !('templateId' in data) ||
    !('values' in data)
  ) {
    throw new Error('Die Datei ist kein gültiges Entwurf-Format.')
  }
}
