/**
 * ==========================================
 * DATEI: utils/placeholderUtils.ts
 * ZWECK: Extraktion und Deduplizierung von {{TOKEN}}-Platzhaltern aus HTML
 * ==========================================
 */
import { v4 as uuidv4 } from 'uuid'
import { PLACEHOLDER_REGEX, FIELD_TYPES } from '../constants'
import type { Placeholder } from '../types'

/**
 * Extrahiert alle {{TOKEN}}-Platzhalter aus einem HTML-String.
 * Dedupliziert nach Token-Name (case-sensitive) und zählt Vorkommen.
 * @param html - HTML-String (z.B. mammoth-Output)
 * @returns Liste von Placeholder-Objekten mit Standardkonfiguration
 */
export function extractPlaceholders(html: string): Placeholder[] {
  const countMap = new Map<string, number>()

  // Regex-Instanz zurücksetzen durch neues Objekt (lastIndex-Problem bei global flag)
  const regex = new RegExp(PLACEHOLDER_REGEX.source, PLACEHOLDER_REGEX.flags)
  let match: RegExpExecArray | null

  while ((match = regex.exec(html)) !== null) {
    const token = match[1]
    countMap.set(token, (countMap.get(token) ?? 0) + 1)
  }

  return Array.from(countMap.entries()).map(([token, occurrences]) => ({
    id: uuidv4(),
    token,
    label: token,
    occurrences,
    config: {
      fieldType: FIELD_TYPES.TEXT,
      defaultValue: '',
      multiline: false,
    },
  }))
}

/**
 * Ersetzt alle {{TOKEN}}-Vorkommen in einem HTML-String durch aufgelöste Werte.
 * Tokens ohne Wert bleiben als {{TOKEN}} stehen.
 * @param html - HTML-String mit Platzhaltern
 * @param values - Map von Token → Wert
 * @returns HTML-String mit ersetzten Platzhaltern
 */
export function replacePlaceholders(html: string, values: Record<string, string>): string {
  return html.replace(new RegExp(PLACEHOLDER_REGEX.source, PLACEHOLDER_REGEX.flags), (_match, token: string) => {
    const value = values[token]
    return value !== undefined && value !== '' ? value : `{{${token}}}`
  })
}

/**
 * Hebt noch nicht befüllte {{TOKEN}}-Reste visuell hervor (gelber Unterstrich).
 * Wird nach replacePlaceholders auf den finalen HTML-String angewendet.
 * @param html - HTML-String (nach replacePlaceholders)
 * @returns HTML-String mit <mark>-Tags für offene Platzhalter
 */
export function markUnfilledPlaceholders(html: string): string {
  return html.replace(
    new RegExp(PLACEHOLDER_REGEX.source, PLACEHOLDER_REGEX.flags),
    (_match, token: string) => `<span class="placeholder-unfilled">{{${token}}}</span>`,
  )
}
