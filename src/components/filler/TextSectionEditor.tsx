/**
 * ==========================================
 * DATEI: components/filler/TextSectionEditor.tsx
 * ZWECK: Zusätzliche Textabschnitte hinzufügen, bearbeiten und löschen
 * ==========================================
 */
import { v4 as uuidv4 } from 'uuid'
import { SECTION_STYLES } from '../../constants'
import type { TextSection } from '../../types'
import { StyleToolbar } from './StyleToolbar'
import { Textarea } from '../common/Textarea'
import { Button } from '../common/Button'
import { styleToCssClasses, STYLE_LABELS } from '../../utils/styleUtils'

interface TextSectionEditorProps {
  sections: TextSection[]
  onChange: (sections: TextSection[]) => void
}

/**
 * Editor für zusätzliche Textabschnitte: Style wählen, Text eingeben, Abschnitte löschen.
 * @param sections - Aktuelle Abschnittsliste
 * @param onChange - Callback bei Änderung
 */
export function TextSectionEditor({ sections, onChange }: TextSectionEditorProps) {
  function addSection() {
    const newSection: TextSection = {
      id: uuidv4(),
      content: '',
      style: SECTION_STYLES.PARAGRAPH,
    }
    onChange([...sections, newSection])
  }

  function updateSection(id: string, partial: Partial<TextSection>) {
    onChange(sections.map((s) => (s.id === id ? { ...s, ...partial } : s)))
  }

  function removeSection(id: string) {
    onChange(sections.filter((s) => s.id !== id))
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Zusätzliche Abschnitte</h3>
        <Button variant="secondary" type="button" onClick={addSection}>
          + Abschnitt hinzufügen
        </Button>
      </div>

      {sections.length === 0 && (
        <p className="text-sm text-gray-400 italic">Noch keine Abschnitte hinzugefügt.</p>
      )}

      {sections.map((section) => (
        <div key={section.id} className="border border-gray-200 rounded-lg p-3 space-y-2 bg-white">
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs text-gray-500">{STYLE_LABELS[section.style]}</span>
            <button
              type="button"
              onClick={() => removeSection(section.id)}
              aria-label="Abschnitt entfernen"
              className="text-gray-400 hover:text-red-500 text-xs cursor-pointer"
            >
              Entfernen
            </button>
          </div>
          <StyleToolbar
            selected={section.style}
            onChange={(style) => updateSection(section.id, { style })}
          />
          <Textarea
            value={section.content}
            onChange={(e) => updateSection(section.id, { content: e.target.value })}
            placeholder="Textinhalt eingeben..."
            className={styleToCssClasses(section.style)}
          />
        </div>
      ))}
    </div>
  )
}
