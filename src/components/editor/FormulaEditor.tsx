/**
 * ==========================================
 * DATEI: components/editor/FormulaEditor.tsx
 * ZWECK: Formel-Eingabe mit Live-Validierung für Berechungs-Platzhalter
 * ==========================================
 */
import { useMemo } from 'react'
import { validateFormula } from '../../utils/formulaUtils'
import { Textarea } from '../common/Textarea'

interface FormulaEditorProps {
  formula: string
  knownTokens: string[]
  onChange: (formula: string) => void
}

/**
 * Textfeld für Formel-Eingabe mit Live-Validierung.
 * @param formula - Aktuelle Formel
 * @param knownTokens - Alle bekannten Platzhalter-Token
 * @param onChange - Callback bei Änderung
 */
export function FormulaEditor({ formula, knownTokens, onChange }: FormulaEditorProps) {
  const validation = useMemo(() => validateFormula(formula, knownTokens), [formula, knownTokens])

  return (
    <div className="space-y-2">
      <Textarea
        label="Formel"
        value={formula}
        onChange={(e) => onChange(e.target.value)}
        placeholder="z.B. {{Kaltmiete}} * 3"
        error={formula && !validation.valid ? validation.errors[0] : undefined}
      />
      {formula && validation.valid && (
        <p className="text-xs text-green-600">
          ✓ Gültige Formel — referenziert: {validation.referencedTokens.map((t) => `{{${t}}}`).join(', ') || 'keine Platzhalter'}
        </p>
      )}
      <p className="text-xs text-gray-500">
        Erlaubte Operatoren: +, -, *, / und Klammern. Platzhalter mit {'{{NAME}}'} referenzieren.
      </p>
    </div>
  )
}
