/**
 * ==========================================
 * DATEI: components/common/Loader.tsx
 * ZWECK: Vollbild-Ladeoverlay mit Nachricht
 * ==========================================
 */
interface LoaderProps {
  message?: string
}

/**
 * Überlagert die Seite mit einem Lade-Spinner.
 * @param message - Optionale Lade-Nachricht
 */
export function Loader({ message = 'Laden...' }: LoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-white/70 backdrop-blur-sm"
    >
      <svg className="animate-spin h-10 w-10 text-blue-600 mb-3" viewBox="0 0 24 24" fill="none">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
      </svg>
      <p className="text-sm text-gray-700 font-medium">{message}</p>
    </div>
  )
}
