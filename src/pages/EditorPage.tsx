/**
 * ==========================================
 * DATEI: pages/EditorPage.tsx
 * ZWECK: Seite "Vorlage erstellen" — Upload, Analyse, Konfiguration, Speichern
 * ==========================================
 */
import { useState } from 'react'
import { v4 as uuidv4 } from 'uuid'
import { parseSourceFile } from '../services/parserService'
import { saveTemplate } from '../services/storageService'
import { isFileSystemAccessSupported } from '../services/storageService'
import { useAppContext } from '../store/AppContext'
import { UI_MESSAGES } from '../constants'
import type { Template, Placeholder, ContractParagraph } from '../types'
import { FileUploadZone } from '../components/editor/FileUploadZone'
import { DocumentPreview } from '../components/editor/DocumentPreview'
import { PlaceholderList } from '../components/editor/PlaceholderList'
import { Input } from '../components/common/Input'
import { Button } from '../components/common/Button'
import { WarningBanner } from '../components/common/WarningBanner'

/**
 * Editor-Seite: lädt eine Datei, konfiguriert Platzhalter, speichert als Vorlage.
 */
export function EditorPage() {
  const { setError, setSuccess, setLoading, clearLoading } = useAppContext()

  const [rawHtml, setRawHtml] = useState<string | null>(null)
  const [placeholders, setPlaceholders] = useState<Placeholder[]>([])
  const [contractParagraphs, setContractParagraphs] = useState<ContractParagraph[]>([])
  const [templateName, setTemplateName] = useState('')
  const [sourceFileName, setSourceFileName] = useState('')
  const [isParsingFile, setIsParsingFile] = useState(false)

  async function handleFile(file: File) {
    setIsParsingFile(true)
    try {
      const result = await parseSourceFile(file)
      setRawHtml(result.rawHtml)
      setPlaceholders(result.placeholders)
      setContractParagraphs(result.contractParagraphs)
      setSourceFileName(file.name)
      console.log(`Datei geparst: ${file.name} — ${result.placeholders.length} Platzhalter gefunden`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Parsen der Datei')
      console.error(`Fehler beim Parsen von "${file.name}": ${err instanceof Error ? err.message : err}`)
    } finally {
      setIsParsingFile(false)
    }
  }

  async function handleSave() {
    if (!rawHtml) return
    if (!templateName.trim()) {
      setError('Bitte einen Namen für die Vorlage vergeben.')
      return
    }

    const template: Template = {
      id: uuidv4(),
      name: templateName.trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      sourceFileName,
      rawHtml,
      placeholders,
      additionalSections: [],
      contractParagraphs,
      coverPage: {
        contractType: 'wohnraum',
        landlordName: '',
        landlordAddress: '',
        landlordLabel: 'Vermieter',
        contractTitle: 'Mietvertrag',
        tenants: [],
      },
      appendices: [],
    }

    setLoading('Vorlage wird gespeichert...')
    try {
      await saveTemplate(template)
      setSuccess(UI_MESSAGES.SUCCESS_TEMPLATE_SAVED)
      console.log(`Vorlage "${template.name}" (${template.id}) gespeichert`)
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unbekannter Fehler'
      if (msg !== UI_MESSAGES.ERROR_FILE_ACCESS_DENIED) {
        setError(msg)
        console.error(`Fehler beim Speichern der Vorlage: ${msg}`)
      }
    } finally {
      clearLoading()
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Vorlage erstellen</h1>
        <p className="text-gray-500 mt-1 text-sm">Lade eine Word- oder Textdatei hoch und konfiguriere die Platzhalter.</p>
      </div>

      {!isFileSystemAccessSupported() && (
        <WarningBanner message={UI_MESSAGES.WARNING_FIREFOX} />
      )}

      <FileUploadZone onFile={handleFile} isLoading={isParsingFile} />

      {rawHtml && (
        <>
          <DocumentPreview html={rawHtml} />

          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-800">Platzhalter konfigurieren</h2>
            <PlaceholderList placeholders={placeholders} onChange={setPlaceholders} />
          </div>

          <div className="border-t border-gray-200 pt-4 space-y-3">
            <Input
              label="Vorlagenname"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="z.B. Mietvertrag Standard"
              className="max-w-sm"
            />
            <Button onClick={handleSave} disabled={!templateName.trim()}>
              Vorlage speichern
            </Button>
          </div>
        </>
      )}
    </div>
  )
}
