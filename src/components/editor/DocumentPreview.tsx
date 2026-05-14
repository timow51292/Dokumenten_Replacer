/**
 * ==========================================
 * DATEI: components/editor/DocumentPreview.tsx
 * ZWECK: Read-only Vorschau des geparsten HTML-Dokuments
 * ==========================================
 */
interface DocumentPreviewProps {
  html: string
}

/**
 * Rendert geparsten HTML-Inhalt als schreibgeschützte Vorschau.
 * @param html - mammoth-Output HTML-String
 */
export function DocumentPreview({ html }: DocumentPreviewProps) {
  return (
    <div className="border border-gray-200 rounded-lg bg-white">
      <div className="px-4 py-2 border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Dokument-Vorschau</span>
      </div>
      <div
        className="p-6 prose prose-sm max-w-none overflow-auto max-h-96"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
