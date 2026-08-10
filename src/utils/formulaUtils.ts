/**
 * ==========================================
 * DATEI: utils/formulaUtils.ts
 * ZWECK: Sicherer Formel-Parser ohne eval() — Whitelist-Tokenizer +
 *        Recursive-Descent-Parser für einfache arithmetische Ausdrücke
 * ==========================================
 */
import { PLACEHOLDER_REGEX, FORMULA_ALLOWED_CHARS_REGEX, LIMITS } from '../constants'
import type { FormulaValidationResult } from '../types'

type Token =
  | { type: 'number'; value: number }
  | { type: 'placeholder'; token: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' }

/**
 * Validiert eine Formel-Eingabe und gibt alle referenzierten Token zurück.
 * @param formula - Formel-String, z.B. "{{Kaltmiete}} * 3"
 * @param knownTokens - Liste aller bekannten Platzhalter-Token
 * @returns Validierungsergebnis mit Fehlern und referenzierten Tokens
 */
export function validateFormula(formula: string, knownTokens: string[]): FormulaValidationResult {
  const errors: string[] = []

  if (formula.length > LIMITS.MAX_FORMULA_LENGTH) {
    return { valid: false, errors: ['Formel zu lang.'], referencedTokens: [] }
  }

  if (!FORMULA_ALLOWED_CHARS_REGEX.test(formula)) {
    errors.push('Formel enthält ungültige Zeichen. Erlaubt: {{TOKEN}}, Zahlen, +, -, *, /, (, )')
  }

  const referencedTokens = extractFormulaTokens(formula)

  const unknownTokens = referencedTokens.filter((t) => !knownTokens.includes(t))
  if (unknownTokens.length > 0) {
    errors.push(`Unbekannte Platzhalter: ${unknownTokens.map((t) => `{{${t}}}`).join(', ')}`)
  }

  try {
    tokenize(formula)
  } catch (e) {
    errors.push(`Syntax-Fehler: ${e instanceof Error ? e.message : 'Unbekannter Fehler'}`)
  }

  return { valid: errors.length === 0, errors, referencedTokens }
}

/**
 * Evaluiert eine Formel mit den gegebenen Werten.
 * @param formula - Formel-String
 * @param values - Map von Token → Wert-String (muss als Zahl parsebar sein)
 * @returns Berechnetes Ergebnis oder Error bei ungültiger Formel/Wert
 */
export function evaluateFormula(formula: string, values: Record<string, string>): number | Error {
  try {
    const resolved = resolveTokens(formula, values)
    const tokens = tokenize(resolved)
    const result = parseExpression(tokens, 0)
    if (result.pos !== tokens.length) {
      return new Error('Unerwartete Zeichen am Ende der Formel.')
    }
    return result.value
  } catch (e) {
    return e instanceof Error ? e : new Error('Formel-Fehler')
  }
}

/**
 * Extrahiert alle referenzierten {{TOKEN}}-Namen aus einer Formel.
 * @param formula - Formel-String
 * @returns Liste von Token-Namen (ohne {{ }})
 */
export function extractFormulaTokens(formula: string): string[] {
  const tokens: string[] = []
  const regex = new RegExp(PLACEHOLDER_REGEX.source, PLACEHOLDER_REGEX.flags)
  let match: RegExpExecArray | null
  while ((match = regex.exec(formula)) !== null) {
    if (!tokens.includes(match[1])) tokens.push(match[1])
  }
  return tokens
}

/**
 * Prüft auf zirkuläre Abhängigkeiten zwischen Berechungs-Platzhaltern.
 * @param formulaMap - Map von Token → Formel (nur Berechungs-Felder)
 * @returns Liste der Token-Namen die in einem Zyklus stecken
 */
export function detectCircularDependencies(formulaMap: Map<string, string>): string[] {
  const visited = new Set<string>()
  const inStack = new Set<string>()
  const cycleNodes: string[] = []

  function dfs(token: string): boolean {
    if (inStack.has(token)) return true
    if (visited.has(token)) return false
    visited.add(token)
    inStack.add(token)
    const formula = formulaMap.get(token)
    if (formula) {
      const deps = extractFormulaTokens(formula)
      for (const dep of deps) {
        if (formulaMap.has(dep) && dfs(dep)) {
          cycleNodes.push(dep)
          return true
        }
      }
    }
    inStack.delete(token)
    return false
  }

  for (const token of formulaMap.keys()) {
    if (!visited.has(token) && dfs(token)) {
      cycleNodes.push(token)
    }
  }

  return [...new Set(cycleNodes)]
}

// ── Interne Hilfsfunktionen ──────────────────────────────────────────────────

/**
 * Ersetzt alle {{TOKEN}} in der Formel durch ihre numerischen Werte.
 */
function resolveTokens(formula: string, values: Record<string, string>): string {
  return formula.replace(
    new RegExp(PLACEHOLDER_REGEX.source, PLACEHOLDER_REGEX.flags),
    (_match, token: string) => {
      const raw = values[token]
      if (raw === undefined || raw === '') throw new Error(`Kein Wert für {{${token}}}`)
      const num = Number(raw)
      if (isNaN(num)) throw new Error(`{{${token}}} ist keine Zahl: "${raw}"`)
      return String(num)
    },
  )
}

/**
 * Zerlegt einen numerischen Ausdruck in Token-Liste.
 * Erlaubt: Zahlen, +, -, *, /, (, ), Leerzeichen
 */
function tokenize(expr: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  while (i < expr.length) {
    const ch = expr[i]
    if (ch === ' ' || ch === '\t') { i++; continue }
    if (ch >= '0' && ch <= '9' || ch === '.') {
      let num = ''
      while (i < expr.length && (expr[i] >= '0' && expr[i] <= '9' || expr[i] === '.')) {
        num += expr[i++]
      }
      tokens.push({ type: 'number', value: Number(num) })
    } else if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch })
      i++
    } else if (ch === '(') { tokens.push({ type: 'lparen' }); i++ }
    else if (ch === ')') { tokens.push({ type: 'rparen' }); i++ }
    else {
      throw new Error(`Ungültiges Zeichen: "${ch}"`)
    }
  }
  return tokens
}

