/**
 * ==========================================
 * DATEI: pages/FillerPage.tsx
 * ZWECK: Seite "Dokument befüllen" — Vorlage öffnen, Werte eingeben, exportieren
 * ==========================================
 */
import { useState, useRef, useMemo } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { loadTemplate, saveDraft, isFileSystemAccessSupported } from '../services/storageService'
import { extractContractParagraphs } from '../utils/contractUtils'
import { saveLandlordProfile, loadLandlordProfile } from '../services/landlordStorage'
import { toDocx, toPdf } from '../services/exportService'
import { resolveAllValues } from '../services/calculationService'
import { useAppContext } from '../store/AppContext'
import { UI_MESSAGES } from '../constants'
import type { Template, TextSection, DocumentDraft, ContractParagraph, CoverPage, Appendix, Tenant } from '../types'
import { DEFAULT_APPENDICES, OPTIONAL_APPENDICES, renderAppendixContent } from '../utils/appendixUtils'
import { PlaceholderForm } from '../components/filler/PlaceholderForm'
import { TextSectionEditor } from '../components/filler/TextSectionEditor'
import { ContractParagraphEditor } from '../components/filler/ContractParagraphEditor'
import { InventarEditor } from '../components/filler/InventarEditor'
import { CustomAppendixUpload } from '../components/filler/CustomAppendixUpload'
import { FilledPreview, type FilledPreviewHandle } from '../components/filler/FilledPreview'
import { ExportPanel } from '../components/filler/ExportPanel'
import { Button } from '../components/common/Button'
import { WarningBanner } from '../components/common/WarningBanner'

type ActiveTab = 'vertragspartner' | 'felder' | 'paragraphen' | 'anhaenge'

