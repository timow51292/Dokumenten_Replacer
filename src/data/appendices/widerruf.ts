/**
 * ==========================================
 * DATEI: data/appendices/widerruf.ts
 * ZWECK: Standard-Widerrufsbelehrung als Vorlage-Anhang
 *        Inhalt wird im nächsten Schritt befüllt.
 * ==========================================
 */
import type { Appendix } from '../../types'

/**
 * Liefert die Standard-Widerrufsbelehrung als Appendix-Objekt.
 * Platzhalter wie {{VERMIETER_NAME}} werden beim Befüllen ersetzt.
 */
export function getDefaultWiderruf(): Appendix {
  return {
    id: 'standard-widerruf',
    type: 'widerruf',
    title: 'Widerrufsbelehrung',
    content: '', // TODO: Inhalt im nächsten Schritt
    tableHeaders: [],
    tableRows: [],
  }
}
