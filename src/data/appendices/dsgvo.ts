/**
 * ==========================================
 * DATEI: data/appendices/dsgvo.ts
 * ZWECK: Schriftliche Einwilligung gemäß Datenschutz (DSGVO)
 *        Inhalt wird im nächsten Schritt befüllt.
 * ==========================================
 */
import type { Appendix } from '../../types'

/**
 * Liefert die Standard-Datenschutz-Einwilligung als Appendix-Objekt.
 */
export function getDefaultDsgvo(): Appendix {
  return {
    id: 'standard-dsgvo',
    type: 'dsgvo',
    title: 'Schriftliche Einwilligung gemäß Datenschutz',
    content: '', // TODO: Inhalt im nächsten Schritt
    tableHeaders: [],
    tableRows: [],
  }
}
