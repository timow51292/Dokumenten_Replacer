/**
 * ==========================================
 * DATEI: components/filler/FilledPreview.tsx
 * ZWECK: Live-Vorschau — Dokument, Deckblatt oder einzelner Anhang.
 *        getFullHtml() liefert den kompletten HTML-String für den PDF-Export.
 * ==========================================
 */
import { useMemo, forwardRef, useState, useImperativeHandle } from 'react'
import type { Template, TextSection, ContractParagraph, CoverPage, Appendix } from '../../types'
import { replacePlaceholders, markUnfilledPlaceholders } from '../../utils/placeholderUtils'
import { styleToHtmlTag } from '../../utils/styleUtils'
import { contractParagraphsToHtml, stripParagraphsFromHtml } from '../../utils/contractUtils'
import { renderAppendixContent } from '../../utils/appendixUtils'
import { renderCoverPageHtml } from '../../utils/coverPageUtils'

interface FilledPreviewProps {
  template: Template
  values: Record<string, string>
  additionalSections: TextSection[]
  contractParagraphs?: ContractParagraph[]
  coverPage?: CoverPage
  appendices?: Appendix[]
}

/** Öffentliche Methoden die über den ref zugänglich sind */
export interface FilledPreviewHandle {
  getFullHtml: () => string
}

const DEFAULT_COVER_PAGE: CoverPage = {
  contractType: 'wohnraum',
  landlordName: '',
  landlordAddress: '',
  landlordLabel: 'Vermieter',
  contractTitle: 'Mietvertrag',
  tenants: [],
}

type PreviewMode = 'deckblatt' | 'dokument' | string

/**
 * Rendert Deckblatt, Dokument und Anhänge als umschaltbare A4-Vorschau.
 * Über den ref (FilledPreviewHandle) kann der vollständige HTML-String
 * für den PDF-Export abgerufen werden — kein DOM-Ref mehr.
 */
export const FilledPreview = forwardRef<FilledPreviewHandle, FilledPreviewProps>(
  ({ template, values, additionalSections, contractParagraphs = [], coverPage = DEFAULT_COVER_PAGE, appendices = [] }, ref) => {
    const [mode, setMode] = useState<PreviewMode>('dokument')

    const filledHtml = useMemo(() => {
      const cleanHtml = contractParagraphs.length > 0
        ? stripParagraphsFromHtml(template.rawHtml)
        : template.rawHtml
      const base = replacePlaceholders(cleanHtml, values)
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

    const coverHtml = useMemo(
      () => renderCoverPageHtml(coverPage),
      [coverPage],
    )

    const renderedAppendices = useMemo(
      () => appendices.map((a) => ({
        id: a.id,
        title: a.title,
        html: renderAppendixContent(a, values, coverPage),
      })),
      [appendices, values, coverPage],
    )

    const activeHtml = useMemo(() => {
      if (mode === 'deckblatt') return coverHtml
      if (mode === 'dokument') return filledHtml
      return renderedAppendices.find((a) => a.id === mode)?.html ?? ''
    }, [mode, coverHtml, filledHtml, renderedAppendices])

    // Vollständiger HTML-String aller Seiten für PDF-Export
    useImperativeHandle(ref, () => ({
      getFullHtml: () => {
        const wrapPage = (html: string, extraClass = '') =>
          `<div class="contract-page${extraClass ? ' ' + extraClass : ''}" style="page-break-after:always;">${html}</div>`
        const pages = [
          wrapPage(coverHtml),
          wrapPage(filledHtml),
          ...renderedAppendices.map((a) => wrapPage(a.html)),
        ]
        return pages.join('\n')
      },
    }))

    return (
      <div className="border border-gray-200 rounded-lg bg-white overflow-hidden flex flex-col">

        {/* Tab-Leiste */}
        <div className="flex items-center gap-0 border-b border-gray-200 bg-gray-50 overflow-x-auto">
          <PreviewTab id="deckblatt" label="Deckblatt"   active={mode === 'deckblatt'} onClick={setMode} />
          <PreviewTab id="dokument"  label="Alle Seiten" active={mode === 'dokument'}  onClick={setMode} />
          {renderedAppendices.map((a) => (
            <PreviewTab key={a.id} id={a.id} label={a.title} active={mode === a.id} onClick={setMode} />
          ))}
        </div>

        {/* Seiteninhalt */}
        <div className="overflow-auto bg-gray-100 p-6">
          {mode === 'dokument' ? (
            <div>
              <div className="contract-page shadow-md mb-6"
                dangerouslySetInnerHTML={{ __html: coverHtml }}
              />
              <div className="contract-page shadow-md"
                dangerouslySetInnerHTML={{ __html: filledHtml }}
              />
              {renderedAppendices.map((a) => (
                <div
                  key={a.id}
                  className="contract-page shadow-md mt-6"
                  dangerouslySetInnerHTML={{ __html: a.html }}
                />
              ))}
            </div>
          ) : (
            <div
              className="contract-page shadow-md"
              dangerouslySetInnerHTML={{ __html: activeHtml }}
            />
          )}
        </div>
      </div>
    )
  },
)

FilledPreview.displayName = 'FilledPreview'

// ── Lokale Tab-Komponente ─────────────────────────────────────────────────────

interface PreviewTabProps {
  id: string
  label: string
  active: boolean
  onClick: (id: string) => void
}

function PreviewTab({ id, label, active, onClick }: PreviewTabProps) {
  return (
    <button
      type="button"
      onClick={() => onClick(id)}
      title={label}
      className={[
        'px-3 py-2 text-xs font-medium border-b-2 -mb-px whitespace-nowrap transition-colors cursor-pointer shrink-0',
        active
          ? 'border-blue-600 text-blue-600 bg-white'
          : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-100',
      ].join(' ')}
    >
      {label.length > 22 ? label.slice(0, 20) + '…' : label}
    </button>
  )
}
