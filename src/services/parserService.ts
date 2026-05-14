/**
 * ==========================================
 * DATEI: services/parserService.ts
 * ZWECK: Konvertiert .docx/.txt Dateien in rawHtml und extrahiert Platzhalter
 * ==========================================
 */
import mammoth from 'mammoth'
import { ACCEPTED_SOURCE_EXTENSIONS, LIMITS, UI_MESSAGES } from '../constants'
import { extractPlaceholders } from '../utils/placeholderUtils'
import type { ParseResult } from '../types'

/**
 * Parst eine hochgeladene Datei (.docx oder .txt) zu HTML und extrahiert Platzhalter.
 * @param file - Die hochgeladene Datei
 * @returns ParseResult mit rawHtml und Placeholder-Liste
 * @throws Error bei nicht unterstütztem Format oder zu großer Datei
 */
export async function parseSourceFile(file: File): Promise<ParseResult> {
  validateFile(file)

  const extension = getExtension(file.name)
  const rawHtml = extension === '.docx'
    ? await parseDocx(file)
    : parseTxt(await file.text())

  if (rawHtml.length > LIMITS.MAX_RAW_HTML_BYTES) {
    throw new Error(UI_MESSAGES.ERROR_FILE_TOO_LARGE)
  }

  const placeholders = extractPlaceholders(rawHtml)
  return { rawHtml, placeholders }
}

/**
 * Konvertiert eine .docx Datei zu HTML mit mammoth.
 * @param file - .docx Datei
 * @returns HTML-String
 */
async function parseDocx(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer()
  const result = await mammoth.convertToHtml({ arrayBuffer })
  return result.value
}

/**
 * Konvertiert einen Plaintext-String zu einfachem HTML.
 * Doppelte Zeilenumbrüche werden zu <p>-Absätzen.
 * @param text - Roher Textinhalt
 * @returns HTML-String
 */
function parseTxt(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const trimmed = paragraph.trim()
      if (!trimmed) return ''
      return `<p>${escapeHtml(trimmed).replace(/\n/g, '<br>')}</p>`
    })
    .filter(Boolean)
    .join('\n')
}

/**
 * Prüft ob eine Datei ein unterstütztes Format hat.
 * @param file - Zu prüfende Datei
 */
function validateFile(file: File): void {
  const ext = getExtension(file.name)
  if (!(ACCEPTED_SOURCE_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new Error(UI_MESSAGES.ERROR_UNSUPPORTED_FILE)
  }
}

/**
 * Gibt die Dateiendung in Kleinbuchstaben zurück.
 * @param filename - Dateiname
 * @returns Endung inklusive Punkt, z.B. ".docx"
 */
function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.')
  return idx >= 0 ? filename.slice(idx).toLowerCase() : ''
}

/**
 * Escaped HTML-Sonderzeichen in einem String.
 * @param text - Rohtext
 * @returns Escaped String
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
