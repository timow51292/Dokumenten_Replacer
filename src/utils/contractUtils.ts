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
  // div statt p damit .contract-page p { justify } nicht greift
  const heading = `<div class="contract-paragraph-heading">§ ${parNum} ${title}</div>`

  const clausesHtml = paragraph.clauses
    .map((clause, clauseIndex) => clauseToHtml(clause, clauseIndex, values))
    .join('\n')

  return `<div class="contract-paragraph-block">${heading}\n${clausesHtml}</div>`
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

// ── HTML-Strip-Helfer ─────────────────────────────────────────────────────────

/**
 * Entfernt alle Block-Elemente ab dem ersten §-Element aus einem HTML-String.
 * Wird in der Vorschau als Migrations-Fallback genutzt wenn rawHtml noch
 * §-Klauseln enthält die bereits als contractParagraphs extrahiert wurden.
 * @param html - Roh-HTML
 * @returns HTML ohne §-Paragraph-Blöcke
 */
export function stripParagraphsFromHtml(html: string): string {
  const parser = new DOMParser()
  const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html')
  const PARA_START_RE = /^§/u

  const children = Array.from(doc.body.children)
  let inside = false
  const toRemove: Element[] = []
  for (const child of children) {
    if (PARA_START_RE.test((child.textContent ?? '').trim())) inside = true
    if (inside) toRemove.push(child)
  }
  for (let i = toRemove.length - 1; i >= 0; i--) toRemove[i].remove()
  return doc.body.innerHTML
}

// ── §-Parser ──────────────────────────────────────────────────────────────────

/**
 * Analysiert einen rawHtml-String und extrahiert §-Paragraphen als ContractParagraph[].
 *
 * Erkennungsregeln:
 *   §-Heading: <p> oder <h*> deren Textinhalt mit "§" beginnt
 *   Klausel:   Text der mit "(1)", "(2)" beginnt
 *   Sub-Item:  Text der mit "a)", "b)" beginnt (1–2 Buchstaben + ")")
 *   Sub-Sub:   Text der mit "i.", "ii.", "iii." beginnt (römische Ziffer + ".")
 *
 * Alles was keiner dieser Strukturen entspricht, wird als freier Klauseltext
 * der aktuellen Klausel angehängt.
 *
 * @param rawHtml - HTML-String von mammoth oder parseTxt
 * @returns Erkannte Paragraphen; leeres Array wenn keine §-Marker gefunden
 */
export function extractContractParagraphs(rawHtml: string): ContractParagraph[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(`<body>${rawHtml}</body>`, 'text/html')

  // Alle Block-Elemente flach einsammeln
  const blocks: string[] = []
  for (const node of Array.from(doc.body.children)) {
    const text = (node.textContent ?? '').trim()
    if (text) blocks.push(text)
  }

  const paragraphs: ContractParagraph[] = []
  let currentParagraph: ContractParagraph | null = null
  let currentClause: ContractClause | null = null
  let currentSubItem: ContractSubItem | null = null

  const PARA_RE = /^§\s*\d*\s*(.*)/u
  // (1), (2) ... — eingeklammerte Ziffer
  const CLAUSE_RE = /^\(\d+\)\s*(.*)/u
  // a), b) oder A), B) — Buchstabe(n) + Klammer; NICHT matchen wenn davor eine Ziffer steht
  const SUBITEM_LETTER_RE = /^([a-zA-ZäöüÄÖÜ]{1,2})\)\s*(.*)/u
  // 1), 2) ... — einfache Ziffer + Klammer (ohne eingeklammert)
  const SUBITEM_DIGIT_RE = /^(\d{1,2})\)\s*(.*)/u
  // 1. 2. ... — Ziffer + Punkt (Aufzählungsliste)
  const SUBITEM_DOT_RE = /^(\d{1,2})\.\s+(.+)/u
  // i. ii. iii. — römische Ziffer + Punkt
  const SUBSUBITEM_RE = /^(i{1,3}|iv|vi{0,3}|ix|x{0,2}(?:i{0,3}|iv|vi{0,3}|ix)?)\.\s+(.*)/iu

  function pushClause() {
    if (currentParagraph && currentClause) {
      currentParagraph.clauses.push(currentClause)
    }
  }

  function pushSubItem() {
    if (currentClause && currentSubItem) {
      currentClause.subItems.push(currentSubItem)
    }
  }

  for (const block of blocks) {
    const paraMatch = PARA_RE.exec(block)
    const clauseMatch = CLAUSE_RE.exec(block)
    const subSubItemMatch = SUBSUBITEM_RE.exec(block)
    // Sub-Item-Erkennung: Buchstabe hat Vorrang vor Ziffer+Punkt (verhindert false-positive bei "1. Januar…")
    const subItemMatch =
      SUBITEM_LETTER_RE.exec(block) ??
      SUBITEM_DIGIT_RE.exec(block) ??
      (currentClause ? SUBITEM_DOT_RE.exec(block) : null)

    if (paraMatch) {
      pushSubItem()
      currentSubItem = null
      pushClause()
      currentClause = null
      if (currentParagraph) paragraphs.push(currentParagraph)

      currentParagraph = { id: uuidv4(), title: paraMatch[1].trim(), clauses: [] }
    } else if (clauseMatch && currentParagraph) {
      pushSubItem()
      currentSubItem = null
      pushClause()

      currentClause = { id: uuidv4(), content: clauseMatch[1].trim(), subItems: [] }
    } else if (subSubItemMatch && currentSubItem) {
      // Sub-Sub vor Sub-Item prüfen, damit "i." nicht fälschlich als Sub-Item landet
      currentSubItem.subSubItems.push({ id: uuidv4(), content: subSubItemMatch[2].trim() })
    } else if (subItemMatch && currentClause) {
      pushSubItem()

      currentSubItem = { id: uuidv4(), content: subItemMatch[2].trim(), subSubItems: [] }
    } else if (currentClause) {
      currentClause.content = currentClause.content
        ? `${currentClause.content} ${block}`
        : block
    } else if (currentParagraph) {
      currentClause = { id: uuidv4(), content: block, subItems: [] }
    }
  }

  // Letzte offene Strukturen abschließen
  pushSubItem()
  pushClause()
  if (currentParagraph) paragraphs.push(currentParagraph)

  return paragraphs
}
