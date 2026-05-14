/**
 * ==========================================
 * DATEI: components/common/ErrorBanner.tsx
 * ZWECK: Roter Fehler-Banner mit Schließen-Button
 * ==========================================
 */
interface ErrorBannerProps {
  message: string
  onDismiss?: () => void
}

/**
 * Fehlermeldung als roter Banner.
 * @param message - Anzuzeigende Fehlermeldung
 * @param onDismiss - Callback zum Schließen
 */
export function ErrorBanner({ message, onDismiss }: ErrorBannerProps) {
  return (
    <div role="alert" className="flex items-start gap-3 bg-red-50 border border-red-300 text-red-800 rounded-md px-4 py-3 text-sm">
      <svg className="h-5 w-5 shrink-0 mt-0.5 text-red-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z" clipRule="evenodd" />
      </svg>
      <span className="flex-1">{message}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          aria-label="Fehlermeldung schließen"
          className="text-red-500 hover:text-red-700 cursor-pointer"
        >
          ✕
        </button>
      )}
    </div>
  )
}
