/**
 * ==========================================
 * DATEI: pages/FillerPage.tsx
 * ZWECK: Seite "Dokument befüllen" — Vorlage öffnen, Werte eingeben, exportieren
 * ==========================================
 */
import { useState, useRef, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { loadTemplate, saveDraft, isFileSystemAccessSupported } from '../services/storageService'
import { toDocx, toPdf } from '../services/exportService'
import { resolveAllValues } from '../services/calculationService'
import { useAppContext } from '../store/AppContext'
import { UI_MESSAGES } from '../constants'
import type { Template, TextSection, DocumentDraft, ContractParagraph, CoverPage, Appendix } from '../types'
import { PlaceholderForm } from '../components/filler/PlaceholderForm'
import { TextSectionEditor } from '../components/filler/TextSectionEditor'
import { ContractParagraphEditor } from '../components/filler/ContractParagraphEditor'
import { FilledPreview } from '../components/filler/FilledPreview'
import { ExportPanel } from '../components/filler/ExportPanel'
import { Button } from '../components/common/Button'
import { WarningBanner } from '../components/common/WarningBanner'

type ActiveTab = 'felder' | 'paragraphen' | 'anhaenge'

const DEFAULT_COVER_PAGE: CoverPage = {
  landlordName: '',
  landlordAddress: '',
  landlordLabel: 'Vermieter',
  contractTitle: 'Mietvertrag',
  tenants: [],
}

/**
 * Befüller-Seite: lädt eine Vorlage, befüllt Platzhalter, exportiert das Ergebnis.
 */
export function FillerPage() {
  const { setError, setSuccess, setLoading, clearLoading } = useAppContext()

  const [template, setTemplate] = useState<Template | null>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const [additionalSections, setAdditionalSections] = useState<TextSection[]>([])
  const [contractParagraphs, setContractParagraphs] = useState<ContractParagraph[]>([])
  const [coverPage, setCoverPage] = useState<CoverPage>(DEFAULT_COVER_PAGE)
  const [appendices, setAppendices] = useState<Appendix[]>([])
  const [activeTab, setActiveTab] = useState<ActiveTab>('felder')
  const [isExporting, setIsExporting] = useState(false)

  const previewRef = useRef<HTMLDivElement>(null)

  const resolvedValues = useMemo(
    () => (template ? resolveAllValues(template.placeholders, values) : {}),
    [template, values],
  )

  async function handleLoadTemplate() {
    try {
      const loaded = await loadTemplate()
      setTemplate(loaded)
      // Standardwerte aus Platzhalter-Konfiguration vorbelegen
      const defaults: Record<string, string> = {}
      for (const p of loaded.placeholders) {
        const cfg = p.config
        if (cfg.fieldType !== 'calculation' && cfg.defaultValue) {
          defaults[p.token] = cfg.defaultValue
        }
      }
      setValues(defaults)
      setAdditionalSections(loaded.additionalSections ?? [])
      setContractParagraphs(loaded.contractParagraphs ?? [])
      setCoverPage(loaded.coverPage ?? DEFAULT_COVER_PAGE)
      setAppendices(loaded.appendices ?? [])
      console.log(`Vorlage geladen: "${loaded.name}" — ${loaded.placeholders.length} Platzhalter`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fehler beim Laden der Vorlage'
      if (msg !== UI_MESSAGES.ERROR_FILE_ACCESS_DENIED) {
        setError(msg)
        console.error(`Fehler beim Laden der Vorlage: ${msg}`)
      }
    }
  }

  async function handleSaveDraft() {
    if (!template) return
    const draft: DocumentDraft = {
      id: uuidv4(),
      templateId: template.id,
      name: template.name,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      values,
      additionalSections,
      contractParagraphs,
      coverPage,
      appendices,
    }
    setIsExporting(true)
    try {
      await saveDraft(draft)
      setSuccess(UI_MESSAGES.SUCCESS_DRAFT_SAVED)
      console.log(`Entwurf "${draft.name}" gespeichert`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Fehler'
      if (msg !== UI_MESSAGES.ERROR_FILE_ACCESS_DENIED) {
        setError(msg)
        console.error(`Fehler beim Speichern des Entwurfs: ${msg}`)
      }
    } finally {
      setIsExporting(false)
    }
  }

  async function handleExportDocx() {
    if (!template) return
    setLoading('Word-Dokument wird erstellt...')
    setIsExporting(true)
    try {
      await toDocx(template, resolvedValues, additionalSections, contractParagraphs, template.name)
      setSuccess(UI_MESSAGES.SUCCESS_EXPORT_DOCX)
      console.log(`DOCX-Export abgeschlossen: "${template.name}"`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export-Fehler')
      console.error(`DOCX-Export fehlgeschlagen: ${err instanceof Error ? err.message : err}`)
    } finally {
      clearLoading()
      setIsExporting(false)
    }
  }

  async function handleExportPdf() {
    if (!template || !previewRef.current) return
    setLoading('PDF wird erstellt...')
    setIsExporting(true)
    try {
      await toPdf(previewRef.current, template.name)
      setSuccess(UI_MESSAGES.SUCCESS_EXPORT_PDF)
      console.log(`PDF-Export abgeschlossen: "${template.name}"`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF-Export-Fehler')
      console.error(`PDF-Export fehlgeschlagen: ${err instanceof Error ? err.message : err}`)
    } finally {
      clearLoading()
      setIsExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dokument befüllen</h1>
        <p className="text-gray-500 mt-1 text-sm">Öffne eine gespeicherte Vorlage und fülle alle Felder aus.</p>
      </div>

      {!isFileSystemAccessSupported() && (
        <WarningBanner message={UI_MESSAGES.WARNING_FIREFOX} />
      )}

      {!template && (
        <div className="text-center py-16 border-2 border-dashed border-gray-200 rounded-lg">
          <p className="text-gray-500 mb-4">Noch keine Vorlage geöffnet.</p>
          <Button onClick={handleLoadTemplate}>Vorlage öffnen (.vorlage.json)</Button>
        </div>
      )}

      {template && (
        /* 40 % Editor-Panel links, 60 % Vorschau rechts */
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 items-start">

          {/* ── Linke Spalte: 40 % ── */}
          <div className="xl:col-span-2 space-y-4">

            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">{template.name}</h2>
                <p className="text-xs text-gray-400">{template.placeholders.length} Platzhalter</p>
              </div>
              <Button variant="ghost" onClick={handleLoadTemplate}>
                Andere Vorlage laden
              </Button>
            </div>

            {/* Tab-Navigation */}
            <div className="flex border-b border-gray-200">
              {(
                [
                  { id: 'felder', label: 'Platzhalter' },
                  { id: 'paragraphen', label: '§§ Paragraphen' },
                  { id: 'anhaenge', label: 'Anhänge' },
                ] as { id: ActiveTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={[
                    'px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer',
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Tab-Inhalte */}
            {activeTab === 'felder' && (
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-4">
                  <h3 className="text-sm font-semibold text-gray-700">Platzhalter befüllen</h3>
                  <PlaceholderForm
                    placeholders={template.placeholders}
                    values={values}
                    onChange={setValues}
                  />
                </div>
                <TextSectionEditor
                  sections={additionalSections}
                  onChange={setAdditionalSections}
                />
              </div>
            )}

            {activeTab === 'paragraphen' && (
              <ContractParagraphEditor
                paragraphs={contractParagraphs}
                onChange={setContractParagraphs}
              />
            )}

            {activeTab === 'anhaenge' && (
              <div className="border border-gray-200 rounded-lg p-4 bg-white">
                <p className="text-sm text-gray-400 italic">Anhänge — folgt im nächsten Schritt.</p>
              </div>
            )}
          </div>

          {/* ── Rechte Spalte: 60 % — sticky damit Vorschau beim Scrollen sichtbar bleibt ── */}
          <div className="xl:col-span-3 space-y-4 xl:sticky xl:top-4">
            <FilledPreview
              ref={previewRef}
              template={template}
              values={resolvedValues}
              additionalSections={additionalSections}
              contractParagraphs={contractParagraphs}
            />
            <ExportPanel
              previewRef={previewRef}
              onSaveDraft={handleSaveDraft}
              onExportDocx={handleExportDocx}
              onExportPdf={handleExportPdf}
              isLoading={isExporting}
            />
          </div>
        </div>
      )}
    </div>
  )
}
