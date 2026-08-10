/**
 * ==========================================
 * DATEI: services/parserService.ts
 * ZWECK: Liest eine hochgeladene .docx-Datei ein, extrahiert Platzhalter aus dem
 *        rohen OOXML (Formatierung wird dabei nie angefasst) und erzeugt eine
 *        separate HTML-Vorschau (rein zur Anzeige, ohne Einfluss auf den Export).
 * ==========================================
 */
import PizZip from 'pizzip'
import mammoth from 'mammoth'
import { ACCEPTED_SOURCE_EXTENSIONS, LIMITS, UI_MESSAGES } from '../constants'
import { extractPlaceholders } from '../utils/placeholderUtils'
import { arrayBufferToBase64 } from '../utils/fileUtils'
import type { ParseResult } from '../types'

const DOCUMENT_XML_PATH = 'word/document.xml'

/**
 * Parst eine hochgeladene .docx-Datei: liefert die Original-Datei als Base64
 * (Quelle der Wahrheit für den späteren Export) sowie die erkannten Platzhalter
 * und eine HTML-Vorschau.
 * @param file - Die hochgeladene .docx-Datei
 * @returns ParseResult mit fileData, placeholders und previewHtml
 * @throws Error bei nicht unterstütztem Format oder zu großer Datei
 */
export async function parseSourceFile(file: File): Promise<ParseResult> {
  validateFile(file)

  const arrayBuffer = await file.arrayBuffer()

  if (arrayBuffer.byteLength > LIMITS.MAX_SOURCE_FILE_BYTES) {
    throw new Error(UI_MESSAGES.ERROR_FILE_TOO_LARGE)
  }

  const documentXml = extractDocumentXmlText(arrayBuffer)
  const plainText = extractTextRunsFromXml(documentXml)
  const placeholders = extractPlaceholders(plainText)
  const previewHtml = await buildPreviewHtml(arrayBuffer)
  const fileData = arrayBufferToBase64(arrayBuffer)

  return { fileData, placeholders, previewHtml }
}

/**
 * Liest den reinen Textinhalt von word/document.xml aus einer .docx-Zip-Struktur.
 * Wird ausschließlich zur Platzhalter-Erkennung genutzt — die Original-Datei
 * selbst bleibt für den Export unangetastet.
 * @param arrayBuffer - Roh-Bytes der .docx-Datei
 * @returns Roher XML-Text von word/document.xml
 */
function extractDocumentXmlText(arrayBuffer: ArrayBuffer): string {
  try {
    const zip = new PizZip(arrayBuffer)
    const documentXml = zip.file(DOCUMENT_XML_PATH)
    if (!documentXml) {
      throw new Error(UI_MESSAGES.ERROR_UNSUPPORTED_FILE)
    }
    return documentXml.asText()
  } catch {
    throw new Error(UI_MESSAGES.ERROR_UNSUPPORTED_FILE)
  }
}

/**
 * Extrahiert und verkettet den Text aller <w:t>-Knoten aus dem Word-XML.
 * Ein {{TOKEN}} muss vollständig innerhalb eines <w:t>-Knotens stehen, um erkannt
 * zu werden (siehe Hinweis in FileUploadZone) — Knoten werden hier mit Zeilenumbruch
 * getrennt, damit über Knotengrenzen hinweg kein falscher Platzhalter entsteht.
 * @param xml - Roher Inhalt von word/document.xml
 * @returns Verketteter Klartext
 */
function extractTextRunsFromXml(xml: string): string {
  const TEXT_NODE_RE = /<w:t[^>]*>([\s\S]*?)<\/w:t>/g
  const parts: string[] = []
  let match: RegExpExecArray | null
  while ((match = TEXT_NODE_RE.exec(xml)) !== null) {
    parts.push(decodeXmlEntities(match[1]))
  }
  return parts.join('\n')
}

/**
 * Dekodiert die gängigen XML-Entities in einem Textknoten.
 * @param text - Roher Textinhalt eines <w:t>-Knotens
 * @returns Dekodierter Text
 */
function decodeXmlEntities(text: string): string {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

/**
 * Erzeugt eine HTML-Vorschau des Dokuments via mammoth.
 * Rein visuell — hat keinen Einfluss auf den späteren .docx-Export, der direkt
 * auf der Original-Datei arbeitet.
 * @param arrayBuffer - Roh-Bytes der .docx-Datei
 * @returns HTML-String für die Anzeige
 */
async function buildPreviewHtml(arrayBuffer: ArrayBuffer): Promise<string> {
  try {
    const result = await mammoth.convertToHtml({ arrayBuffer })
    return result.value
  } catch (err) {
    console.error(`Vorschau konnte nicht erzeugt werden: ${err instanceof Error ? err.message : err}`)
    return '<p class="text-gray-400 italic">Keine Vorschau verfügbar.</p>'
  }
}

/**
 * Prüft ob eine Datei ein unterstütztes Format hat.
 * @param file - Zu prüfende Datei
 */
function validateFile(file: File): void {
  const ext = getExtension(file.name)
  if (!(ACCEPTED_SOURCE_EXTENSIONS as readonly string[]).includes(ext)) {
    throw new Error(UI_MESSAGES.ERROR_UNSUPPORTED_FILE)
  }
}

/**
 * Gibt die Dateiendung in Kleinbuchstaben zurück.
 * @param filename - Dateiname
 * @returns Endung inklusive Punkt, z.B. ".docx"
 */
function getExtension(filename: string): string {
  const idx = filename.lastIndexOf('.')
  return idx >= 0 ? filename.slice(idx).toLowerCase() : ''
}
