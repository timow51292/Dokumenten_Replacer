/**
 * ==========================================
 * DATEI: components/filler/ExportPanel.tsx
 * ZWECK: Buttons zum Speichern als Entwurf, .docx und .pdf
 * ==========================================
 */
import { Button } from '../common/Button'

interface ExportPanelProps {
  onSaveDraft: () => Promise<void>
  onExportDocx: () => Promise<void>
  onExportPdf: () => Promise<void>
  isLoading: boolean
}

/**
 * Panel mit drei Aktions-Buttons: Entwurf, .docx, PDF.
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
