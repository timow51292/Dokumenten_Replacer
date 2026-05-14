/**
 * ==========================================
 * DATEI: components/filler/PlaceholderForm.tsx
 * ZWECK: Formular für alle Platzhalter-Werte eines Templates
 * ==========================================
 */
import { useMemo } from 'react'
import { FIELD_TYPES } from '../../constants'
import type { Placeholder, DropdownConfig, TextFieldConfig, CalculationConfig } from '../../types'
import { resolveAllValues, computeSingleFormula } from '../../services/calculationService'
import { TextField } from './TextField'
import { DropdownField } from './DropdownField'
import { CalculationField } from './CalculationField'

interface PlaceholderFormProps {
  placeholders: Placeholder[]
  values: Record<string, string>
  onChange: (values: Record<string, string>) => void
}

/**
 * Rendert je nach Platzhalter-Typ das passende Eingabefeld.
 * Berechnungs-Felder werden live aus anderen Werten berechnet.
 * @param placeholders - Alle Platzhalter der Vorlage
 * @param values - Aktuelle Werte-Map (Token → Wert)
 * @param onChange - Callback bei Wert-Änderung
 */
export function PlaceholderForm({ placeholders, values, onChange }: PlaceholderFormProps) {
  const resolvedValues = useMemo(
    () => resolveAllValues(placeholders, values),
    [placeholders, values],
  )

  function handleChange(token: string, value: string) {
    onChange({ ...values, [token]: value })
  }

  const editablePlaceholders = placeholders.filter((p) => p.config.fieldType !== FIELD_TYPES.CALCULATION)
  const calculationPlaceholders = placeholders.filter((p) => p.config.fieldType === FIELD_TYPES.CALCULATION)

  return (
    <div className="space-y-4">
      {editablePlaceholders.map((p) => {
        const cfg = p.config
        const value = values[p.token] ?? (cfg.fieldType !== FIELD_TYPES.CALCULATION ? cfg.defaultValue : '')

        if (cfg.fieldType === FIELD_TYPES.DROPDOWN) {
          return (
            <DropdownField
              key={p.id}
              label={p.label}
              value={value}
              options={(cfg as DropdownConfig).options}
              onChange={(v) => handleChange(p.token, v)}
            />
          )
        }
        return (
          <TextField
            key={p.id}
            label={p.label}
            value={value}
            multiline={(cfg as TextFieldConfig).multiline}
            onChange={(v) => handleChange(p.token, v)}
          />
        )
      })}

      {calculationPlaceholders.length > 0 && (
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Berechnete Felder</p>
          {calculationPlaceholders.map((p) => {
            const cfg = p.config as CalculationConfig
            const computed = computeSingleFormula(cfg.formula, cfg.precision, cfg.unit, resolvedValues)
            return (
              <CalculationField
                key={p.id}
                label={p.label}
                formula={cfg.formula}
                computedValue={computed}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
