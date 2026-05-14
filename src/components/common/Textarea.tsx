/**
 * ==========================================
 * DATEI: components/common/Textarea.tsx
 * ZWECK: Mehrzeiliges Textfeld mit Label und Fehlerzustand
 * ==========================================
 */
import type { TextareaHTMLAttributes } from 'react'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

/**
 * Mehrzeiliges Textfeld mit optionalem Label und Fehlermeldung.
 * @param label - Sichtbares Label
 * @param error - Fehlermeldung (rot hervorgehoben)
 */
export function Textarea({ label, error, id, className = '', ...props }: TextareaProps) {
  const inputId = id ?? label?.toLowerCase().replace(/\s+/g, '-')
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <textarea
        {...props}
        id={inputId}
        className={`border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-y min-h-[80px] ${error ? 'border-red-500' : 'border-gray-300'} ${className}`}
      />
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}
