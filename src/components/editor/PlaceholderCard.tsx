/**
 * ==========================================
 * DATEI: components/editor/PlaceholderCard.tsx
 * ZWECK: Konfigurationskarte für einen einzelnen Platzhalter
 * ==========================================
 */
import { FIELD_TYPES } from '../../constants'
import type { Placeholder, FieldConfig, DropdownConfig, TextFieldConfig, CalculationConfig } from '../../types'
import { Input } from '../common/Input'
import { Select } from '../common/Select'
import { DropdownOptionEditor } from './DropdownOptionEditor'
import { FormulaEditor } from './FormulaEditor'

interface PlaceholderCardProps {
  placeholder: Placeholder
  allTokens: string[]
  onChange: (updated: Placeholder) => void
}

const FIELD_TYPE_OPTIONS = [
  { value: FIELD_TYPES.TEXT, label: 'Textfeld' },
  { value: FIELD_TYPES.DROPDOWN, label: 'Dropdown' },
  { value: FIELD_TYPES.CALCULATION, label: 'Berechnung' },
]

/**
 * Karte zur Konfiguration eines Platzhalters (Typ, Label, Default, Optionen/Formel).
 * @param placeholder - Der zu konfigurierende Platzhalter
 * @param allTokens - Alle bekannten Token (für Formel-Validierung)
 * @param onChange - Callback bei Änderung
 */
export function PlaceholderCard({ placeholder, allTokens, onChange }: PlaceholderCardProps) {
  function updateConfig(config: FieldConfig) {
    onChange({ ...placeholder, config })
  }

  function handleTypeChange(newType: string) {
    if (newType === FIELD_TYPES.DROPDOWN) {
      updateConfig({ fieldType: 'dropdown', options: [], defaultValue: '' })
    } else if (newType === FIELD_TYPES.CALCULATION) {
      updateConfig({ fieldType: 'calculation', formula: '', precision: 2, unit: '' })
    } else {
      updateConfig({ fieldType: 'text', defaultValue: '', multiline: false })
    }
  }

  const cfg = placeholder.config

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="font-mono text-blue-700 font-medium text-sm">{`{{${placeholder.token}}}`}</span>
          <span className="ml-2 text-xs text-gray-400">({placeholder.occurrences}× im Dokument)</span>
        </div>
      </div>

      <Input
        label="Anzeigename"
        value={placeholder.label}
        onChange={(e) => onChange({ ...placeholder, label: e.target.value })}
        placeholder={placeholder.token}
      />

      <Select
        label="Feldtyp"
        value={cfg.fieldType}
        options={FIELD_TYPE_OPTIONS}
        onChange={(e) => handleTypeChange(e.target.value)}
      />

      {cfg.fieldType === FIELD_TYPES.DROPDOWN && (
        <>
          <DropdownOptionEditor
            options={(cfg as DropdownConfig).options}
            onChange={(opts) => updateConfig({ ...(cfg as DropdownConfig), options: opts })}
          />
          <Input
            label="Standard-Option"
            value={(cfg as DropdownConfig).defaultValue}
            onChange={(e) => updateConfig({ ...(cfg as DropdownConfig), defaultValue: e.target.value })}
            placeholder="Optional"
          />
        </>
      )}

      {cfg.fieldType === FIELD_TYPES.TEXT && (
        <>
          <Input
            label="Standardwert"
            value={(cfg as TextFieldConfig).defaultValue}
            onChange={(e) => updateConfig({ ...(cfg as TextFieldConfig), defaultValue: e.target.value })}
            placeholder="Optional"
          />
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={(cfg as TextFieldConfig).multiline}
              onChange={(e) => updateConfig({ ...(cfg as TextFieldConfig), multiline: e.target.checked })}
            />
            Mehrzeiliges Feld
          </label>
        </>
      )}

      {cfg.fieldType === FIELD_TYPES.CALCULATION && (
        <>
          <FormulaEditor
            formula={(cfg as CalculationConfig).formula}
            knownTokens={allTokens.filter((t) => t !== placeholder.token)}
            onChange={(formula) => updateConfig({ ...(cfg as CalculationConfig), formula })}
          />
          <div className="flex gap-3">
            <Input
              label="Dezimalstellen"
              type="number"
              min={0}
              max={10}
              value={String((cfg as CalculationConfig).precision)}
              onChange={(e) => updateConfig({ ...(cfg as CalculationConfig), precision: Number(e.target.value) })}
              className="w-28"
            />
            <Input
              label="Einheit"
              value={(cfg as CalculationConfig).unit}
              onChange={(e) => updateConfig({ ...(cfg as CalculationConfig), unit: e.target.value })}
              placeholder="z.B. €"
              className="w-24"
            />
          </div>
        </>
      )}
    </div>
  )
}
