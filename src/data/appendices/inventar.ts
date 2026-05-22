/**
 * ==========================================
 * DATEI: data/appendices/inventar.ts
 * ZWECK: Standard-Inventarverzeichnis für WG-Wohnungen
 *        Nutzungsdauern nach BMF AfA-Tabellen (§ 7 EStG)
 * ==========================================
 */
import { v4 as uuidv4 } from 'uuid'
import type { Appendix, InventoryItem } from '../../types'

const CURRENT_YEAR = new Date().getFullYear()

/**
 * Standard-Inventargegenstände mit AfA-konformen Nutzungsdauern.
 * Quelle: BMF AfA-Tabelle "Allgemein verwendbare Anlagegüter" sowie
 *         Haushaltsgeräte-Tabelle (Stand 2024).
 */
const DEFAULT_ITEMS: Omit<InventoryItem, 'id'>[] = [
  {
    name: 'Waschmaschine',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 10,  // BMF AfA: Waschmaschinen 10 Jahre
    condition: 'neu',
    included: true,
    notes: '',
  },
  {
    name: 'Trockner',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 10,  // BMF AfA: Wäschetrockner 10 Jahre
    condition: 'neu',
    included: true,
    notes: '',
  },
  {
    name: 'Fernseher',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 7,   // BMF AfA: Fernsehgeräte 7 Jahre
    condition: 'neu',
    included: false,
    notes: '',
  },
  {
    name: 'Schränke',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 13,  // BMF AfA: Büro-/Wohnmöbel 13 Jahre
    condition: 'neu',
    included: false,
    notes: '',
  },
  {
    name: 'Staubsauger',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 7,   // BMF AfA: Elektrogeräte für den Haushalt 7 Jahre
    condition: 'neu',
    included: true,
    notes: '',
  },
  {
    name: 'Küchenutensilien (Set)',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 5,   // BMF AfA: Gebrauchsgüter Haushalt ~5 Jahre
    condition: 'neu',
    included: true,
    notes: 'z.B. Töpfe, Pfannen, Besteck, Geschirr',
  },
  {
    name: 'Putzzeug (Set)',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 3,   // Verbrauchsgüter, kurze Lebensdauer
    condition: 'neu',
    included: true,
    notes: 'z.B. Mopp, Eimer, Reinigungsmittel',
  },
  {
    name: 'Kühlschrank',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 15,  // BMF AfA: Kühlschränke 15 Jahre
    condition: 'neu',
    included: false,
    notes: '',
  },
  {
    name: 'Herd / Kochfeld',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 15,  // BMF AfA: Elektroherd 15 Jahre
    condition: 'neu',
    included: false,
    notes: '',
  },
  {
    name: 'Geschirrspüler',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 10,  // BMF AfA: Spülmaschinen 10 Jahre
    condition: 'neu',
    included: false,
    notes: '',
  },
  {
    name: 'Mikrowelle',
    quantity: 1,
    purchaseValue: 0,
    purchaseYear: CURRENT_YEAR,
    usefulLifeYears: 7,
    condition: 'neu',
    included: false,
    notes: '',
  },
]

/**
 * Liefert das Standard-Inventarverzeichnis als Appendix-Objekt.
 * Nicht per Default ausgewählt (relevant für WG-Wohnungen).
 */
export function getDefaultInventar(): Appendix {
  return {
    id: 'standard-inventar',
    type: 'inventar',
    title: 'Inventarverzeichnis',
    content: '',
    tableHeaders: [],
    tableRows: [],
    inventoryItems: DEFAULT_ITEMS.map((item) => ({ ...item, id: uuidv4() })),
  }
}
