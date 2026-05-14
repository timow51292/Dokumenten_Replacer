/**
 * ==========================================
 * DATEI: data/appendices/betrkv.ts
 * ZWECK: Gesetzliche Betriebskostenverordnung (BetrKV) als Standard-Anhang
 *        Inhalt wird im nächsten Schritt befüllt.
 * ==========================================
 */
import type { Appendix } from '../../types'

/**
 * Liefert die Standard-Betriebskostenverordnung als Appendix-Objekt.
 */
export function getDefaultBetrkv(): Appendix {
  return {
    id: 'standard-betrkv',
    type: 'betrkv',
    title: 'Gesetzliche Betriebskostenverordnung (BetrKV)',
    content: '', // TODO: Inhalt im nächsten Schritt
    tableHeaders: [],
    tableRows: [],
  }
}
