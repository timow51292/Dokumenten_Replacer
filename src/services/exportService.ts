/**
 * ==========================================
 * DATEI: services/exportService.ts
 * ZWECK: Exportiert befülltes Dokument + Anhänge als .docx-Dateien in einem ZIP.
 *        Der Hauptvertrag wird via docxtemplater direkt aus der Original-.docx
 *        erzeugt — Platzhalter werden im OOXML ersetzt, alle Formatierung bleibt
 *        unangetastet erhalten. Deckblatt und App-Anhänge bleiben HTML→docx.js,
 *        da sie von der App selbst kontrolliert werden.
 * ==========================================
 */
import PizZip from 'pizzip'
import Docxtemplater from 'docxtemplater'
import JSZip from 'jszip'
import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  type IParagraphOptions,
} from 'docx'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { renderAppendixContent } from '../utils/appendixUtils'
import { renderCoverPageHtml } from '../utils/coverPageUtils'
import { base64ToArrayBuffer } from '../utils/fileUtils'
import { PDF_CONFIG } from '../constants'
import type { Template, CoverPage, Appendix } from '../types'

const PLACEHOLDER_DELIMITERS = { start: '$$', end: '$$' } as const

/**
 * Exportiert Deckblatt, befüllten Hauptvertrag und ausgewählte Anhänge als
 * separate .docx-Dateien in einer ZIP-Datei (Download). Dateinamen sind
 * fortlaufend nummeriert, damit die Reihenfolge/Nummerierung erhalten bleibt.
 * @param template - Vorlage mit Original-.docx (fileData)
 * @param values - Aufgelöste Platzhalter-Werte
 * @param coverPage - Deckblatt-Daten
 * @param appendices - Ausgewählte Anhänge (Reihenfolge bestimmt Nummerierung)
 * @param filename - Ziel-Name für das ZIP (ohne .zip)
 */
export async function toDocx(
  template: Template,
  values: Record<string, string>,
  coverPage: CoverPage,
  appendices: Appendix[],
  filename: string,
): Promise<void> {
  const zip = new JSZip()
  let sequence = 1

  const coverBlob = await coverPageToDocxBlob(coverPage)
  zip.file(numberedFileName(sequence++, 'Deckblatt'), coverBlob)

  const contractBlob = renderContractDocx(template, values)
  zip.file(numberedFileName(sequence++, sanitizeFileName(template.name)), contractBlob)

  for (const appendix of appendices) {
    const appendixBlob = await appendixToDocxBlob(appendix, values, coverPage)
    zip.file(numberedFileName(sequence++, `Anlage_${sanitizeFileName(appendix.title)}`), appendixBlob)
  }

  const zipBlob = await zip.generateAsync({ type: 'blob' })
  triggerDownload(zipBlob, `${filename}.zip`, 'application/zip')
}

/**
 * Ersetzt alle $$TOKEN$$-Platzhalter direkt im OOXML der Original-.docx.
 * Formatierung außerhalb der Platzhalter-Stellen bleibt dabei unverändert.
 * @param template - Vorlage mit Base64-kodierter Original-.docx (fileData)
 * @param values - Aufgelöste Platzhalter-Werte
 * @returns Fertiges .docx als Blob
 */
function renderContractDocx(template: Template, values: Record<string, string>): Blob {
  const arrayBuffer = base64ToArrayBuffer(template.fileData)
  const zip = new PizZip(arrayBuffer)
  const doc = new Docxtemplater(zip, {
    delimiters: PLACEHOLDER_DELIMITERS,
    paragraphLoop: true,
    linebreaks: true,
    nullGetter: (part: { value: string }) => `$$${part.value}$$`,
  })

  doc.render(values)

  return doc.getZip().generate({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  })
}

/**
 * Rendert das Deckblatt (HTML → docx.js) als eigenständiges .docx.
 * @param coverPage - Deckblatt-Daten
 */
async function coverPageToDocxBlob(coverPage: CoverPage): Promise<Blob> {
  const paragraphs = htmlToParagraphs(renderCoverPageHtml(coverPage))
  return buildAppDocxBlob(paragraphs)
}

