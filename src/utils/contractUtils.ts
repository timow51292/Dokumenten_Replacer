/**
 * ==========================================
 * DATEI: utils/contractUtils.ts
 * ZWECK: Hilfsfunktionen für ContractParagraph — HTML-Rendering, Auto-Nummerierung
 * ==========================================
 */
import { v4 as uuidv4 } from 'uuid'
import type { ContractParagraph, ContractClause, ContractSubItem, ContractSubSubItem } from '../types'
import { replacePlaceholders } from './placeholderUtils'

// ── Fabrik-Funktionen ────────────────────────────────────────────────────────

/**
 * Erzeugt einen leeren Paragraphen mit einer leeren Klausel.
 * @param title - Titel des Paragraphen (z.B. "Mietgegenstand")
 */
export function createParagraph(title = ''): ContractParagraph {
  return { id: uuidv4(), title, clauses: [createClause()] }
}

/**
 * Erzeugt eine leere Klausel ohne Sub-Items.
 */
export function createClause(): ContractClause {
  return { id: uuidv4(), content: '', subItems: [] }
}

/**
 * Erzeugt ein leeres Sub-Item (a), b)...).
 */
export function createSubItem(): ContractSubItem {
  return { id: uuidv4(), content: '', subSubItems: [] }
}

/**
 * Erzeugt ein leeres Sub-Sub-Item (aa), bb)...).
 */
export function createSubSubItem(): ContractSubSubItem {
  return { id: uuidv4(), content: '' }
}

// ── Nummerierungs-Helfer ─────────────────────────────────────────────────────

/**
 * Gibt das Klausel-Präfix zurück: (1), (2), ...
 * @param index - 0-basierter Index der Klausel
 */
export function clauseLabel(index: number): string {
  return `(${index + 1})`
}

/**
 * Gibt das Sub-Item-Präfix zurück: a), b), ..., z), aa), ab), ...
 * @param index - 0-basierter Index
 */
export function subItemLabel(index: number): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  if (index < 26) return `${letters[index]})`
  const first = Math.floor(index / 26) - 1
  const second = index % 26
  return `${letters[first]}${letters[second]})`
}

/**
 * Gibt das Sub-Sub-Item-Präfix zurück: i., ii., iii., iv., ...
 * @param index - 0-basierter Index
 */
export function subSubItemLabel(index: number): string {
  const ROMAN = [
    [1000, 'm'], [900, 'cm'], [500, 'd'], [400, 'cd'],
    [100, 'c'], [90, 'xc'], [50, 'l'], [40, 'xl'],
    [10, 'x'], [9, 'ix'], [5, 'v'], [4, 'iv'], [1, 'i'],
  ] as const
  let n = index + 1
  let result = ''
  for (const [value, numeral] of ROMAN) {
    while (n >= value) {
      result += numeral
      n -= value
    }
  }
  return `${result}.`
}

// ── HTML-Rendering ────────────────────────────────────────────────────────────

/**
 * Wandelt alle ContractParagraphen in einen HTML-String um.
 * Platzhalter in Titeln und Klausel-Texten werden aufgelöst.
 * @param paragraphs - Liste der Paragraphen (Reihenfolge = Nummerierung)
 * @param values - Aufgelöste Platzhalter-Werte
 * @returns HTML-String mit CSS-Klassen für contract-page
 */
export function contractParagraphsToHtml(
  paragraphs: ContractParagraph[],
  values: Record<string, string>,
): string {
  return paragraphs
    .map((par, parIndex) => paragraphToHtml(par, parIndex, values))
    .join('\n')
}

/**
 * Rendert einen einzelnen Paragraphen als HTML.
 */
function paragraphToHtml(
  paragraph: ContractParagraph,
  parIndex: number,
  values: Record<string, string>,
): string {
  const parNum = parIndex + 1
  const title = replacePlaceholders(escapeHtml(paragraph.title), values)
  const heading = `<p class="contract-paragraph-heading">§ ${parNum} ${title}</p>`

  const clausesHtml = paragraph.clauses
    .map((clause, clauseIndex) => clauseToHtml(clause, clauseIndex, values))
    .join('\n')

  return `${heading}\n${clausesHtml}`
}

/**
 * Rendert eine Klausel (1), (2) als HTML.
 */
function clauseToHtml(
  clause: ContractClause,
  clauseIndex: number,
  values: Record<string, string>,
): string {
  const label = clauseLabel(clauseIndex)
  const text = replacePlaceholders(escapeHtml(clause.content), values)
  const clauseHtml = `<p class="contract-clause"><strong>${label}</strong> ${text}</p>`

  if (clause.subItems.length === 0) return clauseHtml

  const subItemsHtml = clause.subItems
    .map((sub, subIndex) => subItemToHtml(sub, subIndex, values))
    .join('\n')

  return `${clauseHtml}\n${subItemsHtml}`
}

/**
 * Rendert ein Sub-Item a), b) als HTML.
 */
function subItemToHtml(
  subItem: ContractSubItem,
  subIndex: number,
  values: Record<string, string>,
): string {
  const label = subItemLabel(subIndex)
  const text = replacePlaceholders(escapeHtml(subItem.content), values)
  const subHtml = `<p class="contract-subitem">${label} ${text}</p>`

  if (subItem.subSubItems.length === 0) return subHtml

  const subSubHtml = subItem.subSubItems
    .map((ss, ssIndex) => {
      const ssLabel = subSubItemLabel(ssIndex)
      const ssText = replacePlaceholders(escapeHtml(ss.content), values)
      return `<p class="contract-subsubitem">${ssLabel} ${ssText}</p>`
    })
    .join('\n')

  return `${subHtml}\n${subSubHtml}`
}

/**
 * Escaped HTML-Sonderzeichen (verhindert XSS bei Nutzer-Eingaben).
 */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '<br>')
}
