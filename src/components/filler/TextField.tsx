/**
 * ==========================================
 * DATEI: components/filler/TextField.tsx
 * ZWECK: Freies Textfeld für einen Platzhalter beim Befüllen
 * ==========================================
 */
import { Input } from '../common/Input'
import { Textarea } from '../common/Textarea'

interface TextFieldProps {
  label: string
  value: string
  multiline: boolean
  onChange: (value: string) => void
}

/**
 * Ein- oder mehrzeiliges Textfeld für Platzhalter-Werte.
 * @param label - Anzeigename des Platzhalters
 * @param value - Aktueller Wert
 * @param multiline - Mehrzeilig (Textarea) oder einzeilig (Input)
 * @param onChange - Callback bei Wert-Änderung
 */
export function TextField({ label, value, multiline, onChange }: TextFieldProps) {
  if (multiline) {
    return (
      <Textarea
        label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    )
  }
  return (
    <Input
      label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  )
}