/**
 * Rendert einen einzelnen Anhang (HTML → docx.js) als eigenständiges .docx.
 * @param appendix - Der Anhang
 * @param values - Aufgelöste Platzhalter-Werte
 * @param coverPage - Deckblatt-Daten (für Vermieter/Mieter-Tokens im Anhang)
 */
async function appendixToDocxBlob(
  appendix: Appendix,
  values: Record<string, string>,
  coverPage: CoverPage,
): Promise<Blob> {
  const html = renderAppendixContent(appendix, values, coverPage)
  const paragraphs = htmlToParagraphs(html)
  return buildAppDocxBlob(paragraphs)
}

/**
 * Baut ein .docx aus einer Liste von docx.js-Paragraphen mit einheitlichem
 * Standard-Stil (Times New Roman, 12pt).
 * @param children - Paragraph-Objekte
 */
async function buildAppDocxBlob(children: Paragraph[]): Promise<Blob> {
  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: 24 },
          paragraph: { spacing: { line: 360 } },
        },
      },
    },
    sections: [{ children }],
  })
  return Packer.toBlob(doc)
}

/**
 * Exportiert HTML-Inhalt als PDF via html2canvas + jsPDF.
 * Rendert den übergebenen HTML-String in einen frischen temporären Container —
 * kein DOM-Clone, keine Viewport-/Overflow-Abhängigkeiten.
 * @param fullHtml - Fertiger HTML-String mit allen Seiten (inkl. contract-page-Klassen)
 * @param filename - Ziel-Dateiname (ohne .pdf)
 */
export async function toPdf(fullHtml: string, filename: string): Promise<void> {
  // A4 in Pixel bei 96 dpi: 210mm = 794px
  const A4_WIDTH_PX = 794

  const container = document.createElement('div')
  container.style.cssText = [
    'position:fixed',
    'left:-99999px',
    'top:0',
    `width:${A4_WIDTH_PX}px`,
    'overflow:visible',
    'background:#fff',
  ].join(';')
  container.innerHTML = fullHtml
  document.body.appendChild(container)

  // Warten bis der Browser die Styles angewendet hat
  await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

  const renderHeight = container.scrollHeight

  let canvas: HTMLCanvasElement | null = null
  try {
    canvas = await html2canvas(container, {
      scale: PDF_CONFIG.CANVAS_SCALE,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: A4_WIDTH_PX,
      height: renderHeight,
      windowWidth: A4_WIDTH_PX,
      windowHeight: renderHeight,
      scrollX: 0,
      scrollY: 0,
      logging: false,
    })
  } finally {
    document.body.removeChild(container)
  }

  if (!canvas) throw new Error('PDF-Rendering fehlgeschlagen.')

  const imgData = canvas.toDataURL('image/jpeg', 0.92)
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })

  const pageWidthMm = pdf.internal.pageSize.getWidth()
  const pageHeightMm = pdf.internal.pageSize.getHeight()
  const pxPerMm = A4_WIDTH_PX / pageWidthMm
  const totalHeightMm = renderHeight / pxPerMm

  let offsetMm = 0
  let remainingMm = totalHeightMm - pageHeightMm

  pdf.addImage(imgData, 'JPEG', 0, offsetMm, pageWidthMm, totalHeightMm)

  while (remainingMm > 0) {
    offsetMm -= pageHeightMm
    pdf.addPage()
    pdf.addImage(imgData, 'JPEG', 0, offsetMm, pageWidthMm, totalHeightMm)
    remainingMm -= pageHeightMm
  }

  pdf.save(`${filename}.pdf`)
}

// ── Interne Hilfsfunktionen ──────────────────────────────────────────────────

/**
 * Wandelt einen HTML-String in eine Liste von docx-Paragraph-Objekten um.
 * Unterstützt: h1, h2, h3, p, strong, em, u, br, table/tr/td (einfach).
 * Wird ausschließlich für App-generierte Inhalte (Deckblatt, Standard-Anhänge)
 * genutzt — nicht für Nutzer-Word-Dokumente.
 * @param html - HTML-String
 * @returns Array von docx Paragraph-Objekten
 */
