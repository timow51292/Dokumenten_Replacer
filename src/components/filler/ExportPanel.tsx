/**
 * ==========================================
 * DATEI: components/filler/ExportPanel.tsx
 * ZWECK: Buttons zum Speichern als Entwurf, .docx und .pdf
 * ==========================================
 */
import type { RefObject } from 'react'
import { Button } from '../common/Button'

interface ExportPanelProps {
  previewRef: RefObject<HTMLDivElement | null>
  onSaveDraft: () => Promise<void>
  onExportDocx: () => Promise<void>
  onExportPdf: () => Promise<void>
  isLoading: boolean
}

/**
 * Panel mit drei Aktions-Buttons: Entwurf, .docx, PDF.
 * @param previewRef - Ref auf den DOM-Node der Vorschau (für html2canvas)
 * @param onSaveDraft - Entwurf als JSON speichern
 * @param onExportDocx - Als .docx exportieren
 * @param onExportPdf - Als PDF exportieren
 * @param isLoading - Deaktiviert alle Buttons während eines Exports
 */
export function ExportPanel({ onSaveDraft, onExportDocx, onExportPdf, isLoading }: ExportPanelProps) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-gray-50 flex flex-wrap gap-3 items-center">
      <span className="text-sm font-medium text-gray-700 mr-2">Exportieren:</span>
      <Button variant="secondary" onClick={onSaveDraft} loading={isLoading}>
        Entwurf speichern
      </Button>
      <Button variant="primary" onClick={onExportDocx} loading={isLoading}>
        Als Word (.docx)
      </Button>
      <Button variant="primary" onClick={onExportPdf} loading={isLoading}>
        Als PDF
      </Button>
    </div>
  )
}
