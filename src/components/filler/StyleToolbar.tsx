/**
 * ==========================================
 * DATEI: components/filler/StyleToolbar.tsx
 * ZWECK: Style-Auswahl-Toolbar für Textabschnitte
 * ==========================================
 */
import { SECTION_STYLES } from '../../constants'
import type { SectionStyle } from '../../types'
import { STYLE_LABELS } from '../../utils/styleUtils'

interface StyleToolbarProps {
  selected: SectionStyle
  onChange: (style: SectionStyle) => void
}

const STYLE_ORDER: SectionStyle[] = [
  SECTION_STYLES.H1,
  SECTION_STYLES.H2,
  SECTION_STYLES.H3,
  SECTION_STYLES.PARAGRAPH,
  SECTION_STYLES.BOLD,
  SECTION_STYLES.ITALIC,
  SECTION_STYLES.UNDERLINE,
]

/**
 * Horizontale Toolbar zur Auswahl des Abschnitts-Styles.
 * @param selected - Aktuell gewählter Style
 * @param onChange - Callback bei Auswahl
 */
export function StyleToolbar({ selected, onChange }: StyleToolbarProps) {
  return (
    <div className="flex flex-wrap gap-1" role="toolbar" aria-label="Textstil auswählen">
      {STYLE_ORDER.map((style) => (
        <button
          key={style}
          type="button"
          onClick={() => onChange(style)}
          aria-pressed={selected === style}
          className={`px-3 py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
            selected === style
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
          }`}
        >
          {STYLE_LABELS[style]}
        </button>
      ))}
    </div>
  )
}
