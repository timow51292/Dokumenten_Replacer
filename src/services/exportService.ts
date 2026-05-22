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
import { renderAppendixContent } from '../utils/appendixUtils'
import { PDF_CONFIG } from '../constants'
import type { Template, TextSection, ContractParagraph, CoverPage, Appendix } from '../types'

/**
 * Exportiert ein befülltes Template als .docx-Datei (Download).
 * Anhänge werden als eigene Sections mit Seitenumbruch angehängt.
 * @param template - Vorlage mit rawHtml
 * @param values - Aufgelöste Platzhalter-Werte
 * @param additionalSections - Zusätzliche Textabschnitte
 * @param contractParagraphs - Mietvertrags-Paragraphen (§ 1, § 2 ...)
 * @param coverPage - Deckblatt-Daten (für Anhang-Platzhalter)
 * @param appendices - Ausgewählte Anhänge
 * @param filename - Ziel-Dateiname (ohne .docx)
 */
export async function toDocx(
  template: Template,
  values: Record<string, string>,
  additionalSections: TextSection[],
  contractParagraphs: ContractParagraph[],
  coverPage: CoverPage,
  appendices: Appendix[],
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

  const appendixSections = appendices.map((a) => ({
    children: [
      new Paragraph({ pageBreakBefore: true }),
      ...htmlToParagraphs(renderAppendixContent(a, values, coverPage)),
    ],
  }))

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: { font: 'Times New Roman', size: 24 },
          paragraph: { spacing: { line: 360 } },
        },
      },
    },
    sections: [
      { children: [...htmlParagraphs, ...contractDocxParagraphs] },
      ...appendixSections,
    ],
  })
  const blob = await Packer.toBlob(doc)
  triggerDownload(blob, `${filename}.docx`, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')
}

/**
 * Exportiert die befüllte Vorschau als PDF (Download via html2canvas + jsPDF).
 * Der Node wird in einen temporären, außerhalb des Viewports liegenden Container
 * geklont, damit Scroll- und Overflow-Beschränkungen das Rendering nicht stören.
 * @param previewNode - DOM-Node der FilledPreview-Komponente (der ref-Wrapper)
 * @param filename - Ziel-Dateiname (ohne .pdf)
 */
export async function toPdf(previewNode: HTMLElement, filename: string): Promise<void> {
  // Temporärer Render-Container: außerhalb des sichtbaren Bereichs, volle Breite
  const renderWidth = previewNode.scrollWidth
  const renderHeight = previewNode.scrollHeight

  const container = document.createElement('div')
  container.style.cssText = [
    'position:fixed',
    'left:-9999px',
    'top:0',
    `width:${renderWidth}px`,
    `height:${renderHeight}px`,
    'overflow:visible',
    'background:#fff',
    'z-index:-1',
  ].join(';')

  const clone = previewNode.cloneNode(true) as HTMLElement
  clone.style.cssText = `width:${renderWidth}px;height:${renderHeight}px;overflow:visible;`
  container.appendChild(clone)
  document.body.appendChild(container)

  let canvas: HTMLCanvasElement | null = null
  try {
    canvas = await html2canvas(clone, {
      scale: PDF_CONFIG.CANVAS_SCALE,
      useCORS: true,
      backgroundColor: '#ffffff',
      width: renderWidth,
      height: renderHeight,
      windowWidth: renderWidth,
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
  const pxPerMm = renderWidth / pageWidthMm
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
