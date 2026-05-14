/**
 * ==========================================
 * DATEI: components/layout/StatusBar.tsx
 * ZWECK: Globale Statusmeldungen (Fehler/Erfolg) aus dem App-State
 * ==========================================
 */
import { useAppContext } from '../../store/AppContext'
import { ErrorBanner } from '../common/ErrorBanner'
import { SuccessBanner } from '../common/SuccessBanner'

/**
 * Rendert Fehler- oder Erfolgsbanner basierend auf ui-State.
 */
export function StatusBar() {
  const { state, dispatch } = useAppContext()
  const { error, successMessage } = state.ui

  if (!error && !successMessage) return null

  return (
    <div className="px-6 py-3">
      {error && (
        <ErrorBanner
          message={error}
          onDismiss={() => dispatch({ type: 'CLEAR_ERROR' })}
        />
      )}
      {successMessage && <SuccessBanner message={successMessage} />}
    </div>
  )
}