const DEFAULT_COVER_PAGE: CoverPage = {
  contractType: 'wohnraum',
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
  const [coverPage, setCoverPage] = useState<CoverPage>(() => {
    const saved = loadLandlordProfile()
    if (!saved) return DEFAULT_COVER_PAGE
    return { ...DEFAULT_COVER_PAGE, ...saved }
  })
  const [appendices, setAppendices] = useState<Appendix[]>([...DEFAULT_APPENDICES])
  const [activeTab, setActiveTab] = useState<ActiveTab>('vertragspartner')
  const [expandedAppendix, setExpandedAppendix] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const previewRef = useRef<FilledPreviewHandle>(null)

  const resolvedValues = useMemo(
    () => (template ? resolveAllValues(template.placeholders, values) : {}),
    [template, values],
  )

  async function handleLoadTemplate() {
    try {
      const loaded = await loadTemplate()
      setTemplate(loaded)
      const defaults: Record<string, string> = {}
      for (const p of loaded.placeholders) {
        const cfg = p.config
        if (cfg.fieldType !== 'calculation' && cfg.defaultValue) {
          defaults[p.token] = cfg.defaultValue
        }
      }
      setValues(defaults)
      setAdditionalSections(loaded.additionalSections ?? [])

      // Migrations-Fallback: ältere Vorlagen haben contractParagraphs noch nicht extrahiert
      // → live aus rawHtml neu extrahieren und rawHtml davon bereinigen
      let paragraphs = loaded.contractParagraphs ?? []
      if (paragraphs.length === 0 && loaded.rawHtml) {
        paragraphs = extractContractParagraphs(loaded.rawHtml)
        if (paragraphs.length > 0) {
          console.log(`Migration: ${paragraphs.length} Paragraphen live aus rawHtml extrahiert`)
        }
      }
      setContractParagraphs(paragraphs)

      setCoverPage(loaded.coverPage ?? DEFAULT_COVER_PAGE)
      // Geladene Anhänge nutzen, sonst alle Standard-Anhänge vorauswählen
      setAppendices(loaded.appendices?.length ? loaded.appendices : [...DEFAULT_APPENDICES])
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
      await toDocx(template, resolvedValues, additionalSections, contractParagraphs, coverPage, appendices, template.name)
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
      const fullHtml = previewRef.current.getFullHtml()
      await toPdf(fullHtml, template.name)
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

  // ── Mieter-Helfer ────────────────────────────────────────────────────────────
  function addTenant() {
    const newTenant: Tenant = { id: uuidv4(), firstName: '', lastName: '', address: '' }
    setCoverPage({ ...coverPage, tenants: [...coverPage.tenants, newTenant] })
  }

  function updateTenant(id: string, partial: Partial<Tenant>) {
    setCoverPage({
      ...coverPage,
      tenants: coverPage.tenants.map((t) => (t.id === id ? { ...t, ...partial } : t)),
    })
  }

  function removeTenant(id: string) {
    for (let i = coverPage.tenants.length - 1; i >= 0; i--) {
      if (coverPage.tenants[i].id === id) {
        const next = [...coverPage.tenants]
        next.splice(i, 1)
        setCoverPage({ ...coverPage, tenants: next })
        return
      }
    }
  }

  // ── Anhang-Helfer ────────────────────────────────────────────────────────────
  function toggleAppendix(appendix: Appendix) {
    const isActive = appendices.some((x) => x.id === appendix.id)
    setAppendices(
      isActive
        ? appendices.filter((x) => x.id !== appendix.id)
        : [...appendices, appendix],
    )
  }

  function updateAppendixInventory(id: string, items: import('../types').InventoryItem[]) {
    setAppendices(appendices.map((a) => a.id === id ? { ...a, inventoryItems: items } : a))
  }

  function updateAppendixTitle(id: string, title: string) {
    setAppendices(appendices.map((a) => a.id === id ? { ...a, title } : a))
  }

  function removeCustomAppendix(id: string) {
    for (let i = appendices.length - 1; i >= 0; i--) {
      if (appendices[i].id === id) {
        const next = [...appendices]
        next.splice(i, 1)
        setAppendices(next)
        return
      }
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
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">

          {/* ── Linke Spalte: 4/12 ≈ 33 % ── */}
          <div className="xl:col-span-4 space-y-3">

            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-800">{template.name}</h2>
                <p className="text-xs text-gray-400">{template.placeholders.length} Platzhalter</p>
              </div>
              <Button variant="ghost" onClick={handleLoadTemplate}>Andere Vorlage laden</Button>
            </div>

            {/* Tab-Navigation */}
            <div className="flex flex-wrap border-b border-gray-200 gap-0">
              {(
                [
                  { id: 'vertragspartner', label: 'Vertragspartner' },
                  { id: 'felder',    label: 'Platzhalter' },
                  { id: 'paragraphen', label: '§§ Paragraphen' },
                  { id: 'anhaenge',  label: 'Anhänge' },
                ] as { id: ActiveTab; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={[
                    'px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap',
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700',
                  ].join(' ')}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* ── Tab: Vertragspartner ── */}
            {activeTab === 'vertragspartner' && (
              <div className="space-y-4">

                {/* Vertragstyp + Titel */}
                <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
                  <h3 className="text-sm font-semibold text-gray-700">Vertragstyp</h3>
                  <div className="flex gap-2">
                    {(
                      [
                        { value: 'wohnraum', label: 'Wohnraummiete' },
                        { value: 'gewerbe',  label: 'Gewerbemiete'  },
                      ] as { value: import('../types').ContractType; label: string }[]
                    ).map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setCoverPage({
                          ...coverPage,
                          contractType: value,
                          contractTitle: value === 'wohnraum' ? 'Wohnraummietvertrag' : 'Gewerbemietvertrag',
                          landlordLabel: value === 'wohnraum' ? 'Vermieter' : 'Vermieter / Verpächter',
                        })}
                        className={[
                          'flex-1 py-1.5 text-sm rounded border transition-colors cursor-pointer',
                          coverPage.contractType === value
                            ? 'bg-blue-600 text-white border-blue-600'
                            : 'bg-white text-gray-600 border-gray-200 hover:border-blue-400',
                        ].join(' ')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs text-gray-500">Vertragstitel (auf Deckblatt)</label>
                    <input
                      type="text"
                      value={coverPage.contractTitle}
                      onChange={(e) => setCoverPage({ ...coverPage, contractTitle: e.target.value })}
                      placeholder="z.B. Wohnraummietvertrag"
                      className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-300"
                    />
                  </div>
                </div>

                {/* Vermieter */}
                <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-700">Vermieter</h3>
                    <button
                      type="button"
                      onClick={() => {
                        saveLandlordProfile(coverPage)
                        setSuccess('Vermieter-Profil gespeichert.')
                      }}
                      className="text-xs px-2 py-1 rounded bg-green-50 text-green-700 hover:bg-green-100 cursor-pointer"
                      title="Vermieterdaten dauerhaft im Browser speichern"
                    >
                      💾 Profil speichern
                    </button>
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs text-gray-500">Name / Gesellschaft</label>
                    <input
                      type="text"
                      value={coverPage.landlordName}
                      onChange={(e) => setCoverPage({ ...coverPage, landlordName: e.target.value })}
                      placeholder="z.B. Max Mustermann oder Mustermann GbR"
                      className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-300"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs text-gray-500">Adresse</label>
                    <textarea
                      value={coverPage.landlordAddress}
                      onChange={(e) => setCoverPage({ ...coverPage, landlordAddress: e.target.value })}
                      placeholder="Straße Nr., PLZ Ort"
                      rows={2}
                      className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-300 resize-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-xs text-gray-500">Bezeichnung auf Deckblatt</label>
                    <input
                      type="text"
                      value={coverPage.landlordLabel}
                      onChange={(e) => setCoverPage({ ...coverPage, landlordLabel: e.target.value })}
                      placeholder="Vermieter"
                      className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-blue-300"
                    />
                  </div>
                </div>

                {/* Mieter */}
                <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-700">
                      Mieter ({coverPage.tenants.length})
                    </h3>
                    <button
                      type="button"
                      onClick={addTenant}
                      className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-600 hover:bg-blue-100 cursor-pointer"
                    >
                      + Mieter hinzufügen
                    </button>
                  </div>

                  {coverPage.tenants.length === 0 && (
                    <p className="text-xs text-gray-400 italic">Noch keine Mieter eingetragen.</p>
                  )}

                  {coverPage.tenants.map((tenant, idx) => (
                    <div key={tenant.id} className="border border-gray-100 rounded p-3 space-y-2 bg-gray-50">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-gray-500">Mieter {idx + 1}</span>
                        <button
                          type="button"
                          onClick={() => removeTenant(tenant.id)}
                          className="text-xs text-gray-400 hover:text-red-500 cursor-pointer"
                        >
                          Entfernen
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-xs text-gray-400 mb-0.5">Vorname</label>
                          <input
                            type="text"
                            value={tenant.firstName}
                            onChange={(e) => updateTenant(tenant.id, { firstName: e.target.value })}
                            placeholder="Vorname"
                            className="w-full text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-300"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-gray-400 mb-0.5">Nachname</label>
                          <input
                            type="text"
                            value={tenant.lastName}
                            onChange={(e) => updateTenant(tenant.id, { lastName: e.target.value })}
                            placeholder="Nachname"
                            className="w-full text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-300"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-400 mb-0.5">Adresse</label>
                        <input
                          type="text"
                          value={tenant.address}
                          onChange={(e) => updateTenant(tenant.id, { address: e.target.value })}
                          placeholder="Straße Nr., PLZ Ort"
                          className="w-full text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-300"
                        />
                      </div>
                    </div>
                  ))}

                  {coverPage.tenants.length > 0 && (
                    <p className="text-xs text-gray-400">
                      Token <code className="bg-gray-100 px-1 rounded">$$MieterName</code> wird automatisch zu:{' '}
                      <span className="text-gray-600 font-medium">
                        {coverPage.tenants.map((t) => `${t.firstName} ${t.lastName}`.trim()).filter(Boolean).join(', ') || '—'}
                      </span>
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* ── Tab: Platzhalter ── */}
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

            {/* ── Tab: §§ Paragraphen ── */}
            {activeTab === 'paragraphen' && (
              <ContractParagraphEditor
                paragraphs={contractParagraphs}
                onChange={setContractParagraphs}
              />
            )}

            {/* ── Tab: Anhänge ── */}
            {activeTab === 'anhaenge' && (
              <div className="space-y-4">

                {/* Standard-Anhänge (immer vorausgewählt) */}
                <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-2">
                  <h3 className="text-sm font-semibold text-gray-700">Standard-Anhänge</h3>
                  <p className="text-xs text-gray-400">Alle vorausgewählt — Haken entfernen zum Ausschließen.</p>
                  {DEFAULT_APPENDICES.map((a) => {
                    const isActive = appendices.some((x) => x.id === a.id)
                    const isExpanded = expandedAppendix === a.id
                    return (
                      <AppendixRow
                        key={a.id}
                        appendix={a as Appendix}
                        isActive={isActive}
                        isExpanded={isExpanded}
                        resolvedValues={resolvedValues}
                        coverPage={coverPage}
                        onToggle={() => toggleAppendix(a as Appendix)}
                        onToggleExpand={() => setExpandedAppendix(isExpanded ? null : a.id)}
                      />
                    )
                  })}
                </div>

                {/* Optionale Anhänge (z.B. Inventarverzeichnis) */}
                <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-2">
                  <h3 className="text-sm font-semibold text-gray-700">Optionale Anhänge</h3>
                  <p className="text-xs text-gray-400">Nicht standardmäßig aktiv — z.B. für WG-Wohnungen.</p>
                  {OPTIONAL_APPENDICES.map((template) => {
                    // Aktive Kopie aus State holen (enthält Nutzereingaben)
                    const activeEntry = appendices.find((x) => x.id === template.id)
                    const isActive = Boolean(activeEntry)
                    const isExpanded = expandedAppendix === template.id
                    const liveAppendix = activeEntry ?? (template as Appendix)

                    return (
                      <div key={template.id} className="border border-gray-100 rounded-lg overflow-hidden">
                        <div className="flex items-center gap-3 px-3 py-2 bg-gray-50">
                          <input
                            type="checkbox"
                            id={`opt-${template.id}`}
                            checked={isActive}
                            onChange={() => toggleAppendix(template as Appendix)}
                            className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                          />
                          <label htmlFor={`opt-${template.id}`} className="flex-1 text-sm text-gray-700 cursor-pointer select-none">
                            {template.title}
                          </label>
                          <button
                            type="button"
                            onClick={() => setExpandedAppendix(isExpanded ? null : template.id)}
                            className="text-xs text-gray-400 hover:text-blue-600 cursor-pointer px-1"
                          >
                            {isExpanded ? '▲ schließen' : '▼ bearbeiten'}
                          </button>
                        </div>

                        {isExpanded && liveAppendix.type === 'inventar' && (
                          <div className="border-t border-gray-100 p-3 bg-white">
                            <InventarEditor
                              items={liveAppendix.inventoryItems ?? []}
                              onChange={(items) => {
                                if (!isActive) toggleAppendix(template as Appendix)
                                updateAppendixInventory(liveAppendix.id, items)
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>

                {/* Eigene Anhänge (hochgeladen) */}
                {(() => {
                  const customEntries = appendices.filter(
                    (a) => !DEFAULT_APPENDICES.some((d) => d.id === a.id) &&
                           !OPTIONAL_APPENDICES.some((o) => o.id === a.id)
                  )
                  return (
                    <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-3">
                      <h3 className="text-sm font-semibold text-gray-700">Eigene Anhänge</h3>

                      {customEntries.map((a) => {
                        const isExpanded = expandedAppendix === a.id
                        return (
                          <div key={a.id} className="border border-gray-100 rounded-lg overflow-hidden">
                            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50">
                              <span className="text-xs text-gray-400 shrink-0">
                                {a.type === 'image' ? '🖼' : '📄'}
                              </span>
                              <input
                                type="text"
                                value={a.title}
                                onChange={(e) => updateAppendixTitle(a.id, e.target.value)}
                                className="flex-1 text-sm border-0 bg-transparent focus:outline-none focus:ring-1 focus:ring-blue-300 rounded px-1"
                              />
                              <button
                                type="button"
                                onClick={() => setExpandedAppendix(isExpanded ? null : a.id)}
                                className="text-xs text-gray-400 hover:text-blue-600 cursor-pointer px-1"
                              >
                                {isExpanded ? '▲' : '▼ Vorschau'}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeCustomAppendix(a.id)}
                                className="text-xs text-gray-400 hover:text-red-500 cursor-pointer px-1"
                                title="Anhang entfernen"
                              >
                                ×
                              </button>
                            </div>
                            {isExpanded && (
                              <div className="border-t border-gray-100 p-3 overflow-auto max-h-64">
                                <div
                                  className="text-xs leading-relaxed"
                                  style={{ fontFamily: 'Times New Roman, serif' }}
                                  dangerouslySetInnerHTML={{
                                    __html: renderAppendixContent(a, resolvedValues, coverPage),
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        )
                      })}

                      <CustomAppendixUpload onAdd={(a) => setAppendices([...appendices, a])} />
                    </div>
                  )
                })()}
              </div>
            )}
          </div>

          {/* ── Rechte Spalte: 8/12 ≈ 67 % ── */}
          <div className="xl:col-span-8 space-y-4 xl:sticky xl:top-4">
            <ExportPanel
              onSaveDraft={handleSaveDraft}
              onExportDocx={handleExportDocx}
              onExportPdf={handleExportPdf}
              isLoading={isExporting}
            />
            <FilledPreview
              ref={previewRef}
              template={template}
              values={resolvedValues}
              additionalSections={additionalSections}
              contractParagraphs={contractParagraphs}
              coverPage={coverPage}
              appendices={appendices}
            />
          </div>
        </div>
      )}
    </div>
  )
}

// ── Lokale Hilfskomponente: eine Zeile im Standard-Anhänge-Block ─────────────

interface AppendixRowProps {
  appendix: Appendix
  isActive: boolean
  isExpanded: boolean
  resolvedValues: Record<string, string>
  coverPage: CoverPage
  onToggle: () => void
  onToggleExpand: () => void
}

function AppendixRow({ appendix, isActive, isExpanded, resolvedValues, coverPage, onToggle, onToggleExpand }: AppendixRowProps) {
  return (
    <div className="border border-gray-100 rounded-lg overflow-hidden">
      <div className="flex items-center gap-3 px-3 py-2 bg-gray-50">
        <input
          type="checkbox"
          id={`appendix-${appendix.id}`}
          checked={isActive}
          onChange={onToggle}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
        />
        <label htmlFor={`appendix-${appendix.id}`} className="flex-1 text-sm text-gray-700 cursor-pointer select-none">
          {appendix.title}
        </label>
        <button
          type="button"
          onClick={onToggleExpand}
          className="text-xs text-gray-400 hover:text-blue-600 cursor-pointer px-1"
        >
          {isExpanded ? '▲ schließen' : '▼ Vorschau'}
        </button>
      </div>
      {isExpanded && (
        <div className="border-t border-gray-100 overflow-auto max-h-96 bg-white p-3">
          <div
            className="text-xs leading-relaxed"
            style={{ fontFamily: 'Times New Roman, serif' }}
            dangerouslySetInnerHTML={{ __html: renderAppendixContent(appendix, resolvedValues, coverPage) }}
          />
        </div>
      )}
    </div>
  )
}
