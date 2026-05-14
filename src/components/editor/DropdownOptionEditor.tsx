/**
 * ==========================================
 * DATEI: components/editor/DropdownOptionEditor.tsx
 * ZWECK: Listet und bearbeitet die Optionen eines Dropdown-Feldes
 * ==========================================
 */
import { useState } from 'react'
import { LIMITS } from '../../constants'
import { Button } from '../common/Button'
import { Input } from '../common/Input'

interface DropdownOptionEditorProps {
  options: string[]
  onChange: (options: string[]) => void
}

/**
 * Editor für Dropdown-Optionen: hinzufügen, entfernen.
 * @param options - Aktuelle Optionsliste
 * @param onChange - Callback bei Änderung
 */
export function DropdownOptionEditor({ options, onChange }: DropdownOptionEditorProps) {
  const [newOption, setNewOption] = useState('')

  function addOption() {
    const trimmed = newOption.trim()
    if (!trimmed || options.includes(trimmed)) return
    if (options.length >= LIMITS.MAX_DROPDOWN_OPTIONS) return
    onChange([...options, trimmed])
    setNewOption('')
  }

  function removeOption(index: number) {
    const updated = [...options]
    updated.splice(index, 1)
    onChange(updated)
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-gray-600">Optionen ({options.length}/{LIMITS.MAX_DROPDOWN_OPTIONS})</p>
      <ul className="space-y-1">
        {options.map((opt, i) => (
          <li key={i} className="flex items-center gap-2 bg-gray-50 rounded px-2 py-1 text-sm">
            <span className="flex-1 truncate">{opt}</span>
            <button
              type="button"
              onClick={() => removeOption(i)}
              aria-label={`Option "${opt}" entfernen`}
              className="text-gray-400 hover:text-red-500 cursor-pointer"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Input
          value={newOption}
          onChange={(e) => setNewOption(e.target.value)}
          placeholder="Neue Option..."
          className="flex-1"
          onKeyDown={(e) => e.key === 'Enter' && addOption()}
        />
        <Button
          type="button"
          variant="secondary"
          onClick={addOption}
          disabled={!newOption.trim() || options.length >= LIMITS.MAX_DROPDOWN_OPTIONS}
        >
          Hinzufügen
        </Button>
      </div>
    </div>
  )
}
