/**
 * ==========================================
 * DATEI: utils/styleUtils.ts
 * ZWECK: Hilfsfunktionen für Text-Styles und Abschnittdarstellung
 * ==========================================
 */
import { SECTION_STYLES } from '../constants'
import type { SectionStyle } from '../types'

/** Menschenlesbare Label für jeden Style */
export const STYLE_LABELS: Record<SectionStyle, string> = {
  [SECTION_STYLES.H1]: 'Überschrift 1',
  [SECTION_STYLES.H2]: 'Überschrift 2',
  [SECTION_STYLES.H3]: 'Überschrift 3',
  [SECTION_STYLES.PARAGRAPH]: 'Absatz',
  [SECTION_STYLES.BOLD]: 'Fett',
  [SECTION_STYLES.ITALIC]: 'Kursiv',
  [SECTION_STYLES.UNDERLINE]: 'Unterstrichen',
}

/**
 * Gibt das passende HTML-Tag für einen SectionStyle zurück.
 * @param style - Der Abschnitt-Style
 * @returns HTML-Tag-String (ohne </>)
 */
export function styleToHtmlTag(style: SectionStyle): string {
  switch (style) {
    case SECTION_STYLES.H1: return 'h1'
    case SECTION_STYLES.H2: return 'h2'
    case SECTION_STYLES.H3: return 'h3'
    case SECTION_STYLES.BOLD: return 'strong'
    case SECTION_STYLES.ITALIC: return 'em'
    case SECTION_STYLES.UNDERLINE: return 'u'
    default: return 'p'
  }
}

/**
 * Gibt Tailwind-Klassen für die Vorschaudarstellung eines Styles zurück.
 * @param style - Der Abschnitt-Style
 * @returns Tailwind-CSS-Klassen
 */
export function styleToCssClasses(style: SectionStyle): string {
  switch (style) {
    case SECTION_STYLES.H1: return 'text-2xl font-bold mt-4 mb-2'
    case SECTION_STYLES.H2: return 'text-xl font-semibold mt-3 mb-2'
    case SECTION_STYLES.H3: return 'text-lg font-medium mt-2 mb-1'
    case SECTION_STYLES.BOLD: return 'font-bold'
    case SECTION_STYLES.ITALIC: return 'italic'
    case SECTION_STYLES.UNDERLINE: return 'underline'
    default: return 'mb-2'
  }
}
