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
  AlignmentType,
  type IParagraphOptions,
} from 'docx'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import { replacePlaceholders } from '../utils/placeholderUtils'
import { styleToHtmlTag } from '../utils/styleUtils'
import { clauseLabel, subItemLabel, subSubItemLabel } from '../utils/contractUtils'
import { PDF_CONFIG } from '../constants'
import type { Template, TextSection, ContractParagraph } from '../types'

/**
 * Exportiert ein befülltes Template als .docx-Datei (Download).
 * @param template - Vorlage mit rawHtml
 * @param values - Aufgelöste Platzhalter-Werte
 * @param additionalSections - Zusätzliche Textabschnitte
 * @param contractParagraphs - Mietvertrags-Paragraphen (§ 1, § 2 ...)
 * @param filename - Ziel-Dateiname (ohne .docx)
 */
export async function toDocx(
  template: Template,
  values: Record<string, string>,
  additionalSections: TextSection[],
  contractParagraphs: ContractParagraph[],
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

  const htmlParagraphs = htmlToParagraphs(fullHtml)
  const contractDocxParagraphs = contractParagraphsToDocx(contractParagraphs, values)

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: 24 },
          paragraph: { spacing: { line: 360 } },
        },
      },
    },
    sections: [{ children: [...htmlParagraphs, ...contractDocxParagraphs] }],
  })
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
 * Wandelt ContractParagraph-Objekte in docx-Paragraph-Objekte um.
 * Erzeugt §-Überschriften sowie (1)/(2)-Klauseln und a)/b)-Sub-Items.
 * @param paragraphs - Mietvertrags-Paragraphen
 * @param values - Aufgelöste Platzhalter-Werte
 * @returns Array von docx Paragraph-Objekten
 */
function contractParagraphsToDocx(
  paragraphs: ContractParagraph[],
  values: Record<string, string>,
): Paragraph[] {
  const result: Paragraph[] = []

  paragraphs.forEach((par, parIndex) => {
    const parNum = parIndex + 1
    const title = replacePlaceholders(par.title, values)

    result.push(new Paragraph({
      children: [new TextRun({ text: `§ ${parNum} ${title}`, bold: true, underline: {} })],
      spacing: { before: 280, after: 80 },
      alignment: AlignmentType.LEFT,
    }))

    par.clauses.forEach((clause, clauseIndex) => {
      const clauseText = replacePlaceholders(clause.content, values)
      result.push(new Paragraph({
        children: [
          new TextRun({ text: `${clauseLabel(clauseIndex)} `, bold: true }),
          new TextRun({ text: clauseText }),
        ],
        spacing: { before: 40, after: 40 },
        alignment: AlignmentType.BOTH,
      }))

      clause.subItems.forEach((sub, subIndex) => {
        const subText = replacePlaceholders(sub.content, values)
        result.push(new Paragraph({
          children: [
            new TextRun({ text: `${subItemLabel(subIndex)} ${subText}` }),
          ],
          indent: { left: 360 },
          spacing: { before: 20, after: 20 },
          alignment: AlignmentType.BOTH,
        }))

        sub.subSubItems.forEach((ss, ssIndex) => {
          const ssText = replacePlaceholders(ss.content, values)
          result.push(new Paragraph({
            children: [new TextRun({ text: `${subSubItemLabel(ssIndex)} ${ssText}` })],
            indent: { left: 720 },
            spacing: { before: 10, after: 10 },
            alignment: AlignmentType.BOTH,
          }))
        })
      })
    })
  })

  return result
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
