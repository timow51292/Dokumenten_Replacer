/**
 * ==========================================
 * DATEI: components/common/WarningBanner.tsx
 * ZWECK: Gelber Hinweis-Banner für Warnungen
 * ==========================================
 */
interface WarningBannerProps {
  message: string
}

/**
 * Warnmeldung als gelber Banner.
 * @param message - Anzuzeigende Warnung
 */
export function WarningBanner({ message }: WarningBannerProps) {
  return (
    <div role="note" className="flex items-start gap-3 bg-yellow-50 border border-yellow-300 text-yellow-800 rounded-md px-4 py-3 text-sm">
      <svg className="h-5 w-5 shrink-0 mt-0.5 text-yellow-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M8.485 2.495c.673-1.167 2.357-1.167 3.03 0l6.28 10.875c.673 1.167-.17 2.625-1.516 2.625H3.72c-1.347 0-2.189-1.458-1.515-2.625L8.485 2.495zM10 5a.75.75 0 01.75.75v3.5a.75.75 0 01-1.5 0v-3.5A.75.75 0 0110 5zm0 9a1 1 0 100-2 1 1 0 000 2z" clipRule="evenodd" />
      </svg>
      <span>{message}</span>
    </div>
  )
}
