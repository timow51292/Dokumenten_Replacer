/**
 * ==========================================
 * DATEI: components/filler/CalculationField.tsx
 * ZWECK: Read-only Berechnungs-Feld mit live berechnetem Wert
 * ==========================================
 */
interface CalculationFieldProps {
  label: string
  formula: string
  computedValue: string
}

/**
 * Zeigt das berechnete Ergebnis einer Formel als nicht editierbares Feld an.
 * @param label - Anzeigename des Platzhalters
 * @param formula - Formel-String zur Information
 * @param computedValue - Aktuell berechneter Wert
 */
export function CalculationField({ label, formula, computedValue }: CalculationFieldProps) {
  const isError = computedValue.startsWith('[')

  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <div className={`border rounded-md px-3 py-2 text-sm bg-gray-50 ${isError ? 'border-red-300 text-red-700' : 'border-gray-200 text-gray-800'}`}>
        {computedValue || <span className="text-gray-400 italic">Wird berechnet…</span>}
      </div>
      <p className="text-xs text-gray-400 font-mono">{formula}</p>
    </div>
  )
}
