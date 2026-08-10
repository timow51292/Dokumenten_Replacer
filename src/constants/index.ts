/**
 * ==========================================
 * DATEI: constants/index.ts
 * ZWECK: Zentrale Konstanten — kein Magic String im restlichen Code
 * ==========================================
 */

export const PLACEHOLDER_REGEX = /\{\{([\p{L}\p{N}_]+)\}\}/gu

export const FIELD_TYPES = {
  DROPDOWN: 'dropdown',
  TEXT: 'text',
  CALCULATION: 'calculation',
} as const

export const STORAGE = {
  TEMPLATE_FILE_EXTENSION: '.vorlage.json',
  DRAFT_FILE_EXTENSION: '.entwurf.json',
  TEMPLATE_MIME: 'application/json',
} as const

export const LIMITS = {
  MAX_SOURCE_FILE_BYTES: 5_000_000,
  MAX_DROPDOWN_OPTIONS: 50,
  MAX_FORMULA_LENGTH: 500,
  MAX_TEMPLATE_NAME_LENGTH: 100,
} as const

export const ACCEPTED_SOURCE_EXTENSIONS = ['.docx'] as const

export const FORMULA_ALLOWED_CHARS_REGEX = /^[\s\w{}+\-*/().]+$/

export const EXPORT_FORMATS = {
  DOCX: 'docx',
  PDF: 'pdf',
} as const

export const PDF_CONFIG = {
  A4_WIDTH_PX: 794,
  CANVAS_SCALE: 2,
} as const

export const UI_MESSAGES = {
  SUCCESS_TEMPLATE_SAVED: 'Vorlage wurde gespeichert.',
  SUCCESS_DRAFT_SAVED: 'Entwurf wurde gespeichert.',
  SUCCESS_EXPORT_DOCX: 'Word-Dokumente wurden als ZIP exportiert.',
  SUCCESS_EXPORT_PDF: 'PDF wurde exportiert.',
  ERROR_FILE_TOO_LARGE: `Datei zu groß. Maximum: ${5_000_000 / 1_000_000} MB.`,
  ERROR_UNSUPPORTED_FILE: 'Nur .docx Dateien werden unterstützt.',
  ERROR_NO_PLACEHOLDERS: 'Keine Platzhalter ({{TOKEN}}) in der Datei gefunden.',
  ERROR_CIRCULAR_FORMULA: 'Zirkuläre Abhängigkeit in Formeln erkannt.',
  ERROR_FORMULA_INVALID: 'Formel enthält ungültige Zeichen oder Syntax.',
  ERROR_STORAGE_QUOTA: 'Speicherplatz erschöpft.',
  ERROR_FILE_ACCESS_DENIED: 'Dateizugriff verweigert oder abgebrochen.',
  WARNING_FIREFOX: 'Lokales Speichern wird nur in Chrome und Edge unterstützt. In Firefox können keine Dateien gespeichert werden.',
} as const
