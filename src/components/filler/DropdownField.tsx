/**
 * ==========================================
 * DATEI: components/filler/DropdownField.tsx
 * ZWECK: Dropdown-Auswahlfeld für einen Platzhalter beim Befüllen
 * ==========================================
 */
import { Select } from '../common/Select'

interface DropdownFieldProps {
  label: string
  value: string
  options: string[]
  onChange: (value: string) => void
}

/**
 * Dropdown für Platzhalter-Werte aus konfigurierten Optionen.
 * @param label - Anzeigename des Platzhalters
 * @param value - Aktuell ausgewählter Wert
 * @param options - Auswahloptionen
 * @param onChange - Callback bei Auswahl
 */
export function DropdownField({ label, value, options, onChange }: DropdownFieldProps) {
  const selectOptions = [
    { value: '', label: '– Bitte wählen –' },
    ...options.map((opt) => ({ value: opt, label: opt })),
  ]

  return (
    <Select
      label={label}
      value={value}
      options={selectOptions}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
