/**
 * ==========================================
 * DATEI: services/calculationService.ts
 * ZWECK: Berechnet alle Formel-Platzhalter für einen Satz von Werten
 * ==========================================
 */
import { FIELD_TYPES } from '../constants'
import type { Placeholder, CalculationConfig } from '../types'
import { evaluateFormula, detectCircularDependencies } from '../utils/formulaUtils'

/**
 * Berechnet alle Berechungs-Felder und gibt erweiterte Values zurück.
 * Texte und Dropdowns werden unverändert durchgereicht.
 * @param placeholders - Alle Platzhalter der Vorlage
 * @param userValues - Vom Nutzer eingegebene Werte (Token → String)
 * @returns Vollständige Values-Map inkl. berechneter Felder
 */
export function resolveAllValues(
  placeholders: Placeholder[],
  userValues: Record<string, string>,
): Record<string, string> {
  const calcPlaceholders = placeholders.filter(
    (p): p is Placeholder & { config: CalculationConfig } =>
      p.config.fieldType === FIELD_TYPES.CALCULATION,
  )

  const formulaMap = new Map<string, string>(
    calcPlaceholders.map((p) => [p.token, p.config.formula]),
  )

  const cycles = detectCircularDependencies(formulaMap)
  const resolved: Record<string, string> = { ...userValues }

  for (const p of calcPlaceholders) {
    if (cycles.includes(p.token)) {
      resolved[p.token] = '[Zirkuläre Abhängigkeit]'
      continue
    }

    const cfg = p.config
    const result = evaluateFormula(cfg.formula, resolved)

    if (result instanceof Error) {
      resolved[p.token] = `[Fehler: ${result.message}]`
    } else {
      const formatted = result.toFixed(cfg.precision)
      resolved[p.token] = cfg.unit ? `${formatted} ${cfg.unit}` : formatted
    }
  }

  return resolved
}

/**
 * Berechnet einen einzelnen Formel-Platzhalter für Echtzeit-Vorschau.
 * @param formula - Formel-String
 * @param precision - Dezimalstellen
 * @param unit - Einheit (z.B. "€")
 * @param values - Aktuelle Values-Map
 * @returns Formatiertes Ergebnis oder Fehlermeldung
 */
export function computeSingleFormula(
  formula: string,
  precision: number,
  unit: string,
  values: Record<string, string>,
): string {
  if (!formula.trim()) return ''
  const result = evaluateFormula(formula, values)
  if (result instanceof Error) return `[${result.message}]`
  const formatted = result.toFixed(precision)
  return unit ? `${formatted} ${unit}` : formatted
}
