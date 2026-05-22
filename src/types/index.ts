/**
 * ==========================================
 * DATEI: types/index.ts
 * ZWECK: Alle TypeScript-Interfaces und -Typen der App
 * ==========================================
 */
import { FIELD_TYPES, SECTION_STYLES } from '../constants'

export type FieldType = (typeof FIELD_TYPES)[keyof typeof FIELD_TYPES]
export type SectionStyle = (typeof SECTION_STYLES)[keyof typeof SECTION_STYLES]

export interface DropdownConfig {
  readonly fieldType: 'dropdown'
  options: string[]
  defaultValue: string
}

export interface TextFieldConfig {
  readonly fieldType: 'text'
  defaultValue: string
  multiline: boolean
}

export interface CalculationConfig {
  readonly fieldType: 'calculation'
  formula: string
  precision: number
  unit: string
}

export type FieldConfig = DropdownConfig | TextFieldConfig | CalculationConfig

export interface Placeholder {
  id: string
  token: string
  label: string
  config: FieldConfig
  occurrences: number
}

export interface TextSection {
  id: string
  content: string
  style: SectionStyle
  insertAfterToken?: string
}

/** Ein Mieter mit strukturierten Feldern */
export interface Tenant {
  id: string
  firstName: string
  lastName: string
  address: string
}

/** Vertragstyp: bestimmt Bezeichnungen auf Deckblatt und rechtliche Hinweise */
export type ContractType = 'wohnraum' | 'gewerbe'

/** Deckblatt-Daten des Mietvertrags */
export interface CoverPage {
  contractType: ContractType
  landlordName: string
  landlordAddress: string
  landlordLabel: string
  contractTitle: string
  tenants: Tenant[]
}

/** Typ eines Anhangs */
export type AppendixType =
  | 'widerruf'        // Widerrufsbelehrung
  | 'dsgvo'           // Datenschutz-Einwilligung
  | 'betrkv'          // Betriebskostenverordnung
  | 'inventar'        // Inventarverzeichnis
  | 'image'           // Bild/Plan (PNG, JPG)
  | 'custom'          // Freier Anhang (Word/Text)

/** Zeile in einer Inventar-Tabelle */
export interface TableRow {
  id: string
  cells: string[]
}

/**
 * Ein einzelner Inventargegenstand mit gesetzlichen Abschreibungsdaten.
 * Abschreibungsdauer nach AfA-Tabellen (§ 7 EStG).
 */
export interface InventoryItem {
  id: string
  /** Gegenstand / Bezeichnung */
  name: string
  /** Anzahl der Gegenstände */
  quantity: number
  /** Anschaffungswert in Euro (pro Stück) */
  purchaseValue: number
  /** Anschaffungsjahr (YYYY) */
  purchaseYear: number
  /** Nutzungsdauer in Jahren (AfA-Tabelle) */
  usefulLifeYears: number
  /** Zustand bei Übergabe: "neu", "gut", "gebraucht" */
  condition: 'neu' | 'gut' | 'gebraucht'
  /** Gegenstände ist im Inventarverzeichnis enthalten (Haken) */
  included: boolean
  /** Freitext-Notizen */
  notes: string
}

/** Ein Anhang zum Mietvertrag */
export interface Appendix {
  id: string
  type: AppendixType
  title: string
  /** Freitext-Inhalt mit $$TOKEN-Unterstützung (für text-basierte Anhänge) */
  content: string
  /** Spalten-Header für type='table' (Legacy) */
  tableHeaders: string[]
  /** Zeilen für type='table' (Legacy) */
  tableRows: TableRow[]
  /** Inventar-Gegenstände für type='inventar' */
  inventoryItems?: InventoryItem[]
  /** Base64-kodierter Dateiinhalt für type='image' */
  fileDataUrl?: string
  /** Originaldateiname für type='image' oder type='custom' */
  fileName?: string
}

/** Tiefste Ebene: aa), bb) oder i., ii. */
export interface ContractSubSubItem {
  id: string
  content: string
}

/** Zweite Ebene innerhalb einer Klausel: a), b), c) */
export interface ContractSubItem {
  id: string
  content: string
  subSubItems: ContractSubSubItem[]
}

/** Erste Ebene innerhalb eines Paragraphen: (1), (2), (3) */
export interface ContractClause {
  id: string
  content: string
  subItems: ContractSubItem[]
}

/** Paragraph: § 1 Mietgegenstand — Nummer wird aus Array-Position berechnet */
export interface ContractParagraph {
  id: string
  title: string
  clauses: ContractClause[]
}

export interface Template {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  sourceFileName: string
  rawHtml: string
  placeholders: Placeholder[]
  additionalSections: TextSection[]
  contractParagraphs: ContractParagraph[]
  coverPage: CoverPage
  appendices: Appendix[]
}

export interface DocumentDraft {
  id: string
  templateId: string
  name: string
  createdAt: string
  updatedAt: string
  values: Record<string, string>
  additionalSections: TextSection[]
  contractParagraphs: ContractParagraph[]
  coverPage: CoverPage
  appendices: Appendix[]
}

export interface UIState {
  isLoading: boolean
  loadingMessage: string
  error: string | null
  successMessage: string | null
}

export interface AppState {
  templates: Template[]
  drafts: DocumentDraft[]
  activeTemplate: Template | null
  activeDraft: DocumentDraft | null
  ui: UIState
}

export type ParseResult = {
  rawHtml: string
  placeholders: Placeholder[]
  contractParagraphs: ContractParagraph[]
}

export type FormulaValidationResult = {
  valid: boolean
  errors: string[]
  referencedTokens: string[]
}
