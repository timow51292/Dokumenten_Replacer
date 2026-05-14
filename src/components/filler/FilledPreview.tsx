/**
 * ==========================================
 * DATEI: components/filler/FilledPreview.tsx
 * ZWECK: Live-Vorschau des befüllten Dokuments mit ersetzten Platzhaltern
 * ==========================================
 */
import { useMemo, forwardRef } from 'react'
import type { Template, TextSection, ContractParagraph } from '../../types'
import { replacePlaceholders, markUnfilledPlaceholders } from '../../utils/placeholderUtils'
import { styleToHtmlTag } from '../../utils/styleUtils'
import { contractParagraphsToHtml } from '../../utils/contractUtils'

interface FilledPreviewProps {
  template: Template
  values: Record<string, string>
  additionalSections: TextSection[]
  contractParagraphs?: ContractParagraph[]
}

/**
 * Baut den finalen HTML-String und rendert ihn als A4-Vorschau.
 * Wird mit forwardRef exportiert damit ExportPanel den DOM-Node für html2canvas nutzen kann.
 */
export const FilledPreview = forwardRef<HTMLDivElement, FilledPreviewProps>(
  ({ template, values, additionalSections, contractParagraphs = [] }, ref) => {
    const filledHtml = useMemo(() => {
      const base = replacePlaceholders(template.rawHtml, values)
      const sectionsHtml = additionalSections
        .map((s) => {
          const tag = styleToHtmlTag(s.style)
          return `<${tag}>${s.content}</${tag}>`
        })
        .join('\n')
      const paragraphsHtml = contractParagraphsToHtml(contractParagraphs, values)
      const combined = base
        + (sectionsHtml ? '\n' + sectionsHtml : '')
        + (paragraphsHtml ? '\n' + paragraphsHtml : '')
      return markUnfilledPlaceholders(combined)
    }, [template.rawHtml, values, additionalSections, contractParagraphs])

    return (
      <div className="border border-gray-200 rounded-lg bg-white overflow-hidden">
        <div className="px-4 py-2 border-b border-gray-200 bg-gray-50 rounded-t-lg">
          <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Vorschau</span>
        </div>
        <div className="overflow-auto bg-gray-100 p-6">
          <div
            ref={ref}
            className="contract-page shadow-md"
            dangerouslySetInnerHTML={{ __html: filledHtml }}
          />
        </div>
      </div>
    )
  },
)

FilledPreview.displayName = 'FilledPreview'