function htmlToParagraphs(html: string): Paragraph[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html')
  const paragraphs: Paragraph[] = []

  for (const node of Array.from(doc.body.childNodes)) {
    collectParagraphsFromNode(node, paragraphs)
  }

  return paragraphs
}

/**
 * Sammelt Paragraph-Objekte aus einem DOM-Node (rekursiv für Container wie table/tr/td).
 * @param node - DOM-Node
 * @param out - Ziel-Array, wird befüllt
 */
function collectParagraphsFromNode(node: Node, out: Paragraph[]): void {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent?.trim()
    if (text) out.push(new Paragraph({ children: [new TextRun(text)] }))
    return
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return

  const el = node as Element
  const tag = el.tagName.toLowerCase()

  if (tag === 'table' || tag === 'tbody' || tag === 'thead' || tag === 'tr') {
    for (const child of Array.from(el.childNodes)) collectParagraphsFromNode(child, out)
    return
  }

  const para = elementToParagraph(el)
  if (para) out.push(para)
}

/**
 * Wandelt ein einzelnes HTML-Element in ein docx Paragraph-Objekt um.
 * @param el - HTML-Element
 * @returns Paragraph oder null bei leerem Inhalt
 */
function elementToParagraph(el: Element): Paragraph | null {
  const tag = el.tagName.toLowerCase()
  const runs = collectTextRuns(el)

  if (runs.length === 0) return null

  let headingLevel: (typeof HeadingLevel)[keyof typeof HeadingLevel] | undefined
  switch (tag) {
    case 'h1': headingLevel = HeadingLevel.HEADING_1; break
    case 'h2': headingLevel = HeadingLevel.HEADING_2; break
    case 'h3': headingLevel = HeadingLevel.HEADING_3; break
    default: break
  }

  const options: IParagraphOptions = { children: runs, heading: headingLevel }
  return new Paragraph(options)
}

interface RunStyle {
  bold: boolean
  italics: boolean
  underline: boolean
}

/**
 * Sammelt rekursiv alle TextRun-Objekte aus einem Element.
 * @param node - DOM-Node
 * @param style - Vererbte Style-Flags
 * @returns Liste von TextRun-Objekten
 */
function collectTextRuns(node: Node, style: RunStyle = { bold: false, italics: false, underline: false }): TextRun[] {
  const runs: TextRun[] = []

  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent ?? ''
      if (text) {
        runs.push(new TextRun({
          text,
          bold: style.bold || undefined,
          italics: style.italics || undefined,
          underline: style.underline ? {} : undefined,
        }))
      }
    } else if (child.nodeType === Node.ELEMENT_NODE) {
      const tag = (child as Element).tagName.toLowerCase()
      const childStyle: RunStyle = {
        bold: style.bold || tag === 'strong' || tag === 'b',
        italics: style.italics || tag === 'em' || tag === 'i',
        underline: style.underline || tag === 'u',
      }
      if (tag === 'br') {
        runs.push(new TextRun({ break: 1 }))
      } else {
        runs.push(...collectTextRuns(child, childStyle))
      }
    }
  }

  return runs
}

/**
 * Erzeugt einen fortlaufend nummerierten Dateinamen für den ZIP-Export.
 * @param sequence - Laufende Nummer (1-basiert)
 * @param baseName - Basis-Dateiname ohne Endung
 */
function numberedFileName(sequence: number, baseName: string): string {
  const padded = String(sequence).padStart(2, '0')
  return `${padded}_${baseName}.docx`
}

/**
 * Entfernt Zeichen aus einem String, die in Dateinamen problematisch sind.
 * @param name - Roher Name
 */
function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '_').trim() || 'Dokument'
}

/**
 * Löst einen Datei-Download im Browser aus.
 * @param blob - Dateiinhalt
 * @param filename - Dateiname
 * @param mimeType - MIME-Typ
 */
function triggerDownload(blob: Blob, filename: string, mimeType: string): void {
  const url = URL.createObjectURL(new Blob([blob], { type: mimeType }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
