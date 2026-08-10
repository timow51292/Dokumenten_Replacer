/**
 * ==========================================
 * DATEI: components/editor/FileUploadZone.tsx
 * ZWECK: Drag-and-Drop Datei-Upload für .docx und .txt Dateien
 * ==========================================
 */
import { useRef, useState, type DragEvent, type ChangeEvent } from 'react'
import { ACCEPTED_SOURCE_EXTENSIONS } from '../../constants'
import { WarningBanner } from '../common/WarningBanner'

interface FileUploadZoneProps {
  onFile: (file: File) => void
  isLoading: boolean
}

/**
 * Upload-Bereich mit Drag-and-Drop und Datei-Auswahl-Button.
 * @param onFile - Callback wenn eine Datei ausgewählt wurde
 * @param isLoading - Deaktiviert den Bereich während des Ladens
 */
export function FileUploadZone({ onFile, isLoading }: FileUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const acceptedExtensions = ACCEPTED_SOURCE_EXTENSIONS.join(', ')

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) onFile(file)
  }

  function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) onFile(file)
    e.target.value = ''
  }

  return (
    <div className="space-y-3">
      <WarningBanner message="Hinweis: Ein {{PLATZHALTER}} darf nicht über eine Formatierungsgrenze in Word gehen (z.B. halb fett). Der gesamte Platzhalter muss in einem einheitlichen Textabschnitt stehen." />

      <div
        role="button"
        tabIndex={0}
        aria-label="Datei hochladen"
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={() => !isLoading && inputRef.current?.click()}
        onKeyDown={(e) => e.key === 'Enter' && !isLoading && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
          isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300 hover:border-blue-400 hover:bg-gray-50'
        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 13h6m-3-3v6m5 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <p className="text-gray-700 font-medium">Datei hier ablegen oder klicken</p>
        <p className="text-sm text-gray-500 mt-1">Unterstützte Formate: {acceptedExtensions}</p>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptedExtensions}
        className="hidden"
        onChange={handleChange}
        aria-hidden="true"
      />
    </div>
  )
}
