/**
 * ==========================================
 * DATEI: components/filler/CustomAppendixUpload.tsx
 * ZWECK: Eigene Anhänge hochladen — Bild (PNG/JPG) oder Word/Text als Freitext-Anhang
 * ==========================================
 */
import { useRef } from 'react'
import { v4 as uuidv4 } from 'uuid'
import type { Appendix } from '../../types'

interface CustomAppendixUploadProps {
  onAdd: (appendix: Appendix) => void
}

const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp']

/**
 * Upload-Button für eigene Anhänge.
 * Bilder werden als Base64 eingebettet, alle anderen Dateien als Freitext-Platzhalter.
 */
export function CustomAppendixUpload({ onAdd }: CustomAppendixUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    const isImage = ACCEPTED_IMAGE_TYPES.includes(file.type)

    if (isImage) {
      const dataUrl = await readAsDataUrl(file)
      onAdd({
        id: uuidv4(),
        type: 'image',
        title: stripExtension(file.name),
        content: '',
        tableHeaders: [],
        tableRows: [],
        fileDataUrl: dataUrl,
        fileName: file.name,
      })
      return
    }

    // Word-Dateien und PDFs: als custom-Anhang mit leerem Freitext anlegen
    // (Inhalt-Extraktion wäre zu aufwändig — Nutzer tippt Titel, Inhalt im Anhang)
    onAdd({
      id: uuidv4(),
      type: 'custom',
      title: stripExtension(file.name),
      content: `[Datei: ${file.name}]\n\nHinweis: Datei-Inhalt kann hier nicht direkt angezeigt werden. Bitte Titel anpassen.`,
      tableHeaders: [],
      tableRows: [],
      fileName: file.name,
    })
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      handleFile(file).catch(console.error)
    }
    // Input zurücksetzen damit dieselbe Datei nochmal gewählt werden kann
    e.target.value = ''
  }

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={fileInputRef}
        type="file"
        accept=".png,.jpg,.jpeg,.webp,.docx,.txt,.pdf"
        className="hidden"
        onChange={handleChange}
      />
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg border border-dashed border-gray-300 text-gray-600 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer transition-colors"
      >
        <span className="text-base">+</span>
        Eigenen Anhang hinzufügen
        <span className="text-gray-400 ml-1">(Bild, Word, PDF)</span>
      </button>
      <p className="text-xs text-gray-400">
        Bilder werden direkt eingebettet. Word-/PDF-Dateien werden als Platzhalter-Anhang angelegt.
      </p>
    </div>
  )
}

// ── Helfer ────────────────────────────────────────────────────────────────────

/**
 * Liest eine Datei als Data-URL (Base64).
 */
function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(new Error(`Fehler beim Lesen der Datei "${file.name}"`))
    reader.readAsDataURL(file)
  })
}

/**
 * Entfernt die Dateiendung vom Dateinamen.
 */
function stripExtension(filename: string): string {
  const idx = filename.lastIndexOf('.')
  return idx > 0 ? filename.slice(0, idx) : filename
}
