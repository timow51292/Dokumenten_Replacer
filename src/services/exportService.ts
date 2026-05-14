/**
 * ==========================================
 * DATEI: services/exportService.ts
 * ZWECK: Exportiert befüllte Dokumente als .docx oder .pdf
 * ==========================================
 */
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
import { replacePlaceholders } from '../utils/placeholderUtils'
import { styleToHtmlTag } from '../utils/styleUtils'
import { PDF_CONFIG } from '../constants'
import type { Template, TextSection } from '../types'

/**
 * Exportiert ein befülltes Template als .docx-Datei (Download).
 * @param template - Vorlage mit rawHtml
 * @param values - Aufgelöste Platzhalter-Werte
 * @param additionalSections - Zusätzliche Textabschnitte
 * @param filename - Ziel-Dateiname (ohne .docx)
 */
export async function toDocx(
  template: Template,
  values: Record<string, string>,
  additionalSections: TextSection[],
  filename: string,
): Promise<void> {
  const filledHtml = replacePlaceholders(template.rawHtml, values)
  const sectionsHtml = additionalSections
    .map((s) => {
      const tag = styleToHtmlTag(s.style)
      return `<${tag}>${s.content}</${tag}>`
    })
    .join('\n')
  const fullHtml = filledHtml + (sectionsHtml ? '\n' + sectionsHtml : '')

  const paragraphs = htmlToParagraphs(fullHtml)
  const doc = new Document({ sections: [{ children: paragraphs }] })
  const blob = await Packer.toBlob(doc)
  triggerDownload(blob, `${filename}.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
}

/**
 * Exportiert die befüllte Vorschau als PDF (Download via html2canvas + jsPDF).
 * @param previewNode - DOM-Node der FilledPreview-Komponente
 * @param filename - Ziel-Dateiname (ohne .pdf)
 */
export async function toPdf(previewNode: HTMLElement, filename: string): Promise<void> {
  const canvas = await html2canvas(previewNode, {
    scale: PDF_CONFIG.CANVAS_SCALE,
    useCORS: true,
    backgroundColor: '#ffffff',
  })

  const imgData = canvas.toDataURL('image/png')
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'px', format: 'a4' })

  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()
  const imgWidth = pageWidth
  const imgHeight = (canvas.height * pageWidth) / canvas.width

  let heightLeft = imgHeight
  let position = 0

  pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
  heightLeft -= pageHeight

  // Weitere Seiten bei langen Dokumenten
  while (heightLeft > 0) {
    position -= pageHeight
    pdf.addPage()
    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= pageHeight
  }

  pdf.save(`${filename}.pdf`)
}

// ── Interne Hilfsfunktionen ──────────────────────────────────────────────────

/**
 * Wandelt einen HTML-String in eine Liste von docx-Paragraph-Objekten um.
 * Unterstützt: h1, h2, h3, p, strong, em, u, br.
 * @param html - HTML-String
 * @returns Array von docx Paragraph-Objekten
 */
function htmlToParagraphs(html: string): Paragraph[] {
  const parser = new DOMParser()
  const doc = parser.parseFromString(`<body>${html}</body>`, 'text/html')
  const paragraphs: Paragraph[] = []

  for (const node of Array.from(doc.body.childNodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element
      const para = elementToParagraph(el)
      if (para) paragraphs.push(para)
    } else if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim()
      if (text) paragraphs.push(new Paragraph({ children: [new TextRun(text)] }))
    }
  }

  return paragraphs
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
