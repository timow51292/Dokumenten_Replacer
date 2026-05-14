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
}

export type FormulaValidationResult = {
  valid: boolean
  errors: string[]
  referencedTokens: string[]
}
