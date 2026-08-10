/**
 * ==========================================
 * DATEI: components/editor/PlaceholderList.tsx
 * ZWECK: Listet alle erkannten Platzhalter als konfigurierbare Karten
 * ==========================================
 */
import type { Placeholder } from '../../types'
import { PlaceholderCard } from './PlaceholderCard'

interface PlaceholderListProps {
  placeholders: Placeholder[]
  onChange: (updated: Placeholder[]) => void
}

/**
 * Zeigt alle Platzhalter-Karten und leitet Änderungen weiter.
 * @param placeholders - Aktuelle Platzhalter-Liste
 * @param onChange - Callback bei Änderung an einem Platzhalter
 */
export function PlaceholderList({ placeholders, onChange }: PlaceholderListProps) {
  const allTokens = placeholders.map((p) => p.token)

  function handleChange(updated: Placeholder) {
    onChange(placeholders.map((p) => (p.id === updated.id ? updated : p)))
  }

  if (placeholders.length === 0) {
    return (
      <p className="text-sm text-gray-500 italic py-4">
        Keine Platzhalter gefunden. Verwende {'{{TOKEN}}'}-Syntax im Dokument.
      </p>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-gray-700">
        {placeholders.length} Platzhalter gefunden
      </p>
      {placeholders.map((p) => (
        <PlaceholderCard
          key={p.id}
          placeholder={p}
          allTokens={allTokens}
          onChange={handleChange}
        />
      ))}
    </div>
  )
}