interface ParseState { value: number; pos: number }

/** Recursive-Descent: Ausdruck = Term ((+|-) Term)* */
function parseExpression(tokens: Token[], pos: number): ParseState {
  let { value, pos: p } = parseTerm(tokens, pos)
  while (p < tokens.length) {
    const tok = tokens[p]
    if (tok.type !== 'op' || (tok.value !== '+' && tok.value !== '-')) break
    const op = tok.value
    const right = parseTerm(tokens, p + 1)
    value = op === '+' ? value + right.value : value - right.value
    p = right.pos
  }
  return { value, pos: p }
}

/** Recursive-Descent: Term = Faktor ((*|/) Faktor)* */
function parseTerm(tokens: Token[], pos: number): ParseState {
  let { value, pos: p } = parseFactor(tokens, pos)
  while (p < tokens.length) {
    const tok = tokens[p]
    if (tok.type !== 'op' || (tok.value !== '*' && tok.value !== '/')) break
    const op = tok.value
    const right = parseFactor(tokens, p + 1)
    if (op === '/' && right.value === 0) throw new Error('Division durch Null')
    value = op === '*' ? value * right.value : value / right.value
    p = right.pos
  }
  return { value, pos: p }
}

/** Recursive-Descent: Faktor = Zahl | ( Ausdruck ) | - Faktor */
function parseFactor(tokens: Token[], pos: number): ParseState {
  if (pos >= tokens.length) throw new Error('Unerwartetes Ende der Formel')
  const tok = tokens[pos]
  if (tok.type === 'number') return { value: tok.value, pos: pos + 1 }
  if (tok.type === 'lparen') {
    const inner = parseExpression(tokens, pos + 1)
    if (inner.pos >= tokens.length || tokens[inner.pos].type !== 'rparen') {
      throw new Error('Fehlende schließende Klammer')
    }
    return { value: inner.value, pos: inner.pos + 1 }
  }
  if (tok.type === 'op' && tok.value === '-') {
    const factor = parseFactor(tokens, pos + 1)
    return { value: -factor.value, pos: factor.pos }
  }
  throw new Error(`Unerwartetes Token: ${JSON.stringify(tok)}`)
}
